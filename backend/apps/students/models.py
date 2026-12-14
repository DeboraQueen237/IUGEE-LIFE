from django.conf import settings
from django.db import models


class StudentProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="student_profile"
    )
    student_code = models.CharField(max_length=32, unique=True)
    programme = models.CharField(max_length=120, default="Licence Informatique & IA")
    niveau = models.CharField(max_length=40, default="L2")
    contact_opt_in = models.BooleanField(default=True)
    skills = models.JSONField(default=list, blank=True)
    interests = models.JSONField(default=list, blank=True)
    badges = models.JSONField(default=list, blank=True)
    portfolio_projects = models.JSONField(default=list, blank=True)
    bio = models.TextField(blank=True)

    def __str__(self):
        return f"{self.student_code} - {self.user.full_name}"
