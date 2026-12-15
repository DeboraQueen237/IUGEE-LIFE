"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type {
  AppNotification,
  AttendanceRecord,
  AuditLogEntry,
  CampusEvent,
  Club,
  ClubBudget,
  ClubDimension,
  DataMode,
  EmailDispatchReceipt,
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
import {
  evaluatePasswordStrength,
  generateSecurePassword,
  hashPasswordSalted,
} from "@/lib/security";
import { getActiveLang, translate as t } from "@/i18n/core";

const DARK_MODE_KEY = "keyce_life_dark_mode_v2";
const STORAGE_DEV_KEY = "keyce_life_dev_sandbox_v2";

export type DatabaseStatus = "checking" | "connected" | "not_configured" | "error";

export interface ToastItem {
  id: string;
  tone: "success" | "error" | "info" | "warning";
  title: string;
  detail?: string;
}

interface PersistedState {
  currentUserId: string;
  isAuthenticated: boolean;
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
  emailReceipts: EmailDispatchReceipt[];
  darkMode: boolean;
}

const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: "Super Administrateur",
  bde_president: "BDE / Président",
  coordinator: "Coordinatrice Vie Associative",
  club_president: "Président de club",
  club_treasurer: "Trésorier de club",
  student: "Étudiant",
  professional: "Professionnel / Mentor",
};

const ROLE_COLORS: Record<UserRole, string> = {
  super_admin: "#172554",
  bde_president: "#312E81",
  coordinator: "#6D28D9",
  club_president: "#7C3AED",
  club_treasurer: "#D97706",
  student: "#0891B2",
  professional: "#059669",
};

const GUEST_PLACEHOLDER_USER: UserAccount = {
  id: "u-guest",
  email: "",
  firstName: "Visiteur",
  lastName: "KEYCE",
  role: "student",
  roleLabel: "Étudiant",
  avatarIsPublic: true,
  mustChangePassword: false,
  isActive: false,
  emailVerified: false,
  avatarInitials: "KL",
  accentColor: "#172554",
};

function buildEmptyUnauthenticatedState(): PersistedState {
  return {
    currentUserId: "",
    isAuthenticated: false,
    users: [],
    clubs: [],
    memberships: [],
    events: [],
    qrTokens: [],
    attendances: [],
    budgets: [],
    expenses: [],
    transactions: [],
    partners: [],
    sponsorNeeds: [],
    articles: [],
    opportunities: [],
    impactProjects: [],
    expoStands: [],
    talentPassport: {
      studentId: "",
      studentCode: "",
      headline: "KEYCE CAMPUS LIFE",
      skills: [],
      projects: [],
      badges: [],
      hoursLogged: 0,
      workshopsCompleted: 0,
    },
    auditLogs: [],
    notifications: [],
    emailReceipts: [],
    darkMode: false,
  };
}

/**
 * Mode Test Développeur : réservé au Super Administrateur connecté (local uniquement, n'impacte jamais PostgreSQL).
 */
function buildDevSandboxState(): PersistedState {
  return {
    currentUserId: "u-coord",
    isAuthenticated: true,
    users: DEMO_USERS.map((u) => ({
      ...u,
      avatarIsPublic: true,
      mustChangePassword: false,
      createdAt: "2026-10-01T08:00:00Z",
    })),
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
    emailReceipts: [],
    darkMode: false,
  };
}

function loadDevSandboxState(): PersistedState {
  const fallback = buildDevSandboxState();
  if (typeof window === "undefined") return fallback;
  try {
    const raw = sessionStorage.getItem(STORAGE_DEV_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        ...fallback,
        ...parsed,
        emailReceipts: parsed.emailReceipts ?? [],
      };
    }
  } catch {
    // ignore
  }
  return fallback;
}

interface KeyceLifeContextValue extends PersistedState {
  dataMode: DataMode;
  setDataMode: (mode: DataMode) => void;
  canUseDevMode: boolean;
  authLoading: boolean;
  dbStatus: DatabaseStatus;
  refreshFromServer: () => Promise<void>;
  currentUser: UserAccount;
  isOnline: boolean;
  simulatedOffline: boolean;
  setSimulatedOffline: (offline: boolean) => void;
  toasts: ToastItem[];
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<ToastItem, "id">) => void;
  toggleDarkMode: () => void;
  // Auth & Profile
  switchUser: (userId: string) => void;
  loginWithCredentials: (
    email: string,
    password: string,
    remember?: boolean
  ) => Promise<{ ok: boolean; message: string; mustChangePassword?: boolean }>;
  loginByEmail: (email: string) => { ok: boolean; message: string };
  logout: () => Promise<void>;
  registerStudentAccount: (input: {
    firstName: string;
    lastName: string;
    email: string;
    password?: string;
    programme: string;
    niveau: string;
  }) => Promise<{ ok: boolean; message: string }>;
  updateOwnProfile: (patch: {
    firstName: string;
    lastName: string;
    programme?: string;
    niveau?: string;
    organization?: string;
    bio?: string;
    phone?: string;
    avatarUrl?: string;
    avatarIsPublic: boolean;
  }) => Promise<void>;
  changeOwnPassword: (currentPassword: string, newPassword: string) => Promise<{ ok: boolean; message: string }>;
  // Admin User Management
  updateUserRole: (userId: string, newRole: UserRole) => void;
  adminCreateUser: (input: {
    firstName: string;
    lastName: string;
    email: string;
    role: UserRole;
    programme?: string;
    niveau?: string;
    studentCode?: string;
    organization?: string;
    managedClubIds?: string[];
    sendEmail: boolean;
  }) => Promise<{ ok: boolean; message: string; receipt?: EmailDispatchReceipt }>;
  adminUpdateUser: (
    userId: string,
    patch: {
      firstName: string;
      lastName: string;
      email: string;
      role: UserRole;
      programme?: string;
      niveau?: string;
      organization?: string;
      managedClubIds?: string[];
      isActive: boolean;
    }
  ) => Promise<{ ok: boolean; message: string }>;
  adminDeleteUser: (userId: string) => Promise<{ ok: boolean; message: string }>;
  adminResetUserPassword: (userId: string) => Promise<{ ok: boolean; message: string; receipt?: EmailDispatchReceipt }>;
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
  createBudget: (clubId: string, period: string, approvedFcfa: number) => void;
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
  addOpportunity: (input: {
    title: string;
    organization: string;
    type: OpportunityItem["type"];
    deadline: string;
    location: string;
    summary: string;
    tags: string[];
  }) => void;
  toggleSaveOpportunity: (opportunityId: string) => void;
  addImpactProject: (input: {
    title: string;
    clubId: string;
    authors: string[];
    summary: string;
    outcomeMetric: string;
    tags: string[];
  }) => void;
  endorseImpactProject: (projectId: string) => void;
  addExpoStand: (input: {
    standNumber: string;
    clubId: string;
    zone: string;
    demoTitle: string;
    demoDescription: string;
    sponsorPitch: string;
  }) => void;
  checkInExpoStand: (standId: string) => void;
  addPassportSkill: (skill: string) => void;
  addPassportProject: (title: string, clubName: string, role: string) => void;
  // Notifications & Reset
  markAllNotificationsRead: () => void;
  resetCurrentWorkspace: () => void;
  resetDemoState: () => void;
}

const KeyceLifeContext = createContext<KeyceLifeContextValue | null>(null);

export function KeyceLifeProvider({ children }: { children: React.ReactNode }) {
  const [dataMode, setDataModeState] = useState<DataMode>("production");
  const [state, setState] = useState<PersistedState>(buildEmptyUnauthenticatedState);
  const [realAuthUser, setRealAuthUser] = useState<UserAccount | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dbStatus, setDbStatus] = useState<DatabaseStatus>("checking");
  const [browserOnline, setBrowserOnline] = useState(true);
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const isOnline = browserOnline && !simulatedOffline;
  const canUseDevMode = realAuthUser?.role === "super_admin";

  // Refs to control PostgreSQL workspace syncing without feedback loops
  const workspaceReadyRef = useRef(false);
  const skipNextSyncRef = useRef(false);
  const knownAuditIdsRef = useRef<Set<string>>(new Set());
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadWorkspaceFromServer = useCallback(async (preferredDarkMode?: boolean) => {
    const res = await fetch("/api/workspace", { credentials: "include", cache: "no-store" });
    if (!res.ok) {
      if (res.status === 503) setDbStatus("not_configured");
      return false;
    }
    const payload = (await res.json()) as {
      currentUser: UserAccount;
      users: UserAccount[];
      workspace: {
        clubs?: Club[];
        memberships?: Membership[];
        events?: CampusEvent[];
        qrTokens?: QRAttendanceToken[];
        attendances?: AttendanceRecord[];
        budgets?: ClubBudget[];
        expenses?: ExpenseRequest[];
        transactions?: FinancialTransaction[];
        partners?: PartnerLead[];
        sponsorNeeds?: SponsorNeed[];
        articles?: PressArticle[];
        opportunities?: OpportunityItem[];
        impactProjects?: ImpactProject[];
        expoStands?: ExpoStand[];
        talentPassports?: Record<string, TalentPassportData>;
        notifications?: AppNotification[];
      };
      auditLogs: AuditLogEntry[];
      emailReceipts: EmailDispatchReceipt[];
    };

    const userPassport = payload.workspace.talentPassports?.[payload.currentUser.id] ?? {
      studentId: payload.currentUser.id,
      studentCode: payload.currentUser.studentCode || `KYC-${payload.currentUser.id.slice(-4).toUpperCase()}`,
      headline: payload.currentUser.programme || "KEYCE CAMPUS LIFE",
      skills: [],
      projects: [],
      badges: [],
      hoursLogged: 0,
      workshopsCompleted: 0,
    };

    knownAuditIdsRef.current = new Set((payload.auditLogs ?? []).map((l) => l.id));
    skipNextSyncRef.current = true;
    workspaceReadyRef.current = true;
    setRealAuthUser(payload.currentUser);
    setDbStatus("connected");
    setDataModeState("production");
    setState((prev) => ({
      currentUserId: payload.currentUser.id,
      isAuthenticated: true,
      users: payload.users ?? [payload.currentUser],
      clubs: payload.workspace.clubs ?? [],
      memberships: payload.workspace.memberships ?? [],
      events: payload.workspace.events ?? [],
      qrTokens: payload.workspace.qrTokens ?? [],
      attendances: payload.workspace.attendances ?? [],
      budgets: payload.workspace.budgets ?? [],
      expenses: payload.workspace.expenses ?? [],
      transactions: payload.workspace.transactions ?? [],
      partners: payload.workspace.partners ?? [],
      sponsorNeeds: payload.workspace.sponsorNeeds ?? [],
      articles: payload.workspace.articles ?? [],
      opportunities: payload.workspace.opportunities ?? [],
      impactProjects: payload.workspace.impactProjects ?? [],
      expoStands: payload.workspace.expoStands ?? [],
      talentPassport: userPassport,
      auditLogs: payload.auditLogs ?? [],
      notifications: payload.workspace.notifications ?? [],
      emailReceipts: payload.emailReceipts ?? [],
      darkMode: preferredDarkMode ?? prev.darkMode,
    }));
    return true;
  }, []);

  const refreshFromServer = useCallback(async () => {
    if (dataMode !== "production") return;
    await loadWorkspaceFromServer();
  }, [dataMode, loadWorkspaceFromServer]);

  // Hydrate real authenticated session from PostgreSQL on startup
  useEffect(() => {
    let savedDark = false;
    try {
      savedDark = localStorage.getItem(DARK_MODE_KEY) === "1";
    } catch {
      // ignore
    }

    (async () => {
      try {
        const meRes = await fetch("/api/auth/me", { credentials: "include", cache: "no-store" });
        if (meRes.status === 503) {
          setDbStatus("not_configured");
          setState((prev) => ({ ...prev, isAuthenticated: false, darkMode: savedDark }));
          setAuthLoading(false);
          return;
        }
        if (meRes.ok) {
          setDbStatus("connected");
          await loadWorkspaceFromServer(savedDark);
        } else {
          setDbStatus("connected");
          setRealAuthUser(null);
          setState({ ...buildEmptyUnauthenticatedState(), darkMode: savedDark });
        }
      } catch {
        setDbStatus("error");
        setRealAuthUser(null);
        setState({ ...buildEmptyUnauthenticatedState(), darkMode: savedDark });
      } finally {
        setAuthLoading(false);
      }
    })();
  }, [loadWorkspaceFromServer]);

  // Persist production workspace mutations directly to PostgreSQL (debounced)
  useEffect(() => {
    if (!workspaceReadyRef.current || !state.isAuthenticated || dataMode !== "production") return;
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }

    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      const freshAudits = state.auditLogs.filter((l) => !knownAuditIdsRef.current.has(l.id));
      freshAudits.forEach((l) => knownAuditIdsRef.current.add(l.id));

      fetch("/api/workspace", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspace: {
            clubs: state.clubs,
            memberships: state.memberships,
            events: state.events,
            qrTokens: state.qrTokens,
            attendances: state.attendances,
            budgets: state.budgets,
            expenses: state.expenses,
            transactions: state.transactions,
            partners: state.partners,
            sponsorNeeds: state.sponsorNeeds,
            articles: state.articles,
            opportunities: state.opportunities,
            impactProjects: state.impactProjects,
            expoStands: state.expoStands,
            talentPassports: state.currentUserId
              ? { [state.currentUserId]: state.talentPassport }
              : {},
            notifications: state.notifications,
          },
          newAuditLogs: freshAudits,
        }),
      }).catch(() => undefined);
    }, 350);

    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, [
    dataMode,
    state.isAuthenticated,
    state.currentUserId,
    state.clubs,
    state.memberships,
    state.events,
    state.qrTokens,
    state.attendances,
    state.budgets,
    state.expenses,
    state.transactions,
    state.partners,
    state.sponsorNeeds,
    state.articles,
    state.opportunities,
    state.impactProjects,
    state.expoStands,
    state.talentPassport,
    state.notifications,
    state.auditLogs,
  ]);

  // Persist Super-Admin-only local dev sandbox in sessionStorage (never touches PostgreSQL)
  useEffect(() => {
    if (dataMode !== "dev_test") return;
    try {
      sessionStorage.setItem(STORAGE_DEV_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [dataMode, state]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.classList.toggle("dark", state.darkMode);
    try {
      localStorage.setItem(DARK_MODE_KEY, state.darkMode ? "1" : "0");
    } catch {
      // ignore
    }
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
    state.users.find((u) => u.id === state.currentUserId) ??
    realAuthUser ??
    GUEST_PLACEHOLDER_USER;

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

  const setDataMode = useCallback(
    (nextMode: DataMode) => {
      if (nextMode === dataMode) return;
      if (nextMode === "dev_test") {
        if (realAuthUser?.role !== "super_admin") {
          pushToast({
            tone: "error",
            title: t("Accès refusé"),
            detail: t("Le Mode Test Développeur est strictement réservé au Super Administrateur connecté."),
          });
          return;
        }
        const sandbox = loadDevSandboxState();
        setDataModeState("dev_test");
        setState({ ...sandbox, darkMode: state.darkMode });
        pushToast({
          tone: "info",
          title: t("Mode Test Développeur activé"),
          detail: t("Sandbox locale uniquement — la base PostgreSQL publique reste totalement intacte."),
        });
        return;
      }

      // Return to live PostgreSQL production database
      setDataModeState("production");
      loadWorkspaceFromServer(state.darkMode).then(() => {
        pushToast({
          tone: "success",
          title: t("Base PostgreSQL de production active"),
          detail: t("Reconnecté aux données réelles KEYCE."),
        });
      });
    },
    [dataMode, realAuthUser, state.darkMode, loadWorkspaceFromServer, pushToast]
  );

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
      if (dataMode !== "dev_test") return;
      const target = state.users.find((u) => u.id === userId);
      if (!target || !target.isActive) return;
      setState((prev) => ({ ...prev, currentUserId: userId, isAuthenticated: true }));
      pushToast({
        tone: "info",
        title: t("Session active : {name}", { name: `${target.firstName} ${target.lastName}` }),
        detail: t("Périmètre RBAC appliqué : {role}", { role: t(target.roleLabel) }),
      });
    },
    [dataMode, state.users, pushToast]
  );

  const loginWithCredentials = useCallback(
    async (email: string, password: string, remember = true) => {
      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password, remember }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          code?: string;
          user?: UserAccount;
          mustChangePassword?: boolean;
        };

        if (!res.ok || !data.ok || !data.user) {
          if (data.code === "DATABASE_NOT_CONFIGURED") setDbStatus("not_configured");
          const msg = data.error || t("Identifiants invalides ou compte introuvable.");
          pushToast({ tone: "error", title: t("Connexion refusée"), detail: msg });
          return { ok: false, message: msg };
        }

        await loadWorkspaceFromServer();
        pushToast({
          tone: data.mustChangePassword ? "warning" : "success",
          title: t("Bienvenue {name}", { name: data.user.firstName }),
          detail: data.mustChangePassword
            ? t("Veuillez personnaliser votre mot de passe initial dans Mon Profil.")
            : t(data.user.roleLabel),
        });
        return { ok: true, message: t("Connecté"), mustChangePassword: data.mustChangePassword };
      } catch {
        const msg = t("Impossible de contacter le serveur d'authentification.");
        pushToast({ tone: "error", title: t("Erreur réseau"), detail: msg });
        return { ok: false, message: msg };
      }
    },
    [loadWorkspaceFromServer, pushToast]
  );

  const loginByEmail = useCallback(() => {
    return { ok: false, message: t("Veuillez vous connecter avec votre email et mot de passe.") };
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    } catch {
      // ignore
    }
    workspaceReadyRef.current = false;
    setRealAuthUser(null);
    setDataModeState("production");
    setState((prev) => ({ ...buildEmptyUnauthenticatedState(), darkMode: prev.darkMode }));
    pushToast({ tone: "info", title: t("Session fermée"), detail: t("Vous avez été déconnecté en toute sécurité.") });
  }, [pushToast]);

  const registerStudentAccount = useCallback(
    async (input: {
      firstName: string;
      lastName: string;
      email: string;
      password?: string;
      programme: string;
      niveau: string;
    }) => {
      try {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const data = (await res.json()) as { ok?: boolean; error?: string; user?: UserAccount };
        if (!res.ok || !data.ok || !data.user) {
          const msg = data.error || t("Impossible de créer le compte.");
          pushToast({ tone: "error", title: t("Inscription refusée"), detail: msg });
          return { ok: false, message: msg };
        }

        await loadWorkspaceFromServer();
        pushToast({
          tone: "success",
          title: t("Compte étudiant créé"),
          detail: t("Matricule attribué : {code}", { code: data.user.studentCode ?? "" }),
        });
        return { ok: true, message: t("Compte créé") };
      } catch {
        const msg = t("Impossible de contacter le serveur d'inscription.");
        pushToast({ tone: "error", title: t("Erreur réseau"), detail: msg });
        return { ok: false, message: msg };
      }
    },
    [loadWorkspaceFromServer, pushToast]
  );

  const updateOwnProfile = useCallback(
    async (patch: {
      firstName: string;
      lastName: string;
      programme?: string;
      niveau?: string;
      organization?: string;
      bio?: string;
      phone?: string;
      avatarUrl?: string;
      avatarIsPublic: boolean;
    }) => {
      if (dataMode === "production") {
        try {
          const res = await fetch("/api/profile", {
            method: "PATCH",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...patch, preferredLang: getActiveLang() }),
          });
          const data = (await res.json()) as { ok?: boolean; error?: string; user?: UserAccount };
          if (!res.ok || !data.ok || !data.user) {
            pushToast({
              tone: "error",
              title: t("Mise à jour impossible"),
              detail: data.error || t("Erreur serveur."),
            });
            return;
          }
          const updatedUser = data.user;
          setRealAuthUser(updatedUser);
          skipNextSyncRef.current = true;
          setState((prev) => ({
            ...prev,
            users: prev.users.map((u) => (u.id === updatedUser.id ? updatedUser : u)),
          }));
          pushToast({
            tone: "success",
            title: t("Profil enregistré"),
            detail: patch.avatarIsPublic
              ? t("Votre photo et vos informations publiques sont visibles par le campus.")
              : t("Profil mis à jour (photo masquée aux autres utilisateurs)."),
          });
          return;
        } catch {
          pushToast({ tone: "error", title: t("Erreur réseau"), detail: t("Impossible d'enregistrer le profil.") });
          return;
        }
      }

      const fn = patch.firstName.trim() || currentUser.firstName;
      const ln = patch.lastName.trim() || currentUser.lastName;
      const initials = `${fn[0] ?? "K"}${ln[0] ?? "L"}`.toUpperCase();
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id
            ? {
                ...u,
                firstName: fn,
                lastName: ln,
                programme: patch.programme?.trim() ?? u.programme,
                niveau: patch.niveau?.trim() ?? u.niveau,
                organization: patch.organization?.trim() ?? u.organization,
                bio: patch.bio?.trim() ?? u.bio,
                phone: patch.phone?.trim() ?? u.phone,
                avatarUrl: patch.avatarUrl !== undefined ? patch.avatarUrl : u.avatarUrl,
                avatarIsPublic: patch.avatarIsPublic,
                avatarInitials: initials,
              }
            : u
        ),
      }));
      pushToast({ tone: "success", title: t("Profil enregistré") });
    },
    [dataMode, currentUser, pushToast]
  );

  const changeOwnPassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (dataMode === "production") {
        try {
          const res = await fetch("/api/profile/password", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ currentPassword, newPassword }),
          });
          const data = (await res.json()) as { ok?: boolean; error?: string; message?: string };
          if (!res.ok || !data.ok) {
            const msg = data.error || t("Impossible de modifier le mot de passe.");
            pushToast({ tone: "error", title: t("Vérification échouée"), detail: msg });
            return { ok: false, message: msg };
          }
          setRealAuthUser((prev) => (prev ? { ...prev, mustChangePassword: false } : prev));
          skipNextSyncRef.current = true;
          setState((prev) => ({
            ...prev,
            users: prev.users.map((u) =>
              u.id === currentUser.id ? { ...u, mustChangePassword: false } : u
            ),
          }));
          pushToast({
            tone: "success",
            title: t("Mot de passe modifié"),
            detail: t("Votre nouveau mot de passe sécurisé est enregistré en base de données."),
          });
          return { ok: true, message: t("Mot de passe mis à jour.") };
        } catch {
          const msg = t("Erreur réseau lors de la modification du mot de passe.");
          pushToast({ tone: "error", title: t("Erreur réseau"), detail: msg });
          return { ok: false, message: msg };
        }
      }

      const strength = evaluatePasswordStrength(newPassword);
      if (!strength.valid) {
        const msg = t("Le nouveau mot de passe doit contenir au moins 8 caractères, 1 majuscule, 1 minuscule et 1 chiffre.");
        pushToast({ tone: "error", title: t("Mot de passe trop faible"), detail: msg });
        return { ok: false, message: msg };
      }
      const { hash, salt } = await hashPasswordSalted(newPassword);
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id
            ? { ...u, passwordHash: hash, passwordSalt: salt, mustChangePassword: false }
            : u
        ),
      }));
      pushToast({ tone: "success", title: t("Mot de passe modifié") });
      return { ok: true, message: t("Mot de passe mis à jour.") };
    },
    [dataMode, currentUser, pushToast]
  );

  const dispatchCredentialsEmail = async (params: {
    to: string;
    recipientName: string;
    roleLabel: string;
    initialPassword: string;
    isReset?: boolean;
  }): Promise<EmailDispatchReceipt> => {
    const lang = getActiveLang();
    const loginUrl = typeof window !== "undefined" ? `${window.location.origin}/auth` : "https://keyce-life.vercel.app/auth";
    try {
      const res = await fetch("/api/send-credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...params, lang, loginUrl }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          delivered: boolean;
          deliveryMode: "resend" | "webhook" | "local_preview";
          subject: string;
          body: string;
        };
        return {
          id: `mail-${Date.now()}`,
          to: params.to,
          recipientName: params.recipientName,
          roleLabel: params.roleLabel,
          subject: data.subject,
          body: data.body,
          initialPassword: params.initialPassword,
          deliveryMode: data.deliveryMode,
          delivered: data.delivered,
          sentAt: new Date().toISOString(),
          isReset: params.isReset,
        };
      }
    } catch {
      // Static mode or offline fallback -> generate transparent preview receipt
    }

    const subject =
      lang === "en"
        ? params.isReset
          ? "[KEYCE LIFE] Your password has been reset"
          : "[KEYCE LIFE] Your initial account credentials"
        : params.isReset
        ? "[KEYCE LIFE] Réinitialisation de votre mot de passe"
        : "[KEYCE LIFE] Vos identifiants initiaux de connexion";
    const body =
      lang === "en"
        ? `Hello ${params.recipientName},\n\nRole: ${params.roleLabel}\nLogin email: ${params.to}\nTemporary password: ${params.initialPassword}\nPortal: ${loginUrl}\n\nPlease sign in and change this temporary password in My Profile > Security.`
        : `Bonjour ${params.recipientName},\n\nRôle : ${params.roleLabel}\nIdentifiant (email) : ${params.to}\nMot de passe initial : ${params.initialPassword}\nPortail : ${loginUrl}\n\nConnectez-vous puis modifiez ce mot de passe dans Mon Profil > Sécurité.`;

    return {
      id: `mail-${Date.now()}`,
      to: params.to,
      recipientName: params.recipientName,
      roleLabel: params.roleLabel,
      subject,
      body,
      initialPassword: params.initialPassword,
      deliveryMode: "local_preview",
      delivered: false,
      sentAt: new Date().toISOString(),
      isReset: params.isReset,
    };
  };

  const adminCreateUser = useCallback(
    async (input: {
      firstName: string;
      lastName: string;
      email: string;
      role: UserRole;
      programme?: string;
      niveau?: string;
      studentCode?: string;
      organization?: string;
      managedClubIds?: string[];
      sendEmail: boolean;
    }) => {
      if (currentUser.role !== "super_admin" && currentUser.role !== "bde_president") {
        const msg = t("Action réservée au Super Administrateur ou au BDE / Président.");
        pushToast({ tone: "error", title: t("Accès refusé"), detail: msg });
        return { ok: false, message: msg };
      }

      if (dataMode === "production") {
        try {
          const res = await fetch("/api/users", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...input, lang: getActiveLang() }),
          });
          const data = (await res.json()) as {
            ok?: boolean;
            error?: string;
            user?: UserAccount;
            receipt?: EmailDispatchReceipt;
          };
          if (!res.ok || !data.ok || !data.user) {
            const msg = data.error || t("Impossible de créer l'utilisateur.");
            pushToast({ tone: "error", title: t("Création impossible"), detail: msg });
            return { ok: false, message: msg };
          }
          const created = data.user;
          const receipt = data.receipt;
          skipNextSyncRef.current = true;
          setState((prev) => ({
            ...prev,
            users: [created, ...prev.users],
            emailReceipts: receipt ? [receipt, ...prev.emailReceipts] : prev.emailReceipts,
          }));
          pushToast({
            tone: "success",
            title: t("Utilisateur créé : {name}", { name: `${created.firstName} ${created.lastName}` }),
            detail: receipt?.delivered
              ? t("Email d'identifiants initiaux envoyé à {email}.", { email: created.email })
              : t("Compte enregistré en base PostgreSQL — consultez le reçu d'identifiants."),
          });
          return { ok: true, message: t("Utilisateur créé."), receipt };
        } catch {
          const msg = t("Erreur réseau lors de la création de l'utilisateur.");
          pushToast({ tone: "error", title: t("Erreur réseau"), detail: msg });
          return { ok: false, message: msg };
        }
      }

      const cleanEmail = input.email.trim().toLowerCase();
      if (state.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
        const msg = t("Un compte existe déjà avec cette adresse email.");
        pushToast({ tone: "error", title: t("Email déjà utilisé"), detail: msg });
        return { ok: false, message: msg };
      }
      const initialPassword = generateSecurePassword(12);
      const { hash, salt } = await hashPasswordSalted(initialPassword);
      const fn = input.firstName.trim();
      const ln = input.lastName.trim();
      const newUser: UserAccount = {
        id: `u-${Date.now().toString(36)}`,
        email: cleanEmail,
        firstName: fn,
        lastName: ln,
        role: input.role,
        roleLabel: ROLE_LABELS[input.role],
        programme: input.programme?.trim() || "",
        niveau: input.niveau?.trim() || "",
        studentCode:
          input.studentCode?.trim() ||
          (input.role === "student" ? `KYC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}` : ""),
        organization: input.organization?.trim() || "",
        managedClubIds: input.managedClubIds ?? [],
        avatarIsPublic: true,
        mustChangePassword: true,
        passwordHash: hash,
        passwordSalt: salt,
        isActive: true,
        emailVerified: true,
        avatarInitials: `${fn[0] ?? "K"}${ln[0] ?? "L"}`.toUpperCase(),
        accentColor: ROLE_COLORS[input.role],
        createdAt: new Date().toISOString(),
      };
      const receipt = await dispatchCredentialsEmail({
        to: cleanEmail,
        recipientName: `${fn} ${ln}`,
        roleLabel: t(ROLE_LABELS[input.role]),
        initialPassword,
        isReset: false,
      });
      setState((prev) => ({
        ...prev,
        users: [newUser, ...prev.users],
        emailReceipts: [receipt, ...prev.emailReceipts],
      }));
      pushToast({ tone: "success", title: t("Utilisateur créé (Mode Test Dev)") });
      return { ok: true, message: t("Utilisateur créé."), receipt };
    },
    [dataMode, currentUser, state.users, pushToast]
  );

  const adminUpdateUser = useCallback(
    async (
      userId: string,
      patch: {
        firstName: string;
        lastName: string;
        email: string;
        role: UserRole;
        programme?: string;
        niveau?: string;
        organization?: string;
        managedClubIds?: string[];
        isActive: boolean;
      }
    ) => {
      if (currentUser.role !== "super_admin" && currentUser.role !== "bde_president") {
        return { ok: false, message: t("Action réservée à l'administrateur.") };
      }

      if (dataMode === "production") {
        try {
          const res = await fetch(`/api/users/${encodeURIComponent(userId)}`, {
            method: "PATCH",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(patch),
          });
          const data = (await res.json()) as { ok?: boolean; error?: string; user?: UserAccount };
          if (!res.ok || !data.ok || !data.user) {
            const msg = data.error || t("Impossible de modifier le compte.");
            pushToast({ tone: "error", title: t("Modification refusée"), detail: msg });
            return { ok: false, message: msg };
          }
          const updated = data.user;
          if (updated.id === realAuthUser?.id) setRealAuthUser(updated);
          skipNextSyncRef.current = true;
          setState((prev) => ({
            ...prev,
            users: prev.users.map((u) => (u.id === userId ? updated : u)),
          }));
          pushToast({ tone: "success", title: t("Compte utilisateur mis à jour") });
          return { ok: true, message: t("Modifié") };
        } catch {
          const msg = t("Erreur réseau lors de la modification.");
          pushToast({ tone: "error", title: t("Erreur réseau"), detail: msg });
          return { ok: false, message: msg };
        }
      }

      if (userId === currentUser.id && !patch.isActive) {
        const msg = t("Vous ne pouvez pas désactiver votre propre compte administrateur.");
        pushToast({ tone: "error", title: t("Sécurité"), detail: msg });
        return { ok: false, message: msg };
      }
      const cleanEmail = patch.email.trim().toLowerCase();
      if (state.users.some((u) => u.id !== userId && u.email.toLowerCase() === cleanEmail)) {
        const msg = t("Cette adresse email est déjà utilisée par un autre compte.");
        pushToast({ tone: "error", title: t("Conflit email"), detail: msg });
        return { ok: false, message: msg };
      }
      const fn = patch.firstName.trim();
      const ln = patch.lastName.trim();
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === userId
            ? {
                ...u,
                firstName: fn,
                lastName: ln,
                email: cleanEmail,
                role: patch.role,
                roleLabel: ROLE_LABELS[patch.role],
                programme: patch.programme?.trim() ?? u.programme,
                niveau: patch.niveau?.trim() ?? u.niveau,
                organization: patch.organization?.trim() ?? u.organization,
                managedClubIds: patch.managedClubIds ?? u.managedClubIds,
                isActive: patch.isActive,
                avatarInitials: `${fn[0] ?? "K"}${ln[0] ?? "L"}`.toUpperCase(),
                accentColor: ROLE_COLORS[patch.role],
              }
            : u
        ),
      }));
      pushToast({ tone: "success", title: t("Compte utilisateur mis à jour") });
      return { ok: true, message: t("Modifié") };
    },
    [dataMode, currentUser, realAuthUser, state.users, pushToast]
  );

  const adminDeleteUser = useCallback(
    async (userId: string) => {
      if (currentUser.role !== "super_admin") {
        const msg = t("Seul le Super Administrateur peut supprimer un compte.");
        pushToast({ tone: "error", title: t("Accès refusé"), detail: msg });
        return { ok: false, message: msg };
      }
      if (userId === currentUser.id) {
        const msg = t("Vous ne pouvez pas supprimer votre propre compte super administrateur.");
        pushToast({ tone: "error", title: t("Sécurité"), detail: msg });
        return { ok: false, message: msg };
      }

      if (dataMode === "production") {
        try {
          const res = await fetch(`/api/users/${encodeURIComponent(userId)}`, {
            method: "DELETE",
            credentials: "include",
          });
          const data = (await res.json()) as { ok?: boolean; error?: string };
          if (!res.ok || !data.ok) {
            const msg = data.error || t("Suppression impossible.");
            pushToast({ tone: "error", title: t("Erreur"), detail: msg });
            return { ok: false, message: msg };
          }
          const target = state.users.find((u) => u.id === userId);
          skipNextSyncRef.current = true;
          setState((prev) => ({
            ...prev,
            users: prev.users.filter((u) => u.id !== userId),
          }));
          pushToast({ tone: "warning", title: t("Compte supprimé"), detail: target?.email });
          return { ok: true, message: t("Supprimé") };
        } catch {
          const msg = t("Erreur réseau lors de la suppression.");
          pushToast({ tone: "error", title: t("Erreur réseau"), detail: msg });
          return { ok: false, message: msg };
        }
      }

      const target = state.users.find((u) => u.id === userId);
      if (!target) return { ok: false, message: t("Utilisateur introuvable.") };
      setState((prev) => ({
        ...prev,
        users: prev.users.filter((u) => u.id !== userId),
      }));
      pushToast({ tone: "warning", title: t("Compte supprimé"), detail: target.email });
      return { ok: true, message: t("Supprimé") };
    },
    [dataMode, currentUser, state.users, pushToast]
  );

  const adminResetUserPassword = useCallback(
    async (userId: string) => {
      if (currentUser.role !== "super_admin" && currentUser.role !== "bde_president") {
        return { ok: false, message: t("Accès refusé.") };
      }

      if (dataMode === "production") {
        try {
          const res = await fetch(`/api/users/${encodeURIComponent(userId)}/reset-password`, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ lang: getActiveLang() }),
          });
          const data = (await res.json()) as {
            ok?: boolean;
            error?: string;
            receipt?: EmailDispatchReceipt;
          };
          if (!res.ok || !data.ok || !data.receipt) {
            const msg = data.error || t("Impossible de réinitialiser le mot de passe.");
            pushToast({ tone: "error", title: t("Erreur"), detail: msg });
            return { ok: false, message: msg };
          }
          const receipt = data.receipt;
          skipNextSyncRef.current = true;
          setState((prev) => ({
            ...prev,
            users: prev.users.map((u) =>
              u.id === userId
                ? { ...u, mustChangePassword: true, failedLoginAttempts: 0, lockedUntil: null }
                : u
            ),
            emailReceipts: [receipt, ...prev.emailReceipts],
          }));
          pushToast({
            tone: "success",
            title: t("Mot de passe réinitialisé"),
            detail: receipt.delivered
              ? t("Nouveaux identifiants envoyés par email à {email}.", { email: receipt.to })
              : t("Nouveau mot de passe enregistré en base — consultez le reçu email."),
          });
          return { ok: true, message: t("Réinitialisé"), receipt };
        } catch {
          const msg = t("Erreur réseau lors de la réinitialisation.");
          pushToast({ tone: "error", title: t("Erreur réseau"), detail: msg });
          return { ok: false, message: msg };
        }
      }

      const target = state.users.find((u) => u.id === userId);
      if (!target) return { ok: false, message: t("Utilisateur introuvable.") };
      const nextPwd = generateSecurePassword(12);
      const { hash, salt } = await hashPasswordSalted(nextPwd);
      const receipt = await dispatchCredentialsEmail({
        to: target.email,
        recipientName: `${target.firstName} ${target.lastName}`,
        roleLabel: t(target.roleLabel),
        initialPassword: nextPwd,
        isReset: true,
      });
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === userId
            ? { ...u, passwordHash: hash, passwordSalt: salt, mustChangePassword: true, failedLoginAttempts: 0, lockedUntil: null }
            : u
        ),
        emailReceipts: [receipt, ...prev.emailReceipts],
      }));
      pushToast({ tone: "success", title: t("Mot de passe réinitialisé (Mode Test Dev)") });
      return { ok: true, message: t("Réinitialisé"), receipt };
    },
    [dataMode, currentUser, state.users, pushToast]
  );

  const updateUserRole = useCallback(
    (userId: string, newRole: UserRole) => {
      if (currentUser.role !== "super_admin") {
        pushToast({ tone: "error", title: t("Action réservée"), detail: t("Seul le Super Administrateur peut modifier les rôles.") });
        return;
      }
      setState((prev) => {
        const target = prev.users.find((u) => u.id === userId);
        if (!target) return prev;
        return {
          ...prev,
          users: prev.users.map((u) =>
            u.id === userId
              ? { ...u, role: newRole, roleLabel: ROLE_LABELS[newRole], accentColor: ROLE_COLORS[newRole] }
              : u
          ),
          auditLogs: appendAudit(
            prev,
            currentUser,
            "USER_ROLE_CHANGED",
            "User",
            userId,
            t("Rôle de {name} changé de {oldRole} vers {newRole}", {
              name: `${target.firstName} ${target.lastName}`,
              oldRole: target.role,
              newRole,
            }),
            "security"
          ),
        };
      });
      pushToast({ tone: "success", title: t("Rôle mis à jour"), detail: t("Changement journalisé dans l'audit.") });
    },
    [currentUser, pushToast]
  );

  // --- Clubs ---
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
        pushToast({ tone: "error", title: t("Nom déjà utilisé"), detail: t("Un club portant un nom similaire existe déjà.") });
        return { ok: false, message: t("Un club similaire existe déjà.") };
      }
      const id = `club-${slug}-${Date.now().toString(36)}`;
      const autoActive = currentUser.role === "super_admin" || currentUser.role === "bde_president";
      const newClub: Club = {
        id,
        slug,
        name: input.name.trim().toUpperCase(),
        tagline: input.tagline.trim(),
        mission: input.mission.trim(),
        description: input.description.trim(),
        dimension: input.dimension,
        status: autoActive ? "active" : "submitted",
        isPilot: false,
        presidentName: `${currentUser.firstName} ${currentUser.lastName}`,
        treasurerName: "À confirmer après validation",
        mentorName: input.mentorName.trim() || "Référent en cours de prospection",
        meetingSlot: "Vendredi 14h00 - 15h30",
        room: "À attribuer par la coordination",
        annualFeeFcfa: Math.max(0, Math.round(input.annualFeeFcfa)),
        estimatedBudgetFcfa: Math.max(0, Math.round(input.estimatedBudgetFcfa)),
        memberCount: 1,
        femaleParticipationPct: 50,
        charterSummary: input.charterSummary.trim(),
        program8To12Weeks: input.programLines.filter(Boolean),
        activitiesExamples: input.programLines.slice(0, 3),
        partnerTargets: ["À prospecter avec la coordination"],
        tags: [input.dimension],
        health: { activities: 80, attendance: 80, deliverables: 80, finance: 90 },
        decisionHistory: [
          {
            id: `dec-${Date.now()}`,
            action: autoActive ? "approve" : "submitted",
            actorName: `${currentUser.firstName} ${currentUser.lastName}`,
            actorRole: currentUser.role,
            comment: autoActive ? "Club créé et activé par la gouvernance." : "Proposition de création de club soumise pour examen.",
            at: new Date().toISOString(),
          },
        ],
        createdByUserId: currentUser.id,
        foundedAt: autoActive ? new Date().toISOString().slice(0, 10) : undefined,
      };
      setState((prev) => ({
        ...prev,
        clubs: [newClub, ...prev.clubs],
        budgets:
          autoActive && newClub.estimatedBudgetFcfa > 0
            ? [
                {
                  id: `bud-${id}`,
                  clubId: id,
                  clubName: newClub.name,
                  period: "2026-2027 S1",
                  approvedFcfa: newClub.estimatedBudgetFcfa,
                  committedFcfa: 0,
                  paidFcfa: 0,
                },
                ...prev.budgets,
              ]
            : prev.budgets,
        auditLogs: appendAudit(
          prev,
          currentUser,
          autoActive ? "CLUB_APPROVED" : "CLUB_SUBMITTED",
          "Club",
          id,
          t("Club {name} enregistré", { name: newClub.name }),
          "governance"
        ),
      }));
      pushToast({
        tone: "success",
        title: autoActive ? t("Club créé et activé") : t("Proposition soumise"),
        detail: autoActive ? `${newClub.name} est désormais ouvert aux adhésions.` : t("{name} est transmis à la coordinatrice.", { name: newClub.name }),
      });
      return { ok: true, message: t("Proposition enregistrée") };
    },
    [state.clubs, currentUser, pushToast]
  );

  const reviewClubByCoordinator = useCallback(
    (clubId: string, decision: "recommend" | "request_changes", comment: string) => {
      if (!canReviewClub(currentUser.role)) {
        pushToast({ tone: "error", title: t("Accès refusé"), detail: t("Action réservée à la coordinatrice ou au super admin.") });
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
        title: decision === "recommend" ? t("Club recommandé au BDE") : t("Corrections demandées"),
        detail: t("Décision ajoutée à l'historique et au journal d'audit."),
      });
    },
    [currentUser, pushToast]
  );

  const decideClubByBde = useCallback(
    (clubId: string, decision: "approve" | "reject" | "suspend" | "archive", comment: string) => {
      if (!canApproveClub(currentUser.role)) {
        pushToast({ tone: "error", title: t("Permission insuffisante"), detail: t("Seul le BDE / Président ou Super Admin peut statuer.") });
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
          auditLogs: appendAudit(prev, currentUser, `CLUB_${decision.toUpperCase()}`, "Club", clubId, `Statut ${nextStatus} appliqué sur ${club.name}`, "governance"),
        };
      });
      pushToast({ tone: "success", title: t("Décision institutionnelle enregistrée"), detail: t("Statut du club et audit mis à jour.") });
    },
    [currentUser, pushToast]
  );

  // --- Memberships ---
  const joinClub = useCallback(
    (clubId: string, paymentReference: string, scholarshipRequested: boolean) => {
      const club = state.clubs.find((c) => c.id === clubId && c.status === "active");
      if (!club) {
        pushToast({ tone: "error", title: t("Adhésion impossible"), detail: t("Ce club n'est pas encore actif.") });
        return;
      }
      if (state.memberships.some((m) => m.clubId === clubId && m.studentId === currentUser.id)) {
        pushToast({ tone: "warning", title: t("Déjà inscrit"), detail: t("Vous avez déjà une adhésion pour {name}.", { name: club.name }) });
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
        auditLogs: appendAudit(prev, currentUser, "MEMBERSHIP_CREATED", "Membership", newMembership.id, `Adhésion à ${club.name}`, "info"),
      }));
      pushToast({
        tone: "success",
        title: t("Demande envoyée à {name}", { name: club.name }),
        detail: needsFee ? t("Paiement manuel enregistré : en attente de vérification par le trésorier.") : t("Adhésion active immédiatement."),
      });
    },
    [state.clubs, state.memberships, currentUser, pushToast]
  );

  const verifyMembershipFee = useCallback(
    (membershipId: string) => {
      if (!isOnline) {
        pushToast({ tone: "error", title: t("Mode hors-ligne actif"), detail: t("Aucune validation financière n'est autorisée hors ligne (Section 11).") });
        return;
      }
      if (!canScanAttendance(currentUser.role)) {
        pushToast({ tone: "error", title: t("Accès refusé"), detail: t("Seul un trésorier, président ou la gouvernance peut confirmer une cotisation.") });
        return;
      }
      const target = state.memberships.find((m) => m.id === membershipId);
      if (!target) return;
      if (target.studentId === currentUser.id) {
        pushToast({ tone: "error", title: t("Auto-validation bloquée"), detail: t("Vous ne pouvez pas vérifier votre propre cotisation.") });
        return;
      }
      const receipt = `REC-KL-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      setState((prev) => ({
        ...prev,
        memberships: prev.memberships.map((m) =>
          m.id === membershipId
            ? { ...m, status: "active", feeStatus: "verified", receiptNumber: receipt, verifiedByName: `${currentUser.firstName} ${currentUser.lastName}` }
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
        auditLogs: appendAudit(prev, currentUser, "MEMBERSHIP_FEE_VERIFIED", "Membership", membershipId, `Cotisation vérifiée (${receipt})`, "finance"),
      }));
      pushToast({ tone: "success", title: t("Cotisation confirmée"), detail: t("Reçu officiel généré : {receipt}", { receipt }) });
    },
    [isOnline, currentUser, state.memberships, pushToast]
  );

  // --- Events & QR ---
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
      pushToast({ tone: "success", title: t("Événement publié"), detail: t("{title} est ouvert aux inscriptions.", { title: evt.title }) });
    },
    [state.clubs, currentUser, pushToast]
  );

  const registerForEvent = useCallback(
    (eventId: string) => {
      const evt = state.events.find((e) => e.id === eventId);
      if (!evt) return;
      if (evt.registeredUserIds.includes(currentUser.id) || evt.waitlistUserIds.includes(currentUser.id)) {
        pushToast({ tone: "warning", title: t("Inscription déjà enregistrée"), detail: t("Anti-doublon actif : vous êtes déjà inscrit.") });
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
        auditLogs: appendAudit(prev, currentUser, hasSeat ? "EVENT_REGISTERED" : "EVENT_WAITLISTED", "Event", eventId, `${currentUser.firstName} ${currentUser.lastName}`, "info"),
      }));
      pushToast({
        tone: hasSeat ? "success" : "warning",
        title: hasSeat ? t("Place confirmée") : t("Capacité atteinte — Liste d'attente"),
        detail: hasSeat ? t("Générez votre QR de présence sans PII le jour J.") : t("Vous serez notifié dès qu'une place se libère."),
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
          if (wasRegistered && remainingWait.length > 0 && remainingReg.length < e.capacity) {
            return { ...e, registeredUserIds: [...remainingReg, remainingWait[0]], waitlistUserIds: remainingWait.slice(1) };
          }
          return { ...e, registeredUserIds: remainingReg, waitlistUserIds: remainingWait };
        }),
      }));
      pushToast({ tone: "info", title: t("Inscription annulée"), detail: t("Si une liste d'attente existe, le premier inscrit est automatiquement promu.") });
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
      setState((prev) => ({ ...prev, qrTokens: [record, ...prev.qrTokens.slice(0, 40)] }));
      pushToast({ tone: "success", title: t("QR de présence généré (15 min)"), detail: t("Jeton opaque cryptographique : aucune donnée personnelle exposée.") });
      return record;
    },
    [currentUser.id, pushToast]
  );

  const scanQrToken = useCallback(
    (eventId: string, tokenValue: string, correctionReason?: string): { ok: boolean; message: string } => {
      if (!canScanAttendance(currentUser.role)) {
        const msg = t("Seul un responsable habilité peut scanner les présences.");
        pushToast({ tone: "error", title: t("Scan refusé"), detail: msg });
        return { ok: false, message: msg };
      }
      const cleanToken = tokenValue.trim().toUpperCase();
      const qr = state.qrTokens.find((x) => x.token === cleanToken && x.eventId === eventId);
      if (!qr) {
        const msg = t("Jeton QR introuvable ou associé à un autre événement.");
        pushToast({ tone: "error", title: t("Jeton invalide"), detail: msg });
        return { ok: false, message: msg };
      }
      if (new Date(qr.expiresAt).getTime() < Date.now() && !correctionReason?.trim()) {
        const msg = t("Jeton expiré (durée max 15 min). Demandez un nouveau QR ou saisissez une correction motivée.");
        pushToast({ tone: "error", title: t("QR expiré"), detail: msg });
        return { ok: false, message: msg };
      }
      const event = state.events.find((e) => e.id === eventId);
      const student = state.users.find((u) => u.id === qr.studentId);
      const existing = state.attendances.find((a) => a.eventId === eventId && a.studentId === qr.studentId);
      if (existing) {
        if (!correctionReason?.trim()) {
          const msg = t("Doublon bloqué : la présence de cet étudiant est déjà validée pour cet événement.");
          pushToast({ tone: "warning", title: t("Doublon détecté"), detail: msg });
          return { ok: false, message: msg };
        }
        setState((prev) => ({
          ...prev,
          attendances: prev.attendances.map((a) =>
            a.id === existing.id ? { ...a, scannedByName: `${currentUser.firstName} ${currentUser.lastName}`, correctionReason: correctionReason.trim() } : a
          ),
          auditLogs: appendAudit(prev, currentUser, "ATTENDANCE_CORRECTED", "Attendance", existing.id, correctionReason.trim(), "security"),
        }));
        pushToast({ tone: "info", title: t("Correction auditée enregistrée"), detail: t("Traçabilité inscrite au journal d'audit.") });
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
        auditLogs: appendAudit(prev, currentUser, "ATTENDANCE_SCANNED", "Attendance", att.id, `Présence validée pour ${att.eventTitle}`, "info"),
      }));
      pushToast({ tone: "success", title: t("Présence enregistrée"), detail: t("{name} pointé avec succès.", { name: att.studentName }) });
      return { ok: true, message: t("Présence validée.") };
    },
    [currentUser, state.qrTokens, state.events, state.users, state.attendances, pushToast]
  );

  // --- Finance ---
  const createBudget = useCallback(
    (clubId: string, period: string, approvedFcfa: number) => {
      if (!isOnline || !isGovernance(currentUser.role)) return;
      const club = state.clubs.find((c) => c.id === clubId);
      if (!club) return;
      const b: ClubBudget = {
        id: `bud-${Date.now()}`,
        clubId,
        clubName: club.name,
        period: period.trim() || "2026-2027 S1",
        approvedFcfa: Math.max(0, Math.round(approvedFcfa)),
        committedFcfa: 0,
        paidFcfa: 0,
      };
      setState((prev) => ({
        ...prev,
        budgets: [b, ...prev.budgets],
        auditLogs: appendAudit(prev, currentUser, "BUDGET_ALLOCATED", "Budget", b.id, `Enveloppe ${b.approvedFcfa} FCFA attribuée à ${club.name}`, "finance"),
      }));
      pushToast({ tone: "success", title: t("Budget alloué"), detail: `${club.name}` });
    },
    [isOnline, currentUser, state.clubs, pushToast]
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
        pushToast({ tone: "error", title: t("Opération financière bloquée hors ligne"), detail: t("Reconnectez-vous au réseau pour soumettre une demande de dépense.") });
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
        auditLogs: appendAudit(prev, currentUser, "EXPENSE_SUBMITTED", "ExpenseRequest", exp.id, `Demande ${exp.amountFcfa} FCFA pour ${club.name}`, "finance"),
      }));
      pushToast({ tone: "success", title: t("Demande de dépense soumise"), detail: t("Transmise à la coordinatrice pour examen.") });
    },
    [isOnline, state.clubs, currentUser, pushToast]
  );

  const reviewExpense = useCallback(
    (expenseId: string, comment: string) => {
      if (!isOnline) {
        pushToast({ tone: "error", title: t("Mode hors ligne"), detail: t("Aucune opération financière n'est permise hors ligne.") });
        return;
      }
      const exp = state.expenses.find((e) => e.id === expenseId);
      if (!exp) return;
      const check = canReviewExpense(currentUser, exp);
      if (!check.allowed) {
        pushToast({ tone: "error", title: t("Contrôle sécurité"), detail: check.reason });
        return;
      }
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) =>
          e.id === expenseId
            ? { ...e, status: "coordinator_recommended", coordinatorComment: comment.trim() || "Conforme au budget et pièces vérifiées", reviewedByName: `${currentUser.firstName} ${currentUser.lastName}` }
            : e
        ),
        auditLogs: appendAudit(prev, currentUser, "EXPENSE_REVIEWED", "ExpenseRequest", expenseId, `Recommandation sur ${exp.clubName} (${exp.amountFcfa} FCFA)`, "finance"),
      }));
      pushToast({ tone: "success", title: t("Recommandation enregistrée"), detail: t("La demande attend la validation finale du BDE.") });
    },
    [isOnline, state.expenses, currentUser, pushToast]
  );

  const decideExpense = useCallback(
    (expenseId: string, decision: "approve" | "reject", comment: string) => {
      if (!isOnline) {
        pushToast({ tone: "error", title: t("Mode hors ligne"), detail: t("Aucune validation financière n'est autorisée hors ligne.") });
        return;
      }
      const exp = state.expenses.find((e) => e.id === expenseId);
      if (!exp) return;
      const check = canApproveExpense(currentUser, exp);
      if (!check.allowed) {
        pushToast({ tone: "error", title: t("Ségrégation des tâches appliquée"), detail: check.reason });
        return;
      }
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) =>
          e.id === expenseId
            ? { ...e, status: decision === "approve" ? "approved" : "rejected", approvalComment: comment.trim() || (decision === "approve" ? "Approuvé par le BDE" : "Rejeté"), approvedByName: `${currentUser.firstName} ${currentUser.lastName}` }
            : e
        ),
        budgets:
          decision === "approve"
            ? prev.budgets.map((b) => (b.clubId === exp.clubId ? { ...b, committedFcfa: b.committedFcfa + exp.amountFcfa } : b))
            : prev.budgets,
        auditLogs: appendAudit(prev, currentUser, decision === "approve" ? "EXPENSE_APPROVED" : "EXPENSE_REJECTED", "ExpenseRequest", expenseId, `Décision (${decision}) sur ${exp.amountFcfa} FCFA`, "finance"),
      }));
      pushToast({ tone: decision === "approve" ? "success" : "warning", title: decision === "approve" ? t("Dépense approuvée") : t("Dépense rejetée"), detail: t("Budget engagé et journal d'audit mis à jour.") });
    },
    [isOnline, state.expenses, currentUser, pushToast]
  );

  const payExpense = useCallback(
    (expenseId: string, receiptReference: string) => {
      if (!isOnline) {
        pushToast({ tone: "error", title: t("Mode hors ligne"), detail: t("Paiement interdit hors connexion.") });
        return;
      }
      if (currentUser.role !== "bde_president" && currentUser.role !== "super_admin") {
        pushToast({ tone: "error", title: t("Accès refusé"), detail: t("Seule une personne financièrement habilitée peut enregistrer le paiement.") });
        return;
      }
      const exp = state.expenses.find((e) => e.id === expenseId);
      if (!exp || exp.status !== "approved") {
        pushToast({ tone: "error", title: t("Règle financière"), detail: t("Une dépense ne peut jamais être payée sans approbation préalable.") });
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
        expenses: prev.expenses.map((e) => (e.id === expenseId ? { ...e, status: ref ? "closed" : "paid", receiptReference: ref || undefined } : e)),
        budgets: prev.budgets.map((b) =>
          b.clubId === exp.clubId ? { ...b, committedFcfa: Math.max(0, b.committedFcfa - exp.amountFcfa), paidFcfa: b.paidFcfa + exp.amountFcfa } : b
        ),
        transactions: [tx, ...prev.transactions],
        auditLogs: appendAudit(prev, currentUser, ref ? "EXPENSE_CLOSED" : "EXPENSE_PAID", "FinancialTransaction", tx.reference, `Décaissement ${exp.amountFcfa} FCFA (${tx.reference})`, "finance"),
      }));
      pushToast({ tone: "success", title: ref ? t("Dépense payée et clôturée") : t("Paiement enregistré"), detail: t("Écriture immuable {ref} créée.", { ref: tx.reference }) });
    },
    [isOnline, currentUser, state.expenses, pushToast]
  );

  const correctTransaction = useCallback(
    (transactionId: string, reason: string) => {
      if (!isOnline) {
        pushToast({ tone: "error", title: t("Mode hors ligne"), detail: t("Aucune opération comptable hors connexion.") });
        return;
      }
      if (currentUser.role !== "bde_president" && currentUser.role !== "super_admin") {
        pushToast({ tone: "error", title: t("Permission insuffisante"), detail: t("Seul le BDE ou Super Admin peut émettre une écriture corrective.") });
        return;
      }
      const orig = state.transactions.find((x) => x.id === transactionId);
      if (!orig) return;
      if (!reason.trim()) {
        pushToast({ tone: "error", title: t("Motif obligatoire"), detail: t("Une écriture corrective exige un motif écrit.") });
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
        auditLogs: appendAudit(prev, currentUser, "TRANSACTION_CORRECTED", "FinancialTransaction", correction.reference, `Contre-passation ${orig.reference} -> ${correction.reference}`, "finance"),
      }));
      pushToast({ tone: "info", title: t("Écriture corrective enregistrée"), detail: t("L'opération initiale reste intacte pour la piste d'audit.") });
    },
    [isOnline, currentUser, state.transactions, pushToast]
  );

  // --- Press & Whispers ---
  const submitArticle = useCallback(
    (input: { rubric: PressRubric; title: string; body: string; isAnonymous: boolean; pseudonym?: string; clubTag?: string }) => {
      const isWhispers = input.rubric === "keyce_whispers" || input.isAnonymous;
      const art: PressArticle = {
        id: `art-${Date.now()}`,
        rubric: input.rubric,
        title: input.title.trim(),
        excerpt: input.body.trim().slice(0, 140) + (input.body.length > 140 ? "..." : ""),
        body: input.body.trim(),
        authorId: currentUser.id,
        displayAuthor: isWhispers ? `${input.pseudonym?.trim() || "Anonyme"} (en modération)` : `${currentUser.firstName} ${currentUser.lastName}`,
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
        auditLogs: appendAudit(prev, currentUser, "PRESS_SUBMITTED", "Article", art.id, `Soumission ${art.rubric}`, "governance"),
      }));
      pushToast({
        tone: "success",
        title: isWhispers ? t("Whisper envoyé en modération") : t("Article soumis à la rédaction"),
        detail: t("Conformément à la charte éditoriale, une validation humaine précède toute publication."),
      });
    },
    [currentUser, pushToast]
  );

  const moderateArticle = useCallback(
    (articleId: string, decision: "publish" | "reject" | "retract", note: string) => {
      if (!canModeratePress(currentUser.role)) {
        pushToast({ tone: "error", title: t("Accès réservé"), detail: t("Seule la rédaction habilitée / gouvernance peut modérer.") });
        return;
      }
      const nextStatus = decision === "publish" ? "published" : decision === "retract" ? "retracted" : "rejected";
      setState((prev) => ({
        ...prev,
        articles: prev.articles.map((a) =>
          a.id === articleId
            ? {
                ...a,
                moderationStatus: nextStatus,
                moderationNote: note.trim() || `Décision : ${decision}`,
                moderatedByName: `${currentUser.firstName} ${currentUser.lastName}`,
                displayAuthor: a.isAnonymous ? `${a.pseudonym || "Étudiant anonyme"} (${decision === "publish" ? "modéré" : nextStatus})` : a.displayAuthor,
                publishedAt: decision === "publish" ? new Date().toISOString() : a.publishedAt,
              }
            : a
        ),
        auditLogs: appendAudit(prev, currentUser, `PRESS_${decision.toUpperCase()}`, "Article", articleId, `Modération (${decision})`, "governance"),
      }));
      pushToast({ tone: "success", title: t("Modération appliquée"), detail: t("Statut mis à jour : {status}.", { status: nextStatus }) });
    },
    [currentUser, pushToast]
  );

  // --- Partners, Opportunities, Impact, Expo, Passport ---
  const updatePartnerStatus = useCallback(
    (partnerId: string, status: PartnerLead["status"]) => {
      if (!isGovernance(currentUser.role)) {
        pushToast({ tone: "error", title: t("Accès réservé"), detail: t("Seule la coordination/BDE met à jour le pipeline partenaires.") });
        return;
      }
      setState((prev) => ({
        ...prev,
        partners: prev.partners.map((p) => (p.id === partnerId ? { ...p, status } : p)),
        auditLogs: appendAudit(prev, currentUser, "PARTNER_STATUS_UPDATED", "PartnerLead", partnerId, `Statut partenaire : ${status}`, "governance"),
      }));
      pushToast({ tone: "success", title: t("Statut partenaire mis à jour") });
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
        targetClubs: input.targetClub ? [input.targetClub] : ["KEYCE CAMPUS LIFE"],
        upcomingInterventions: [],
      };
      setState((prev) => ({
        ...prev,
        partners: [lead, ...prev.partners],
        auditLogs: appendAudit(prev, currentUser, "PARTNER_LEAD_ADDED", "PartnerLead", lead.id, `Nouvelle piste : ${lead.organization}`, "info"),
      }));
      pushToast({ tone: "success", title: t("Piste partenaire ajoutée"), detail: t("Statut initial : À qualifier (contact à vérifier).") });
    },
    [currentUser, pushToast]
  );

  const addOpportunity = useCallback(
    (input: { title: string; organization: string; type: OpportunityItem["type"]; deadline: string; location: string; summary: string; tags: string[] }) => {
      const opp: OpportunityItem = {
        id: `opp-${Date.now()}`,
        title: input.title.trim(),
        organization: input.organization.trim(),
        type: input.type,
        deadline: input.deadline,
        location: input.location.trim(),
        summary: input.summary.trim(),
        tags: input.tags.filter(Boolean),
        verifiedBy: `${currentUser.firstName} ${currentUser.lastName}`,
        savedByUserIds: [],
      };
      setState((prev) => ({ ...prev, opportunities: [opp, ...prev.opportunities] }));
      pushToast({ tone: "success", title: t("Opportunité publiée") });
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
          return { ...o, savedByUserIds: exists ? o.savedByUserIds.filter((id) => id !== currentUser.id) : [...o.savedByUserIds, currentUser.id] };
        }),
      }));
    },
    [currentUser.id]
  );

  const addImpactProject = useCallback(
    (input: { title: string; clubId: string; authors: string[]; summary: string; outcomeMetric: string; tags: string[] }) => {
      const club = state.clubs.find((c) => c.id === input.clubId);
      const proj: ImpactProject = {
        id: `imp-${Date.now()}`,
        title: input.title.trim(),
        clubId: input.clubId,
        clubName: club?.name || "KEYCE CAMPUS LIFE",
        dimension: club?.dimension || "tech",
        authors: input.authors.filter(Boolean),
        summary: input.summary.trim(),
        outcomeMetric: input.outcomeMetric.trim(),
        consentVerified: true,
        publishedDate: new Date().toISOString().slice(0, 10),
        tags: input.tags.filter(Boolean),
        endorsements: 0,
      };
      setState((prev) => ({ ...prev, impactProjects: [proj, ...prev.impactProjects] }));
      pushToast({ tone: "success", title: t("Projet publié sur l'Impact Wall") });
    },
    [state.clubs, pushToast]
  );

  const endorseImpactProject = useCallback(
    (projectId: string) => {
      setState((prev) => ({
        ...prev,
        impactProjects: prev.impactProjects.map((p) => (p.id === projectId ? { ...p, endorsements: p.endorsements + 1 } : p)),
      }));
      pushToast({ tone: "success", title: t("Soutien enregistré sur l'Impact Wall") });
    },
    [pushToast]
  );

  const addExpoStand = useCallback(
    (input: { standNumber: string; clubId: string; zone: string; demoTitle: string; demoDescription: string; sponsorPitch: string }) => {
      const club = state.clubs.find((c) => c.id === input.clubId);
      const stand: ExpoStand = {
        id: `st-${Date.now()}`,
        standNumber: input.standNumber.trim().toUpperCase(),
        clubId: input.clubId,
        clubName: club?.name || "KEYCE CLUB",
        dimension: club?.dimension || "tech",
        zone: input.zone.trim(),
        demoTitle: input.demoTitle.trim(),
        demoDescription: input.demoDescription.trim(),
        sponsorPitch: input.sponsorPitch.trim(),
        qrStandCode: generateOpaqueQrToken("EXPO"),
        visitorsCount: 0,
      };
      setState((prev) => ({ ...prev, expoStands: [stand, ...prev.expoStands] }));
      pushToast({ tone: "success", title: t("Stand ajouté à KEYCE CLUB EXPO") });
    },
    [state.clubs, pushToast]
  );

  const checkInExpoStand = useCallback(
    (standId: string) => {
      setState((prev) => ({
        ...prev,
        expoStands: prev.expoStands.map((s) => (s.id === standId ? { ...s, visitorsCount: s.visitorsCount + 1 } : s)),
      }));
      pushToast({ tone: "success", title: t("Visite de stand enregistrée"), detail: t("QR découverte scanné sur KEYCE CLUB EXPO.") });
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
          skills: prev.talentPassport.skills.includes(clean) ? prev.talentPassport.skills : [...prev.talentPassport.skills, clean],
        },
      }));
      pushToast({ tone: "success", title: t("Compétence ajoutée au Talent Passport") });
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
            { id: `tp-${Date.now()}`, title: title.trim(), clubName: clubName.trim() || "KEYCE CAMPUS LIFE", role: role.trim() || "Contributeur", date: new Date().toLocaleDateString("fr-FR", { month: "long", year: "numeric" }), verified: false },
            ...prev.talentPassport.projects,
          ],
        },
      }));
      pushToast({ tone: "success", title: t("Réalisation ajoutée au portfolio") });
    },
    [pushToast]
  );

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({ ...prev, notifications: prev.notifications.map((n) => ({ ...n, read: true })) }));
  }, []);

  const resetCurrentWorkspace = useCallback(() => {
    if (dataMode === "production") {
      fetch("/api/workspace", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_workspace" }),
      })
        .then((res) => {
          if (res.ok) return loadWorkspaceFromServer();
          return false;
        })
        .then((ok) => {
          if (ok) {
            pushToast({
              tone: "info",
              title: t("Base neutre réinitialisée"),
              detail: t("Les comptes utilisateurs ont été conservés en sécurité."),
            });
          } else {
            pushToast({
              tone: "error",
              title: t("Action réservée"),
              detail: t("Seul le Super Administrateur peut réinitialiser la base."),
            });
          }
        })
        .catch(() => undefined);
      return;
    }

    const fresh = buildDevSandboxState();
    try {
      sessionStorage.removeItem(STORAGE_DEV_KEY);
    } catch {
      // ignore
    }
    setState({ ...fresh, darkMode: state.darkMode });
    pushToast({ tone: "info", title: t("Données de test réinitialisées") });
  }, [dataMode, loadWorkspaceFromServer, state.darkMode, pushToast]);

  return (
    <KeyceLifeContext.Provider
      value={{
        ...state,
        dataMode,
        setDataMode,
        canUseDevMode,
        authLoading,
        dbStatus,
        refreshFromServer,
        currentUser,
        isOnline,
        simulatedOffline,
        setSimulatedOffline,
        toasts,
        dismissToast,
        pushToast,
        toggleDarkMode,
        switchUser,
        loginWithCredentials,
        loginByEmail,
        logout,
        registerStudentAccount,
        updateOwnProfile,
        changeOwnPassword,
        updateUserRole,
        adminCreateUser,
        adminUpdateUser,
        adminDeleteUser,
        adminResetUserPassword,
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
        createBudget,
        submitExpense,
        reviewExpense,
        decideExpense,
        payExpense,
        correctTransaction,
        submitArticle,
        moderateArticle,
        updatePartnerStatus,
        addPartnerLead,
        addOpportunity,
        toggleSaveOpportunity,
        addImpactProject,
        endorseImpactProject,
        addExpoStand,
        checkInExpoStand,
        addPassportSkill,
        addPassportProject,
        markAllNotificationsRead,
        resetCurrentWorkspace,
        resetDemoState: resetCurrentWorkspace,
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
