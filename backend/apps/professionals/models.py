from decimal import Decimal
from django.conf import settings
from django.db import models
from apps.events.models import Event


class PartnerStatus(models.TextChoices):
    TO_QUALIFY = "to_qualify", "À qualifier"
    CONTACTED = "contacted", "Contacté"
    IN_DISCUSSION = "in_discussion", "En discussion"
    CONFIRMED = "confirmed", "Partenaire confirmé"


class Professional(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="professional_profiles",
    )
    name = models.CharField(max_length=160)
    organization = models.CharField(max_length=160)
    expertise = models.CharField(max_length=200)
    contact_email = models.EmailField(blank=True)
    contact_phone = models.CharField(max_length=60, blank=True)
    website = models.URLField(blank=True)
    availability = models.CharField(max_length=160, blank=True)
    consent_status = models.BooleanField(default=False)
    partnership_status = models.CharField(
        max_length=24, choices=PartnerStatus.choices, default=PartnerStatus.TO_QUALIFY
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["organization", "name"]


class Intervention(models.Model):
    professional = models.ForeignKey(
        Professional, on_delete=models.CASCADE, related_name="interventions"
    )
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name="interventions")
    terms = models.TextField(blank=True)
    status = models.CharField(max_length=32, default="proposed")
    fee_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    created_at = models.DateTimeField(auto_now_add=True)
