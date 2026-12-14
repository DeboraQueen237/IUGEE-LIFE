from django.contrib.auth import authenticate
from rest_framework import generics, permissions, serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from apps.audit.models import record_audit
from .models import User, UserRole
from .permissions import IsSuperAdmin


class UserSerializer(serializers.ModelSerializer):
    role_label = serializers.CharField(source="get_role_display", read_only=True)

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "first_name",
            "last_name",
            "role",
            "role_label",
            "email_verified",
            "is_active",
            "created_at",
        ]
        read_only_fields = ["id", "role", "email_verified", "is_active", "created_at"]


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ["email", "first_name", "last_name", "password"]

    def create(self, validated_data):
        # Les inscriptions publiques créent toujours un rôle Étudiant par défaut (sécurité par défaut).
        return User.objects.create_user(
            email=validated_data["email"],
            password=validated_data["password"],
            first_name=validated_data["first_name"],
            last_name=validated_data["last_name"],
            role=UserRole.STUDENT,
        )


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get("email", "").strip().lower()
        password = request.data.get("password", "")
        user = authenticate(request, email=email, password=password)
        if not user or not user.is_active:
            return Response(
                {"detail": "Identifiants invalides ou compte désactivé."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        refresh = RefreshToken.for_user(user)
        record_audit(user, "AUTH_LOGIN", "User", user.id, f"Connexion de {user.email}")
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
    serializer_class = UserSerializer

    def get_object(self):
        return self.request.user


class RoleUpdateView(APIView):
    """Permet uniquement au Super Administrateur de changer le rôle d'un utilisateur avec audit."""

    permission_classes = [IsSuperAdmin]

    def patch(self, request, pk):
        try:
            target = User.objects.get(pk=pk)
        except User.DoesNotExist:
            return Response({"detail": "Utilisateur introuvable."}, status=status.HTTP_404_NOT_FOUND)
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
