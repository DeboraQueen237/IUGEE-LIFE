from datetime import timedelta
from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils import timezone
from rest_framework import generics, permissions, serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from apps.audit.models import record_audit
from .emails import generate_initial_password, send_initial_credentials_email
from .models import User, UserRole
from .permissions import IsGovernanceRole, IsSuperAdmin


MAX_FAILED_ATTEMPTS = 5
LOCKOUT_MINUTES = 15


class UserSerializer(serializers.ModelSerializer):
    role_label = serializers.CharField(source="get_role_display", read_only=True)
    public_avatar = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "first_name",
            "last_name",
            "role",
            "role_label",
            "programme",
            "niveau",
            "student_code",
            "organization",
            "bio",
            "phone",
            "avatar_url",
            "avatar_is_public",
            "public_avatar",
            "preferred_lang",
            "must_change_password",
            "email_verified",
            "is_active",
            "created_at",
        ]
        read_only_fields = ["id", "role", "email_verified", "is_active", "must_change_password", "created_at"]

    def get_public_avatar(self, obj):
        return obj.avatar_url if obj.avatar_is_public else ""


class AdminUserWriteSerializer(serializers.ModelSerializer):
    send_email = serializers.BooleanField(write_only=True, default=True)
    lang = serializers.CharField(write_only=True, default="fr")

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "first_name",
            "last_name",
            "role",
            "programme",
            "niveau",
            "student_code",
            "organization",
            "is_active",
            "send_email",
            "lang",
        ]


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ["email", "first_name", "last_name", "password", "programme", "niveau"]

    def validate_password(self, value):
        try:
            validate_password(value)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(list(exc.messages))
        return value

    def create(self, validated_data):
        return User.objects.create_user(
            email=validated_data["email"],
            password=validated_data["password"],
            first_name=validated_data["first_name"],
            last_name=validated_data["last_name"],
            programme=validated_data.get("programme", ""),
            niveau=validated_data.get("niveau", ""),
            role=UserRole.STUDENT,
        )


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get("email", "").strip().lower()
        password = request.data.get("password", "")
        candidate = User.objects.filter(email=email).first()

        if candidate and candidate.is_locked:
            return Response(
                {"detail": "Compte temporairement verrouillé suite à trop de tentatives échouées. Réessayez dans quelques minutes."},
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )

        user = authenticate(request, email=email, password=password)
        if not user or not user.is_active:
            if candidate:
                candidate.failed_login_attempts += 1
                if candidate.failed_login_attempts >= MAX_FAILED_ATTEMPTS:
                    candidate.locked_until = timezone.now() + timedelta(minutes=LOCKOUT_MINUTES)
                    record_audit(
                        candidate,
                        "AUTH_LOCKOUT",
                        "User",
                        candidate.id,
                        f"Verrouillage temporaire ({LOCKOUT_MINUTES} min) après {MAX_FAILED_ATTEMPTS} échecs",
                    )
                candidate.save(update_fields=["failed_login_attempts", "locked_until"])
            return Response(
                {"detail": "Identifiants invalides ou compte désactivé."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if user.failed_login_attempts or user.locked_until:
            user.failed_login_attempts = 0
            user.locked_until = None
            user.save(update_fields=["failed_login_attempts", "locked_until"])

        refresh = RefreshToken.for_user(user)
        record_audit(user, "AUTH_LOGIN", "User", user.id, f"Connexion sécurisée de {user.email}")
        return Response(
            {
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": UserSerializer(user).data,
            }
        )


class LogoutView(APIView):
    def post(self, request):
        record_audit(request.user, "AUTH_LOGOUT", "User", request.user.id, "Déconnexion utilisateur")
        return Response({"detail": "Déconnexion enregistrée."}, status=status.HTTP_200_OK)


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]


class MeView(generics.RetrieveUpdateAPIView):
    """Permet à chaque utilisateur de gérer son propre profil et sa photo publique."""

    serializer_class = UserSerializer

    def get_object(self):
        return self.request.user

    def perform_update(self, serializer):
        user = serializer.save()
        record_audit(user, "PROFILE_UPDATED", "User", user.id, f"Mise à jour du profil de {user.email}")


class ChangePasswordView(APIView):
    """Permet à l'utilisateur connecté de modifier son mot de passe (lève must_change_password)."""

    def post(self, request):
        current_password = request.data.get("current_password", "")
        new_password = request.data.get("new_password", "")
        if not request.user.check_password(current_password):
            return Response(
                {"detail": "Le mot de passe actuel est incorrect."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            validate_password(new_password, request.user)
        except DjangoValidationError as exc:
            return Response({"detail": " ".join(exc.messages)}, status=status.HTTP_400_BAD_REQUEST)

        request.user.set_password(new_password)
        request.user.must_change_password = False
        request.user.save(update_fields=["password", "must_change_password", "updated_at"])
        record_audit(request.user, "PASSWORD_CHANGED", "User", request.user.id, "Mot de passe modifié par l'utilisateur")
        return Response({"detail": "Mot de passe mis à jour avec succès."})


class AdminUserListCreateView(APIView):
    """Liste et création d'utilisateurs par le Super Admin avec génération & envoi d'identifiants par email."""

    def get_permissions(self):
        if self.request.method == "GET":
            return [IsGovernanceRole()]
        return [IsSuperAdmin()]

    def get(self, request):
        qs = User.objects.all()
        role = request.query_params.get("role")
        if role:
            qs = qs.filter(role=role)
        return Response(UserSerializer(qs, many=True).data)

    def post(self, request):
        serializer = AdminUserWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        send_email_flag = data.pop("send_email", True)
        lang = data.pop("lang", "fr")

        initial_password = generate_initial_password()
        user = User.objects.create_user(
            password=initial_password,
            email_verified=True,
            must_change_password=True,
            **data,
        )
        email_sent = False
        if send_email_flag:
            email_sent = send_initial_credentials_email(user, initial_password, lang=lang, reset=False)

        record_audit(
            request.user,
            "USER_CREATED_BY_ADMIN",
            "User",
            user.id,
            f"Compte créé pour {user.email} ({user.role}) — email envoyé: {email_sent}",
            {"role": user.role, "email_sent": email_sent},
        )
        return Response(
            {
                "user": UserSerializer(user).data,
                "email_sent": email_sent,
                "must_change_password": True,
            },
            status=status.HTTP_201_CREATED,
        )


class AdminUserDetailView(APIView):
    """Modification, activation/désactivation et suppression sécurisée d'un utilisateur par le Super Admin."""

    permission_classes = [IsSuperAdmin]

    def patch(self, request, pk):
        target = generics.get_object_or_404(User, pk=pk)
        allowed_fields = [
            "first_name",
            "last_name",
            "email",
            "role",
            "programme",
            "niveau",
            "student_code",
            "organization",
            "is_active",
        ]
        changed = {}
        for field in allowed_fields:
            if field in request.data:
                new_val = request.data[field]
                if field == "role" and new_val not in UserRole.values:
                    return Response({"detail": "Rôle invalide."}, status=status.HTTP_400_BAD_REQUEST)
                if field == "is_active" and target.id == request.user.id and not new_val:
                    return Response(
                        {"detail": "Vous ne pouvez pas désactiver votre propre compte administrateur."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                if getattr(target, field) != new_val:
                    changed[field] = {"from": getattr(target, field), "to": new_val}
                    setattr(target, field, new_val)

        target.save()
        record_audit(
            request.user,
            "USER_UPDATED_BY_ADMIN",
            "User",
            target.id,
            f"Compte {target.email} modifié par l'administrateur",
            {"changed": changed},
        )
        return Response(UserSerializer(target).data)

    def delete(self, request, pk):
        target = generics.get_object_or_404(User, pk=pk)
        if target.id == request.user.id:
            return Response(
                {"detail": "Vous ne pouvez pas supprimer votre propre compte super administrateur."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        email = target.email
        target_id = target.id
        target.delete()
        record_audit(
            request.user,
            "USER_DELETED_BY_ADMIN",
            "User",
            target_id,
            f"Compte {email} supprimé par le super administrateur",
        )
        return Response(status=status.HTTP_204_NO_CONTENT)


class AdminResetUserPasswordView(APIView):
    """Réinitialise le mot de passe d'un utilisateur et renvoie les nouveaux identifiants par email."""

    permission_classes = [IsSuperAdmin]

    def post(self, request, pk):
        target = generics.get_object_or_404(User, pk=pk)
        lang = request.data.get("lang", target.preferred_lang or "fr")
        new_password = generate_initial_password()
        target.set_password(new_password)
        target.must_change_password = True
        target.failed_login_attempts = 0
        target.locked_until = None
        target.save(update_fields=["password", "must_change_password", "failed_login_attempts", "locked_until", "updated_at"])
        email_sent = send_initial_credentials_email(target, new_password, lang=lang, reset=True)
        record_audit(
            request.user,
            "USER_PASSWORD_RESET_BY_ADMIN",
            "User",
            target.id,
            f"Mot de passe réinitialisé pour {target.email} (email envoyé: {email_sent})",
        )
        return Response({"detail": "Nouveau mot de passe envoyé par email.", "email_sent": email_sent})


class RoleUpdateView(APIView):
    """Raccourci rétro-compatible pour changer le rôle d'un utilisateur avec audit."""

    permission_classes = [IsSuperAdmin]

    def patch(self, request, pk):
        target = generics.get_object_or_404(User, pk=pk)
        new_role = request.data.get("role")
        if new_role not in UserRole.values:
            return Response({"detail": "Rôle invalide."}, status=status.HTTP_400_BAD_REQUEST)
        old_role = target.role
        target.role = new_role
        target.save(update_fields=["role", "updated_at"])
        record_audit(
            request.user,
            "USER_ROLE_CHANGED",
            "User",
            target.id,
            f"Rôle modifié de {old_role} vers {new_role}",
            {"old_role": old_role, "new_role": new_role},
        )
        return Response(UserSerializer(target).data)
