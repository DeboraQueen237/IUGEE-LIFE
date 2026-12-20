# IUGEE LIFE — Architecture Technique, Base de Données & Sécurité

## 1. Vue d'ensemble

**IUGEE LIFE** repose sur une architecture Next.js 15 App Router sécurisée, déployée sur Vercel avec base de données **PostgreSQL 17 (Supabase, `eu-west-3`)** et envoi transactionnel **SMTP Gmail**, complétée par un backend Django 5 / DRF conservé pour les intégrations API et la CI.

```text
Navigateur / PWA Mobile-First (Next.js 15 + TypeScript + Tailwind CSS 4)
        |
        | HTTPS + Middleware serveur (/auth redirect HTTP 307) + Cookie HttpOnly (il_session)
        v
Routes API Next.js (/api/*) — Validation RBAC serveur + Audit append-only
        |
        +--> PostgreSQL 17 Supabase (pooler Supavisor IPv4, rôle keyce_app, RLS actif sur 11 tables)
        +--> Gmail SMTP STARTTLS (port 587 — identifiants initiaux & réinitialisations)
        +--> Journal d'audit immuable (kl_audit_logs)
```

---

## 2. Schéma PostgreSQL hébergé (Supabase `eu-west-3`)

Toutes les tables ont **Row Level Security (RLS)** activé, les droits `anon` et `authenticated` sont révoqués, et seul le rôle applicatif `keyce_app` dispose des politiques DML nécessaires (`get_advisors`: 0 alerte sécurité).

### Tables historiques préservées
- `kl_users` — Comptes réels (enrichie de `school_id`, `school_name`, `consent_version`, `last_login_at`).
- `kl_sessions` — Sessions serveur persistées entre PC et téléphone (`HttpOnly`, expiration et révocation).
- `kl_workspace` — État structuré neutre (clubs, adhésions, activités, budgets, dépenses, grand livre, équipements, tâches, annonces, enquêtes, presse, partenaires, sponsors, opportunités, impact wall, stands EXPO).
- `kl_audit_logs` — Journal d'audit append-only de toutes les actions sensibles.
- `kl_email_outbox` — Historique des envois et reçus d'identifiants.

### Nouvelles tables IUGEE LIFE
- `il_schools` — Écoles du groupe IUGEE à Yaoundé (dont KEYCE Informatique & IA).
- `il_justifications` — Justificatifs d'absence confidentiels (notes et pièces privées filtrées côté serveur pour les responsables de club).
- `il_disciplinary_cases` — Dossiers disciplinaires ouverts **manuellement** après vérification humaine (zéro sanction automatique).
- `il_whisper_reports` — Signalements et demandes de retrait **IUGEE WHISPERS**.
- `il_consents` — Consentements révocables horodatés (`privacy`, `image_rights`, `whispers_charter`, `club_charter`).
- `il_qr_sessions` — Sessions de pointage QR temporaires (15 minutes) avec jetons opaques sans PII.

---

## 3. Matrice RBAC (10 rôles)

| Rôle | Code | Périmètre principal | Garde-fous serveur |
|---|---|---|---|
| Administrateur technique | `super_admin` | Écoles, comptes, rôles, audit, base PostgreSQL, Mode Test Dev local | Toutes les actions sensibles journalisées |
| Administration institutionnelle | `institution_admin` | Écoles, gouvernance clubs, budgets, discipline, rapports | Aucune auto-approbation financière |
| BDE / Président | `bde_president` | Validation clubs & dépenses, écoles, comptes, rapports | Auto-approbation financière bloquée (HTTP 403) |
| Coordinatrice Vie Associative | `coordinator` | Portefeuille clubs, enquêtes, activités, justificatifs, discipline, modération | Avis séparé de l'approbation finale |
| Trésorier / Finance | `treasurer` | Budgets, dépenses, recettes, grand livre, équipements | Auto-approbation bloquée sur ses propres demandes |
| Rédacteur IUGEE PRESS | `press_editor` | Articles, rubriques, annonces, file éditoriale | Ne modère pas seul les escalades WHISPERS |
| Modérateur WHISPERS | `whisper_moderator` | Pré-modération anonyme, escalade double examen, signalements/retraits | Confidentialité et charte éditoriale |
| Responsable de club | `club_president` | Gestion de son club, activités, QR, tâches, bilan, ses finances | **Notes privées des justificatifs masquées côté API** |
| Étudiant | `student` | Catalogue, enquêtes, adhésions, activités, QR Pass, Talent Passport, consentements | Accès strictement limité à ses données |
| Professionnel / Mentor | `professional` | Opportunités, interventions, répertoire partenaires | Aucun accès finance, admin ou justificatifs |

---

## 4. Principes critiques de sécurité et d'éthique

1. **Redirection stricte serveur** : `middleware.ts` intercepte toute requête non authentifiée (absence de cookie `il_session` ou `kl_session`) et renvoie `HTTP 307` vers `/auth`.
2. **Ségrégation des tâches financières** : un initiateur ne peut jamais recommander ni approuver sa propre dépense.
3. **Grand livre immuable** : aucune suppression silencieuse d'écriture ; toute correction génère une contre-passation motivée et auditée.
4. **QR sans PII & Présence équitable** : jeton aléatoire opaque `IL-ATT-...` / `IL-PASS-...` / `IL-EXPO-...` valide 15 min, anti-doublon, fallback manuel réseau coupé, **aucune sanction automatique**.
5. **Confidentialité des justificatifs** : l'API `/api/workspace` et `/api/justifications` retire `privateNote` et `attachmentRef` pour le rôle `club_president`.
6. **Anonymat honnête IUGEE WHISPERS** : pré-modération obligatoire, double examen sur escalade, file de signalements/retraits et notice explicite précisant que l'anonymat public ne promet pas un anonymat absolu face à la plateforme ou à une procédure légale.
7. **Consentements révocables** : chaque utilisateur consulte, accepte ou révoque ses consentements horodatés dans `/profile`.
8. **Politique PWA sécurisée** : le Service Worker (`iugee-life-public-v3`) ne met en cache que les actifs publics statiques et exclut `/api/`, les jetons et les données privées.
