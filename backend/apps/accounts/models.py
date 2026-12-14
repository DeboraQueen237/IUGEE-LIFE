from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models
from django.utils import timezone


class UserRole(models.TextChoices):
    SUPER_ADMIN = "super_admin", "Super administrateur"
    BDE_PRESIDENT = "bde_president", "BDE / Président"
    COORDINATOR = "coordinator", "Coordinatrice"
    CLUB_PRESIDENT = "club_president", "Président de club"
    CLUB_TREASURER = "club_treasurer", "Trésorier de club"
    STUDENT = "student", "Étudiant"
    PROFESSIONAL = "professional", "Professionnel / mentor"


class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("L'adresse email est obligatoire.")
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        if password:
            user.set_password(password)
        else:
            user.set_unusable_password()
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault("role", UserRole.SUPER_ADMIN)
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("email_verified", True)
        extra_fields.setdefault("must_change_password", False)
        return self.create_user(email, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    email = models.EmailField(unique=True, db_index=True)
    first_name = models.CharField(max_length=80)
    last_name = models.CharField(max_length=80)
    role = models.CharField(
        max_length=32, choices=UserRole.choices, default=UserRole.STUDENT, db_index=True
    )
    programme = models.CharField(max_length=140, blank=True)
    niveau = models.CharField(max_length=40, blank=True)
    student_code = models.CharField(max_length=40, blank=True)
    organization = models.CharField(max_length=140, blank=True)
    bio = models.TextField(blank=True)
    phone = models.CharField(max_length=40, blank=True)
    avatar_url = models.TextField(blank=True)  # URL sécurisée ou image compressée validée
    avatar_is_public = models.BooleanField(default=True)
    preferred_lang = models.CharField(max_length=8, default="fr")
    must_change_password = models.BooleanField(default=False)
    failed_login_attempts = models.PositiveSmallIntegerField(default=0)
    locked_until = models.DateTimeField(null=True, blank=True)
    email_verified = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["first_name", "last_name"]

    class Meta:
        ordering = ["-created_at"]

    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}".strip()

    @property
    def is_locked(self) -> bool:
        return bool(self.locked_until and self.locked_until > timezone.now())

    def __str__(self):
        return f"{self.full_name} ({self.get_role_display()})"
