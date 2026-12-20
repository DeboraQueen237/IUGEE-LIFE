import type {
  Club,
  ClubDimension,
  ClubHealthBreakdown,
  ExpenseRequest,
  UserAccount,
  UserRole,
} from "@/types";
import { getActiveLang, localeTag, translate as t } from "@/i18n/core";

export const GOVERNANCE_ROLES: UserRole[] = [
  "super_admin",
  "institution_admin",
  "bde_president",
  "coordinator",
];

export const FINANCE_ROLES: UserRole[] = [
  "super_admin",
  "institution_admin",
  "bde_president",
  "coordinator",
  "treasurer",
  "club_president",
];

export const PRESS_ROLES: UserRole[] = [
  "super_admin",
  "institution_admin",
  "bde_president",
  "coordinator",
  "press_editor",
  "whisper_moderator",
];

export const WHISPER_MOD_ROLES: UserRole[] = [
  "super_admin",
  "institution_admin",
  "coordinator",
  "whisper_moderator",
];

export const DISCIPLINARY_ROLES: UserRole[] = [
  "super_admin",
  "institution_admin",
  "coordinator",
];

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: "Administrateur technique",
  institution_admin: "Administration institutionnelle",
  bde_president: "BDE / Président",
  coordinator: "Coordinatrice Vie Associative",
  treasurer: "Trésorier / Finance",
  press_editor: "Rédacteur IUGEE PRESS",
  whisper_moderator: "Modérateur WHISPERS",
  club_president: "Responsable de club",
  student: "Étudiant",
  professional: "Professionnel / Mentor",
};

export const ROLE_COLORS: Record<UserRole, string> = {
  super_admin: "#0F2744",
  institution_admin: "#1E3A5F",
  bde_president: "#0F766E",
  coordinator: "#0D9488",
  treasurer: "#D97706",
  press_editor: "#0284C7",
  whisper_moderator: "#6D28D9",
  club_president: "#0891B2",
  student: "#0E7490",
  professional: "#059669",
};

export function normalizeRole(role: string): UserRole {
  if (role === "club_treasurer") return "treasurer";
  const valid: UserRole[] = [
    "super_admin",
    "institution_admin",
    "bde_president",
    "coordinator",
    "treasurer",
    "press_editor",
    "whisper_moderator",
    "club_president",
    "student",
    "professional",
  ];
  return valid.includes(role as UserRole) ? (role as UserRole) : "student";
}

export function isGovernance(role: UserRole): boolean {
  return GOVERNANCE_ROLES.includes(role);
}

export function canManageUsers(role: UserRole): boolean {
  return role === "super_admin" || role === "bde_president" || role === "institution_admin";
}

export function canManageSchools(role: UserRole): boolean {
  return role === "super_admin" || role === "institution_admin" || role === "bde_president";
}

export function canApproveClub(role: UserRole): boolean {
  return role === "super_admin" || role === "institution_admin" || role === "bde_president";
}

export function canReviewClub(role: UserRole): boolean {
  return role === "super_admin" || role === "coordinator" || role === "bde_president";
}

export function canEditClub(user: UserAccount, club: Club): boolean {
  if (isGovernance(user.role)) return true;
  if (user.role === "club_president") {
    return (user.managedClubIds ?? []).includes(club.id) || club.createdByUserId === user.id;
  }
  return false;
}

export function canManageFinance(role: UserRole): boolean {
  return FINANCE_ROLES.includes(role);
}

export function canScanAttendance(role: UserRole): boolean {
  return isGovernance(role) || role === "club_president";
}

export function canManageTasksAndAnnouncements(role: UserRole): boolean {
  return isGovernance(role) || role === "club_president" || role === "press_editor";
}

export function canModeratePress(role: UserRole): boolean {
  return PRESS_ROLES.includes(role);
}

export function canModerateWhispers(role: UserRole): boolean {
  return WHISPER_MOD_ROLES.includes(role);
}

export function canReviewJustifications(role: UserRole): boolean {
  return isGovernance(role);
}

export function canManageDisciplinary(role: UserRole): boolean {
  return DISCIPLINARY_ROLES.includes(role);
}

export function canViewClubFinance(user: UserAccount, clubId: string): boolean {
  if (isGovernance(user.role) || user.role === "treasurer") return true;
  if (user.role === "club_president") {
    return (user.managedClubIds ?? []).includes(clubId);
  }
  return false;
}

export function canReviewExpense(
  user: UserAccount,
  expense: ExpenseRequest
): { allowed: boolean; reason?: string } {
  if (!["coordinator", "treasurer", "super_admin"].includes(user.role)) {
    return {
      allowed: false,
      reason: t("Seule la coordination, la trésorerie ou l'administrateur peut recommander une dépense."),
    };
  }
  if (expense.requestedById === user.id) {
    return {
      allowed: false,
      reason: t("Ségrégation des tâches : vous ne pouvez pas recommander votre propre demande."),
    };
  }
  if (expense.status !== "submitted") {
    return { allowed: false, reason: t("Cette demande n'est plus au stade de vérification initiale.") };
  }
  return { allowed: true };
}

export function canApproveExpense(
  user: UserAccount,
  expense: ExpenseRequest
): { allowed: boolean; reason?: string } {
  if (!["bde_president", "institution_admin", "treasurer", "super_admin"].includes(user.role)) {
    return {
      allowed: false,
      reason: t("Seuls le BDE, l'administration, la trésorerie centrale ou l'administrateur peuvent approuver."),
    };
  }
  if (expense.requestedById === user.id) {
    return {
      allowed: false,
      reason: t("Auto-approbation bloquée : l'initiateur ne peut jamais valider sa propre dépense."),
    };
  }
  if (expense.status !== "submitted" && expense.status !== "coordinator_recommended") {
    return { allowed: false, reason: t("Cette demande a déjà fait l'objet d'une décision.") };
  }
  return { allowed: true };
}

/**
 * Club Health Score transparent (0-100) basé sur des critères objectifs :
 * Activités réalisées (30%) + Présence (25%) + Livrables publiés (25%) + Rigueur financière (20%).
 */
export function computeClubHealthScore(h: ClubHealthBreakdown): number {
  const raw = h.activities * 0.3 + h.attendance * 0.25 + h.deliverables * 0.25 + h.finance * 0.2;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

export function getHealthTier(score: number): {
  label: string;
  colorClass: string;
  stroke: string;
} {
  if (score >= 85) {
    return { label: t("Exemplaire"), colorClass: "text-emerald-600 dark:text-emerald-400", stroke: "#059669" };
  }
  if (score >= 70) {
    return { label: t("Dynamique"), colorClass: "text-teal-600 dark:text-teal-400", stroke: "#0D9488" };
  }
  if (score >= 55) {
    return { label: t("À accompagner"), colorClass: "text-amber-600 dark:text-amber-400", stroke: "#D97706" };
  }
  return { label: t("Relance requise"), colorClass: "text-rose-600 dark:text-rose-400", stroke: "#E11D48" };
}

/**
 * Génère un jeton QR opaque cryptographique (zéro donnée personnelle).
 */
export function generateOpaqueQrToken(prefix: "ATT" | "PASS" | "EXPO" | "CLUB" = "ATT"): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let bytes: Uint8Array;
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
  } else {
    bytes = new Uint8Array(16).map((_, i) => (Date.now() + i * 97) % 256);
  }
  let code = "";
  for (let i = 0; i < bytes.length; i++) {
    code += alphabet[bytes[i] % alphabet.length];
    if (i === 3 || i === 7 || i === 11) code += "-";
  }
  return `IL-${prefix}-${code}`;
}

export function formatFcfa(amount: number): string {
  return `${new Intl.NumberFormat(localeTag(getActiveLang())).format(Math.round(amount))} FCFA`;
}

export function formatDateFr(iso: string, includeTime = false): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(localeTag(getActiveLang()), {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(includeTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(d);
}

/**
 * Generates an RFC 5545 .ics calendar file for any campus activity.
 */
export function buildEventIcs(event: {
  id: string;
  title: string;
  description: string;
  venue: string;
  startsAt: string;
  endsAt: string;
  clubName: string;
}): string {
  const fmt = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "20261226T140000Z";
    return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  };
  const esc = (s: string) => s.replace(/\r?\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//IUGEE LIFE//Inter-School Campus Life//FR",
    "BEGIN:VEVENT",
    `UID:${event.id}@iugee-life.app`,
    `DTSTAMP:${fmt(new Date().toISOString())}`,
    `DTSTART:${fmt(event.startsAt)}`,
    `DTEND:${fmt(event.endsAt)}`,
    `SUMMARY:${esc(`${event.title} — ${event.clubName}`)}`,
    `DESCRIPTION:${esc(event.description)}`,
    `LOCATION:${esc(event.venue)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export interface DiscoveryAnswers {
  dimensions: ClubDimension[];
  goal: "relax" | "create" | "build" | "impact";
  style: "hands_on" | "stage" | "mentorship" | "drop_in";
  beginnerFriendly: boolean;
}

/**
 * Recommandation transparente Club Discovery (sans profilage sensible).
 */
export function scoreClubMatch(
  club: Club,
  answers: DiscoveryAnswers
): { score: number; reasons: string[] } {
  let score = 35;
  const reasons: string[] = [];

  if (answers.dimensions.includes(club.dimension)) {
    score += 32;
    reasons.push(t("Correspond directement à vos piliers favoris"));
  }

  const haystack = `${club.name} ${club.mission} ${club.tags.join(" ")}`.toLowerCase();
  if (
    answers.goal === "relax" &&
    /(game|jeu|fun|pop|manga|anime|musique|music|danse|dance|sport|sortie|social|wellness)/.test(haystack)
  ) {
    score += 18;
    reasons.push(t("Idéal pour se détendre et rencontrer d'autres écoles"));
  } else if (
    answers.goal === "create" &&
    /(art|dessin|mode|fashion|théâtre|theatre|talent|langue|book|lecture|écriture|presse|story|scène)/.test(
      haystack
    )
  ) {
    score += 18;
    reasons.push(t("Espace idéal pour créer, exprimer et révéler vos talents"));
  } else if (
    answers.goal === "build" &&
    /(ia|ai|code|dev|data|robot|cyber|innovation|startup|business|career|leadership|prototype)/.test(haystack)
  ) {
    score += 18;
    reasons.push(t("Fort accent sur la pratique, les projets et la carrière"));
  } else if (
    answers.goal === "impact" &&
    /(impact|women|health|santé|humanit|environ|citoyen|solidaire|écolo)/.test(haystack)
  ) {
    score += 18;
    reasons.push(t("Aligné avec votre envie d'impact citoyen et solidaire"));
  }

  if (answers.style === "stage" && /(scène|théâtre|danse|musique|talent|pitch|parole)/.test(haystack)) {
    score += 12;
    reasons.push(t("Inclut scènes ouvertes, prises de parole ou showcases"));
  } else if (answers.style === "mentorship" && /(mentor|women|career|leadership|startup|health)/.test(haystack)) {
    score += 12;
    reasons.push(t("Encadrement actif par des mentors et intervenants"));
  } else if (answers.style === "drop_in" && (club.dimension === "leisure" || club.annualFeeFcfa <= 2500)) {
    score += 12;
    reasons.push(t("Format souple accessible sans engagement lourd"));
  } else if (answers.style === "hands_on") {
    score += 10;
    reasons.push(t("Ateliers pratiques et réalisations concrètes"));
  }

  if (answers.beginnerFriendly && (club.isSignature || club.isPilot || club.annualFeeFcfa <= 2500)) {
    score += 5;
    reasons.push(t("Ouvert aux débutants de toutes les écoles IUGEE"));
  }

  return { score: Math.min(99, score), reasons: reasons.slice(0, 3) };
}

/**
 * Budget indicatif de référence issu du Dossier Stratégique IUGEE LIFE §11-12
 * (affiché uniquement comme référence de planification — JAMAIS injecté dans la comptabilité réelle).
 */
export const INDICATIVE_STARTUP_BUDGET = [
  { line: "Communication lancement (visuels, impression, signalétique)", amountFcfa: 250000 },
  { line: "Journée découverte / animation inter-écoles", amountFcfa: 450000 },
  { line: "Matériel commun réutilisable (sono légère, rallonges, tables)", amountFcfa: 650000 },
  { line: "Kit créatif / arts / fashion (matériel de base)", amountFcfa: 350000 },
  { line: "Kit sport / jeux / animation (ballons, jeux, accessoires)", amountFcfa: 300000 },
  { line: "Matériel pratique innovation/digital (composants, câbles)", amountFcfa: 450000 },
  { line: "Premiers ateliers / invités / transport", amountFcfa: 600000 },
  { line: "Plateforme IUGEE LIFE (hébergement, tests, outils)", amountFcfa: 350000 },
  { line: "Formation responsables, procédures et documents", amountFcfa: 150000 },
  { line: "Réserve imprévus (environ 8–10 %)", amountFcfa: 300000 },
];

export const INDICATIVE_QUARTERLY_BUDGET = [
  { line: "Activités et consommables de clubs", amountFcfa: 650000 },
  { line: "Invités, ateliers et transport", amountFcfa: 450000 },
  { line: "Événement inter-écoles / showcase", amountFcfa: 350000 },
  { line: "Communication et contenus", amountFcfa: 150000 },
  { line: "Maintenance / hébergement / services numériques", amountFcfa: 120000 },
  { line: "Logistique et petits achats communs", amountFcfa: 200000 },
  { line: "Réserve et imprévus", amountFcfa: 150000 },
];

export const INDICATIVE_STUDENT_CONTRIBUTION_FCFA = 2500;
