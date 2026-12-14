from django.conf import settings
from django.db import models


class Announcement(models.Model):
    title = models.CharField(max_length=180)
    body = models.TextField()
    target_role = models.CharField(max_length=32, default="all")
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="announcements"
    )
    is_published = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class Opportunity(models.Model):
    class OpportunityType(models.TextChoices):
        INTERNSHIP = "internship", "Stage"
        SCHOLARSHIP = "scholarship", "Bourse"
        COMPETITION = "competition", "Concours / Hackathon"
        CALL_FOR_PROJECTS = "call", "Appel à projets"

    title = models.CharField(max_length=180)
    organization = models.CharField(max_length=140)
    category = models.CharField(max_length=24, choices=OpportunityType.choices)
    deadline = models.DateField(null=True, blank=True)
    summary = models.TextField()
    apply_url = models.URLField(blank=True)
    verified = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
