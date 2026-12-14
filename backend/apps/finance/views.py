from decimal import Decimal
from django.db import transaction
from rest_framework import generics, serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import UserRole
from apps.accounts.permissions import (
    GOVERNANCE_ROLES,
    IsBDEOrAdmin,
    IsClubOfficerOrGovernance,
    IsCoordinatorOrAdmin,
)
from apps.audit.models import record_audit
from apps.clubs.models import ClubRole
from .models import Budget, ExpenseRequest, ExpenseStatus, FinancialTransaction, TransactionType


class BudgetSerializer(serializers.ModelSerializer):
    club_name = serializers.CharField(source="club.name", read_only=True)
    remaining_amount = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = Budget
        fields = [
            "id",
            "club",
            "club_name",
            "period",
            "approved_amount",
            "committed_amount",
            "paid_amount",
            "remaining_amount",
            "updated_at",
        ]


class ExpenseRequestSerializer(serializers.ModelSerializer):
    club_name = serializers.CharField(source="club.name", read_only=True)
    requested_by_name = serializers.CharField(source="requested_by.full_name", read_only=True)
    over_budget = serializers.SerializerMethodField()

    class Meta:
        model = ExpenseRequest
        fields = [
            "id",
            "club",
            "club_name",
            "budget",
            "requested_by",
            "requested_by_name",
            "budget_line",
            "activity_name",
            "purpose",
            "amount",
            "quote_reference",
            "receipt_reference",
            "status",
            "coordinator_comment",
            "reviewed_by",
            "approval_comment",
            "approved_by",
            "over_budget",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "requested_by",
            "status",
            "reviewed_by",
            "approved_by",
            "created_at",
        ]

    def get_over_budget(self, obj):
        if not obj.budget:
            return False
        return obj.amount > obj.budget.remaining_amount


class FinancialTransactionSerializer(serializers.ModelSerializer):
    club_name = serializers.CharField(source="club.name", read_only=True)

    class Meta:
        model = FinancialTransaction
        fields = [
            "id",
            "club",
            "club_name",
            "type",
            "amount",
            "reference",
            "description",
            "occurred_at",
            "verified_by",
            "corrects",
        ]
        read_only_fields = fields


def _filter_by_finance_scope(queryset, user):
    """Un responsable de club ne voit jamais les finances privées des autres clubs."""
    if user.role in GOVERNANCE_ROLES:
        return queryset
    club_ids = ClubRole.objects.filter(user=user).values_list("club_id", flat=True)
    return queryset.filter(club_id__in=club_ids)


class BudgetListView(generics.ListCreateAPIView):
    serializer_class = BudgetSerializer
    permission_classes = [IsClubOfficerOrGovernance]

    def get_queryset(self):
        return _filter_by_finance_scope(Budget.objects.select_related("club").all(), self.request.user)


class ExpenseListCreateView(generics.ListCreateAPIView):
    serializer_class = ExpenseRequestSerializer
    permission_classes = [IsClubOfficerOrGovernance]

    def get_queryset(self):
        return _filter_by_finance_scope(
            ExpenseRequest.objects.select_related("club", "budget", "requested_by").all(),
            self.request.user,
        )

    def perform_create(self, serializer):
        expense = serializer.save(requested_by=self.request.user, status=ExpenseStatus.SUBMITTED)
        record_audit(
            self.request.user,
            "EXPENSE_SUBMITTED",
            "ExpenseRequest",
            expense.id,
            f"Demande {expense.amount} FCFA pour {expense.club.name}",
        )


class ExpenseReviewView(APIView):
    """La coordinatrice examine et recommande sans remplacer l'approbateur financier final."""

    permission_classes = [IsCoordinatorOrAdmin]

    def post(self, request, pk):
        expense = generics.get_object_or_404(ExpenseRequest, pk=pk)
        if expense.requested_by_id == request.user.id:
            return Response(
                {"detail": "Auto-validation interdite : vous ne pouvez pas examiner votre propre demande."},
                status=status.HTTP_403_FORBIDDEN,
            )
        expense.coordinator_comment = request.data.get("comment", "").strip()
        expense.reviewed_by = request.user
        expense.status = ExpenseStatus.COORDINATOR_RECOMMENDED
        expense.save(update_fields=["coordinator_comment", "reviewed_by", "status", "updated_at"])
        record_audit(
            request.user,
            "EXPENSE_REVIEWED",
            "ExpenseRequest",
            expense.id,
            f"Recommandation coordinatrice: {expense.coordinator_comment}",
        )
        return Response(ExpenseRequestSerializer(expense).data)


class ExpenseApproveView(APIView):
    """Validation finale BDE avec ségrégation stricte des tâches (anti auto-approbation)."""

    permission_classes = [IsBDEOrAdmin]

    @transaction.atomic
    def post(self, request, pk):
        expense = generics.get_object_or_404(ExpenseRequest, pk=pk)
        if expense.requested_by_id == request.user.id:
            return Response(
                {"detail": "Ségrégation des tâches : un initiateur ne peut jamais approuver sa propre dépense."},
                status=status.HTTP_403_FORBIDDEN,
            )
        decision = request.data.get("decision", "approve")
        comment = request.data.get("comment", "").strip()
        expense.approval_comment = comment
        expense.approved_by = request.user
        if decision == "reject":
            expense.status = ExpenseStatus.REJECTED
            action = "EXPENSE_REJECTED"
        else:
            expense.status = ExpenseStatus.APPROVED
            action = "EXPENSE_APPROVED"
            if expense.budget:
                expense.budget.committed_amount += expense.amount
                expense.budget.save(update_fields=["committed_amount", "updated_at"])
        expense.save(update_fields=["approval_comment", "approved_by", "status", "updated_at"])
        record_audit(request.user, action, "ExpenseRequest", expense.id, f"{decision}: {comment}")
        return Response(ExpenseRequestSerializer(expense).data)


class ExpensePayView(APIView):
    """Enregistre le paiement uniquement si la dépense est préalablement approuvée."""

    permission_classes = [IsBDEOrAdmin]

    @transaction.atomic
    def post(self, request, pk):
        expense = generics.get_object_or_404(ExpenseRequest, pk=pk)
        if expense.status != ExpenseStatus.APPROVED:
            return Response(
                {"detail": "Impossible de payer une dépense qui n'est pas approuvée."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        receipt_ref = request.data.get("receipt_reference", "").strip()
        expense.receipt_reference = receipt_ref
        expense.status = ExpenseStatus.CLOSED if receipt_ref else ExpenseStatus.PAID
        expense.save(update_fields=["receipt_reference", "status", "updated_at"])

        if expense.budget:
            expense.budget.committed_amount = max(
                Decimal("0.00"), expense.budget.committed_amount - expense.amount
            )
            expense.budget.paid_amount += expense.amount
            expense.budget.save(update_fields=["committed_amount", "paid_amount", "updated_at"])

        tx = FinancialTransaction.objects.create(
            club=expense.club,
            type=TransactionType.EXPENSE,
            amount=expense.amount,
            description=f"Paiement dépense #{expense.id}: {expense.activity_name}",
            verified_by=request.user,
        )
        record_audit(
            request.user,
            "EXPENSE_PAID",
            "FinancialTransaction",
            tx.id,
            f"Paiement {tx.amount} FCFA ({tx.reference})",
        )
        return Response(
            {
                "expense": ExpenseRequestSerializer(expense).data,
                "transaction": FinancialTransactionSerializer(tx).data,
            }
        )


class TransactionCorrectView(APIView):
    """Annule une écriture comptable validée par une écriture corrective inverse (jamais de suppression)."""

    permission_classes = [IsBDEOrAdmin]

    @transaction.atomic
    def post(self, request, pk):
        original = generics.get_object_or_404(FinancialTransaction, pk=pk)
        reason = request.data.get("reason", "").strip()
        if not reason:
            return Response(
                {"detail": "Un motif écrit est obligatoire pour toute écriture corrective."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        correction = FinancialTransaction.objects.create(
            club=original.club,
            type=TransactionType.CORRECTION,
            amount=-original.amount,
            description=f"Contre-passation de {original.reference} : {reason}",
            verified_by=request.user,
            corrects=original,
        )
        record_audit(
            request.user,
            "TRANSACTION_CORRECTED",
            "FinancialTransaction",
            correction.id,
            f"Contre-passation {original.reference} -> {correction.reference}: {reason}",
        )
        return Response(FinancialTransactionSerializer(correction).data, status=status.HTTP_201_CREATED)


class TransactionListView(generics.ListAPIView):
    serializer_class = FinancialTransactionSerializer
    permission_classes = [IsClubOfficerOrGovernance]

    def get_queryset(self):
        return _filter_by_finance_scope(
            FinancialTransaction.objects.select_related("club", "verified_by").all(),
            self.request.user,
        )
