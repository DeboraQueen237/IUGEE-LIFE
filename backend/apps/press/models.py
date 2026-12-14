from django.conf import settings
from django.db import models


class PressCategory(models.TextChoices):
    DAILY = "keyce_daily", "KEYCE DAILY"
    TALKS = "keyce_talks", "KEYCE TALKS"
    PODCAST = "keyce_podcast", "KEYCE PODCAST"
    MAGAZINE = "keyce_magazine", "KEYCE MAGAZINE"
    WHISPERS = "keyce_whispers", "KEYCE WHISPERS"
    TV = "keyce_tv", "KEYCE TV"


class ModerationStatus(models.TextChoices):
    PENDING = "pending_moderation", "En attente de modération"
    PUBLISHED = "published", "Publié"
    REJECTED = "rejected", "Refusé"
    RETRACTED = "retracted", "Retiré (procédure de retrait)"


class Article(models.Model):
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="articles"
    )
    is_anonymous = models.BooleanField(default=False)
    pseudonym = models.CharField(max_length=80, blank=True)
    title = models.CharField(max_length=200)
    body = models.TextField()
    category = models.CharField(max_length=32, choices=PressCategory.choices, db_index=True)
    moderation_status = models.CharField(
        max_length=32,
        choices=ModerationStatus.choices,
        default=ModerationStatus.PENDING,
        db_index=True,
    )
    moderation_note = models.TextField(blank=True)
    moderated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="moderated_articles",
    )
    published_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
