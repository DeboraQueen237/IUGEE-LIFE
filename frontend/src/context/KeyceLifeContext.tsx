"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type {
  AppNotification,
  AttendanceRecord,
  AuditLogEntry,
  CampusEvent,
  Club,
  ClubBudget,
  ClubDimension,
  ExpenseRequest,
  ExpoStand,
  FinancialTransaction,
  ImpactProject,
  Membership,
  OpportunityItem,
  PartnerLead,
  PressArticle,
  PressRubric,
  QRAttendanceToken,
  SponsorNeed,
  TalentPassportData,
  UserAccount,
  UserRole,
} from "@/types";
import {
  DEMO_USERS,
  INITIAL_ARTICLES,
  INITIAL_ATTENDANCES,
  INITIAL_AUDIT_LOGS,
  INITIAL_BUDGETS,
  INITIAL_CLUBS,
  INITIAL_EVENTS,
  INITIAL_EXPENSES,
  INITIAL_EXPO_STANDS,
  INITIAL_IMPACT_PROJECTS,
  INITIAL_MEMBERSHIPS,
  INITIAL_NOTIFICATIONS,
  INITIAL_OPPORTUNITIES,
  INITIAL_PARTNERS,
  INITIAL_SPONSOR_NEEDS,
  INITIAL_TALENT_PASSPORT,
  INITIAL_TRANSACTIONS,
} from "@/lib/seedData";
import { translate as t } from "@/i18n/core";
import {
  canApproveClub,
  canApproveExpense,
  canModeratePress,
  canReviewClub,
  canReviewExpense,
  canScanAttendance,
  generateOpaqueQrToken,
  isGovernance,
} from "@/lib/rules";

const STORAGE_KEY = "keyce_life_state_v1";

export interface ToastItem {
  id: string;
  tone: "success" | "error" | "info" | "warning";
  title: string;
  detail?: string;
}

interface PersistedState {
  currentUserId: string;
  users: UserAccount[];
  clubs: Club[];
  memberships: Membership[];
  events: CampusEvent[];
  qrTokens: QRAttendanceToken[];
  attendances: AttendanceRecord[];
  budgets: ClubBudget[];
  expenses: ExpenseRequest[];
  transactions: FinancialTransaction[];
  partners: PartnerLead[];
  sponsorNeeds: SponsorNeed[];
  articles: PressArticle[];
  opportunities: OpportunityItem[];
  impactProjects: ImpactProject[];
  expoStands: ExpoStand[];
  talentPassport: TalentPassportData;
  auditLogs: AuditLogEntry[];
  notifications: AppNotification[];
  darkMode: boolean;
}

function buildDefaultState(): PersistedState {
  return {
    currentUserId: "u-coord",
    users: DEMO_USERS,
    clubs: INITIAL_CLUBS,
    memberships: INITIAL_MEMBERSHIPS,
    events: INITIAL_EVENTS,
    qrTokens: [],
    attendances: INITIAL_ATTENDANCES,
    budgets: INITIAL_BUDGETS,
    expenses: INITIAL_EXPENSES,
    transactions: INITIAL_TRANSACTIONS,
    partners: INITIAL_PARTNERS,
    sponsorNeeds: INITIAL_SPONSOR_NEEDS,
    articles: INITIAL_ARTICLES,
    opportunities: INITIAL_OPPORTUNITIES,
    impactProjects: INITIAL_IMPACT_PROJECTS,
    expoStands: INITIAL_EXPO_STANDS,
    talentPassport: INITIAL_TALENT_PASSPORT,
    auditLogs: INITIAL_AUDIT_LOGS,
    notifications: INITIAL_NOTIFICATIONS,
    darkMode: false,
  };
}

interface KeyceLifeContextValue extends PersistedState {
  currentUser: UserAccount;
  isOnline: boolean;
  simulatedOffline: boolean;
  setSimulatedOffline: (offline: boolean) => void;
  toasts: ToastItem[];
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<ToastItem, "id">) => void;
  toggleDarkMode: () => void;
  switchUser: (userId: string) => void;
  loginByEmail: (email: string) => { ok: boolean; message: string };
  registerStudentAccount: (input: {
    firstName: string;
    lastName: string;
    email: string;
    programme: string;
    niveau: string;
  }) => { ok: boolean; message: string };
  updateUserRole: (userId: string, newRole: UserRole) => void;
  // Clubs
  proposeClub: (input: {
    name: string;
    tagline: string;
    mission: string;
    description: string;
    dimension: ClubDimension;
    mentorName: string;
    annualFeeFcfa: number;
    estimatedBudgetFcfa: number;
    charterSummary: string;
    programLines: string[];
  }) => { ok: boolean; message: string };
  reviewClubByCoordinator: (clubId: string, decision: "recommend" | "request_changes", comment: string) => void;
  decideClubByBde: (clubId: string, decision: "approve" | "reject" | "suspend" | "archive", comment: string) => void;
  // Memberships
  joinClub: (clubId: string, paymentReference: string, scholarshipRequested: boolean) => void;
  verifyMembershipFee: (membershipId: string) => void;
  // Events & QR
  createEvent: (input: {
    clubId: string | null;
    title: string;
    description: string;
    category: CampusEvent["category"];
    startsAt: string;
    endsAt: string;
    venue: string;
    capacity: number;
    speaker?: string;
  }) => void;
  registerForEvent: (eventId: string) => void;
  cancelEventRegistration: (eventId: string) => void;
  issueQrTokenForEvent: (eventId: string) => QRAttendanceToken | null;
  scanQrToken: (eventId: string, token: string, correctionReason?: string) => { ok: boolean; message: string };
  // Finance
  submitExpense: (input: {
    clubId: string;
    budgetLine: string;
    activityName: string;
    purpose: string;
    amountFcfa: number;
    quoteReference: string;
  }) => void;
  reviewExpense: (expenseId: string, comment: string) => void;
  decideExpense: (expenseId: string, decision: "approve" | "reject", comment: string) => void;
  payExpense: (expenseId: string, receiptReference: string) => void;
  correctTransaction: (transactionId: string, reason: string) => void;
  // Press & Whispers
  submitArticle: (input: {
    rubric: PressRubric;
    title: string;
    body: string;
    isAnonymous: boolean;
    pseudonym?: string;
    clubTag?: string;
  }) => void;
  moderateArticle: (articleId: string, decision: "publish" | "reject" | "retract", note: string) => void;
  // Partners, Opportunities, Impact, Expo, Talent Passport
  updatePartnerStatus: (partnerId: string, status: PartnerLead["status"]) => void;
  addPartnerLead: (input: {
    organization: string;
    domain: string;
    relevance: string;
    publicContact: string;
    targetClub: string;
  }) => void;
  toggleSaveOpportunity: (opportunityId: string) => void;
  endorseImpactProject: (projectId: string) => void;
  checkInExpoStand: (standId: string) => void;
  addPassportSkill: (skill: string) => void;
  addPassportProject: (title: string, clubName: string, role: string) => void;
  // Notifications & Reset
  markAllNotificationsRead: () => void;
  resetDemoState: () => void;
}

const KeyceLifeContext = createContext<KeyceLifeContextValue | null>(null);

export function KeyceLifeProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(buildDefaultState);
  const [hydrated, setHydrated] = useState(false);
  const [browserOnline, setBrowserOnline] = useState(true);
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const isOnline = browserOnline && !simulatedOffline;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        setState((prev) => ({ ...prev, ...parsed }));
      }
    } catch {
      // Ignore malformed storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage full
    }
  }, [state, hydrated]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.classList.toggle("dark", state.darkMode);
  }, [state.darkMode]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setBrowserOnline(navigator.onLine);
    const onOnline = () => setBrowserOnline(true);
    const onOffline = () => setBrowserOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => undefined);
    }
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const currentUser =
    state.users.find((u) => u.id === state.currentUserId) ?? state.users[0];

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((x) => x.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastItem, "id">) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const translated = {
      ...toast,
      title: t(toast.title),
      detail: toast.detail ? t(toast.detail) : toast.detail,
    };
    setToasts((prev) => [...prev.slice(-3), { ...translated, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== id));
    }, 4500);
  }, []);

  const appendAudit = (
    prev: PersistedState,
    actor: UserAccount,
    action: string,
    entityType: string,
    entityId: string,
    summary: string,
    severity: AuditLogEntry["severity"] = "info"
  ): AuditLogEntry[] => {
    const entry: AuditLogEntry = {
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: new Date().toISOString(),
      actorId: actor.id,
      actorName: `${actor.firstName} ${actor.lastName}`,
      actorRole: actor.role,
      action,
      entityType,
      entityId,
      summary,
      severity,
    };
    return [entry, ...prev.auditLogs];
  };

  const toggleDarkMode = useCallback(() => {
    setState((prev) => ({ ...prev, darkMode: !prev.darkMode }));
  }, []);

  const switchUser = useCallback(
    (userId: string) => {
      const target = state.users.find((u) => u.id === userId);
      if (!target) return;
      setState((prev) => ({ ...prev, currentUserId: userId }));
      pushToast({
        tone: "info",
        title: t("Session active : {name}", { name: `${target.firstName} ${target.lastName}` }),
        detail: t("Périmètre RBAC appliqué : {role}", { role: t(target.roleLabel) }),
      });
    },
    [state.users, pushToast]
  );

  const loginByEmail = useCallback(
    (email: string) => {
      const clean = email.trim().toLowerCase();
      const found = state.users.find((u) => u.email.toLowerCase() === clean);
      if (!found) {
        pushToast({ tone: "error", title: "Compte introuvable", detail: "Utilisez un email KEYCE valide ou un profil démo." });
        return { ok: false, message: t("Compte introuvable.") };
      }
      setState((prev) => ({
        ...prev,
        currentUserId: found.id,
        auditLogs: appendAudit(
          prev,
          found,
          "AUTH_LOGIN",
          "User",
          found.id,
          t("Connexion sécurisée de {email}", { email: found.email }),
          "security"
        ),
      }));
      pushToast({ tone: "success", title: t("Bienvenue {name}", { name: found.firstName }), detail: t(found.roleLabel) });
      return { ok: true, message: t("Connecté") };
    },
    [state.users, pushToast]
  );

  const registerStudentAccount = useCallback(
    (input: { firstName: string; lastName: string; email: string; programme: string; niveau: string }) => {
      const cleanEmail = input.email.trim().toLowerCase();
      if (state.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
        return { ok: false, message: t("Un compte existe déjà avec cette adresse email.") };
      }
      const newUser: UserAccount = {
        id: `u-stu-${Date.now()}`,
        email: cleanEmail,
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        role: "student",
        roleLabel: "Étudiant",
        programme: input.programme.trim() || "Licence Informatique & IA",
        niveau: input.niveau.trim() || "L1",
        studentCode: `KYC-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        isActive: true,
        emailVerified: true,
        avatarInitials: `${input.firstName[0] ?? "E"}${input.lastName[0] ?? "K"}`.toUpperCase(),
        accentColor: "#0891B2",
      };
      setState((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
        currentUserId: newUser.id,
        auditLogs: appendAudit(prev, newUser, "AUTH_REGISTER", "User", newUser.id, `Inscription étudiant ${newUser.email}`, "security"),
      }));
      pushToast({ tone: "success", title: "Compte étudiant créé", detail: t("Matricule attribué : {code}", { code: newUser.studentCode ?? "" }) });
      return { ok: true, message: t("Compte créé") };
    },
    [state.users, pushToast]
  );

  const updateUserRole = useCallback(
    (userId: string, newRole: UserRole) => {
      if (currentUser.role !== "super_admin") {
        pushToast({ tone: "error", title: "Action réservée", detail: "Seul le Super Administrateur peut modifier les rôles." });
        return;
      }
      const labels: Record<UserRole, string> = {
        super_admin: "Super Administrateur",
        bde_president: "BDE / Président",
        coordinator: "Coordinatrice Vie Associative",
        club_president: "Président de club",
        club_treasurer: "Trésorier de club",
        student: "Étudiant",
        professional: "Professionnel / Mentor",
      };
      setState((prev) => {
        const target = prev.users.find((u) => u.id === userId);
        if (!target) return prev;
        return {
          ...prev,
          users: prev.users.map((u) => (u.id === userId ? { ...u, role: newRole, roleLabel: labels[newRole] } : u)),
          auditLogs: appendAudit(
            prev,
            currentUser,
            "USER_ROLE_CHANGED",
            "User",
            userId,
            `Rôle de ${target.firstName} ${target.lastName} changé de ${target.role} vers ${newRole}`,
            "security"
          ),
        };
      });
      pushToast({ tone: "success", title: "Rôle mis à jour", detail: "Changement journalisé dans l'audit." });
    },
    [currentUser, pushToast]
  );

  const proposeClub = useCallback(
    (input: {
      name: string;
      tagline: string;
      mission: string;
      description: string;
      dimension: ClubDimension;
      mentorName: string;
      annualFeeFcfa: number;
      estimatedBudgetFcfa: number;
      charterSummary: string;
      programLines: string[];
    }) => {
      const slug = input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
      if (state.clubs.some((c) => c.slug === slug)) {
        pushToast({ tone: "error", title: "Nom déjà utilisé", detail: "Un club portant un nom similaire existe déjà." });
        return { ok: false, message: t("Un club similaire existe déjà.") };
      }
      const id = `club-${slug}-${Date.now().toString(36)}`;
      const newClub: Club = {
        id,
        slug,
        name: input.name.trim().toUpperCase(),
        tagline: input.tagline.trim(),
        mission: input.mission.trim(),
        description: input.description.trim(),
        dimension: input.dimension,
        status: "submitted",
        isPilot: false,
        presidentName: `${currentUser.firstName} ${currentUser.lastName}`,
        treasurerName: "À confirmer après validation",
        mentorName: input.mentorName.trim() || "Référent en cours de prospection",
        meetingSlot: "Vendredi 14h00 - 15h30",
        room: "À attribuer par la coordination",
        annualFeeFcfa: Math.max(0, Math.round(input.annualFeeFcfa)),
        estimatedBudgetFcfa: Math.max(0, Math.round(input.estimatedBudgetFcfa)),
        memberCount: 5,
        femaleParticipationPct: 50,
        charterSummary: input.charterSummary.trim(),
        program8To12Weeks: input.programLines.filter(Boolean),
        activitiesExamples: input.programLines.slice(0, 3),
        partnerTargets: ["À prospecter avec la coordination"],
        tags: [input.dimension, "Nouveau"],
        health: { activities: 70, attendance: 70, deliverables: 70, finance: 80 },
        decisionHistory: [
          {
            id: `dec-${Date.now()}`,
            action: "submitted",
            actorName: `${currentUser.firstName} ${currentUser.lastName}`,
            actorRole: currentUser.role,
            comment: "Proposition de création de club soumise pour examen.",
            at: new Date().toISOString(),
          },
        ],
        createdByUserId: currentUser.id,
      };
      setState((prev) => ({
        ...prev,
        clubs: [newClub, ...prev.clubs],
        auditLogs: appendAudit(prev, currentUser, "CLUB_SUBMITTED", "Club", id, `Proposition du club ${newClub.name}`, "governance"),
        notifications: [
          {
            id: `notif-${Date.now()}`,
            title: `Nouveau club proposé : ${newClub.name}`,
            message: "En attente de revue de complétude par la coordinatrice.",
            createdAt: new Date().toISOString(),
            read: false,
            category: "governance",
            targetRoute: "/clubs",
          },
          ...prev.notifications,
        ],
      }));
      pushToast({ tone: "success", title: "Proposition soumise", detail: t("{name} est transmis à la coordinatrice.", { name: newClub.name }) });
      return { ok: true, message: t("Proposition enregistrée") };
    },
    [state.clubs, currentUser, pushToast]
  );

  const reviewClubByCoordinator = useCallback(
    (clubId: string, decision: "recommend" | "request_changes", comment: string) => {
      if (!canReviewClub(currentUser.role)) {
        pushToast({ tone: "error", title: "Accès refusé", detail: "Action réservée à la coordinatrice ou au super admin." });
        return;
      }
      setState((prev) => {
        const club = prev.clubs.find((c) => c.id === clubId);
        if (!club) return prev;
        const nextStatus = decision === "recommend" ? "coordinator_reviewed" : "changes_requested";
        return {
          ...prev,
          clubs: prev.clubs.map((c) =>
            c.id === clubId
              ? {
                  ...c,
                  status: nextStatus,
                  decisionHistory: [
                    ...c.decisionHistory,
                    {
                      id: `dec-${Date.now()}`,
                      action: decision,
                      actorName: `${currentUser.firstName} ${currentUser.lastName}`,
                      actorRole: currentUser.role,
                      comment: comment || (decision === "recommend" ? "Dossier complet recommandé au BDE" : "Corrections demandées"),
                      at: new Date().toISOString(),
                    },
                  ],
                }
              : c
          ),
          auditLogs: appendAudit(
            prev,
            currentUser,
            decision === "recommend" ? "CLUB_COORDINATOR_RECOMMENDED" : "CLUB_CHANGES_REQUESTED",
            "Club",
            clubId,
            `${club.name} : ${comment || decision}`,
            "governance"
          ),
        };
      });
      pushToast({
        tone: "success",
        title: decision === "recommend" ? "Club recommandé au BDE" : "Corrections demandées",
        detail: "Décision ajoutée à l'historique et au journal d'audit.",
      });
    },
    [currentUser, pushToast]
  );

  const decideClubByBde = useCallback(
    (clubId: string, decision: "approve" | "reject" | "suspend" | "archive", comment: string) => {
      if (!canApproveClub(currentUser.role)) {
        pushToast({ tone: "error", title: "Permission insuffisante", detail: "Seul le BDE / Président ou Super Admin peut statuer." });
        return;
      }
      const statusMap = { approve: "active", reject: "rejected", suspend: "suspended", archive: "archived" } as const;
      setState((prev) => {
        const club = prev.clubs.find((c) => c.id === clubId);
        if (!club) return prev;
        const nextStatus = statusMap[decision];
        const hasBudget = prev.budgets.some((b) => b.clubId === clubId);
        const nextBudgets =
          decision === "approve" && !hasBudget
            ? [
                ...prev.budgets,
                {
                  id: `bud-${clubId}`,
                  clubId,
                  clubName: club.name,
                  period: "2026-2027 S1",
                  approvedFcfa: club.estimatedBudgetFcfa || 150000,
                  committedFcfa: 0,
                  paidFcfa: 0,
                },
              ]
            : prev.budgets;

        return {
          ...prev,
          clubs: prev.clubs.map((c) =>
            c.id === clubId
              ? {
                  ...c,
                  status: nextStatus,
                  foundedAt: decision === "approve" ? c.foundedAt || new Date().toISOString().slice(0, 10) : c.foundedAt,
                  decisionHistory: [
                    ...c.decisionHistory,
                    {
                      id: `dec-${Date.now()}`,
                      action: decision,
                      actorName: `${currentUser.firstName} ${currentUser.lastName}`,
                      actorRole: currentUser.role,
                      comment: comment || `Décision institutionnelle : ${decision}`,
                      at: new Date().toISOString(),
                    },
                  ],
                }
              : c
          ),
          budgets: nextBudgets,
          auditLogs: appendAudit(
            prev,
            currentUser,
            `CLUB_${decision.toUpperCase()}`,
            "Club",
            clubId,
            `Statut ${nextStatus} appliqué sur ${club.name}`,
            "governance"
          ),
        };
      });
      pushToast({ tone: "success", title: "Décision institutionnelle enregistrée", detail: "Statut du club et audit mis à jour." });
    },
    [currentUser, pushToast]
  );

  const joinClub = useCallback(
    (clubId: string, paymentReference: string, scholarshipRequested: boolean) => {
      const club = state.clubs.find((c) => c.id === clubId && c.status === "active");
      if (!club) {
        pushToast({ tone: "error", title: "Adhésion impossible", detail: "Ce club n'est pas encore actif." });
        return;
      }
      if (state.memberships.some((m) => m.clubId === clubId && m.studentId === currentUser.id)) {
        pushToast({ tone: "warning", title: "Déjà inscrit", detail: t("Vous avez déjà une adhésion pour {name}.", { name: club.name }) });
        return;
      }
      const needsFee = club.annualFeeFcfa > 0 && !scholarshipRequested;
      const newMembership: Membership = {
        id: `mem-${Date.now()}`,
        studentId: currentUser.id,
        studentName: `${currentUser.firstName} ${currentUser.lastName}`,
        clubId: club.id,
        clubName: club.name,
        status: needsFee ? "pending" : "active",
        feeStatus: needsFee ? "pending_verification" : "not_required",
        declaredAmountFcfa: needsFee ? club.annualFeeFcfa : 0,
        paymentReference: paymentReference.trim() || (scholarshipRequested ? "DEMANDE-EXONERATION" : "DECLARATION-MANUELLE"),
        scholarshipRequested,
        receiptNumber: needsFee ? undefined : `REC-KL-${Math.floor(100000 + Math.random() * 900000)}`,
        joinedAt: new Date().toISOString(),
        expiresAt: "2027-07-31",
      };
      setState((prev) => ({
        ...prev,
        memberships: [newMembership, ...prev.memberships],
        clubs: prev.clubs.map((c) => (c.id === clubId ? { ...c, memberCount: c.memberCount + 1 } : c)),
        auditLogs: appendAudit(
          prev,
          currentUser,
          "MEMBERSHIP_CREATED",
          "Membership",
          newMembership.id,
          `Adhésion à ${club.name} (${needsFee ? "cotisation en attente de vérification" : "exonéré/gratuit"})`,
          "info"
        ),
      }));
      pushToast({
        tone: "success",
        title: t("Demande envoyée à {name}", { name: club.name }),
        detail: needsFee
          ? "Paiement manuel enregistré : en attente de vérification par le trésorier."
          : "Adhésion active immédiatement.",
      });
    },
    [state.clubs, state.memberships, currentUser, pushToast]
  );

  const verifyMembershipFee = useCallback(
    (membershipId: string) => {
      if (!isOnline) {
        pushToast({ tone: "error", title: "Mode hors-ligne actif", detail: "Aucune validation financière n'est autorisée hors ligne (Section 11)." });
        return;
      }
      if (!canScanAttendance(currentUser.role)) {
        pushToast({ tone: "error", title: "Accès refusé", detail: "Seul un trésorier, président ou la gouvernance peut confirmer une cotisation." });
        return;
      }
      const target = state.memberships.find((m) => m.id === membershipId);
      if (!target) return;
      if (target.studentId === currentUser.id) {
        pushToast({ tone: "error", title: "Auto-validation bloquée", detail: "Vous ne pouvez pas vérifier votre propre cotisation." });
        return;
      }
      const receipt = `REC-KL-2026-${Math.floor(1000 + Math.random() * 9000)}`;
      setState((prev) => ({
        ...prev,
        memberships: prev.memberships.map((m) =>
          m.id === membershipId
            ? {
                ...m,
                status: "active",
                feeStatus: "verified",
                receiptNumber: receipt,
                verifiedByName: `${currentUser.firstName} ${currentUser.lastName}`,
              }
            : m
        ),
        transactions:
          target.declaredAmountFcfa > 0
            ? [
                {
                  id: `tx-${Date.now()}`,
                  reference: `TX-KL-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
                  clubId: target.clubId,
                  clubName: target.clubName,
                  type: "fee",
                  amountFcfa: target.declaredAmountFcfa,
                  description: `Cotisation vérifiée ${target.studentName} (${receipt})`,
                  occurredAt: new Date().toISOString(),
                  verifiedByName: `${currentUser.firstName} ${currentUser.lastName}`,
                },
                ...prev.transactions,
              ]
            : prev.transactions,
        auditLogs: appendAudit(
          prev,
          currentUser,
          "MEMBERSHIP_FEE_VERIFIED",
          "Membership",
          membershipId,
          `Cotisation vérifiée et reçu ${receipt} généré pour ${target.studentName}`,
          "finance"
        ),
      }));
      pushToast({ tone: "success", title: "Cotisation confirmée", detail: t("Reçu officiel généré : {receipt}", { receipt }) });
    },
    [isOnline, currentUser, state.memberships, pushToast]
  );

  const createEvent = useCallback(
    (input: {
      clubId: string | null;
      title: string;
      description: string;
      category: CampusEvent["category"];
      startsAt: string;
      endsAt: string;
      venue: string;
      capacity: number;
      speaker?: string;
    }) => {
      const club = input.clubId ? state.clubs.find((c) => c.id === input.clubId) : null;
      const evt: CampusEvent = {
        id: `evt-${Date.now()}`,
        clubId: input.clubId,
        clubName: club ? club.name : "BDE KEYCE",
        title: input.title.trim(),
        description: input.description.trim(),
        category: input.category,
        startsAt: input.startsAt,
        endsAt: input.endsAt,
        venue: input.venue.trim(),
        capacity: Math.max(1, input.capacity),
        speaker: input.speaker?.trim(),
        organizerId: currentUser.id,
        status: "published",
        registeredUserIds: [currentUser.id],
        waitlistUserIds: [],
      };
      setState((prev) => ({
        ...prev,
        events: [evt, ...prev.events],
        auditLogs: appendAudit(prev, currentUser, "EVENT_CREATED", "Event", evt.id, `Événement publié : ${evt.title}`, "info"),
      }));
      pushToast({ tone: "success", title: "Événement publié", detail: t("{title} est ouvert aux inscriptions.", { title: evt.title }) });
    },
    [state.clubs, currentUser, pushToast]
  );

  const registerForEvent = useCallback(
    (eventId: string) => {
      const evt = state.events.find((e) => e.id === eventId);
      if (!evt) return;
      if (evt.registeredUserIds.includes(currentUser.id) || evt.waitlistUserIds.includes(currentUser.id)) {
        pushToast({ tone: "warning", title: "Inscription déjà enregistrée", detail: "Anti-doublon actif : vous êtes déjà inscrit." });
        return;
      }
      const hasSeat = evt.registeredUserIds.length < evt.capacity;
      setState((prev) => ({
        ...prev,
        events: prev.events.map((e) =>
          e.id === eventId
            ? {
                ...e,
                registeredUserIds: hasSeat ? [...e.registeredUserIds, currentUser.id] : e.registeredUserIds,
                waitlistUserIds: hasSeat ? e.waitlistUserIds : [...e.waitlistUserIds, currentUser.id],
              }
            : e
        ),
        auditLogs: appendAudit(
          prev,
          currentUser,
          hasSeat ? "EVENT_REGISTERED" : "EVENT_WAITLISTED",
          "Event",
          eventId,
          `${currentUser.firstName} ${currentUser.lastName} : ${hasSeat ? "place confirmée" : "placé en liste d'attente"}`,
          "info"
        ),
      }));
      pushToast({
        tone: hasSeat ? "success" : "warning",
        title: hasSeat ? "Place confirmée" : "Capacité atteinte — Liste d'attente",
        detail: hasSeat ? "Générez votre QR de présence sans PII le jour J." : "Vous serez notifié dès qu'une place se libère.",
      });
    },
    [state.events, currentUser, pushToast]
  );

  const cancelEventRegistration = useCallback(
    (eventId: string) => {
      setState((prev) => ({
        ...prev,
        events: prev.events.map((e) => {
          if (e.id !== eventId) return e;
          const wasRegistered = e.registeredUserIds.includes(currentUser.id);
          const remainingReg = e.registeredUserIds.filter((id) => id !== currentUser.id);
          const remainingWait = e.waitlistUserIds.filter((id) => id !== currentUser.id);
          // Promouvoir automatiquement le premier de la liste d'attente
          if (wasRegistered && remainingWait.length > 0 && remainingReg.length < e.capacity) {
            const promoted = remainingWait[0];
            return {
              ...e,
              registeredUserIds: [...remainingReg, promoted],
              waitlistUserIds: remainingWait.slice(1),
            };
          }
          return { ...e, registeredUserIds: remainingReg, waitlistUserIds: remainingWait };
        }),
      }));
      pushToast({ tone: "info", title: "Inscription annulée", detail: "Si une liste d'attente existe, le premier inscrit est automatiquement promu." });
    },
    [currentUser.id, pushToast]
  );

  const issueQrTokenForEvent = useCallback(
    (eventId: string): QRAttendanceToken | null => {
      const token = generateOpaqueQrToken("ATT");
      const now = Date.now();
      const record: QRAttendanceToken = {
        token,
        eventId,
        studentId: currentUser.id,
        createdAt: new Date(now).toISOString(),
        expiresAt: new Date(now + 15 * 60 * 1000).toISOString(),
      };
      setState((prev) => ({
        ...prev,
        qrTokens: [record, ...prev.qrTokens.slice(0, 40)],
      }));
      pushToast({
        tone: "success",
        title: "QR de présence généré (15 min)",
        detail: "Jeton opaque cryptographique : aucune donnée personnelle exposée.",
      });
      return record;
    },
    [currentUser.id, pushToast]
  );

  const scanQrToken = useCallback(
    (eventId: string, tokenValue: string, correctionReason?: string): { ok: boolean; message: string } => {
      if (!canScanAttendance(currentUser.role)) {
        const msg = t("Seul un responsable habilité peut scanner les présences.");
        pushToast({ tone: "error", title: "Scan refusé", detail: msg });
        return { ok: false, message: msg };
      }
      const cleanToken = tokenValue.trim().toUpperCase();
      const qr = state.qrTokens.find((q) => q.token === cleanToken && q.eventId === eventId);
      if (!qr) {
        const msg = t("Jeton QR introuvable ou associé à un autre événement.");
        pushToast({ tone: "error", title: "Jeton invalide", detail: msg });
        return { ok: false, message: msg };
      }
      if (new Date(qr.expiresAt).getTime() < Date.now() && !correctionReason?.trim()) {
        const msg = t("Jeton expiré (durée max 15 min). Demandez un nouveau QR ou saisissez une correction motivée.");
        pushToast({ tone: "error", title: "QR expiré", detail: msg });
        return { ok: false, message: msg };
      }
      const event = state.events.find((e) => e.id === eventId);
      const student = state.users.find((u) => u.id === qr.studentId);
      const existing = state.attendances.find((a) => a.eventId === eventId && a.studentId === qr.studentId);
      if (existing) {
        if (!correctionReason?.trim()) {
          const msg = t("Doublon bloqué : la présence de cet étudiant est déjà validée pour cet événement.");
          pushToast({ tone: "warning", title: "Doublon détecté", detail: msg });
          return { ok: false, message: msg };
        }
        setState((prev) => ({
          ...prev,
          attendances: prev.attendances.map((a) =>
            a.id === existing.id
              ? {
                  ...a,
                  scannedByName: `${currentUser.firstName} ${currentUser.lastName}`,
                  correctionReason: correctionReason.trim(),
                }
              : a
          ),
          auditLogs: appendAudit(
            prev,
            currentUser,
            "ATTENDANCE_CORRECTED",
            "Attendance",
            existing.id,
            `Correction motivée sur ${event?.title ?? eventId} : ${correctionReason.trim()}`,
            "security"
          ),
        }));
        pushToast({ tone: "info", title: "Correction auditée enregistrée", detail: "Traçabilité inscrite au journal d'audit." });
        return { ok: true, message: t("Correction auditée enregistrée.") };
      }

      const att: AttendanceRecord = {
        id: `att-${Date.now()}`,
        eventId,
        eventTitle: event?.title ?? "Événement KEYCE",
        studentId: qr.studentId,
        studentName: student ? `${student.firstName} ${student.lastName}` : "Étudiant KEYCE",
        scannedByName: `${currentUser.firstName} ${currentUser.lastName}`,
        scannedAt: new Date().toISOString(),
        correctionReason: correctionReason?.trim() || undefined,
      };
      setState((prev) => ({
        ...prev,
        attendances: [att, ...prev.attendances],
        auditLogs: appendAudit(
          prev,
          currentUser,
          "ATTENDANCE_SCANNED",
          "Attendance",
          att.id,
          `Présence validée par QR opaque pour ${att.eventTitle}`,
          "info"
        ),
      }));
      pushToast({ tone: "success", title: "Présence enregistrée", detail: t("{name} pointé avec succès.", { name: att.studentName }) });
      return { ok: true, message: t("Présence validée.") };
    },
    [currentUser, state.qrTokens, state.events, state.users, state.attendances, pushToast]
  );

  const submitExpense = useCallback(
    (input: {
      clubId: string;
      budgetLine: string;
      activityName: string;
      purpose: string;
      amountFcfa: number;
      quoteReference: string;
    }) => {
      if (!isOnline) {
        pushToast({ tone: "error", title: "Opération financière bloquée hors ligne", detail: "Reconnectez-vous au réseau pour soumettre une demande de dépense." });
        return;
      }
      const club = state.clubs.find((c) => c.id === input.clubId);
      if (!club) return;
      const exp: ExpenseRequest = {
        id: `exp-${Date.now()}`,
        clubId: club.id,
        clubName: club.name,
        requestedById: currentUser.id,
        requestedByName: `${currentUser.firstName} ${currentUser.lastName}`,
        budgetLine: input.budgetLine.trim(),
        activityName: input.activityName.trim(),
        purpose: input.purpose.trim(),
        amountFcfa: Math.max(100, Math.round(input.amountFcfa)),
        quoteReference: input.quoteReference.trim() || "DEVIS-EN-COURS",
        status: "submitted",
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        expenses: [exp, ...prev.expenses],
        auditLogs: appendAudit(
          prev,
          currentUser,
          "EXPENSE_SUBMITTED",
          "ExpenseRequest",
          exp.id,
          `Demande ${exp.amountFcfa} FCFA pour ${club.name} (${exp.activityName})`,
          "finance"
        ),
      }));
      pushToast({ tone: "success", title: "Demande de dépense soumise", detail: "Transmise à la coordinatrice pour examen." });
    },
    [isOnline, state.clubs, currentUser, pushToast]
  );

  const reviewExpense = useCallback(
    (expenseId: string, comment: string) => {
      if (!isOnline) {
        pushToast({ tone: "error", title: "Mode hors ligne", detail: "Aucune opération financière n'est permise hors ligne." });
        return;
      }
      const exp = state.expenses.find((e) => e.id === expenseId);
      if (!exp) return;
      const check = canReviewExpense(currentUser, exp);
      if (!check.allowed) {
        pushToast({ tone: "error", title: "Contrôle sécurité", detail: check.reason });
        return;
      }
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) =>
          e.id === expenseId
            ? {
                ...e,
                status: "coordinator_recommended",
                coordinatorComment: comment.trim() || "Conforme au budget et pièces vérifiées",
                reviewedByName: `${currentUser.firstName} ${currentUser.lastName}`,
              }
            : e
        ),
        auditLogs: appendAudit(
          prev,
          currentUser,
          "EXPENSE_REVIEWED",
          "ExpenseRequest",
          expenseId,
          `Recommandation coordinatrice sur ${exp.clubName} (${exp.amountFcfa} FCFA)`,
          "finance"
        ),
      }));
      pushToast({ tone: "success", title: "Recommandation enregistrée", detail: "La demande attend la validation finale du BDE." });
    },
    [isOnline, state.expenses, currentUser, pushToast]
  );

  const decideExpense = useCallback(
    (expenseId: string, decision: "approve" | "reject", comment: string) => {
      if (!isOnline) {
        pushToast({ tone: "error", title: "Mode hors ligne", detail: "Aucune validation financière n'est autorisée hors ligne." });
        return;
      }
      const exp = state.expenses.find((e) => e.id === expenseId);
      if (!exp) return;
      const check = canApproveExpense(currentUser, exp);
      if (!check.allowed) {
        pushToast({ tone: "error", title: "Ségrégation des tâches appliquée", detail: check.reason });
        return;
      }
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) =>
          e.id === expenseId
            ? {
                ...e,
                status: decision === "approve" ? "approved" : "rejected",
                approvalComment: comment.trim() || (decision === "approve" ? "Approuvé par le BDE" : "Rejeté"),
                approvedByName: `${currentUser.firstName} ${currentUser.lastName}`,
              }
            : e
        ),
        budgets:
          decision === "approve"
            ? prev.budgets.map((b) =>
                b.clubId === exp.clubId ? { ...b, committedFcfa: b.committedFcfa + exp.amountFcfa } : b
              )
            : prev.budgets,
        auditLogs: appendAudit(
          prev,
          currentUser,
          decision === "approve" ? "EXPENSE_APPROVED" : "EXPENSE_REJECTED",
          "ExpenseRequest",
          expenseId,
          `Décision BDE (${decision}) sur ${exp.amountFcfa} FCFA — ${comment || "sans commentaire"}`,
          "finance"
        ),
      }));
      pushToast({
        tone: decision === "approve" ? "success" : "warning",
        title: decision === "approve" ? "Dépense approuvée" : "Dépense rejetée",
        detail: "Budget engagé et journal d'audit mis à jour.",
      });
    },
    [isOnline, state.expenses, currentUser, pushToast]
  );

  const payExpense = useCallback(
    (expenseId: string, receiptReference: string) => {
      if (!isOnline) {
        pushToast({ tone: "error", title: "Mode hors ligne", detail: "Paiement interdit hors connexion." });
        return;
      }
      if (currentUser.role !== "bde_president" && currentUser.role !== "super_admin") {
        pushToast({ tone: "error", title: "Accès refusé", detail: "Seule une personne financièrement habilitée peut enregistrer le paiement." });
        return;
      }
      const exp = state.expenses.find((e) => e.id === expenseId);
      if (!exp || exp.status !== "approved") {
        pushToast({ tone: "error", title: "Règle financière", detail: "Une dépense ne peut jamais être payée sans approbation préalable." });
        return;
      }
      const ref = receiptReference.trim();
      const tx: FinancialTransaction = {
        id: `tx-${Date.now()}`,
        reference: `TX-KL-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        clubId: exp.clubId,
        clubName: exp.clubName,
        type: "expense",
        amountFcfa: -exp.amountFcfa,
        description: `Paiement dépense ${exp.activityName}${ref ? ` (Justificatif ${ref})` : ""}`,
        occurredAt: new Date().toISOString(),
        verifiedByName: `${currentUser.firstName} ${currentUser.lastName}`,
      };
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) =>
          e.id === expenseId
            ? { ...e, status: ref ? "closed" : "paid", receiptReference: ref || undefined }
            : e
        ),
        budgets: prev.budgets.map((b) =>
          b.clubId === exp.clubId
            ? {
                ...b,
                committedFcfa: Math.max(0, b.committedFcfa - exp.amountFcfa),
                paidFcfa: b.paidFcfa + exp.amountFcfa,
              }
            : b
        ),
        transactions: [tx, ...prev.transactions],
        auditLogs: appendAudit(
          prev,
          currentUser,
          ref ? "EXPENSE_CLOSED" : "EXPENSE_PAID",
          "FinancialTransaction",
          tx.reference,
          `Décaissement ${exp.amountFcfa} FCFA pour ${exp.clubName} (${tx.reference})`,
          "finance"
        ),
      }));
      pushToast({
        tone: "success",
        title: ref ? "Dépense payée et clôturée" : "Paiement enregistré",
        detail: t("Écriture immuable {ref} créée.", { ref: tx.reference }),
      });
    },
    [isOnline, currentUser, state.expenses, pushToast]
  );

  const correctTransaction = useCallback(
    (transactionId: string, reason: string) => {
      if (!isOnline) {
        pushToast({ tone: "error", title: "Mode hors ligne", detail: "Aucune opération comptable hors connexion." });
        return;
      }
      if (currentUser.role !== "bde_president" && currentUser.role !== "super_admin") {
        pushToast({ tone: "error", title: "Permission insuffisante", detail: "Seul le BDE ou Super Admin peut émettre une écriture corrective." });
        return;
      }
      const orig = state.transactions.find((x) => x.id === transactionId);
      if (!orig) return;
      if (!reason.trim()) {
        pushToast({ tone: "error", title: "Motif obligatoire", detail: "Une écriture corrective exige un motif écrit." });
        return;
      }
      const correction: FinancialTransaction = {
        id: `tx-corr-${Date.now()}`,
        reference: `CORR-KL-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
        clubId: orig.clubId,
        clubName: orig.clubName,
        type: "correction",
        amountFcfa: -orig.amountFcfa,
        description: `Contre-passation de ${orig.reference} : ${reason.trim()}`,
        occurredAt: new Date().toISOString(),
        verifiedByName: `${currentUser.firstName} ${currentUser.lastName}`,
        correctsTransactionId: orig.id,
      };
      setState((prev) => ({
        ...prev,
        transactions: [correction, ...prev.transactions],
        auditLogs: appendAudit(
          prev,
          currentUser,
          "TRANSACTION_CORRECTED",
          "FinancialTransaction",
          correction.reference,
          `Écriture corrective ${correction.reference} annulant ${orig.reference} (${reason.trim()})`,
          "finance"
        ),
      }));
      pushToast({
        tone: "info",
        title: "Écriture corrective enregistrée",
        detail: "L'opération initiale reste intacte pour la piste d'audit.",
      });
    },
    [isOnline, currentUser, state.transactions, pushToast]
  );

  const submitArticle = useCallback(
    (input: {
      rubric: PressRubric;
      title: string;
      body: string;
      isAnonymous: boolean;
      pseudonym?: string;
      clubTag?: string;
    }) => {
      const isWhispers = input.rubric === "keyce_whispers" || input.isAnonymous;
      const art: PressArticle = {
        id: `art-${Date.now()}`,
        rubric: input.rubric,
        title: input.title.trim(),
        excerpt: input.body.trim().slice(0, 140) + (input.body.length > 140 ? "..." : ""),
        body: input.body.trim(),
        authorId: currentUser.id,
        displayAuthor: isWhispers
          ? `${input.pseudonym?.trim() || "Anonyme"} (en modération)`
          : `${currentUser.firstName} ${currentUser.lastName}`,
        isAnonymous: isWhispers,
        pseudonym: input.pseudonym?.trim(),
        moderationStatus: "pending_moderation",
        createdAt: new Date().toISOString(),
        readTimeMin: Math.max(1, Math.ceil(input.body.split(/\s+/).length / 180)),
        views: 0,
        clubTag: input.clubTag,
      };
      setState((prev) => ({
        ...prev,
        articles: [art, ...prev.articles],
        auditLogs: appendAudit(
          prev,
          currentUser,
          "PRESS_SUBMITTED",
          "Article",
          art.id,
          `Soumission ${art.rubric} placée en file de modération préalable`,
          "governance"
        ),
      }));
      pushToast({
        tone: "success",
        title: isWhispers ? "Whisper envoyé en modération" : "Article soumis à la rédaction",
        detail: "Conformément à la charte éditoriale, une validation humaine précède toute publication.",
      });
    },
    [currentUser, pushToast]
  );

  const moderateArticle = useCallback(
    (articleId: string, decision: "publish" | "reject" | "retract", note: string) => {
      if (!canModeratePress(currentUser.role)) {
        pushToast({ tone: "error", title: "Accès réservé", detail: "Seule la rédaction habilitée / gouvernance peut modérer." });
        return;
      }
      const nextStatus =
        decision === "publish" ? "published" : decision === "retract" ? "retracted" : "rejected";
      setState((prev) => ({
        ...prev,
        articles: prev.articles.map((a) =>
          a.id === articleId
            ? {
                ...a,
                moderationStatus: nextStatus,
                moderationNote: note.trim() || `Décision : ${decision}`,
                moderatedByName: `${currentUser.firstName} ${currentUser.lastName}`,
                displayAuthor: a.isAnonymous
                  ? `${a.pseudonym || "Étudiant anonyme"} (${decision === "publish" ? "modéré" : nextStatus})`
                  : a.displayAuthor,
                publishedAt: decision === "publish" ? new Date().toISOString() : a.publishedAt,
              }
            : a
        ),
        auditLogs: appendAudit(
          prev,
          currentUser,
          `PRESS_${decision.toUpperCase()}`,
          "Article",
          articleId,
          `Modération KEYCE PRESS (${decision}) : ${note || "charte appliquée"}`,
          "governance"
        ),
      }));
      pushToast({ tone: "success", title: "Modération appliquée", detail: t("Statut mis à jour : {status}.", { status: nextStatus }) });
    },
    [currentUser, pushToast]
  );

  const updatePartnerStatus = useCallback(
    (partnerId: string, status: PartnerLead["status"]) => {
      if (!isGovernance(currentUser.role)) {
        pushToast({ tone: "error", title: "Accès réservé", detail: "Seule la coordination/BDE met à jour le pipeline partenaires." });
        return;
      }
      setState((prev) => ({
        ...prev,
        partners: prev.partners.map((p) => (p.id === partnerId ? { ...p, status } : p)),
        auditLogs: appendAudit(prev, currentUser, "PARTNER_STATUS_UPDATED", "PartnerLead", partnerId, `Statut partenaire : ${status}`, "governance"),
      }));
      pushToast({ tone: "success", title: "Statut partenaire mis à jour" });
    },
    [currentUser, pushToast]
  );

  const addPartnerLead = useCallback(
    (input: { organization: string; domain: string; relevance: string; publicContact: string; targetClub: string }) => {
      const lead: PartnerLead = {
        id: `part-${Date.now()}`,
        organization: input.organization.trim(),
        domain: input.domain.trim(),
        relevance: input.relevance.trim(),
        publicContact: input.publicContact.trim(),
        status: "to_qualify",
        consentVerified: false,
        targetClubs: [input.targetClub],
        upcomingInterventions: [],
      };
      setState((prev) => ({
        ...prev,
        partners: [lead, ...prev.partners],
        auditLogs: appendAudit(prev, currentUser, "PARTNER_LEAD_ADDED", "PartnerLead", lead.id, `Nouvelle piste : ${lead.organization}`, "info"),
      }));
      pushToast({ tone: "success", title: "Piste partenaire ajoutée", detail: "Statut initial : À qualifier (contact à vérifier)." });
    },
    [currentUser, pushToast]
  );

  const toggleSaveOpportunity = useCallback(
    (opportunityId: string) => {
      setState((prev) => ({
        ...prev,
        opportunities: prev.opportunities.map((o) => {
          if (o.id !== opportunityId) return o;
          const exists = o.savedByUserIds.includes(currentUser.id);
          return {
            ...o,
            savedByUserIds: exists
              ? o.savedByUserIds.filter((id) => id !== currentUser.id)
              : [...o.savedByUserIds, currentUser.id],
          };
        }),
      }));
    },
    [currentUser.id]
  );

  const endorseImpactProject = useCallback(
    (projectId: string) => {
      setState((prev) => ({
        ...prev,
        impactProjects: prev.impactProjects.map((p) =>
          p.id === projectId ? { ...p, endorsements: p.endorsements + 1 } : p
        ),
      }));
      pushToast({ tone: "success", title: "Soutien enregistré sur l'Impact Wall" });
    },
    [pushToast]
  );

  const checkInExpoStand = useCallback(
    (standId: string) => {
      setState((prev) => ({
        ...prev,
        expoStands: prev.expoStands.map((s) =>
          s.id === standId ? { ...s, visitorsCount: s.visitorsCount + 1 } : s
        ),
      }));
      pushToast({ tone: "success", title: "Visite de stand enregistrée", detail: "QR découverte scanné sur KEYCE CLUB EXPO." });
    },
    [pushToast]
  );

  const addPassportSkill = useCallback(
    (skill: string) => {
      const clean = skill.trim();
      if (!clean) return;
      setState((prev) => ({
        ...prev,
        talentPassport: {
          ...prev.talentPassport,
          skills: prev.talentPassport.skills.includes(clean)
            ? prev.talentPassport.skills
            : [...prev.talentPassport.skills, clean],
        },
      }));
      pushToast({ tone: "success", title: "Compétence ajoutée au Talent Passport" });
    },
    [pushToast]
  );

  const addPassportProject = useCallback(
    (title: string, clubName: string, role: string) => {
      if (!title.trim()) return;
      setState((prev) => ({
        ...prev,
        talentPassport: {
          ...prev.talentPassport,
          projects: [
            {
              id: `tp-${Date.now()}`,
              title: title.trim(),
              clubName: clubName.trim() || "KEYCE CAMPUS LIFE",
              role: role.trim() || "Contributeur",
              date: "Décembre 2026",
              verified: false,
            },
            ...prev.talentPassport.projects,
          ],
        },
      }));
      pushToast({ tone: "success", title: "Réalisation ajoutée au portfolio" });
    },
    [pushToast]
  );

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const resetDemoState = useCallback(() => {
    const fresh = buildDefaultState();
    setState(fresh);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    pushToast({ tone: "info", title: "Environnement de démonstration réinitialisé" });
  }, [pushToast]);

  return (
    <KeyceLifeContext.Provider
      value={{
        ...state,
        currentUser,
        isOnline,
        simulatedOffline,
        setSimulatedOffline,
        toasts,
        dismissToast,
        pushToast,
        toggleDarkMode,
        switchUser,
        loginByEmail,
        registerStudentAccount,
        updateUserRole,
        proposeClub,
        reviewClubByCoordinator,
        decideClubByBde,
        joinClub,
        verifyMembershipFee,
        createEvent,
        registerForEvent,
        cancelEventRegistration,
        issueQrTokenForEvent,
        scanQrToken,
        submitExpense,
        reviewExpense,
        decideExpense,
        payExpense,
        correctTransaction,
        submitArticle,
        moderateArticle,
        updatePartnerStatus,
        addPartnerLead,
        toggleSaveOpportunity,
        endorseImpactProject,
        checkInExpoStand,
        addPassportSkill,
        addPassportProject,
        markAllNotificationsRead,
        resetDemoState,
      }}
    >
      {children}
    </KeyceLifeContext.Provider>
  );
}

export function useKeyceLife() {
  const ctx = useContext(KeyceLifeContext);
  if (!ctx) {
    throw new Error("useKeyceLife must be used inside KeyceLifeProvider");
  }
  return ctx;
}
