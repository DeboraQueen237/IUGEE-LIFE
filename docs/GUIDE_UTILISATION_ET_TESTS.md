# KEYCE LIFE — Guide d'Utilisation et Protocole de Tests Manuels

- **Application en ligne (Vercel)** : [https://keyce-life.vercel.app](https://keyce-life.vercel.app)
- **Dépôt GitHub** : [https://github.com/DeboraQueen237/KEYCE-LIFE](https://github.com/DeboraQueen237/KEYCE-LIFE)

Ce guide vous permet de prendre en main la plateforme **KEYCE LIFE** et de valider chaque critère d'acceptation du cahier des charges (Section 12), les fonctionnalités de sécurité et gestion utilisateurs/profils, ainsi que les améliorations originales (Section 15).

---

## 0. Base Neutre de Production vs Mode Test Développeur

Par défaut, **KEYCE LIFE** démarre en **Base Neutre de Production** (aucun club, événement, budget ou article fictif) afin de saisir directement les données réelles de KEYCE Informatique & IA :

- **Compte d'initialisation Super Administrateur** : `admin@keyce.cm` / `KeyceAdmin!2026`
- Dès la première connexion, un bandeau vous invite à modifier ce mot de passe dans **Mon Profil (`/profile`) > Sécurité**.
- Pour effectuer les tests de recette avec les 19 clubs et les 7 rôles préremplis sans toucher à la base réelle, activez le **Mode Test Développeur** depuis `/auth` ou **Administration (`/admin`) > Base & Emails** (espace de stockage strictement isolé).

---

## 1. Comptes de démonstration (Mode Test Développeur — 7 rôles RBAC)

Vous pouvez changer instantanément de rôle depuis le **sélecteur de profil** en haut à droite de l'en-tête ou via la page **Connexion / Comptes (`/auth`)**.

| Rôle | Utilisateur | Email | Périmètre principal à vérifier |
|---|---|---|---|
| Coordinatrice | Débora Mballa | `coordinatrice@keyce.cm` | Tableau de bord global, clubs à relancer, avis sur clubs & dépenses, modération KEYCE WHISPERS |
| BDE / Président | Emmanuel Fokam | `president.bde@keyce.cm` | Approbation finale clubs & dépenses, paiement, contre-passation comptable (anti auto-approbation) |
| Étudiant | Amina Njoya | `amina.njoya@keyce.cm` | Catalogue, Club Discovery, multi-adhésions, inscription événements, QR Campus Pass, Talent Passport |
| Président de club | Brice Kamga | `brice.kamga@keyce.cm` | Espace AI LAB / Women in Tech, création événements, scan QR, finances de ses clubs uniquement |
| Trésorier de club | Cédric Tchoua | `cedric.tchoua@keyce.cm` | Vérification cotisations + émission reçus, soumission demandes dépenses (AI LAB uniquement) |
| Professionnel / Mentor | Dr Nadine Ekani | `nadine.ekani@partner.cm` | Interventions confirmées/proposées, répertoire partenaires, accès restreint hors finances |
| Super Administrateur | Samuel Bikoi | `admin.it@keyce.cm` | Gestion complète des 7 rôles, journal d'audit immuable, export sauvegarde JSON |

Mot de passe par défaut pour le backend Django après `seed_keyce_life` : `KeyceLife2026!`.

---

## 2. Scénarios de tests manuels pas-à-pas

### Scénario A — Cycle complet de création et activation d'un club
1. Sélectionnez le rôle **Étudiant (Amina Njoya)** et ouvrez **Clubs & Adhésions (`/clubs`)**.
2. Cliquez sur **Proposer un club**, remplissez le formulaire (observez l'indicateur de **sauvegarde automatique de brouillon**) puis soumettez.
3. Vérifiez que le club apparaît au statut **Soumis (Coordinatrice)** et n'est pas encore actif.
4. Basculez vers **Coordinatrice (Débora Mballa)**, ouvrez la fiche du club, saisissez un commentaire et cliquez sur **Recommander au BDE**.
5. Basculez vers **BDE / Président (Emmanuel Fokam)**, ouvrez le club et cliquez sur **Approuver & Activer le club**.
6. Vérifiez que le club passe au statut **Actif**, que son **historique des décisions** contient les 3 étapes et que le **Journal d'Audit (`/admin`)** trace chaque action.

### Scénario B — Adhésions multiples, cotisation manuelle et reçu officiel
1. En tant qu'**Étudiant**, ouvrez un club actif payant (ex. `DEV FACTORY`), saisissez une référence de paiement manuel (ex. `OM-2026-9910`) et confirmez.
2. Ouvrez l'onglet **Adhésions & Reçus** : le statut affiche **En attente de vérification**.
3. Basculez vers **Trésorier de club (Cédric Tchoua)** et cliquez sur **Confirmer & émettre reçu**.
4. Vérifiez l'apparition du numéro de reçu officiel `REC-KL-...`, ouvrez le reçu et testez **Imprimer / Exporter PDF**.

### Scénario C — Capacité, liste d'attente et présences QR sans PII
1. En tant qu'**Étudiant**, ouvrez **Événements & QR (`/events`)**.
2. Repérez **Mini-Lab CTF Défensif (2/2 complet)** et cliquez sur **Rejoindre la liste d'attente** : vérifiez la bascule automatique en liste d'attente.
3. Sur **Vendredi KEYCE — Atelier Vision par Ordinateur**, cliquez sur **Mon QR de présence (15 min)**.
4. Vérifiez que le QR SVG affiché encode un jeton opaque `KL-ATT-...` ne contenant aucune donnée personnelle (ni nom, ni email, ni matricule). Copiez le jeton.
5. Basculez vers **Président de club (Brice Kamga)**, ouvrez l'onglet **Pointage QR & Présences**, collez le jeton et cliquez sur **Valider le scan QR** : la présence est enregistrée.
6. Cliquez une seconde fois sur **Valider le scan QR** sans motif : vérifiez le **blocage anti-doublon**.
7. Saisissez ensuite un motif de correction et validez : vérifiez que la correction motivée apparaît dans la feuille de présence et dans l'audit, puis cliquez sur **Exporter CSV**.

### Scénario D — Ségrégation financière, hors-ligne et écriture corrective
1. Basculez vers **Étudiant** et visitez `/finance` : vérifiez l'écran de **restriction RBAC**.
2. Basculez vers **Trésorier de club** et ouvrez `/finance` : vérifiez qu'il ne voit que les budgets/dépenses de son club (`AI LAB`), jamais ceux des autres clubs.
3. Basculez vers **BDE / Président (Emmanuel Fokam)** et repérez la dépense **KEYCE PODCAST Saison 1 (38 000 FCFA)** qu'il a lui-même initiée : vérifiez que le bouton d'approbation est **verrouillé** (*auto-approbation bloquée*).
4. Sur la dépense **Challenge IA Vision Campus (65 000 FCFA)** déjà recommandée par la coordinatrice, cliquez sur **Approuver la dépense**, puis saisissez une référence de facture (`FACT-2026-301`) et cliquez sur **Enregistrer paiement & clôturer**.
5. Ouvrez l'onglet **Grand Livre** : vérifiez qu'il n'existe aucun bouton de suppression, puis cliquez sur **Écriture corrective** sur une écriture, saisissez un motif et validez : une écriture inverse `CORR-KL-...` est créée sans effacer l'originale.
6. Dans la barre latérale gauche, cliquez sur **Tester offline** : vérifiez que le bandeau rouge apparaît et que toutes les actions financières sont verrouillées hors connexion. Cliquez sur **Rétablir** pour revenir en ligne.

### Scénario E — KEYCE PRESS & Modération préalable KEYCE WHISPERS
1. En tant qu'**Étudiant**, ouvrez **KEYCE PRESS & Whispers (`/press`)**, soumettez un message anonyme dans **KEYCE WHISPERS** en cochant la charte éditoriale.
2. Vérifiez qu'il n'apparaît PAS encore dans les éditions publiées.
3. Basculez vers **Coordinatrice**, ouvrez **File de modération**, publiez (ou refusez) le whisper avec une note, puis vérifiez son apparition dans le flux public (et la disponibilité de la procédure **Retirer**).

### Scénario F — Touches originales & ergonomie
1. **Club Discovery (`/discovery`)** : cochez vos dimensions et objectifs et vérifiez le classement dynamique en temps réel.
2. **Talent Passport & QR Campus Pass (`/passport`)** : régénérez le QR Campus Pass, ajoutez une compétence/réalisation et testez l'impression de l'attestation.
3. **KEYCE CLUB EXPO (`/expo`)** : filtrez par zone, affichez un QR Stand et simulez une visite.
4. **TALENT LAB & Impact Wall (`/talent-lab`)** : consultez les 3 parcours, les garde-fous du jury et saluez un projet sur l'Impact Wall.
5. **Partenaires & Sponsor Corner (`/partners`)** : explorez les 9 pistes camerounaises et les besoins de sponsoring.
6. **Palette rapide & Langue FR/EN** : appuyez sur `Ctrl + K` (ou `Cmd + K`) pour rechercher instantanément un club ou un module, basculez le **mode sombre / clair**, et cliquez sur le sélecteur **FR / EN** (en-tête, menu mobile ou page de connexion `/auth`) pour vérifier la traduction intégrale de la plateforme et des données.
7. **Portail de connexion (`/auth`) & Journal d'audit (`/admin`)** : testez la connexion/inscription étudiant sur `/auth` (avec affichage/masquage du mot de passe), puis ouvrez `/admin` en tant que Coordinatrice ou Super Administrateur pour explorer les KPIs d'audit, les filtres par gravité (`Finances`, `Gouvernance`, `Sécurité`, `Activité`) et l'export CSV/JSON.

### Scénario G — Gestion utilisateurs Admin, Email automatique, Photo publique & Sécurité
1. Connectez-vous en **Base Neutre** avec `admin@keyce.cm` / `KeyceAdmin!2026`.
2. Ouvrez **Administration (`/admin`) > Utilisateurs**, cliquez sur **Créer un utilisateur**, renseignez nom, email et rôle : vérifiez la génération automatique d'un mot de passe temporaire robuste et l'appel à `/api/send-credentials` (avec aperçu de l'email d'identifiants dans l'onglet **Base & Emails**, ou envoi réel dès que `RESEND_API_KEY` est défini sur Vercel).
3. Testez la **modification** du profil/rôle d'un utilisateur, la **réinitialisation du mot de passe** (nouvel email automatique), ainsi que la **suspension / réactivation** de compte.
4. Déconnectez-vous et connectez-vous avec le nouvel utilisateur : ouvrez **Mon Profil (`/profile`)**, téléversez une **photo de profil** (compressée automatiquement en carré 256×256), cochez **Rendre ma photo publique** (visible dans l'annuaire et pour les autres utilisateurs), complétez la biographie/téléphone/filière, puis modifiez le mot de passe temporaire dans l'onglet **Sécurité**.
5. Testez la protection anti-brute-force sur `/auth` : après 5 tentatives de mot de passe erroné sur un compte, le compte est temporairement verrouillé (15 minutes) avec une trace dans le journal d'audit.
