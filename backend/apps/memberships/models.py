from decimal import Decimal
import uuid
from django.conf import settings
from django.db import models
from apps.clubs.models import Club


class MembershipStatus(models.TextChoices):
    PENDING = "pending", "En attente d'acceptation"
    ACTIVE = "active", "Actif"
    REJECTED = "rejected", "Refusé"
    EXPIRED = "expired", "Expiré"


class FeeStatus(models.TextChoices):
    NOT_REQUIRED = "not_required", "Exonéré / Gratuit"
    UNPAID = "unpaid", "Non déclarée"
    PENDING_VERIFICATION = "pending_verification", "En attente de vérification"
    VERIFIED = "verified", "Vérifiée (reçu émis)"


class Membership(models.Model):
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="memberships"
    )
    club = models.ForeignKey(Club, on_delete=models.CASCADE, related_name="memberships")
    status = models.CharField(
        max_length=24, choices=MembershipStatus.choices, default=MembershipStatus.PENDING
    )
    fee_status = models.CharField(
        max_length=32, choices=FeeStatus.choices, default=FeeStatus.NOT_REQUIRED
    )
    declared_amount_fcfa = models.DecimalField(
        max_digits=10, decimal_places=2, default=Decimal("0.00")
    )
    payment_reference = models.CharField(max_length=120, blank=True)
    receipt_number = models.CharField(max_length=64, blank=True, unique=True, null=True)
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="verified_memberships",
    )
    joined_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateField(null=True, blank=True)

    class Meta:
        unique_together = [("student", "club")]
        ordering = ["-joined_at"]

    def issue_receipt(self, verifier):
        self.fee_status = FeeStatus.VERIFIED
        self.status = MembershipStatus.ACTIVE
        self.verified_by = verifier
        if not self.receipt_number:
            self.receipt_number = f"REC-KL-{uuid.uuid4().hex[:8].upper()}"
        self.save()
