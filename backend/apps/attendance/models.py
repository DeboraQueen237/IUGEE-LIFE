import secrets
from datetime import timedelta
from django.conf import settings
from django.db import models
from django.utils import timezone
from apps.events.models import Event


def generate_opaque_token():
    """Jeton aléatoire opaque sans aucune donnée personnelle (ni nom, ni matricule, ni email)."""
    return f"KL-ATT-{secrets.token_hex(12).upper()}"


def default_qr_expiry():
    return timezone.now() + timedelta(minutes=15)


class EventQRToken(models.Model):
    token = models.CharField(max_length=64, unique=True, default=generate_opaque_token, db_index=True)
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name="qr_tokens")
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="qr_tokens"
    )
    expires_at = models.DateTimeField(default=default_qr_expiry)
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def is_expired(self) -> bool:
        return timezone.now() > self.expires_at


class Attendance(models.Model):
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name="attendances")
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="attendances"
    )
    scanned_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="scanned_attendances"
    )
    scanned_at = models.DateTimeField(auto_now_add=True)
    correction_reason = models.TextField(blank=True)

    class Meta:
        unique_together = [("event", "student")]
        ordering = ["-scanned_at"]
