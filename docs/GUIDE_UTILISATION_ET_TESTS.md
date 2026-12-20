# IUGEE LIFE — Guide Complet de Démarrage, d'Utilisation et de Tests

- **Application en ligne (Vercel — accessible Orange & MTN Cameroun)** : [https://iugee-life.vercel.app](https://iugee-life.vercel.app)
- **Dépôt GitHub** : [https://github.com/DeboraQueen237/IUGEE-LIFE](https://github.com/DeboraQueen237/IUGEE-LIFE)
- **Palette & identité** : Bleu nuit exécutif `#0F2744`, sarcelle `#0D9488`, or `#D97706`, **zéro emoji (100 % SVG)**, interface bilingue **FR / EN**.

---

## 1. Démarrage & Méthode de lancement en 5 étapes (Base Neutre)

La base **PostgreSQL (Supabase)** en ligne est volontairement **neutre** (aucune donnée fictive). Les comptes administrateurs réels déjà créés sont intégralement préservés.

1. **Enregistrer les écoles officielles du groupe IUGEE** (`/admin` > *Écoles IUGEE*) :
   Créez *KEYCE Informatique & IA* ainsi que les autres écoles de Yaoundé (Management, Design/Arts, Santé, etc.) afin de suivre la diversité inter-écoles.
2. **Créer l'équipe et les comptes** (`/admin` > *Utilisateurs*) :
   Créez les comptes des différents rôles (Administration, BDE, Coordination, Trésorerie, Rédaction PRESS, Modération WHISPERS, Responsables de clubs, Professionnels, Étudiants). Un mot de passe initial sécurisé est **généré et envoyé automatiquement par Gmail SMTP**.
3. **Lancer l'enquête d'intérêt inter-écoles** (`/discovery` > *Enquête d'intérêt*) :
   Ne pas créer de clubs « sur le papier » : consultez les étudiants pour mesurer la demande réelle sur les clubs proposés et leurs créneaux favoris.
4. **Ouvrir les clubs pilotes équilibrés** (`/clubs`) :
   Activez entre 8 et 12 clubs pilotes répartis sur les **4 piliers** (*Loisirs & Lien Social*, *Créativité & Talents*, *Académique & Pro*, *Santé & Impact*).
5. **Planifier la journée découverte et le calendrier** (`/events`) :
   Programmez les rendez-vous du vendredi et la Journée Découverte avec export agenda `.ics` et sessions QR.

---

## 2. Mode Test Développeur (strictement réservé au Super Administrateur)

Pour tester la plateforme complète avec le **catalogue prévisionnel de 20 clubs**, **10 rôles**, **4 écoles d'exemple**, activités, budgets, articles et stands sans jamais polluer la base PostgreSQL publique :

1. Connectez-vous avec un compte `super_admin` sur `/auth`.
2. Ouvrez **Administration (`/admin`) > Base & Emails**.
3. Activez **Mode Test Dev (local)** : les données de test sont isolées dans `sessionStorage` de votre navigateur uniquement.
4. Utilisez le sélecteur de rôle simulé pour parcourir l'expérience de chacun des 10 rôles, puis revenez sur **Base PostgreSQL réelle** à tout moment.

> **Important** : le sélecteur de mode de test et toute information d'administration sont **totalement absents** de la page publique `/auth`.

---

## 3. Navigation par module

| Route | Module | Principales actions |
|---|---|---|
| `/auth` | Connexion / Inscription | Login sécurisé multi-appareils (PC/tel), inscription étudiant avec choix d'école IUGEE, bascule FR/EN |
| `/` | Tableau de bord | Feuille de route 5 étapes, indicateurs adaptés au rôle, 4 piliers, annonces, agenda, finances synthétiques |
| `/clubs` | Clubs, Pilotes & Adhésions | CRUD complet, filtre 4 piliers, revue trimestrielle (`maintenir / adapter / fusionner / pause`), QR du club, adhésions & reçus |
| `/discovery` | Découverte & Enquête | Sondages inter-écoles CRUD + résultats graphiques SVG en direct + recommandeur 4 piliers |
| `/events` | Calendrier, QR & Justificatifs | Activités drop-in/obligatoires, export `.ics`, fiche bilan post-activité, sessions QR 15 min, fallback manuel, justificatifs confidentiels & recours, tâches & annonces |
| `/finance` | Finances & Matériel | Enveloppes budgétaires CRUD, dépenses avec ségrégation des tâches, grand livre immuable + recettes + contre-passations + CSV, inventaire équipements mutualisés, onglet **Budget indicatif** hors compta |
| `/reports` | Rapports & Indicateurs | Graphiques SVG agrégés par pilier et par école, exécution budgétaire, satisfaction, export CSV (zéro classement humiliant) |
| `/press` | IUGEE PRESS & WHISPERS | 8 rubriques, soumission anonyme pré-modérée, double examen/escalade, file de signalements et retraits |
| `/passport` | Talent Passport & QR Pass | QR Campus Pass rotatif zéro PII, compétences CRUD, réalisations, badges objectifs, impression attestation |
| `/expo` | IUGEE CLUB EXPO | Stands CRUD, filtre par zone, QR Stand, enregistrement de visite |
| `/talent-lab` | TALENT LAB & Impact Wall | 3 parcours inclusifs (Découverte, Progression, Scène), garde-fous, galerie de projets vérifiés CRUD & salutations |
| `/opportunities` | Opportunity Board | Stages, bourses, concours et appels à projets CRUD, favoris et filtres |
| `/partners` | Partenaires & Sponsor Corner | Répertoire de prospection CRUD, statuts, besoins de sponsoring CRUD et paliers transparents |
| `/admin` | Administration & Écoles | Écoles IUGEE CRUD, Utilisateurs CRUD (10 rôles + email auto), dossiers disciplinaires humains, audit append-only + CSV, base PostgreSQL & Sandbox Dev |
| `/profile` | Mon Profil & Consentements | École, photo de profil publique (upload), changement de mot de passe, **Centre de consentements révocables** |

---

## 4. Protocole de tests manuels end-to-end

### Test 1 — Sécurité d'accès & Multi-appareils
1. Ouvrez `https://iugee-life.vercel.app` en navigation privée (non connecté) : vérifiez la redirection immédiate (`HTTP 307`) vers `/auth`.
2. Vérifiez qu'aucune information administrateur ni aucun bouton « Mode test » n'apparaît sur `/auth`.
3. Connectez-vous sur PC puis sur téléphone avec le même compte : vérifiez que vos données réelles sont identiques sur les deux appareils.

### Test 2 — Gestion utilisateurs & Email SMTP
1. En tant que `super_admin` ou `bde_president`, ouvrez `/admin` > **Utilisateurs** et créez un compte de test.
2. Vérifiez la réception réelle de l'email **IUGEE LIFE** (expéditeur `salespro237@gmail.com`) contenant les identifiants initiaux.
3. Connectez-vous avec ce compte, vérifiez le bandeau d'invitation à changer le mot de passe, puis modifiez-le dans `/profile`.

### Test 3 — Cycle complet Clubs & Enquête
1. En **Base réelle** (ou en **Sandbox Dev**), lancez une enquête dans `/discovery`, votez, et observez la mise à jour du graphique SVG en direct.
2. Créez un club dans `/clubs`, passez-le en statut `Pilote` puis `Actif`, et ajoutez une revue trimestrielle.
3. Rejoignez le club et vérifiez la création du reçu de cotisation imprimable.

### Test 4 — Présence QR sans PII, Fallback & Confidentialité des justificatifs
1. Dans `/events`, créez une activité obligatoire, ouvrez une session QR de 15 minutes et téléchargez le fichier `.ics`.
2. Vérifiez que le jeton QR suit le format opaque `IL-ATT-...` (aucune donnée personnelle).
3. En tant qu'étudiant, déposez un justificatif confidentiel avec une note privée.
4. En tant que `club_president`, vérifiez que la note privée est **masquée** (*Contenu confidentiel masqué pour votre rôle*). En tant que `coordinator`, vérifiez que vous pouvez l'examiner et statuer.

### Test 5 — Ségrégation financière & Inventaire matériel
1. Dans `/finance`, soumettez une dépense avec un compte `bde_president` : vérifiez que l'**auto-approbation est bloquée**.
2. Approuvez la dépense d'un autre initiateur, enregistrez le paiement et vérifiez l'impossibilité de supprimer une écriture du grand livre (utilisez **Corriger** pour créer une contre-passation motivée).
3. Vérifiez l'onglet **Budget indicatif** : les montants de référence (3 850 000 FCFA démarrage / 2 070 000 FCFA trimestriel) restent **hors comptabilité réelle**.

### Test 6 — Modération IUGEE WHISPERS & Consentements
1. Dans `/press`, soumettez un message anonyme **IUGEE WHISPERS** en cochant la charte. Vérifiez qu'il reste en file d'attente avant modération.
2. En tant que `whisper_moderator`, escaladez puis publiez ou retirez le message. Déposez ensuite un signalement et traitez-le dans l'onglet **Signalements**.
3. Dans `/profile`, acceptez puis révoquez un consentement : vérifiez la persistance en base PostgreSQL après rechargement.

### Test 7 — Bilingue FR/EN & Responsive Mobile
1. Cliquez sur le sélecteur **FR / EN** dans l'en-tête et parcourez `/`, `/clubs`, `/events`, `/finance`, `/reports`, `/press`, `/passport`, `/expo`, `/talent-lab`, `/opportunities`, `/partners`, `/admin`, `/profile`.
2. Vérifiez sur écran mobile (largeur 360–414 px) que la barre de navigation, les popovers de notifications, les toasts et les formulaires restent parfaitement lisibles sans débordement horizontal.

---

## 5. Démarrage local rapide

```bash
cd frontend
npm install
npm run typecheck
npm test
npm run build
npm run dev
```

Pour connecter le serveur local à PostgreSQL et au SMTP, configurez `frontend/.env.local` (jamais commité sur Git) avec `DATABASE_URL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` et `EMAIL_FROM`.
