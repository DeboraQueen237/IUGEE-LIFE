# KEYCE LIFE — Architecture Technique & Sécurité

## 1. Vue d'ensemble

KEYCE LIFE suit une architecture découplée en deux couches principales conforme au cahier des charges technique :

```
Navigateur / PWA (Next.js 15 + TypeScript + Tailwind CSS)
        |
        | HTTPS REST API (JSON + OpenAPI 3 / Swagger)
        v
Backend métier (Python + Django 5 + Django REST Framework)
        |
        +--> PostgreSQL 16 (données relationnelles, DecimalField, transactions ACID)
        +--> Stockage objet privé (S3 compatible pour justificatifs et médias)
        +--> Service email transactionnel (vérification, notifications, reçus)
        +--> Journal d'audit immuable (AuditLog)
```

## 2. Séparation des responsabilités et RBAC (7 rôles)

| Rôle | Code | Périmètre principal | Garde-fous serveur |
|---|---|---|---|
| Super administrateur | `super_admin` | Configuration globale, rôles, audit, sauvegardes | Toutes les actions sensibles journalisées |
| BDE / Président | `bde_president` | Validation institutionnelle des clubs, budgets, dépenses | Ne peut jamais approuver sa propre dépense |
| Coordinatrice | `coordinator` | Portefeuille clubs, suivi, calendrier, partenaires, recommandation | Ne peut pas s'auto-approuver une dépense initiée |
| Président de club | `club_president` | Gestion de son club, membres, événements, demandes | Aucune visibilité sur les finances des autres clubs |
| Trésorier de club | `club_treasurer` | Budgets, demandes, justificatifs, vérification cotisations | Aucune approbation finale sur ses propres demandes |
| Étudiant | `student` | Catalogue, adhésions, événements, QR Campus Pass, Talent Passport | Accès strict à ses propres données |
| Professionnel / mentor | `professional` | Profil, interventions, ressources partagées, calendrier | Accès limité aux informations nécessaires à ses interventions |

## 3. Règles critiques implémentées

1. **Ségrégation financière** : `ExpenseRequest.requested_by != approved_by` vérifié côté serveur (HTTP 403) et côté client.
2. **Immuabilité comptable** : Les `FinancialTransaction` validées ne sont jamais supprimées ; toute annulation crée une écriture corrective (`CORRECTION`) de montant opposé avec motif obligatoire et trace d'audit.
3. **Montants exacts** : `DecimalField(max_digits=12, decimal_places=2)` dans Django, zéro flottant IEEE-754.
4. **QR de présence sans PII** : Le QR code contient uniquement un jeton aléatoire cryptographique à durée limitée (`KL-ATT-...`) associé côté serveur à l'événement et au participant, sans nom, matricule, email ni téléphone.
5. **Anti-doublon & Capacité** : Contraintes d'unicité sur `(event, student)` et bascule automatique en liste d'attente lorsque `capacity` est atteinte.
6. **Modération KEYCE WHISPERS** : Tout contenu anonyme ou pseudonyme est créé en statut `pending_moderation` et nécessite une validation humaine avant affichage public, avec procédure de retrait documentée.
7. **Politique de cache PWA** : Le Service Worker met uniquement en cache les ressources statiques publiques (coquille UI, icônes SVG, polices) et exclut explicitement `/api/`, les données financières, les jetons d'authentification et les documents privés.
