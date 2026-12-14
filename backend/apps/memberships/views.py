from rest_framework import generics, serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsClubOfficerOrGovernance
from apps.audit.models import record_audit
from apps.clubs.models import Club, ClubStatus
from .models import FeeStatus, Membership, MembershipStatus


class MembershipSerializer(serializers.ModelSerializer):
    club_name = serializers.CharField(source="club.name", read_only=True)
    student_name = serializers.CharField(source="student.full_name", read_only=True)

    class Meta:
        model = Membership
        fields = [
            "id",
            "student",
            "student_name",
            "club",
            "club_name",
            "status",
            "fee_status",
            "declared_amount_fcfa",
            "payment_reference",
            "receipt_number",
            "verified_by",
            "joined_at",
            "expires_at",
        ]
        read_only_fields = ["id", "student", "receipt_number", "verified_by", "joined_at"]


class JoinClubView(APIView):
    def post(self, request, club_id):
        club = generics.get_object_or_404(Club, pk=club_id, status=ClubStatus.ACTIVE)
        payment_ref = request.data.get("payment_reference", "").strip()
        fee_status = (
            FeeStatus.PENDING_VERIFICATION
            if club.annual_fee_fcfa > 0
            else FeeStatus.NOT_REQUIRED
        )
        membership, created = Membership.objects.get_or_create(
            student=request.user,
            club=club,
            defaults={
                "status": MembershipStatus.PENDING,
                "fee_status": fee_status,
                "declared_amount_fcfa": club.annual_fee_fcfa,
                "payment_reference": payment_ref,
            },
        )
        if not created:
            return Response(
                {"detail": "Vous avez déjà une demande ou adhésion active pour ce club."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        record_audit(
            request.user,
            "MEMBERSHIP_REQUESTED",
            "Membership",
            membership.id,
            f"Demande d'adhésion à {club.name}",
        )
        return Response(MembershipSerializer(membership).data, status=status.HTTP_201_CREATED)


class MyMembershipsView(generics.ListAPIView):
    serializer_class = MembershipSerializer

    def get_queryset(self):
        return Membership.objects.select_related("club", "student").filter(student=self.request.user)


class VerifyMembershipFeeView(APIView):
    """Confirme manuellement la cotisation déclarée et génère un reçu officiel unique."""

    permission_classes = [IsClubOfficerOrGovernance]

    def post(self, request, pk):
        membership = generics.get_object_or_404(Membership, pk=pk)
        if membership.student_id == request.user.id:
            return Response(
                {"detail": "Vous ne pouvez pas vérifier votre propre cotisation."},
                status=status.HTTP_403_FORBIDDEN,
            )
        membership.issue_receipt(request.user)
        record_audit(
            request.user,
            "MEMBERSHIP_FEE_VERIFIED",
            "Membership",
            membership.id,
            f"Cotisation vérifiée ({membership.receipt_number}) pour {membership.club.name}",
        )
        return Response(MembershipSerializer(membership).data)
