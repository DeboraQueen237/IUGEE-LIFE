from django.conf import settings
from django.db import models
from apps.clubs.models import Club


class EventStatus(models.TextChoices):
    DRAFT = "draft", "Brouillon"
    PUBLISHED = "published", "Publié"
    CANCELLED = "cancelled", "Annulé"
    COMPLETED = "completed", "Terminé"


class Event(models.Model):
    club = models.ForeignKey(
        Club, null=True, blank=True, on_delete=models.CASCADE, related_name="events"
    )
    is_bde_event = models.BooleanField(default=False)
    title = models.CharField(max_length=180)
    description = models.TextField()
    starts_at = models.DateTimeField(db_index=True)
    ends_at = models.DateTimeField()
    venue = models.CharField(max_length=160)
    capacity = models.PositiveIntegerField(default=40)
    status = models.CharField(
        max_length=24, choices=EventStatus.choices, default=EventStatus.PUBLISHED
    )
    organizer = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="organized_events"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["starts_at"]

    def __str__(self):
        return self.title


class RegistrationStatus(models.TextChoices):
    CONFIRMED = "confirmed", "Confirmée"
    WAITLISTED = "waitlisted", "Liste d'attente"
    CANCELLED = "cancelled", "Annulée"


class EventRegistration(models.Model):
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name="registrations")
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="event_registrations"
    )
    status = models.CharField(
        max_length=24, choices=RegistrationStatus.choices, default=RegistrationStatus.CONFIRMED
    )
    registered_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [("event", "student")]
        ordering = ["registered_at"]
