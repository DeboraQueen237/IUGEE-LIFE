from datetime import timedelta
from decimal import Decimal

from django.core import mail
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import User, UserRole
from apps.attendance.models import Attendance, EventQRToken
from apps.audit.models import AuditLog
from apps.clubs.models import Club, ClubRole, ClubStatus
from apps.events.models import Event
from apps.finance.models import Budget, ExpenseRequest, FinancialTransaction
from apps.press.models import Article, ModerationStatus, PressCategory


class KeyceLifeAcceptanceTests(TestCase):
    """Vérifie tous les critères d'acceptation de la section 12 du cahier des charges."""

    def setUp(self):
        self.client = APIClient()
        self.student = User.objects.create_user(
            email="etudiant@keyce.cm", password="Password123!", first_name="Amina", last_name="Njoya", role=UserRole.STUDENT
        )
        self.president = User.objects.create_user(
            email="president@keyce.cm", password="Password123!", first_name="Brice", last_name="Kamga", role=UserRole.CLUB_PRESIDENT
        )
        self.treasurer = User.objects.create_user(
            email="tresorier@keyce.cm", password="Password123!", first_name="Cédric", last_name="Tchoua", role=UserRole.CLUB_TREASURER
        )
        self.coordinator = User.objects.create_user(
            email="coordinatrice@keyce.cm", password="Password123!", first_name="Débora", last_name="Mballa", role=UserRole.COORDINATOR
        )
        self.bde = User.objects.create_user(
            email="bde@keyce.cm", password="Password123!", first_name="Emmanuel", last_name="Fokam", role=UserRole.BDE_PRESIDENT
        )

    def test_club_lifecycle_requires_authorized_approval_and_logs_history(self):
        self.client.force_authenticate(user=self.student)
        res = self.client.post(
            "/api/clubs/",
            {
                "name": "AI LAB",
                "mission": "Intelligence artificielle appliquée",
                "description": "Ateliers Python, ML et vision par ordinateur.",
                "category": "tech",
                "annual_fee_fcfa": "5000.00",
            },
            format="json",
        )
        self.assertEqual(res.status_code, 201)
        club_id = res.data["id"]
        self.assertEqual(res.data["status"], ClubStatus.SUBMITTED)

        # Un étudiant ne peut pas approuver un club
        forbidden = self.client.post(f"/api/clubs/{club_id}/approve/", {"decision": "approve"}, format="json")
        self.assertEqual(forbidden.status_code, 403)

        # La coordinatrice recommande
        self.client.force_authenticate(user=self.coordinator)
        rev = self.client.post(
            f"/api/clubs/{club_id}/review/",
            {"decision": "recommend", "comment": "Dossier complet et programme solide"},
            format="json",
        )
        self.assertEqual(rev.status_code, 200)
        self.assertEqual(rev.data["status"], ClubStatus.COORDINATOR_REVIEWED)

        # Le BDE approuve
        self.client.force_authenticate(user=self.bde)
        app = self.client.post(
            f"/api/clubs/{club_id}/approve/",
            {"decision": "approve", "comment": "Validé pour la cohorte pilote"},
            format="json",
        )
        self.assertEqual(app.status_code, 200)
        self.assertEqual(app.data["status"], ClubStatus.ACTIVE)
        self.assertEqual(len(app.data["decision_history"]), 3)
        self.assertTrue(AuditLog.objects.filter(action="CLUB_APPROVED", entity_id=str(club_id)).exists())

    def test_event_capacity_waitlist_and_duplicate_block(self):
        club = Club.objects.create(
            name="CYBERGUARD", mission="Sécurité", description="CTF", category="tech", status=ClubStatus.ACTIVE, created_by=self.president
        )
        event = Event.objects.create(
            club=club,
            title="Atelier CTF Défensif",
            description="Initiation défense réseau",
            starts_at=timezone.now() + timedelta(days=2),
            ends_at=timezone.now() + timedelta(days=2, hours=2),
            venue="Salle Lab 204",
            capacity=1,
            organizer=self.president,
        )
        self.client.force_authenticate(user=self.student)
        first = self.client.post(f"/api/events/{event.id}/register/")
        self.assertEqual(first.status_code, 201)
        self.assertEqual(first.data["status"], "confirmed")

        # Doublon bloqué
        dup = self.client.post(f"/api/events/{event.id}/register/")
        self.assertEqual(dup.status_code, 409)

        # Deuxième utilisateur bascule en liste d'attente car capacité = 1
        self.client.force_authenticate(user=self.treasurer)
        wait = self.client.post(f"/api/events/{event.id}/register/")
        self.assertEqual(wait.status_code, 201)
        self.assertEqual(wait.data["status"], "waitlisted")

    def test_qr_contains_no_pii_expires_and_blocks_duplicate_scan(self):
        club = Club.objects.create(
            name="DEV FACTORY", mission="Dev", description="Web/Mobile", category="tech", status=ClubStatus.ACTIVE, created_by=self.president
        )
        event = Event.objects.create(
            club=club,
            title="Sprint Next.js",
            description="Code review",
            starts_at=timezone.now(),
            ends_at=timezone.now() + timedelta(hours=2),
            venue="Amphi B",
            capacity=50,
            organizer=self.president,
        )
        self.client.force_authenticate(user=self.student)
        qr_res = self.client.post(f"/api/events/{event.id}/attendance/qr/")
        self.assertEqual(qr_res.status_code, 201)
        token = qr_res.data["token"]
        # Vérifie l'absence totale de PII dans le jeton
        self.assertNotIn("Amina", token)
        self.assertNotIn("etudiant", token)
        self.assertFalse(qr_res.data["contains_pii"])

        # Un étudiant non habilité ne peut pas scanner
        scan_denied = self.client.post(f"/api/events/{event.id}/attendance/scan/", {"token": token}, format="json")
        self.assertEqual(scan_denied.status_code, 403)

        # Le président scanne une fois : OK
        self.client.force_authenticate(user=self.president)
        scan_ok = self.client.post(f"/api/events/{event.id}/attendance/scan/", {"token": token}, format="json")
        self.assertEqual(scan_ok.status_code, 201)

        # Deuxième scan sans motif de correction : bloqué (409)
        scan_dup = self.client.post(f"/api/events/{event.id}/attendance/scan/", {"token": token}, format="json")
        self.assertEqual(scan_dup.status_code, 409)

        # Jeton expiré : rejeté
        expired_qr = EventQRToken.objects.create(
            event=event, student=self.treasurer, expires_at=timezone.now() - timedelta(minutes=1)
        )
        scan_exp = self.client.post(
            f"/api/events/{event.id}/attendance/scan/", {"token": expired_qr.token}, format="json"
        )
        self.assertEqual(scan_exp.status_code, 400)
        self.assertEqual(Attendance.objects.filter(event=event).count(), 1)

    def test_finance_segregation_of_duties_and_immutable_transactions(self):
        club = Club.objects.create(
            name="WOMEN IN TECH - KEYCE", mission="Inclusion", description="Mentorat", category="tech", status=ClubStatus.ACTIVE, created_by=self.president
        )
        ClubRole.objects.create(user=self.treasurer, club=club, role=ClubRole.RoleType.TREASURER, start_date=timezone.localdate())
        budget = Budget.objects.create(club=club, approved_amount=Decimal("250000.00"))

        # Le BDE crée une dépense et essaie de s'auto-approuver -> BLOQUÉ (403)
        self.client.force_authenticate(user=self.bde)
        self_exp = self.client.post(
            "/api/expenses/",
            {
                "club": club.id,
                "budget": budget.id,
                "budget_line": "Matériel atelier",
                "activity_name": "Atelier IA",
                "purpose": "Achat badges",
                "amount": "25000.00",
            },
            format="json",
        )
        self.assertEqual(self_exp.status_code, 201)
        self_approve = self.client.post(
            f"/api/expenses/{self_exp.data['id']}/approve/", {"decision": "approve"}, format="json"
        )
        self.assertEqual(self_approve.status_code, 403)

        # Le trésorier crée une dépense, la coordinatrice recommande, le BDE approuve et paie
        self.client.force_authenticate(user=self.treasurer)
        exp = self.client.post(
            "/api/expenses/",
            {
                "club": club.id,
                "budget": budget.id,
                "budget_line": "Intervention",
                "activity_name": "Women in Tech Stories",
                "purpose": "Logistique salle et rafraîchissements",
                "amount": "45000.00",
            },
            format="json",
        )
        exp_id = exp.data["id"]

        self.client.force_authenticate(user=self.coordinator)
        self.assertEqual(
            self.client.post(f"/api/expenses/{exp_id}/review/", {"comment": "Conforme"}, format="json").status_code,
            200,
        )
        self.client.force_authenticate(user=self.bde)
        self.assertEqual(
            self.client.post(f"/api/expenses/{exp_id}/approve/", {"decision": "approve", "comment": "Validé"}, format="json").status_code,
            200,
        )
        pay = self.client.post(
            f"/api/expenses/{exp_id}/pay/", {"receipt_reference": "FACT-2026-009"}, format="json"
        )
        self.assertEqual(pay.status_code, 200)
        tx = FinancialTransaction.objects.get(pk=pay.data["transaction"]["id"])

        # Suppression directe interdite
        with self.assertRaises(PermissionError):
            tx.delete()

        # Contre-passation corrective autorisée avec motif
        corr = self.client.post(
            f"/api/transactions/{tx.id}/correct/", {"reason": "Erreur d'imputation de ligne"}, format="json"
        )
        self.assertEqual(corr.status_code, 201)
        self.assertEqual(Decimal(corr.data["amount"]), Decimal("-45000.00"))

    def test_whispers_requires_pre_moderation(self):
        self.client.force_authenticate(user=self.student)
        res = self.client.post(
            "/api/press/articles/",
            {
                "title": "Idée pour les vendredis",
                "body": "Et si on organisait un tournoi d'échecs inter-promotions ?",
                "category": PressCategory.WHISPERS,
                "is_anonymous": True,
                "pseudonym": "PionNoir",
            },
            format="json",
        )
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.data["moderation_status"], ModerationStatus.PENDING)

        # Invisible publiquement avant modération
        public_list = self.client.get("/api/press/articles/?category=keyce_whispers")
        self.assertEqual(public_list.data["count"], 0)

        # Modéré et publié par la coordinatrice
        self.client.force_authenticate(user=self.coordinator)
        mod = self.client.post(
            f"/api/press/articles/{res.data['id']}/moderate/",
            {"decision": "publish", "note": "Conforme à la charte éditoriale"},
            format="json",
        )
        self.assertEqual(mod.status_code, 200)
        self.assertEqual(mod.data["moderation_status"], ModerationStatus.PUBLISHED)
        self.assertEqual(Article.objects.filter(moderation_status=ModerationStatus.PUBLISHED).count(), 1)

    def test_admin_user_lifecycle_sends_initial_credentials_and_profile_avatar_and_password_change(self):
        admin = User.objects.create_superuser(
            email="superadmin@keyce.cm", password="AdminStrong!2026", first_name="Samuel", last_name="Bikoi"
        )
        # Un étudiant ne peut pas créer d'utilisateur via l'endpoint admin
        self.client.force_authenticate(user=self.student)
        denied = self.client.post(
            "/api/auth/users/",
            {"email": "new@keyce.cm", "first_name": "Lea", "last_name": "Ndi", "role": UserRole.COORDINATOR},
            format="json",
        )
        self.assertEqual(denied.status_code, 403)

        # Le super admin crée un utilisateur -> email envoyé automatiquement avec mot de passe initial
        self.client.force_authenticate(user=admin)
        mail.outbox.clear()
        created = self.client.post(
            "/api/auth/users/",
            {
                "email": "lea.ndi@keyce.cm",
                "first_name": "Léa",
                "last_name": "Ndi",
                "role": UserRole.CLUB_PRESIDENT,
                "programme": "Master IA",
                "niveau": "M1",
                "send_email": True,
                "lang": "fr",
            },
            format="json",
        )
        self.assertEqual(created.status_code, 201)
        self.assertTrue(created.data["email_sent"])
        self.assertTrue(created.data["must_change_password"])
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn("lea.ndi@keyce.cm", mail.outbox[0].to)
        self.assertIn("Mot de passe initial", mail.outbox[0].body)

        # Extraire le mot de passe initial depuis l'email et tester la connexion + changement de mot de passe + photo publique
        body_lines = [l for l in mail.outbox[0].body.splitlines() if "Mot de passe initial" in l]
        initial_pwd = body_lines[0].split(":", 1)[1].strip()

        self.client.force_authenticate(user=None)
        login_res = self.client.post("/api/auth/login/", {"email": "lea.ndi@keyce.cm", "password": initial_pwd}, format="json")
        self.assertEqual(login_res.status_code, 200)
        self.assertTrue(login_res.data["user"]["must_change_password"])

        new_user = User.objects.get(email="lea.ndi@keyce.cm")
        self.client.force_authenticate(user=new_user)
        # Mise à jour photo publique de profil
        prof_res = self.client.patch(
            "/api/auth/me/",
            {"avatar_url": "data:image/webp;base64,UklGRh4AAABXRUJQ", "avatar_is_public": True, "bio": "Présidente AI"},
            format="json",
        )
        self.assertEqual(prof_res.status_code, 200)
        self.assertEqual(prof_res.data["public_avatar"], "data:image/webp;base64,UklGRh4AAABXRUJQ")

        # Changement de mot de passe
        ch_res = self.client.post(
            "/api/auth/change-password/",
            {"current_password": initial_pwd, "new_password": "NewSecurePassword!2026"},
            format="json",
        )
        self.assertEqual(ch_res.status_code, 200)
        new_user.refresh_from_db()
        self.assertFalse(new_user.must_change_password)

        # Protection anti force brute (5 échecs -> 429)
        self.client.force_authenticate(user=None)
        for _ in range(5):
            self.client.post("/api/auth/login/", {"email": "lea.ndi@keyce.cm", "password": "WrongPassword!"}, format="json")
        locked = self.client.post("/api/auth/login/", {"email": "lea.ndi@keyce.cm", "password": "NewSecurePassword!2026"}, format="json")
        self.assertEqual(locked.status_code, 429)
