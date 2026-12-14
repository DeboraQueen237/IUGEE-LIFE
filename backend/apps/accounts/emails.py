import secrets
import string
from django.conf import settings
from django.core.mail import send_mail


def generate_initial_password(length: int = 12) -> str:
    """Génère un mot de passe initial robuste respectant toutes les exigences de complexité."""
    upper = "ABCDEFGHJKLMNPQRSTUVWXYZ"
    lower = "abcdefghijkmnopqrstuvwxyz"
    digits = "23456789"
    symbols = "!@#$%&*"
    required = [
        secrets.choice(upper),
        secrets.choice(lower),
        secrets.choice(digits),
        secrets.choice(symbols),
    ]
    pool = upper + lower + digits + symbols
    rest = [secrets.choice(pool) for _ in range(max(8, length) - len(required))]
    chars = required + rest
    secrets.SystemRandom().shuffle(chars)
    return "".join(chars)


def send_initial_credentials_email(user, raw_password: str, lang: str = "fr", reset: bool = False) -> bool:
    """Envoie les identifiants initiaux (ou réinitialisés) par email via SMTP configuré."""
    login_url = getattr(settings, "FRONTEND_URL", "http://localhost:3000") + "/auth"
    if lang == "en":
        subject = (
            "[KEYCE LIFE] Your password has been reset"
            if reset
            else "[KEYCE LIFE] Welcome — Your initial account credentials"
        )
        body = (
            f"Hello {user.first_name} {user.last_name},\n\n"
            f"{'Your administrator has reset your KEYCE LIFE password.' if reset else 'An administrator has created your KEYCE LIFE account.'}\n\n"
            f"Role: {user.get_role_display()}\n"
            f"Login email: {user.email}\n"
            f"Temporary password: {raw_password}\n"
            f"Sign-in portal: {login_url}\n\n"
            "For your security, please sign in and update your password immediately in My Profile > Security.\n\n"
            "— KEYCE CAMPUS LIFE Administration"
        )
    else:
        subject = (
            "[KEYCE LIFE] Réinitialisation de votre mot de passe"
            if reset
            else "[KEYCE LIFE] Bienvenue — Vos identifiants initiaux de connexion"
        )
        body = (
            f"Bonjour {user.first_name} {user.last_name},\n\n"
            f"{'Un administrateur a réinitialisé votre mot de passe KEYCE LIFE.' if reset else 'Un administrateur vient de créer votre compte sur la plateforme KEYCE LIFE.'}\n\n"
            f"Rôle attribué : {user.get_role_display()}\n"
            f"Identifiant (email) : {user.email}\n"
            f"Mot de passe initial : {raw_password}\n"
            f"Portail de connexion : {login_url}\n\n"
            "Par mesure de sécurité, connectez-vous et modifiez immédiatement ce mot de passe dans Mon Profil > Sécurité.\n\n"
            "— Administration KEYCE CAMPUS LIFE"
        )

    sent = send_mail(
        subject=subject,
        message=body,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=False,
    )
    return bool(sent)
