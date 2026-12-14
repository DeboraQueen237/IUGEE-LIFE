from decimal import Decimal
import uuid
from django.conf import settings
from django.db import models
from apps.clubs.models import Club


class Budget(models.Model):
    club = models.ForeignKey(Club, on_delete=models.CASCADE, related_name="budgets")
    period = models.CharField(max_length=40, default="2026-2027-S1")
    approved_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    committed_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    paid_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = [("club", "period")]

    @property
    def remaining_amount(self) -> Decimal:
        return self.approved_amount - self.committed_amount - self.paid_amount


class ExpenseStatus(models.TextChoices):
    SUBMITTED = "submitted", "Soumise"
    COORDINATOR_RECOMMENDED = "coordinator_recommended", "Recommandée par la coordinatrice"
    APPROVED = "approved", "Approuvée par le BDE"
    REJECTED = "rejected", "Rejetée"
    PAID = "paid", "Payée (justificatif attendu)"
    CLOSED = "closed", "Clôturée"


class ExpenseRequest(models.Model):
    club = models.ForeignKey(Club, on_delete=models.CASCADE, related_name="expense_requests")
    budget = models.ForeignKey(
        Budget, null=True, blank=True, on_delete=models.SET_NULL, related_name="expense_requests"
    )
    requested_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="initiated_expenses"
    )
    budget_line = models.CharField(max_length=120)
    activity_name = models.CharField(max_length=160)
    purpose = models.TextField()
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    quote_reference = models.CharField(max_length=160, blank=True)
    receipt_reference = models.CharField(max_length=160, blank=True)
    status = models.CharField(
        max_length=32, choices=ExpenseStatus.choices, default=ExpenseStatus.SUBMITTED, db_index=True
    )
    coordinator_comment = models.TextField(blank=True)
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="reviewed_expenses",
    )
    approval_comment = models.TextField(blank=True)
    approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="approved_expenses",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]


class TransactionType(models.TextChoices):
    INCOME = "income", "Recette"
    EXPENSE = "expense", "Dépense"
    FEE = "fee", "Cotisation"
    SPONSORSHIP = "sponsorship", "Sponsoring"
    CORRECTION = "correction", "Écriture corrective"


class FinancialTransaction(models.Model):
    """Opération comptable immuable : jamais supprimée, annulée uniquement par écriture corrective."""

    club = models.ForeignKey(Club, on_delete=models.CASCADE, related_name="transactions")
    type = models.CharField(max_length=24, choices=TransactionType.choices)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    reference = models.CharField(max_length=64, unique=True, default="")
    description = models.CharField(max_length=255)
    occurred_at = models.DateTimeField(auto_now_add=True)
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="verified_transactions"
    )
    corrects = models.ForeignKey(
        "self", null=True, blank=True, on_delete=models.PROTECT, related_name="corrections"
    )

    class Meta:
        ordering = ["-occurred_at"]

    def save(self, *args, **kwargs):
        if not self.reference:
            self.reference = f"TX-KL-{uuid.uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        raise PermissionError(
            "Suppression interdite : une opération financière validée doit être annulée par une écriture corrective."
        )
