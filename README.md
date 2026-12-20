# IUGEE LIFE — Plateforme PWA Inter-Écoles de Vie Associative

**Groupe IUGEE Yaoundé • incluant KEYCE Informatique & IA**  
*Clubs • Talents • Rencontres • Projets — Un équilibre : plaisir + apprentissage*

**IUGEE LIFE** est la plateforme numérique unifiée de gestion de la vie associative pour l'ensemble des écoles du groupe **IUGEE** à Yaoundé (dont **KEYCE Informatique & IA**). Elle fusionne l'écosystème historique **KEYCE LIFE** avec la refonte stratégique inter-écoles **IUGEE LIFE** : **4 piliers équilibrés** (*Loisirs & Lien Social*, *Créativité & Talents*, *Académique & Pro*, *Santé & Impact*), **10 rôles RBAC**, gestion des écoles, enquêtes d'intérêt, clubs pilotes avec revues trimestrielles, calendrier inter-écoles avec export `.ics`, pointage QR temporaire sans PII, justificatifs confidentiels, dossiers disciplinaires humains, finances auditées avec inventaire matériel, **IUGEE PRESS & WHISPERS** pré-modéré, **Talent Passport**, **IUGEE CLUB EXPO**, **TALENT LAB & Impact Wall**, **Opportunity Board**, **Partenaires & Sponsor Corner**, **Rapports agrégés** et **Centre de consentements révocables**.

---

## Déploiement en ligne & Infrastructure

- **Application en ligne (Vercel — accessible Orange & MTN Cameroun)** : [https://iugee-life.vercel.app](https://iugee-life.vercel.app) (Next.js 15 SSR + middleware d'authentification serveur + routes API PostgreSQL + en-têtes HTTP de sécurité `HSTS`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`).
- **Base de données hébergée** : **PostgreSQL 17 (Supabase, région `eu-west-3`)** connectée via pooler transactionnel IPv4 (`Supavisor`) avec rôle dédié à privilèges minimaux (`keyce_app`) et Row Level Security (RLS) activé sur les **11 tables** :
  - Tables historiques préservées : `kl_users`, `kl_sessions`, `kl_workspace`, `kl_audit_logs`, `kl_email_outbox`
  - Tables inter-écoles IUGEE LIFE : `il_schools`, `il_justifications`, `il_disciplinary_cases`, `il_whisper_reports`, `il_consents`, `il_qr_sessions`
- **Dépôt GitHub** : `https://github.com/DeboraQueen237/IUGEE-LIFE`
- **Email automatique (SMTP Gmail)** : actif en production via `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` pour l'envoi des identifiants initiaux et réinitialisations de mot de passe (avec journal des reçus dans **Administration > Base & Emails**).

---

## Sécurité, Base Neutre & Mode Test Développeur

- **Redirection stricte vers `/auth`** : tout visiteur non authentifié est immédiatement redirigé (`HTTP 307`) vers `/auth`. Aucune auto-connexion administrateur ni fuite d'information interne sur la page publique. Sessions gérées par cookies `HttpOnly` (`il_session`, rétrocompatible `kl_session`) stockés côté PostgreSQL et mots de passe hachés avec `scrypt` + sel aléatoire.
- **Base Neutre de Production (PostgreSQL partagée)** : zéro donnée fictive injectée. La base en ligne ne contient que les vrais comptes, vraies écoles, vrais clubs, vraies activités et écritures comptables saisis par l'équipe (synchronisés en temps réel entre PC et téléphone). Les budgets indicatifs stratégiques (3 850 000 FCFA démarrage / 2 070 000 FCFA trimestriel) sont affichés exclusivement dans l'onglet **Budget indicatif** hors comptabilité réelle.
- **Mode Test Développeur (strictement réservé au `super_admin`)** : accessible uniquement depuis **Administration > Base & Emails** pour le rôle `super_admin`. Exécuté en sandbox locale (`sessionStorage`) avec le catalogue complet prévisionnel de 20 clubs, 10 rôles et 4 écoles d'exemple — **zéro impact sur PostgreSQL**.

---

## Architecture du projet

```text
IUGEE-LIFE/
├── frontend/                 # Next.js 15 (App Router) + TypeScript + Tailwind CSS 4 + PWA
│   ├── public/               # manifest.json, sw.js (iugee-life-public-v3), icônes SVG
│   └── src/
│       ├── app/              # 15 routes métier + 17 routes API PostgreSQL/SMTP
│       │   ├── auth, page (dashboard), profile, admin, schools (dans /admin)
│       │   ├── clubs, discovery, events, finance, reports
│       │   ├── press, partners, expo, talent-lab, opportunities, passport
│       │   └── api/          # health, auth/*, profile/*, users/*, schools, workspace,
│       │                     # justifications, disciplinary, whisper-reports, consents,
│       │                     # attendance/session, send-credentials
│       ├── components/       # Design system 100 % SVG (zéro emoji), AppShell responsive, graphiques SVG
│       ├── context/          # IugeeLifeProvider (dual-mode PostgreSQL / Sandbox super_admin)
│       ├── i18n/             # Bilingue FR/EN intégral (dictionnaire modulaire + surcharge iugee.ts)
│       ├── lib/              # Règles RBAC 10 rôles, 4 piliers, export .ics, QR opaque, tests Vitest
│       ├── server/           # db.ts (PostgreSQL Supavisor), auth.ts (scrypt + cookies), mailer.ts (SMTP)
│       └── types/            # Modèles TypeScript stricts
├── backend/                  # API complémentaire Python + Django 5 + DRF + OpenAPI (drf-spectacular)
├── docs/                     # Architecture technique & Guide d'utilisation et de tests
├── infra/                    # Dockerfiles & docker-compose.yml (PostgreSQL 16)
└── .github/workflows/        # CI (tests Django + Next.js) — déploiement continu Vercel
```

---

## Les 4 piliers équilibrés & Les 10 rôles RBAC

### 4 Piliers
1. **Loisirs & Lien Social** (`#0284C7`) — jeux, pop culture, musique, danse, sport, sorties.
2. **Créativité & Talents** (`#7C3AED`) — art, mode, théâtre, TALENT LAB, langues, lecture/slam.
3. **Académique & Pro** (`#0D9488`) — innovation/IA/KEYCE, cybersécurité, data, startup, carrière.
4. **Santé & Impact** (`#059669`) — leadership féminin, santé/humanitaire, environnement & citoyenneté.

### 10 Rôles RBAC
`super_admin`, `institution_admin`, `bde_president`, `coordinator`, `treasurer`, `press_editor`, `whisper_moderator`, `club_president`, `student`, `professional`.

---

## Démarrage rapide en local

### 1. Frontend PWA + API PostgreSQL (Next.js)

```bash
cd frontend
npm install
# Créez frontend/.env.local avec DATABASE_URL, SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM
npm run dev
```

Application disponible sur `http://localhost:3000`.

### 2. Vérifications qualité (typecheck, tests unitaires, build)

```bash
cd frontend
npm run typecheck
npm test
npm run build
```

### 3. Backend complémentaire (Django REST Framework)

```bash
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py test -v 2
python manage.py runserver 8080
```

Documentation Swagger locale : `http://127.0.0.1:8080/api/docs/`.

### 4. Stack Docker (optionnel)

```bash
docker compose -f infra/docker-compose.yml up --build
```

---

## Documentation complète

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Architecture, base de données PostgreSQL/Supabase, sécurité & matrice RBAC 10 rôles.
- [docs/GUIDE_UTILISATION_ET_TESTS.md](docs/GUIDE_UTILISATION_ET_TESTS.md) — Guide de démarrage, méthodologie de lancement en 5 étapes et protocole de tests manuels complet.
