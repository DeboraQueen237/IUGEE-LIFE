import type {
  Club,
  ClubDimension,
  ClubHealthBreakdown,
  ExpenseRequest,
  UserAccount,
  UserRole,
} from "@/types";
import { getActiveLang, localeTag, translate as t } from "@/i18n/core";

export const GOVERNANCE_ROLES: UserRole[] = ["super_admin", "bde_president", "coordinator"];
export const CLUB_OFFICER_ROLES: UserRole[] = ["club_president", "club_treasurer"];

export function isGovernance(role: UserRole): boolean {
  return GOVERNANCE_ROLES.includes(role);
}

export function canApproveClub(role: UserRole): boolean {
  return role === "super_admin" || role === "bde_president";
}

export function canReviewClub(role: UserRole): boolean {
  return role === "super_admin" || role === "coordinator";
}

export function canManageFinance(role: UserRole): boolean {
  return isGovernance(role) || CLUB_OFFICER_ROLES.includes(role);
}

export function canScanAttendance(role: UserRole): boolean {
  return isGovernance(role) || CLUB_OFFICER_ROLES.includes(role);
}

export function canModeratePress(role: UserRole): boolean {
  return isGovernance(role);
}

export function canViewClubFinance(user: UserAccount, clubId: string): boolean {
  if (isGovernance(user.role)) return true;
  if (CLUB_OFFICER_ROLES.includes(user.role)) {
    return (user.managedClubIds ?? []).includes(clubId);
  }
  return false;
}

export function canReviewExpense(user: UserAccount, expense: ExpenseRequest): { allowed: boolean; reason?: string } {
  if (user.role !== "coordinator" && user.role !== "super_admin") {
    return { allowed: false, reason: t("Seule la coordinatrice (ou super admin) peut recommander une dépense.") };
  }
  if (expense.requestedById === user.id) {
    return { allowed: false, reason: t("Ségrégation des tâches : vous ne pouvez pas recommander votre propre demande.") };
  }
  if (expense.status !== "submitted") {
    return { allowed: false, reason: t("Cette demande n'est plus au stade de vérification initiale.") };
  }
  return { allowed: true };
}

export function canApproveExpense(user: UserAccount, expense: ExpenseRequest): { allowed: boolean; reason?: string } {
  if (user.role !== "bde_president" && user.role !== "super_admin") {
    return { allowed: false, reason: t("Seul le BDE / Président ou le Super Admin peut approuver définitivement.") };
  }
  if (expense.requestedById === user.id) {
    return { allowed: false, reason: t("Auto-approbation bloquée : l'initiateur ne peut jamais valider sa propre dépense.") };
  }
  if (expense.status !== "submitted" && expense.status !== "coordinator_recommended") {
    return { allowed: false, reason: t("Cette demande a déjà fait l'objet d'une décision.") };
  }
  return { allowed: true };
}

/**
 * Club Health Score transparent (0-100) basé exclusivement sur des critères objectifs :
 * Activités réalisées (30%) + Présence (25%) + Livrables publiés (25%) + Rigueur financière (20%).
 * Jamais sur la popularité seule (Section 15 du Cahier des charges).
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
    return { label: t("Dynamique"), colorClass: "text-cyan-600 dark:text-cyan-400", stroke: "#0891B2" };
  }
  if (score >= 55) {
    return { label: t("À accompagner"), colorClass: "text-amber-600 dark:text-amber-400", stroke: "#D97706" };
  }
  return { label: t("Relance requise"), colorClass: "text-rose-600 dark:text-rose-400", stroke: "#E11D48" };
}

/**
 * Génère un jeton QR opaque cryptographique (zéro donnée personnelle : ni nom, ni email, ni matricule).
 */
export function generateOpaqueQrToken(prefix: "ATT" | "PASS" | "EXPO" = "ATT"): string {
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
  return `KL-${prefix}-${code}`;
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

export interface DiscoveryAnswers {
  dimensions: ClubDimension[];
  goal: "build" | "lead" | "create" | "impact";
  style: "hands_on" | "stage" | "mentorship" | "competition";
  beginnerFriendly: boolean;
}

/**
 * Recommandation transparente Club Discovery (sans profilage sensible).
 */
export function scoreClubMatch(club: Club, answers: DiscoveryAnswers): { score: number; reasons: string[] } {
  let score = 35;
  const reasons: string[] = [];

  if (answers.dimensions.includes(club.dimension)) {
    score += 32;
    reasons.push(t("Correspond directement à vos domaines d'intérêt"));
  }

  const haystack = `${club.name} ${club.mission} ${club.tags.join(" ")}`.toLowerCase();
  if (answers.goal === "build" && /(ia|code|dev|data|robot|cyber|prototype|iot)/.test(haystack)) {
    score += 18;
    reasons.push(t("Fort accent sur la réalisation technique et les projets"));
  } else if (answers.goal === "lead" && /(startup|pitch|carrière|éloquence|finance|leadership)/.test(haystack)) {
    score += 18;
    reasons.push(t("Développe votre posture pro, pitch et leadership"));
  } else if (answers.goal === "create" && /(presse|design|photo|vidéo|mode|chant|danse|talent)/.test(haystack)) {
    score += 18;
    reasons.push(t("Espace idéal pour créer, produire et vous exprimer"));
  } else if (answers.goal === "impact" && /(impact|women|inclusion|mentorat|citoyen|solidaire|échecs)/.test(haystack)) {
    score += 18;
    reasons.push(t("Aligné avec votre envie d'impact collectif et d'inclusion"));
  }

  if (answers.style === "stage" && /(scène|éloquence|pitch|chant|danse|talent|tv)/.test(haystack)) {
    score += 12;
    reasons.push(t("Inclut des prises de parole, scènes ouvertes ou démos"));
  } else if (answers.style === "mentorship" && /(mentor|women|career|startup|ai)/.test(haystack)) {
    score += 12;
    reasons.push(t("Encadrement actif par des mentors et professionnels"));
  } else if (answers.style === "competition" && /(ctf|challenge|hackathon|échecs|concours|talent)/.test(haystack)) {
    score += 12;
    reasons.push(t("Propose des défis, concours ou tournois encadrés"));
  } else if (answers.style === "hands_on") {
    score += 10;
    reasons.push(t("Format ateliers pratiques hebdomadaires"));
  }

  if (answers.beginnerFriendly && (club.isSignature || club.annualFeeFcfa <= 3000)) {
    score += 5;
    reasons.push(t("Parcours accessible aux débutants"));
  }

  return { score: Math.min(99, score), reasons: reasons.slice(0, 3) };
}
