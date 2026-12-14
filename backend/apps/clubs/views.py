from django.utils import timezone
from rest_framework import generics, permissions, serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsBDEOrAdmin, IsCoordinatorOrAdmin
from apps.audit.models import record_audit
from .models import Club, ClubRole, ClubStatus


class ClubSerializer(serializers.ModelSerializer):
    health_score = serializers.IntegerField(read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    category_label = serializers.CharField(source="get_category_display", read_only=True)

    class Meta:
        model = Club
        fields = [
            "id",
            "name",
            "slug",
            "mission",
            "description",
            "category",
            "category_label",
            "status",
            "status_label",
            "charter_summary",
            "program_8_12_weeks",
            "expected_mentor",
            "annual_fee_fcfa",
            "estimated_budget_fcfa",
            "is_pilot",
            "founded_at",
            "created_by",
            "decision_history",
            "health_score",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "slug",
            "status",
            "created_by",
            "decision_history",
            "founded_at",
            "created_at",
        ]


class ClubListCreateView(generics.ListCreateAPIView):
    serializer_class = ClubSerializer

    def get_permissions(self):
        if self.request.method == "GET":
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        qs = Club.objects.all()
        status_param = self.request.query_params.get("status")
        category = self.request.query_params.get("category")
        if status_param:
            qs = qs.filter(status=status_param)
        if category:
            qs = qs.filter(category=category)
        return qs

    def perform_create(self, serializer):
        # Un club nouvellement proposé démarre toujours au statut SUBMITTED (jamais actif directement).
        club = serializer.save(
            created_by=self.request.user,
            status=ClubStatus.SUBMITTED,
            decision_history=[
                {
                    "action": "submitted",
                    "by": self.request.user.email,
                    "comment": "Proposition initiale déposée",
                    "at": timezone.now().isoformat(),
                }
            ],
        )
        record_audit(
            self.request.user,
            "CLUB_SUBMITTED",
            "Club",
            club.id,
            f"Proposition de création du club {club.name}",
        )


class ClubDetailView(generics.RetrieveUpdateAPIView):
    queryset = Club.objects.all()
    serializer_class = ClubSerializer

    def get_permissions(self):
        if self.request.method == "GET":
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]


class ClubCoordinatorReviewView(APIView):
    permission_classes = [IsCoordinatorOrAdmin]

    def post(self, request, pk):
        club = generics.get_object_or_404(Club, pk=pk)
        decision = request.data.get("decision", "recommend")
        comment = request.data.get("comment", "").strip()
        if decision == "request_changes":
            club.status = ClubStatus.CHANGES_REQUESTED
            action = "CLUB_CHANGES_REQUESTED"
        else:
            club.status = ClubStatus.COORDINATOR_REVIEWED
            action = "CLUB_COORDINATOR_RECOMMENDED"
        history = list(club.decision_history)
        history.append(
            {
                "action": decision,
                "by": request.user.email,
                "comment": comment,
                "at": timezone.now().isoformat(),
            }
        )
        club.decision_history = history
        club.save(update_fields=["status", "decision_history", "updated_at"])
        record_audit(request.user, action, "Club", club.id, f"{club.name}: {comment or decision}")
        return Response(ClubSerializer(club).data)


class ClubApproveView(APIView):
    """Seul le BDE / Président ou le Super Admin peut activer ou refuser définitivement un club."""

    permission_classes = [IsBDEOrAdmin]

    def post(self, request, pk):
        club = generics.get_object_or_404(Club, pk=pk)
        decision = request.data.get("decision", "approve")
        comment = request.data.get("comment", "").strip()
        if decision == "reject":
            club.status = ClubStatus.REJECTED
            action = "CLUB_REJECTED"
        elif decision == "suspend":
            club.status = ClubStatus.SUSPENDED
            action = "CLUB_SUSPENDED"
        elif decision == "archive":
            club.status = ClubStatus.ARCHIVED
            action = "CLUB_ARCHIVED"
        else:
            club.status = ClubStatus.ACTIVE
            club.founded_at = club.founded_at or timezone.localdate()
            action = "CLUB_APPROVED"
            ClubRole.objects.get_or_create(
                user=club.created_by,
                club=club,
                role=ClubRole.RoleType.PRESIDENT,
                defaults={"start_date": timezone.localdate()},
            )

        history = list(club.decision_history)
        history.append(
            {
                "action": decision,
                "by": request.user.email,
                "comment": comment,
                "at": timezone.now().isoformat(),
            }
        )
        club.decision_history = history
        club.save(update_fields=["status", "founded_at", "decision_history", "updated_at"])
        record_audit(request.user, action, "Club", club.id, f"Décision {decision} sur {club.name}")
        return Response(ClubSerializer(club).data, status=status.HTTP_200_OK)
