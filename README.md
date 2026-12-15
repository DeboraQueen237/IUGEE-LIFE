# KEYCE LIFE — Plateforme PWA de Gestion de la Vie Associative

**KEYCE Informatique & IA • KEYCE CAMPUS LIFE**  
*Apprendre. Créer. Oser. Partager. Révéler les talents.*

KEYCE LIFE est la plateforme numérique interne de **KEYCE CAMPUS LIFE**. Elle centralise le cycle de vie des clubs, les adhésions et cotisations vérifiées, les événements et rendez-vous du vendredi, le pointage QR sans données personnelles (zéro PII), la gouvernance budgétaire auditée, le répertoire partenaires et le Sponsor Corner, le média **KEYCE PRESS / KEYCE WHISPERS**, ainsi que les fonctionnalités signatures (**Club Discovery**, **Club Health Score**, **Talent Passport**, **QR Campus Pass**, **KEYCE CLUB EXPO**, **TALENT LAB**, **Impact Wall** et **Opportunity Board**).

---

## Déploiement en ligne & Base de données PostgreSQL

- **Application en ligne (Vercel — accessible Orange & MTN Cameroun)** : [https://keyce-life.vercel.app](https://keyce-life.vercel.app) (Next.js SSR + middleware d'authentification serveur + routes API PostgreSQL + en-têtes HTTP de sécurité `HSTS`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`).
- **Base de données hébergée** : **PostgreSQL 17 (Supabase, région Paris `eu-west-3`)** connectée via pooler transactionnel IPv4 (`Supavisor`) avec rôle dédié à privilèges minimaux (`keyce_app`) et Row Level Security (RLS) activé sur toutes les tables (`kl_users`, `kl_sessions`, `kl_workspace`, `kl_audit_logs`, `kl_email_outbox`).
- **Dépôt GitHub** : `https://github.com/DeboraQueen237/KEYCE-LIFE`
- **Envoi réel d'emails en production** : configurez `RESEND_API_KEY` + `EMAIL_FROM` ou `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` dans les variables d'environnement Vercel ; sans clé configurée, la plateforme génère un reçu transparent dans **Administration > Base & Emails** et permet de copier/envoyer les identifiants initiaux.

## Sécurité, Accès & Environnements

- **Redirection stricte vers `/auth`** : tout visiteur non authentifié est immédiatement redirigé vers la page de connexion `/auth` (aucune auto-connexion administrateur, aucune information interne exposée sur `/auth`). Sessions vérifiées par cookies `HttpOnly` en base PostgreSQL et mots de passe hachés côté serveur avec `scrypt` + sel aléatoire.
- **Base Neutre de Production (PostgreSQL partagée)** : démarre sans donnée fictive pour saisir directement les vrais comptes, clubs, budgets, événements et articles de KEYCE Informatique & IA, synchronisés entre PC et téléphone.
- **Mode Test Développeur (strictement réservé au Super Administrateur)** : uniquement accessible dans **Administration > Base & Emails** pour le rôle `super_admin`, exécuté en sandbox locale (`sessionStorage`) sans jamais affecter la base PostgreSQL publique.

---

## Architecture du projet

Conforme au cahier des charges technique (Section 6 & 7) :

```text
KEYCE-LIFE/
├── frontend/                 # Next.js 15 (App Router) + TypeScript + Tailwind CSS 4 + PWA
│   ├── public/               # manifest.json, sw.js (cache public uniquement), icônes SVG
│   └── src/
│       ├── app/              # 14 routes métier + /api/send-credentials (Dashboard, Auth, Profile, Admin, Clubs, Discovery, Events, Finance, Press, Partners, Expo, Talent Lab, Opportunities, Passport)
│       ├── components/       # Design system 100 % SVG (zéro emoji), AppShell responsive, QR SVG, graphiques
│       ├── context/          # Moteur métier persistant + RBAC 7 rôles + garde-fou hors-ligne
│       ├── lib/              # Règles métier vérifiées, données pilotes KEYCE, tests Vitest
│       ├── services/         # Adaptateur API Django REST (dual-mode autonome / connecté)
│       └── types/            # Modèles TypeScript stricts
├── backend/                  # Python + Django 5 + Django REST Framework + OpenAPI (drf-spectacular)
│   ├── config/               # Paramètres PostgreSQL / SQLite, JWT, CORS, Swagger/Redoc
│   └── apps/                 # 11 applications métier : accounts, students, clubs, memberships, events, attendance, finance, professionals, communications, press, audit
├── docs/                     # Architecture technique & Guide d'utilisation et de tests
├── infra/                    # Dockerfiles (backend & frontend) & docker-compose.yml (PostgreSQL 16)
└── .github/workflows/        # CI (tests Django + Next.js) — déploiement continu connecté à Vercel
```

---

## Principes de conception et sécurité

1. **Identité visuelle professionnelle sans emoji (100 % SVG) & Bilingue FR/EN** : palette officielle `#172554` (structure), `#6D28D9` (identité), `#0891B2` (action), `#D97706` (accents), mode clair/sombre contrasté WCAG, sélecteur de langue FR/EN intégral et typographie `Plus Jakarta Sans` + `Inter` + `JetBrains Mono`.
2. **RBAC strict sur 7 rôles** : Super Administrateur, BDE / Président, Coordinatrice, Président de club, Trésorier de club, Étudiant, Professionnel / Mentor.
3. **Ségrégation des tâches financière** : un initiateur ne peut jamais approuver sa propre dépense ; montants stockés en `DecimalField` (jamais en flottant) ; aucune suppression silencieuse (contre-passation par écriture corrective motivée).
4. **Présences QR sans PII** : chaque QR code encode un jeton aléatoire opaque à durée limitée (15 minutes), sans nom, matricule, email ni téléphone. Anti-doublon et correction motivée auditée.
5. **Modération préalable KEYCE WHISPERS** : tout message anonyme passe obligatoirement par la file de modération avant publication, avec procédure de retrait documentée.
6. **PWA sécurisée** : le Service Worker met en cache uniquement les actifs publics non sensibles et verrouille toute écriture financière lorsque le navigateur est hors ligne.

---

## Démarrage rapide en local

### 1. Frontend PWA (Next.js)

```bash
cd frontend
npm install
npm run dev
```

Application disponible sur `http://localhost:3000`.

### 2. Backend API (Django REST Framework)

```bash
cd backend
python -m venv .venv
# Windows PowerShell :
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_keyce_life
python manage.py runserver 8080
```

Documentation interactive OpenAPI / Swagger : `http://127.0.0.1:8080/api/docs/`.

### 3. Stack complète avec PostgreSQL (Docker)

```bash
docker compose -f infra/docker-compose.yml up --build
```

---

## Tests automatisés

```bash
# Backend Django (RBAC, cycle club, capacité/liste d'attente, QR sans PII, ségrégation finance, modération Whispers)
cd backend
python manage.py test -v 2

# Frontend TypeScript & règles métier (Vitest)
cd frontend
npm run typecheck
npm test
npm run build
```

Consultez [docs/GUIDE_UTILISATION_ET_TESTS.md](docs/GUIDE_UTILISATION_ET_TESTS.md) pour le guide pas-à-pas complet de recette manuelle.
