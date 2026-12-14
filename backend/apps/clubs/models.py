from decimal import Decimal
from django.conf import settings
from django.db import models
from django.utils.text import slugify


class ClubCategory(models.TextChoices):
    TECH = "tech", "Tech & Innovation"
    BUSINESS = "business", "Business & Career"
    CULTURE = "culture", "Culture & Media"
    WELLNESS = "wellness", "Wellness & Community"


class ClubStatus(models.TextChoices):
    SUBMITTED = "submitted", "Soumis"
    CHANGES_REQUESTED = "changes_requested", "Corrections demandées"
    COORDINATOR_REVIEWED = "coordinator_reviewed", "Recommandé par la coordinatrice"
    ACTIVE = "active", "Actif"
    REJECTED = "rejected", "Refusé"
    SUSPENDED = "suspended", "Suspendu"
    ARCHIVED = "archived", "Archivé"


class Club(models.Model):
    name = models.CharField(max_length=120, unique=True)
    slug = models.SlugField(max_length=140, unique=True, blank=True)
    mission = models.TextField()
    description = models.TextField()
    category = models.CharField(max_length=32, choices=ClubCategory.choices, db_index=True)
    status = models.CharField(
        max_length=32, choices=ClubStatus.choices, default=ClubStatus.SUBMITTED, db_index=True
    )
    charter_summary = models.TextField(blank=True)
    program_8_12_weeks = models.TextField(blank=True)
    expected_mentor = models.CharField(max_length=160, blank=True)
    annual_fee_fcfa = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("0.00"))
    estimated_budget_fcfa = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    is_pilot = models.BooleanField(default=False)
    founded_at = models.DateField(null=True, blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="created_clubs"
    )
    decision_history = models.JSONField(default=list, blank=True)
    health_activities_score = models.PositiveSmallIntegerField(default=80)
    health_attendance_score = models.PositiveSmallIntegerField(default=75)
    health_deliverables_score = models.PositiveSmallIntegerField(default=80)
    health_finance_score = models.PositiveSmallIntegerField(default=90)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    @property
    def health_score(self) -> int:
        # Score transparent pondéré (jamais basé sur la popularité seule)
        return round(
            self.health_activities_score * 0.30
            + self.health_attendance_score * 0.25
            + self.health_deliverables_score * 0.25
            + self.health_finance_score * 0.20
        )

    def __str__(self):
        return f"{self.name} ({self.get_status_display()})"


class ClubRole(models.Model):
    class RoleType(models.TextChoices):
        PRESIDENT = "president", "Président(e)"
        VICE_PRESIDENT = "vice_president", "Vice-Président(e)"
        TREASURER = "treasurer", "Trésorier(ère)"
        SECRETARY = "secretary", "Secrétaire Général(e)"
        LEAD = "lead", "Responsable Pôle"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="club_roles")
    club = models.ForeignKey(Club, on_delete=models.CASCADE, related_name="officers")
    role = models.CharField(max_length=32, choices=RoleType.choices)
    start_date = models.DateField()
    end_date = models.DateField(null=True, blank=True)

    class Meta:
        unique_together = [("user", "club", "role")]
