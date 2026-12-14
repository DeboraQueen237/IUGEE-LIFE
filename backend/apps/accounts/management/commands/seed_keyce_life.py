from decimal import Decimal
from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.accounts.models import User, UserRole
from apps.clubs.models import Club, ClubCategory, ClubStatus
from apps.finance.models import Budget
from apps.professionals.models import PartnerStatus, Professional


class Command(BaseCommand):
    help = "Initialise les données pilotes KEYCE CAMPUS LIFE (7 rôles, 10 clubs pilotes, budgets, partenaires)."

    def handle(self, *args, **options):
        users_spec = [
            ("coordinatrice@keyce.cm", "Débora", "Mballa", UserRole.COORDINATOR),
            ("president.bde@keyce.cm", "Emmanuel", "Fokam", UserRole.BDE_PRESIDENT),
            ("amina.njoya@keyce.cm", "Amina", "Njoya", UserRole.STUDENT),
            ("brice.kamga@keyce.cm", "Brice", "Kamga", UserRole.CLUB_PRESIDENT),
            ("cedric.tchoua@keyce.cm", "Cédric", "Tchoua", UserRole.CLUB_TREASURER),
            ("nadine.ekani@partner.cm", "Nadine", "Ekani", UserRole.PROFESSIONAL),
            ("admin.it@keyce.cm", "Samuel", "Bikoi", UserRole.SUPER_ADMIN),
        ]
        created_users = {}
        for email, fn, ln, role in users_spec:
            user, _ = User.objects.get_or_create(
                email=email,
                defaults={
                    "first_name": fn,
                    "last_name": ln,
                    "role": role,
                    "email_verified": True,
                    "is_staff": role == UserRole.SUPER_ADMIN,
                    "is_superuser": role == UserRole.SUPER_ADMIN,
                },
            )
            user.set_password("KeyceLife2026!")
            user.save()
            created_users[role] = user

        pilot_clubs = [
            ("AI LAB", ClubCategory.TECH, "5000.00", "350000.00"),
            ("WOMEN IN TECH - KEYCE", ClubCategory.WELLNESS, "2000.00", "300000.00"),
            ("TALENT LAB", ClubCategory.CULTURE, "2000.00", "400000.00"),
            ("CYBERGUARD", ClubCategory.TECH, "4000.00", "220000.00"),
            ("DEV FACTORY", ClubCategory.TECH, "3500.00", "240000.00"),
            ("KEYCE PRESS", ClubCategory.CULTURE, "2000.00", "280000.00"),
            ("STARTUP FACTORY", ClubCategory.BUSINESS, "3000.00", "260000.00"),
            ("CAREER BOOST", ClubCategory.BUSINESS, "0.00", "180000.00"),
            ("CREATIVE STUDIO", ClubCategory.CULTURE, "3000.00", "200000.00"),
            ("IMPACT 237", ClubCategory.WELLNESS, "0.00", "190000.00"),
        ]
        for name, cat, fee, budget_amt in pilot_clubs:
            club, _ = Club.objects.get_or_create(
                name=name,
                defaults={
                    "mission": f"Club pilote officiel KEYCE CAMPUS LIFE — {name}.",
                    "description": f"Espace d'apprentissage, de projets et de réalisations du club {name}.",
                    "category": cat,
                    "status": ClubStatus.ACTIVE,
                    "is_pilot": True,
                    "annual_fee_fcfa": Decimal(fee),
                    "estimated_budget_fcfa": Decimal(budget_amt),
                    "founded_at": timezone.localdate(),
                    "created_by": created_users[UserRole.COORDINATOR],
                },
            )
            Budget.objects.get_or_create(
                club=club,
                period="2026-2027-S1",
                defaults={"approved_amount": Decimal(budget_amt)},
            )

        partners = [
            ("Women in AI Cameroon", "IA & Mentorat Féminin", "womeninaicameroon@gmail.com", PartnerStatus.IN_DISCUSSION),
            ("OWSD Cameroon", "Réseau Scientifique & STEM", "", PartnerStatus.CONTACTED),
            ("Kaizen Me", "Leadership & Sponsoring Jeunesse", "parlons@kaizenme.cm", PartnerStatus.IN_DISCUSSION),
            ("Techies Hangout", "Communauté Tech & Média", "hangouttechies@gmail.com", PartnerStatus.CONTACTED),
            ("IndabaX Cameroon", "Écosystème IA Scientifique", "contact@indabaxcameroon.org", PartnerStatus.TO_QUALIFY),
        ]
        for org, exp, email, pstat in partners:
            Professional.objects.get_or_create(
                organization=org,
                defaults={"name": org, "expertise": exp, "contact_email": email, "partnership_status": pstat},
            )

        self.stdout.write(self.style.SUCCESS("Seeding KEYCE LIFE terminé avec succès (7 rôles, 10 clubs pilotes, budgets, partenaires)."))
