from django.conf import settings
from django.db import models


class AuditLog(models.Model):
    """Journal d'audit immuable : validations, rôles, finances, présences et modération."""

    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="audit_logs",
    )
    action = models.CharField(max_length=100, db_index=True)
    entity_type = models.CharField(max_length=80, db_index=True)
    entity_id = models.CharField(max_length=64, db_index=True)
    summary = models.CharField(max_length=255, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    timestamp = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-timestamp"]

    def delete(self, *args, **kwargs):
        raise PermissionError("Les entrées du journal d'audit sont immuables et ne peuvent pas être supprimées.")

    def __str__(self):
        return f"[{self.timestamp:%Y-%m-%d %H:%M}] {self.action} ({self.entity_type}:{self.entity_id})"


def record_audit(actor, action: str, entity_type: str, entity_id, summary: str = "", metadata: dict | None = None):
    return AuditLog.objects.create(
        actor=actor if (actor and getattr(actor, "is_authenticated", False)) else None,
        action=action,
        entity_type=entity_type,
        entity_id=str(entity_id),
        summary=summary[:255],
        metadata=metadata or {},
    )
