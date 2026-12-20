"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type {
  AbsenceJustification,
  ActivityReport,
  AnnouncementItem,
  AppNotification,
  AttendanceRecord,
  AttendanceStatus,
  AuditLogEntry,
  CampusEvent,
  Club,
  ClubDimension,
  ClubInternalRole,
  ClubQuarterlyReview,
  ClubStatus,
  ConsentRecord,
  DataMode,
  DisciplinaryCase,
  DisciplinaryState,
  EmailDispatchReceipt,
  EquipmentItem,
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
  QRSessionInfo,
  School,
  SponsorNeed,
  SurveyPoll,
  SurveyResponse,
  TalentPassportData,
  TaskItem,
  UserAccount,
  UserRole,
  WhisperReportItem,
} from "@/types";
import {
  DEMO_USERS,
  DEV_SCHOOLS,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_ARTICLES,
  INITIAL_ATTENDANCES,
  INITIAL_AUDIT_LOGS,
  INITIAL_BUDGETS,
  INITIAL_CLUBS,
  INITIAL_DISCIPLINARY,
  INITIAL_EQUIPMENT,
  INITIAL_EVENTS,
  INITIAL_EXPENSES,
  INITIAL_EXPO_STANDS,
  INITIAL_IMPACT_PROJECTS,
  INITIAL_JUSTIFICATIONS,
  INITIAL_MEMBERSHIPS,
  INITIAL_NOTIFICATIONS,
  INITIAL_OPPORTUNITIES,
  INITIAL_PARTNERS,
  INITIAL_SPONSOR_NEEDS,
  INITIAL_SURVEYS,
  INITIAL_SURVEY_RESPONSES,
  INITIAL_TALENT_PASSPORT,
  INITIAL_TRANSACTIONS,
  INITIAL_TASKS,
} from "@/lib/seedData";
import {
  canApproveClub,
  canApproveExpense,
  canEditClub,
  canManageDisciplinary,
  canManageSchools,
  canManageUsers,
  canModeratePress,
  canModerateWhispers,
  canReviewClub,
  canReviewExpense,
  canReviewJustifications,
  canScanAttendance,
  generateOpaqueQrToken,
  isGovernance,
  ROLE_COLORS,
  ROLE_LABELS,
} from "@/lib/rules";
import { evaluatePasswordStrength, generateSecurePassword, hashPasswordSalted } from "@/lib/security";
import { getActiveLang, translate as t } from "@/i18n/core";

const DARK_MODE_KEY = "iugee_life_dark_mode_v3";
const STORAGE_DEV_KEY = "iugee_life_dev_sandbox_v3";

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
  schools: School[];
  clubs: Club[];
  memberships: Membership[];
  events: CampusEvent[];
  qrTokens: QRAttendanceToken[];
  qrSessions: QRSessionInfo[];
  attendances: AttendanceRecord[];
  justifications: AbsenceJustification[];
  disciplinaryCases: DisciplinaryCase[];
  tasks: TaskItem[];
  announcements: AnnouncementItem[];
  equipment: EquipmentItem[];
  surveys: SurveyPoll[];
  surveyResponses: SurveyResponse[];
  budgets: import("@/types").ClubBudget[];
  expenses: ExpenseRequest[];
  transactions: FinancialTransaction[];
  partners: PartnerLead[];
  sponsorNeeds: SponsorNeed[];
  articles: PressArticle[];
  whisperReports: WhisperReportItem[];
  consents: ConsentRecord[];
  opportunities: OpportunityItem[];
  impactProjects: ImpactProject[];
  expoStands: ExpoStand[];
  talentPassport: TalentPassportData;
  auditLogs: AuditLogEntry[];
  notifications: AppNotification[];
  emailReceipts: EmailDispatchReceipt[];
  darkMode: boolean;
}

const GUEST_PLACEHOLDER_USER: UserAccount = {
  id: "u-guest",
  email: "",
  firstName: "Visiteur",
  lastName: "IUGEE",
  role: "student",
  roleLabel: "Étudiant",
  avatarIsPublic: true,
  mustChangePassword: false,
  isActive: false,
  emailVerified: false,
  avatarInitials: "IL",
  accentColor: "#0F2744",
};

function buildEmptyState(): PersistedState {
  return {
    currentUserId: "",
    isAuthenticated: false,
    users: [],
    schools: [],
    clubs: [],
    memberships: [],
    events: [],
    qrTokens: [],
    qrSessions: [],
    attendances: [],
    justifications: [],
    disciplinaryCases: [],
    tasks: [],
    announcements: [],
    equipment: [],
    surveys: [],
    surveyResponses: [],
    budgets: [],
    expenses: [],
    transactions: [],
    partners: [],
    sponsorNeeds: [],
    articles: [],
    whisperReports: [],
    consents: [],
    opportunities: [],
    impactProjects: [],
    expoStands: [],
    talentPassport: {
      studentId: "",
      studentCode: "",
      headline: "IUGEE LIFE",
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
    schools: DEV_SCHOOLS,
    clubs: INITIAL_CLUBS,
    memberships: INITIAL_MEMBERSHIPS,
    events: INITIAL_EVENTS,
    qrTokens: [],
    qrSessions: [],
    attendances: INITIAL_ATTENDANCES,
    justifications: INITIAL_JUSTIFICATIONS,
    disciplinaryCases: INITIAL_DISCIPLINARY,
    tasks: INITIAL_TASKS,
    announcements: INITIAL_ANNOUNCEMENTS,
    equipment: INITIAL_EQUIPMENT,
    surveys: INITIAL_SURVEYS,
    surveyResponses: INITIAL_SURVEY_RESPONSES,
    budgets: INITIAL_BUDGETS,
    expenses: INITIAL_EXPENSES,
    transactions: INITIAL_TRANSACTIONS,
    partners: INITIAL_PARTNERS,
    sponsorNeeds: INITIAL_SPONSOR_NEEDS,
    articles: INITIAL_ARTICLES,
    whisperReports: [],
    consents: [],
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
        schools: parsed.schools ?? fallback.schools,
        tasks: parsed.tasks ?? fallback.tasks,
        announcements: parsed.announcements ?? fallback.announcements,
        equipment: parsed.equipment ?? fallback.equipment,
        surveys: parsed.surveys ?? fallback.surveys,
        surveyResponses: parsed.surveyResponses ?? fallback.surveyResponses,
      };
    }
  } catch {
    // ignore
  }
  return fallback;
}

interface IugeeLifeContextValue extends PersistedState {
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
  logout: () => Promise<void>;
  registerStudentAccount: (input: {
    firstName: string;
    lastName: string;
    email: string;
    password?: string;
    schoolId?: string;
    schoolName?: string;
    programme: string;
    niveau: string;
  }) => Promise<{ ok: boolean; message: string }>;
  updateOwnProfile: (patch: {
    firstName: string;
    lastName: string;
    schoolId?: string;
    schoolName?: string;
    programme?: string;
    niveau?: string;
    organization?: string;
    bio?: string;
    phone?: string;
    avatarUrl?: string;
    avatarIsPublic: boolean;
  }) => Promise<void>;
  changeOwnPassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; message: string }>;
  saveConsent: (
    policyType: ConsentRecord["policyType"],
    accepted: boolean
  ) => Promise<void>;
  // Schools CRUD
  adminCreateSchool: (input: {
    code: string;
    name: string;
    campus: string;
    description?: string;
    directorName?: string;
    studentCountEstimate?: number;
  }) => Promise<{ ok: boolean; message: string }>;
  adminUpdateSchool: (
    id: string,
    patch: Partial<School>
  ) => Promise<{ ok: boolean; message: string }>;
  adminDeleteSchool: (id: string) => Promise<{ ok: boolean; message: string }>;
  // Users CRUD
  adminCreateUser: (input: {
    firstName: string;
    lastName: string;
    email: string;
    role: UserRole;
    schoolId?: string;
    schoolName?: string;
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
      schoolId?: string;
      schoolName?: string;
      programme?: string;
      niveau?: string;
      organization?: string;
      managedClubIds?: string[];
      isActive: boolean;
    }
  ) => Promise<{ ok: boolean; message: string }>;
  adminDeleteUser: (userId: string) => Promise<{ ok: boolean; message: string }>;
  adminResetUserPassword: (
    userId: string
  ) => Promise<{ ok: boolean; message: string; receipt?: EmailDispatchReceipt }>;
  // Clubs CRUD & Quarterly Review
  proposeClub: (input: {
    name: string;
    tagline: string;
    mission: string;
    description: string;
    dimension: ClubDimension;
    schoolScope?: string[];
    mentorName: string;
    annualFeeFcfa: number;
    estimatedBudgetFcfa: number;
    capacity?: number;
    meetingSlot?: string;
    room?: string;
    charterSummary: string;
    programLines: string[];
  }) => { ok: boolean; message: string };
  updateClub: (clubId: string, patch: Partial<Club>) => { ok: boolean; message: string };
  deleteClub: (clubId: string) => { ok: boolean; message: string };
  reviewClubByCoordinator: (
    clubId: string,
    decision: "recommend" | "request_changes",
    comment: string
  ) => void;
  decideClubByBde: (
    clubId: string,
    decision: "pilot" | "approve" | "reject" | "pause" | "suspend" | "archive",
    comment: string
  ) => void;
  addClubQuarterlyReview: (
    clubId: string,
    quarter: string,
    decision: ClubQuarterlyReview["decision"],
    note: string
  ) => void;
  // Memberships
  joinClub: (clubId: string, paymentReference: string, scholarshipRequested: boolean) => void;
  updateMembershipStatus: (
    membershipId: string,
    status: Membership["status"],
    reason?: string,
    internalRole?: ClubInternalRole
  ) => void;
  verifyMembershipFee: (membershipId: string) => void;
  // Events / Activities CRUD & Reports
  createEvent: (input: {
    clubId: string | null;
    schoolScope?: string[];
    title: string;
    description: string;
    objective?: string;
    category: CampusEvent["category"];
    startsAt: string;
    endsAt: string;
    venue: string;
    capacity: number;
    costFcfa?: number;
    isDropIn?: boolean;
    isMandatory?: boolean;
    attendanceRule?: string;
    speaker?: string;
    status?: CampusEvent["status"];
  }) => void;
  updateEvent: (eventId: string, patch: Partial<CampusEvent>) => void;
  deleteEvent: (eventId: string) => void;
  cancelEventWithReason: (eventId: string, reason: string) => void;
  submitActivityReport: (eventId: string, report: Omit<ActivityReport, "submittedByName" | "submittedAt">) => void;
  registerForEvent: (eventId: string) => void;
  cancelEventRegistration: (eventId: string) => void;
  // QR Attendance, Fallback, Justifications & Disciplinary
  issueQrTokenForEvent: (eventId: string) => QRAttendanceToken | null;
  openQrSession: (eventId: string, durationMinutes: number) => Promise<QRSessionInfo | null>;
  closeQrSession: (sessionId: string) => Promise<void>;
  scanQrToken: (
    eventId: string,
    token: string,
    status?: AttendanceStatus,
    correctionReason?: string
  ) => { ok: boolean; message: string };
  recordManualAttendance: (
    eventId: string,
    studentId: string,
    studentName: string,
    status: AttendanceStatus,
    reason: string
  ) => void;
  submitJustification: (input: {
    eventId: string;
    eventTitle: string;
    attendanceId?: string;
    clubId?: string;
    category: AbsenceJustification["category"];
    privateNote: string;
    attachmentName?: string;
  }) => Promise<{ ok: boolean; message: string }>;
  reviewJustification: (
    id: string,
    decision: "excused" | "unjustified" | "contested",
    reason: string
  ) => Promise<void>;
  appealJustification: (id: string, appealNote: string) => Promise<void>;
  openDisciplinaryCase: (input: {
    studentName: string;
    studentId?: string;
    eventId?: string;
    policyRef: string;
    reason: string;
  }) => Promise<void>;
  updateDisciplinaryCase: (id: string, state: DisciplinaryState, decision: string) => Promise<void>;
  // Tasks & Announcements CRUD
  addTask: (input: Omit<TaskItem, "id" | "createdAt">) => void;
  updateTask: (id: string, patch: Partial<TaskItem>) => void;
  deleteTask: (id: string) => void;
  addAnnouncement: (input: Omit<AnnouncementItem, "id" | "authorName" | "authorRole" | "createdAt">) => void;
  deleteAnnouncement: (id: string) => void;
  // Surveys
  createSurvey: (input: {
    title: string;
    description: string;
    clubProposals: string[];
    timeSlots: string[];
  }) => void;
  toggleSurveyStatus: (id: string) => void;
  submitSurveyResponse: (input: Omit<SurveyResponse, "id" | "userId" | "submittedAt">) => void;
  // Finance & Equipment CRUD
  createBudget: (clubId: string, period: string, approvedFcfa: number) => void;
  updateBudget: (budgetId: string, approvedFcfa: number, period: string) => void;
  deleteBudget: (budgetId: string) => void;
  submitExpense: (input: {
    clubId: string;
    budgetLine: string;
    vendor?: string;
    activityName: string;
    purpose: string;
    amountFcfa: number;
    quoteReference: string;
  }) => void;
  reviewExpense: (expenseId: string, comment: string) => void;
  decideExpense: (expenseId: string, decision: "approve" | "reject", comment: string) => void;
  payExpense: (expenseId: string, receiptReference: string) => void;
  recordRevenueTransaction: (input: {
    clubId: string;
    type: "fee" | "sponsorship" | "institution_grant" | "income";
    amountFcfa: number;
    description: string;
    paymentMethod: string;
    receiptRef?: string;
  }) => void;
  correctTransaction: (transactionId: string, reason: string) => void;
  addEquipment: (input: Omit<EquipmentItem, "id">) => void;
  updateEquipment: (id: string, patch: Partial<EquipmentItem>) => void;
  deleteEquipment: (id: string) => void;
  // Press & Whispers CRUD + Reports
  submitArticle: (input: {
    rubric: PressRubric;
    title: string;
    body: string;
    isAnonymous: boolean;
    pseudonym?: string;
    clubTag?: string;
    consentVerified?: boolean;
  }) => void;
  updateArticle: (articleId: string, patch: Partial<PressArticle>) => void;
  deleteArticle: (articleId: string) => void;
  moderateArticle: (
    articleId: string,
    decision: "publish" | "needs_revision" | "escalate" | "reject" | "retract",
    note: string
  ) => void;
  reportWhisperArticle: (input: {
    articleId: string;
    articleTitle: string;
    reportType: WhisperReportItem["reportType"];
    reason: string;
  }) => Promise<void>;
  resolveWhisperReport: (
    reportId: string,
    status: WhisperReportItem["status"],
    resolutionNote: string
  ) => Promise<void>;
  // Partners, Sponsors, Opportunities, Impact, Expo, Talent Passport CRUD
  updatePartnerStatus: (partnerId: string, status: PartnerLead["status"]) => void;
  addPartnerLead: (input: {
    organization: string;
    domain: string;
    relevance: string;
    publicContact: string;
    targetClub: string;
  }) => void;
  deletePartnerLead: (partnerId: string) => void;
  addSponsorNeed: (input: Omit<SponsorNeed, "id">) => void;
  deleteSponsorNeed: (id: string) => void;
  addOpportunity: (input: Omit<OpportunityItem, "id" | "verifiedBy" | "savedByUserIds">) => void;
  deleteOpportunity: (id: string) => void;
  toggleSaveOpportunity: (opportunityId: string) => void;
  addImpactProject: (input: {
    title: string;
    clubId: string;
    authors: string[];
    summary: string;
    outcomeMetric: string;
    tags: string[];
    consentVerified: boolean;
  }) => void;
  deleteImpactProject: (id: string) => void;
  endorseImpactProject: (projectId: string) => void;
  addExpoStand: (input: {
    standNumber: string;
    clubId: string;
    zone: string;
    demoTitle: string;
    demoDescription: string;
    sponsorPitch: string;
  }) => void;
  deleteExpoStand: (standId: string) => void;
  checkInExpoStand: (standId: string) => void;
  addPassportSkill: (skill: string) => void;
  removePassportSkill: (skill: string) => void;
  addPassportProject: (title: string, clubName: string, role: string) => void;
  // Notifications & Reset
  markAllNotificationsRead: () => void;
  resetCurrentWorkspace: () => void;
}

const IugeeLifeContext = createContext<IugeeLifeContextValue | null>(null);

export function IugeeLifeProvider({ children }: { children: React.ReactNode }) {
  const [dataMode, setDataModeState] = useState<DataMode>("production");
  const [state, setState] = useState<PersistedState>(buildEmptyState);
  const [realAuthUser, setRealAuthUser] = useState<UserAccount | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dbStatus, setDbStatus] = useState<DatabaseStatus>("checking");
  const [browserOnline, setBrowserOnline] = useState(true);
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const isOnline = browserOnline && !simulatedOffline;
  const canUseDevMode = realAuthUser?.role === "super_admin";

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
    const payload = await res.json();
    const ws = payload.workspace ?? {};
    const me: UserAccount = payload.currentUser;
    const userPassport: TalentPassportData = ws.talentPassports?.[me.id] ?? {
      studentId: me.id,
      studentCode: me.studentCode || `IUG-${me.id.slice(-4).toUpperCase()}`,
      headline: me.schoolName || me.programme || "IUGEE LIFE",
      skills: [],
      projects: [],
      badges: [],
      hoursLogged: 0,
      workshopsCompleted: 0,
    };

    knownAuditIdsRef.current = new Set((payload.auditLogs ?? []).map((l: AuditLogEntry) => l.id));
    skipNextSyncRef.current = true;
    workspaceReadyRef.current = true;
    setRealAuthUser(me);
    setDbStatus("connected");
    setDataModeState("production");
    setState((prev) => ({
      currentUserId: me.id,
      isAuthenticated: true,
      users: payload.users ?? [me],
      schools: payload.schools ?? [],
      clubs: ws.clubs ?? [],
      memberships: ws.memberships ?? [],
      events: ws.events ?? [],
      qrTokens: ws.qrTokens ?? [],
      qrSessions: payload.qrSessions ?? [],
      attendances: ws.attendances ?? [],
      justifications: payload.justifications ?? [],
      disciplinaryCases: payload.disciplinaryCases ?? [],
      tasks: ws.tasks ?? [],
      announcements: ws.announcements ?? [],
      equipment: ws.equipment ?? [],
      surveys: ws.surveys ?? [],
      surveyResponses: ws.surveyResponses ?? [],
      budgets: ws.budgets ?? [],
      expenses: ws.expenses ?? [],
      transactions: ws.transactions ?? [],
      partners: ws.partners ?? [],
      sponsorNeeds: ws.sponsorNeeds ?? [],
      articles: ws.articles ?? [],
      whisperReports: payload.whisperReports ?? [],
      consents: payload.consents ?? [],
      opportunities: ws.opportunities ?? [],
      impactProjects: ws.impactProjects ?? [],
      expoStands: ws.expoStands ?? [],
      talentPassport: userPassport,
      auditLogs: payload.auditLogs ?? [],
      notifications: ws.notifications ?? [],
      emailReceipts: payload.emailReceipts ?? [],
      darkMode: preferredDarkMode ?? prev.darkMode,
    }));
    return true;
  }, []);

  const refreshFromServer = useCallback(async () => {
    if (dataMode !== "production") return;
    await loadWorkspaceFromServer();
  }, [dataMode, loadWorkspaceFromServer]);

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
          setState({ ...buildEmptyState(), darkMode: savedDark });
        }
      } catch {
        setDbStatus("error");
        setRealAuthUser(null);
        setState({ ...buildEmptyState(), darkMode: savedDark });
      } finally {
        setAuthLoading(false);
      }
    })();
  }, [loadWorkspaceFromServer]);

  // Persist production operational workspace changes to PostgreSQL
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
            equipment: state.equipment,
            tasks: state.tasks,
            announcements: state.announcements,
            surveys: state.surveys,
            surveyResponses: state.surveyResponses,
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
    state.equipment,
    state.tasks,
    state.announcements,
    state.surveys,
    state.surveyResponses,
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

  // Persist Super-Admin local sandbox ONLY in sessionStorage (zero impact on PostgreSQL)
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
    state.users.find((u) => u.id === state.currentUserId) ?? realAuthUser ?? GUEST_PLACEHOLDER_USER;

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
  ): AuditLogEntry[] => [
    {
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
    },
    ...prev.auditLogs,
  ];

  const toggleDarkMode = useCallback(() => {
    setState((prev) => ({ ...prev, darkMode: !prev.darkMode }));
  }, []);

  const setDataMode = useCallback(
    (nextMode: DataMode) => {
      if (nextMode === dataMode) return;
      if (nextMode === "dev_test") {
        if (realAuthUser?.role !== "super_admin") {
          pushToast({
            tone: "error",
            title: "Accès refusé",
            detail: "Le Mode Test Développeur est strictement réservé à l'Administrateur technique connecté.",
          });
          return;
        }
        const sandbox = loadDevSandboxState();
        setDataModeState("dev_test");
        setState({ ...sandbox, darkMode: state.darkMode });
        pushToast({
          tone: "info",
          title: "Mode Test Développeur activé",
          detail: "Sandbox locale uniquement — la base PostgreSQL publique reste totalement intacte.",
        });
        return;
      }
      setDataModeState("production");
      loadWorkspaceFromServer(state.darkMode).then(() => {
        pushToast({
          tone: "success",
          title: "Base PostgreSQL de production active",
          detail: "Reconnecté aux données réelles IUGEE.",
        });
      });
    },
    [dataMode, realAuthUser, state.darkMode, loadWorkspaceFromServer, pushToast]
  );

  const switchUser = useCallback(
    (userId: string) => {
      if (dataMode !== "dev_test") return;
      const target = state.users.find((u) => u.id === userId);
      if (!target || !target.isActive) return;
      setState((prev) => ({ ...prev, currentUserId: userId, isAuthenticated: true }));
      pushToast({
        tone: "info",
        title: t("Session active : {name}", { name: `${target.firstName} ${target.lastName}` }),
        detail: t("Rôle simulé (local) : {role}", { role: t(target.roleLabel) }),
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
        const data = await res.json();
        if (!res.ok || !data.ok || !data.user) {
          if (data.code === "DATABASE_NOT_CONFIGURED") setDbStatus("not_configured");
          const msg = data.error || t("Identifiants invalides ou compte introuvable.");
          pushToast({ tone: "error", title: "Connexion refusée", detail: msg });
          return { ok: false, message: msg };
        }
        await loadWorkspaceFromServer();
        pushToast({
          tone: data.mustChangePassword ? "warning" : "success",
          title: t("Bienvenue {name}", { name: data.user.firstName }),
          detail: data.mustChangePassword
            ? "Veuillez personnaliser votre mot de passe initial dans Mon Profil."
            : t(data.user.roleLabel),
        });
        return { ok: true, message: "Connecté", mustChangePassword: data.mustChangePassword };
      } catch {
        const msg = t("Impossible de contacter le serveur d'authentification.");
        pushToast({ tone: "error", title: "Erreur réseau", detail: msg });
        return { ok: false, message: msg };
      }
    },
    [loadWorkspaceFromServer, pushToast]
  );

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    } catch {
      // ignore
    }
    workspaceReadyRef.current = false;
    setRealAuthUser(null);
    setDataModeState("production");
    setState((prev) => ({ ...buildEmptyState(), darkMode: prev.darkMode }));
    pushToast({ tone: "info", title: "Session fermée", detail: "Déconnexion sécurisée effectuée." });
  }, [pushToast]);

  const registerStudentAccount = useCallback(
    async (input: {
      firstName: string;
      lastName: string;
      email: string;
      password?: string;
      schoolId?: string;
      schoolName?: string;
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
        const data = await res.json();
        if (!res.ok || !data.ok || !data.user) {
          const msg = data.error || t("Impossible de créer le compte.");
          pushToast({ tone: "error", title: "Inscription refusée", detail: msg });
          return { ok: false, message: msg };
        }
        await loadWorkspaceFromServer();
        pushToast({
          tone: "success",
          title: "Compte étudiant créé",
          detail: t("Identifiant attribué : {code}", { code: data.user.studentCode ?? "" }),
        });
        return { ok: true, message: "Compte créé" };
      } catch {
        const msg = t("Impossible de contacter le serveur d'inscription.");
        pushToast({ tone: "error", title: "Erreur réseau", detail: msg });
        return { ok: false, message: msg };
      }
    },
    [loadWorkspaceFromServer, pushToast]
  );

  const updateOwnProfile = useCallback(
    async (patch: {
      firstName: string;
      lastName: string;
      schoolId?: string;
      schoolName?: string;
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
          const data = await res.json();
          if (!res.ok || !data.ok || !data.user) {
            pushToast({ tone: "error", title: "Mise à jour impossible", detail: data.error });
            return;
          }
          setRealAuthUser(data.user);
          skipNextSyncRef.current = true;
          setState((prev) => ({
            ...prev,
            users: prev.users.map((u) => (u.id === data.user.id ? data.user : u)),
          }));
          pushToast({ tone: "success", title: "Profil enregistré" });
          return;
        } catch {
          pushToast({ tone: "error", title: "Erreur réseau" });
          return;
        }
      }
      const fn = patch.firstName.trim() || currentUser.firstName;
      const ln = patch.lastName.trim() || currentUser.lastName;
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id
            ? { ...u, ...patch, firstName: fn, lastName: ln, avatarInitials: `${fn[0] ?? "I"}${ln[0] ?? "L"}`.toUpperCase() }
            : u
        ),
      }));
      pushToast({ tone: "success", title: "Profil enregistré (local)" });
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
          const data = await res.json();
          if (!res.ok || !data.ok) {
            const msg = data.error || t("Impossible de modifier le mot de passe.");
            pushToast({ tone: "error", title: "Vérification échouée", detail: msg });
            return { ok: false, message: msg };
          }
          setRealAuthUser((prev) => (prev ? { ...prev, mustChangePassword: false } : prev));
          skipNextSyncRef.current = true;
          setState((prev) => ({
            ...prev,
            users: prev.users.map((u) => (u.id === currentUser.id ? { ...u, mustChangePassword: false } : u)),
          }));
          pushToast({ tone: "success", title: "Mot de passe modifié" });
          return { ok: true, message: "Mot de passe mis à jour." };
        } catch {
          return { ok: false, message: t("Erreur réseau.") };
        }
      }
      const strength = evaluatePasswordStrength(newPassword);
      if (!strength.valid) return { ok: false, message: t("Mot de passe trop faible.") };
      const { hash, salt } = await hashPasswordSalted(newPassword);
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id ? { ...u, passwordHash: hash, passwordSalt: salt, mustChangePassword: false } : u
        ),
      }));
      pushToast({ tone: "success", title: "Mot de passe modifié (local)" });
      return { ok: true, message: "OK" };
    },
    [dataMode, currentUser, pushToast]
  );

  const saveConsent = useCallback(
    async (policyType: ConsentRecord["policyType"], accepted: boolean) => {
      if (dataMode === "production") {
        const res = await fetch("/api/consents", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ policyType, policyVersion: "2026-2027.1", accepted }),
        });
        if (res.ok) {
          const data = await res.json();
          skipNextSyncRef.current = true;
          setState((prev) => ({
            ...prev,
            consents: [data.consent, ...prev.consents.filter((c) => c.policyType !== policyType)],
          }));
          pushToast({ tone: "success", title: accepted ? "Consentement enregistré" : "Consentement retiré" });
        }
        return;
      }
      const c: ConsentRecord = {
        id: `cns-${policyType}`,
        policyType,
        policyVersion: "2026-2027.1",
        accepted,
        acceptedAt: new Date().toISOString(),
        revokedAt: accepted ? null : new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        consents: [c, ...prev.consents.filter((x) => x.policyType !== policyType)],
      }));
      pushToast({ tone: "success", title: accepted ? "Consentement enregistré" : "Consentement retiré" });
    },
    [dataMode, pushToast]
  );

  // ---- Schools CRUD ----
  const adminCreateSchool = useCallback(
    async (input: {
      code: string;
      name: string;
      campus: string;
      description?: string;
      directorName?: string;
      studentCountEstimate?: number;
    }) => {
      if (!canManageSchools(currentUser.role)) {
        return { ok: false, message: t("Action réservée à la direction / administration.") };
      }
      if (dataMode === "production") {
        const res = await fetch("/api/schools", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          pushToast({ tone: "error", title: "Création impossible", detail: data.error });
          return { ok: false, message: data.error || "Erreur" };
        }
        skipNextSyncRef.current = true;
        setState((prev) => ({ ...prev, schools: [...prev.schools, data.school] }));
        pushToast({ tone: "success", title: "École IUGEE enregistrée", detail: data.school.name });
        return { ok: true, message: "OK" };
      }
      const sch: School = {
        id: `sch-${Date.now().toString(36)}`,
        code: input.code.toUpperCase(),
        name: input.name,
        campus: input.campus || "Yaoundé",
        description: input.description || "",
        directorName: input.directorName || "",
        studentCountEstimate: input.studentCountEstimate || 0,
        status: "active",
      };
      setState((prev) => ({ ...prev, schools: [...prev.schools, sch] }));
      pushToast({ tone: "success", title: "École ajoutée (local)" });
      return { ok: true, message: "OK" };
    },
    [dataMode, currentUser.role, pushToast]
  );

  const adminUpdateSchool = useCallback(
    async (id: string, patch: Partial<School>) => {
      if (!canManageSchools(currentUser.role)) return { ok: false, message: t("Accès refusé.") };
      if (dataMode === "production") {
        const res = await fetch("/api/schools", {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, ...patch }),
        });
        const data = await res.json();
        if (!res.ok) return { ok: false, message: data.error || "Erreur" };
        skipNextSyncRef.current = true;
        setState((prev) => ({
          ...prev,
          schools: prev.schools.map((s) => (s.id === id ? data.school : s)),
        }));
        pushToast({ tone: "success", title: "École mise à jour" });
        return { ok: true, message: "OK" };
      }
      setState((prev) => ({ ...prev, schools: prev.schools.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));
      pushToast({ tone: "success", title: "École mise à jour (local)" });
      return { ok: true, message: "OK" };
    },
    [dataMode, currentUser.role, pushToast]
  );

  const adminDeleteSchool = useCallback(
    async (id: string) => {
      if (currentUser.role !== "super_admin" && currentUser.role !== "institution_admin") {
        return { ok: false, message: t("Suppression réservée à l'administrateur.") };
      }
      if (dataMode === "production") {
        const res = await fetch(`/api/schools?id=${encodeURIComponent(id)}`, {
          method: "DELETE",
          credentials: "include",
        });
        if (!res.ok) return { ok: false, message: "Erreur suppression" };
      }
      skipNextSyncRef.current = dataMode === "production";
      setState((prev) => ({ ...prev, schools: prev.schools.filter((s) => s.id !== id) }));
      pushToast({ tone: "warning", title: "École supprimée" });
      return { ok: true, message: "OK" };
    },
    [dataMode, currentUser.role, pushToast]
  );

  // ---- Users CRUD ----
  const adminCreateUser = useCallback(
    async (input: Parameters<IugeeLifeContextValue["adminCreateUser"]>[0]) => {
      if (!canManageUsers(currentUser.role)) {
        return { ok: false, message: t("Action réservée à l'administrateur.") };
      }
      if (dataMode === "production") {
        const res = await fetch("/api/users", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...input, lang: getActiveLang() }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          pushToast({ tone: "error", title: "Création impossible", detail: data.error });
          return { ok: false, message: data.error || "Erreur" };
        }
        skipNextSyncRef.current = true;
        setState((prev) => ({
          ...prev,
          users: [data.user, ...prev.users],
          emailReceipts: data.receipt ? [data.receipt, ...prev.emailReceipts] : prev.emailReceipts,
        }));
        pushToast({
          tone: "success",
          title: t("Utilisateur créé : {name}", { name: `${data.user.firstName} ${data.user.lastName}` }),
          detail: data.receipt?.delivered
            ? t("Email envoyé automatiquement ({mode}).", { mode: data.receipt.deliveryMode })
            : "Compte enregistré — consultez le reçu d'identifiants.",
        });
        return { ok: true, message: "OK", receipt: data.receipt };
      }
      const pwd = generateSecurePassword(12);
      const { hash, salt } = await hashPasswordSalted(pwd);
      const u: UserAccount = {
        id: `u-${Date.now().toString(36)}`,
        email: input.email.trim().toLowerCase(),
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        role: input.role,
        roleLabel: ROLE_LABELS[input.role],
        schoolId: input.schoolId || "",
        schoolName: input.schoolName || "",
        programme: input.programme || "",
        niveau: input.niveau || "",
        managedClubIds: input.managedClubIds ?? [],
        avatarIsPublic: true,
        mustChangePassword: true,
        passwordHash: hash,
        passwordSalt: salt,
        isActive: true,
        emailVerified: true,
        avatarInitials: `${input.firstName[0] ?? "I"}${input.lastName[0] ?? "L"}`.toUpperCase(),
        accentColor: ROLE_COLORS[input.role],
        createdAt: new Date().toISOString(),
      };
      const receipt: EmailDispatchReceipt = {
        id: `mail-${Date.now()}`,
        to: u.email,
        recipientName: `${u.firstName} ${u.lastName}`,
        roleLabel: t(u.roleLabel),
        subject: "[IUGEE LIFE] Identifiants (Mode Test Dev)",
        body: `Email : ${u.email}\nMot de passe temporaire : ${pwd}`,
        initialPassword: pwd,
        deliveryMode: "local_preview",
        delivered: false,
        sentAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, users: [u, ...prev.users], emailReceipts: [receipt, ...prev.emailReceipts] }));
      pushToast({ tone: "success", title: "Utilisateur créé (Mode Test Dev)" });
      return { ok: true, message: "OK", receipt };
    },
    [dataMode, currentUser.role, pushToast]
  );

  const adminUpdateUser = useCallback(
    async (userId: string, patch: Parameters<IugeeLifeContextValue["adminUpdateUser"]>[1]) => {
      if (!canManageUsers(currentUser.role)) return { ok: false, message: t("Accès refusé.") };
      if (dataMode === "production") {
        const res = await fetch(`/api/users/${encodeURIComponent(userId)}`, {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          pushToast({ tone: "error", title: "Modification refusée", detail: data.error });
          return { ok: false, message: data.error || "Erreur" };
        }
        if (data.user.id === realAuthUser?.id) setRealAuthUser(data.user);
        skipNextSyncRef.current = true;
        setState((prev) => ({ ...prev, users: prev.users.map((u) => (u.id === userId ? data.user : u)) }));
        pushToast({ tone: "success", title: "Compte utilisateur mis à jour" });
        return { ok: true, message: "OK" };
      }
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === userId
            ? { ...u, ...patch, roleLabel: ROLE_LABELS[patch.role], accentColor: ROLE_COLORS[patch.role] }
            : u
        ),
      }));
      pushToast({ tone: "success", title: "Compte mis à jour (local)" });
      return { ok: true, message: "OK" };
    },
    [dataMode, currentUser.role, realAuthUser, pushToast]
  );

  const adminDeleteUser = useCallback(
    async (userId: string) => {
      if (currentUser.role !== "super_admin") {
        return { ok: false, message: t("Seul l'Administrateur technique peut supprimer un compte.") };
      }
      if (userId === currentUser.id) return { ok: false, message: t("Impossible de supprimer votre propre compte.") };
      if (dataMode === "production") {
        const res = await fetch(`/api/users/${encodeURIComponent(userId)}`, {
          method: "DELETE",
          credentials: "include",
        });
        if (!res.ok) return { ok: false, message: "Erreur suppression" };
        skipNextSyncRef.current = true;
      }
      setState((prev) => ({ ...prev, users: prev.users.filter((u) => u.id !== userId) }));
      pushToast({ tone: "warning", title: "Compte supprimé" });
      return { ok: true, message: "OK" };
    },
    [dataMode, currentUser, pushToast]
  );

  const adminResetUserPassword = useCallback(
    async (userId: string) => {
      if (!canManageUsers(currentUser.role)) return { ok: false, message: t("Accès refusé.") };
      if (dataMode === "production") {
        const res = await fetch(`/api/users/${encodeURIComponent(userId)}/reset-password`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lang: getActiveLang() }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          pushToast({ tone: "error", title: "Réinitialisation échouée", detail: data.error });
          return { ok: false, message: data.error || "Erreur" };
        }
        skipNextSyncRef.current = true;
        setState((prev) => ({
          ...prev,
          users: prev.users.map((u) =>
            u.id === userId ? { ...u, mustChangePassword: true, failedLoginAttempts: 0, lockedUntil: null } : u
          ),
          emailReceipts: [data.receipt, ...prev.emailReceipts],
        }));
        pushToast({
          tone: "success",
          title: "Mot de passe réinitialisé",
          detail: data.receipt?.delivered ? t("Email envoyé à {email}.", { email: data.receipt.to }) : "Reçu généré.",
        });
        return { ok: true, message: "OK", receipt: data.receipt };
      }
      const nextPwd = generateSecurePassword(12);
      const target = state.users.find((u) => u.id === userId);
      if (!target) return { ok: false, message: "Introuvable" };
      const receipt: EmailDispatchReceipt = {
        id: `mail-${Date.now()}`,
        to: target.email,
        recipientName: `${target.firstName} ${target.lastName}`,
        roleLabel: t(target.roleLabel),
        subject: "[IUGEE LIFE] Réinitialisation (Mode Test Dev)",
        body: `Nouveau mot de passe : ${nextPwd}`,
        initialPassword: nextPwd,
        deliveryMode: "local_preview",
        delivered: false,
        sentAt: new Date().toISOString(),
        isReset: true,
      };
      setState((prev) => ({ ...prev, emailReceipts: [receipt, ...prev.emailReceipts] }));
      return { ok: true, message: "OK", receipt };
    },
    [dataMode, currentUser.role, state.users, pushToast]
  );

  // ---- Clubs CRUD ----
  const proposeClub: IugeeLifeContextValue["proposeClub"] = useCallback(
    (input) => {
      if (!input.name.trim() || !input.mission.trim()) {
        return { ok: false, message: t("Nom et mission requis.") };
      }
      const id = `club-${Date.now().toString(36)}`;
      const slug = input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const newClub: Club = {
        id,
        slug: slug || id,
        name: input.name.trim(),
        tagline: input.tagline.trim() || input.mission.trim().slice(0, 72),
        mission: input.mission.trim(),
        description: input.description.trim() || input.mission.trim(),
        dimension: input.dimension,
        status: isGovernance(currentUser.role) ? "pilot" : "submitted",
        isPilot: isGovernance(currentUser.role),
        schoolScope: input.schoolScope ?? [],
        presidentName: `${currentUser.firstName} ${currentUser.lastName}`,
        treasurerName: "À désigner",
        mentorName: input.mentorName.trim() || "À désigner",
        meetingSlot: input.meetingSlot?.trim() || "Vendredi 13h30 – 15h00",
        room: input.room?.trim() || "À définir",
        capacity: input.capacity || 40,
        visibility: "public",
        annualFeeFcfa: Math.max(0, input.annualFeeFcfa),
        estimatedBudgetFcfa: Math.max(0, input.estimatedBudgetFcfa),
        memberCount: 1,
        femaleParticipationPct: 50,
        charterSummary: input.charterSummary.trim() || "Charte inclusive inter-écoles IUGEE LIFE.",
        program8To12Weeks: input.programLines.filter(Boolean),
        activitiesExamples: [input.tagline.trim()].filter(Boolean),
        partnerTargets: [],
        tags: [input.dimension],
        health: { activities: 60, attendance: 60, deliverables: 60, finance: 80 },
        quarterlyReviews: [],
        decisionHistory: [
          {
            id: `dec-${Date.now()}`,
            action: isGovernance(currentUser.role) ? "Créé en pilote" : "Proposé",
            actorName: `${currentUser.firstName} ${currentUser.lastName}`,
            actorRole: currentUser.role,
            comment: "Soumission initiale via IUGEE LIFE.",
            at: new Date().toISOString(),
          },
        ],
        createdByUserId: currentUser.id,
      };
      setState((prev) => ({
        ...prev,
        clubs: [newClub, ...prev.clubs],
        auditLogs: appendAudit(
          prev,
          currentUser,
          "CLUB_CREATED",
          "Club",
          id,
          `Club « ${newClub.name} » (${newClub.status}) créé`,
          "governance"
        ),
      }));
      pushToast({ tone: "success", title: "Club enregistré", detail: newClub.name });
      return { ok: true, message: "OK" };
    },
    [currentUser, pushToast]
  );

  const updateClub: IugeeLifeContextValue["updateClub"] = useCallback(
    (clubId, patch) => {
      const target = state.clubs.find((c) => c.id === clubId);
      if (!target) return { ok: false, message: "Club introuvable." };
      if (!canEditClub(currentUser, target)) {
        pushToast({ tone: "error", title: "Accès refusé", detail: "Vous ne pouvez modifier que vos propres clubs." });
        return { ok: false, message: "Accès refusé." };
      }
      setState((prev) => ({
        ...prev,
        clubs: prev.clubs.map((c) => (c.id === clubId ? { ...c, ...patch } : c)),
        auditLogs: appendAudit(prev, currentUser, "CLUB_UPDATED", "Club", clubId, `Club « ${target.name} » modifié`, "governance"),
      }));
      pushToast({ tone: "success", title: "Fiche du club mise à jour" });
      return { ok: true, message: "OK" };
    },
    [state.clubs, currentUser, pushToast]
  );

  const deleteClub: IugeeLifeContextValue["deleteClub"] = useCallback(
    (clubId) => {
      if (!canApproveClub(currentUser.role)) {
        pushToast({ tone: "error", title: "Accès refusé", detail: "Suppression réservée à la gouvernance." });
        return { ok: false, message: "Accès refusé." };
      }
      const target = state.clubs.find((c) => c.id === clubId);
      setState((prev) => ({
        ...prev,
        clubs: prev.clubs.filter((c) => c.id !== clubId),
        auditLogs: appendAudit(prev, currentUser, "CLUB_DELETED", "Club", clubId, `Club « ${target?.name ?? clubId} » supprimé`, "security"),
      }));
      pushToast({ tone: "warning", title: "Club supprimé" });
      return { ok: true, message: "OK" };
    },
    [state.clubs, currentUser, pushToast]
  );

  const reviewClubByCoordinator: IugeeLifeContextValue["reviewClubByCoordinator"] = useCallback(
    (clubId, decision, comment) => {
      if (!canReviewClub(currentUser.role)) return;
      const nextStatus: ClubStatus = decision === "recommend" ? "coordinator_reviewed" : "changes_requested";
      setState((prev) => ({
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
                    action: decision === "recommend" ? "Recommandé par la coordination" : "Corrections demandées",
                    actorName: `${currentUser.firstName} ${currentUser.lastName}`,
                    actorRole: currentUser.role,
                    comment: comment.trim() || "Avis enregistré.",
                    at: new Date().toISOString(),
                  },
                ],
              }
            : c
        ),
        auditLogs: appendAudit(prev, currentUser, "CLUB_REVIEWED", "Club", clubId, `Décision coordination : ${decision}`, "governance"),
      }));
      pushToast({ tone: "success", title: decision === "recommend" ? "Club recommandé" : "Corrections demandées" });
    },
    [currentUser, pushToast]
  );

  const decideClubByBde: IugeeLifeContextValue["decideClubByBde"] = useCallback(
    (clubId, decision, comment) => {
      if (!canApproveClub(currentUser.role)) return;
      const map: Record<typeof decision, ClubStatus> = {
        pilot: "pilot",
        approve: "active",
        reject: "rejected",
        pause: "paused",
        suspend: "suspended",
        archive: "archived",
      };
      const nextStatus = map[decision];
      setState((prev) => ({
        ...prev,
        clubs: prev.clubs.map((c) =>
          c.id === clubId
            ? {
                ...c,
                status: nextStatus,
                isPilot: decision === "pilot" ? true : c.isPilot,
                decisionHistory: [
                  ...c.decisionHistory,
                  {
                    id: `dec-${Date.now()}`,
                    action: `Statut → ${nextStatus}`,
                    actorName: `${currentUser.firstName} ${currentUser.lastName}`,
                    actorRole: currentUser.role,
                    comment: comment.trim() || "Décision enregistrée.",
                    at: new Date().toISOString(),
                  },
                ],
              }
            : c
        ),
        auditLogs: appendAudit(prev, currentUser, "CLUB_DECIDED", "Club", clubId, `Décision club : ${nextStatus}`, "governance"),
      }));
      pushToast({ tone: "success", title: t("Statut club mis à jour : {s}", { s: nextStatus }) });
    },
    [currentUser, pushToast]
  );

  const addClubQuarterlyReview: IugeeLifeContextValue["addClubQuarterlyReview"] = useCallback(
    (clubId, quarter, decision, note) => {
      if (!isGovernance(currentUser.role)) return;
      const statusOverride: Partial<Club> =
        decision === "pause" ? { status: "paused" } : decision === "merge" ? { status: "merged" } : {};
      const entry: ClubQuarterlyReview = {
        id: `qrev-${Date.now()}`,
        quarter,
        decision,
        note: note.trim(),
        reviewedByName: `${currentUser.firstName} ${currentUser.lastName}`,
        reviewedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        clubs: prev.clubs.map((c) =>
          c.id === clubId
            ? { ...c, ...statusOverride, quarterlyReviews: [entry, ...(c.quarterlyReviews ?? [])] }
            : c
        ),
        auditLogs: appendAudit(prev, currentUser, "CLUB_QUARTERLY_REVIEW", "Club", clubId, `Revue ${quarter} : ${decision}`, "governance"),
      }));
      pushToast({ tone: "success", title: "Revue trimestrielle enregistrée" });
    },
    [currentUser, pushToast]
  );

  // ---- Memberships ----
  const joinClub: IugeeLifeContextValue["joinClub"] = useCallback(
    (clubId, paymentReference, scholarshipRequested) => {
      const club = state.clubs.find((c) => c.id === clubId);
      if (!club) return;
      if (state.memberships.some((m) => m.clubId === clubId && m.studentId === currentUser.id && m.status !== "exited")) {
        pushToast({ tone: "info", title: "Déjà inscrit", detail: "Vous avez déjà une demande ou adhésion active pour ce club." });
        return;
      }
      const feeStatus =
        club.annualFeeFcfa === 0 ? "not_required" : scholarshipRequested || !paymentReference.trim() ? "unpaid" : "pending_verification";
      const mem: Membership = {
        id: `mem-${Date.now().toString(36)}`,
        studentId: currentUser.id,
        studentName: `${currentUser.firstName} ${currentUser.lastName}`,
        studentSchool: currentUser.schoolName || currentUser.programme || "",
        clubId,
        clubName: club.name,
        internalRole: "membre",
        status: club.annualFeeFcfa === 0 ? "active" : "pending",
        feeStatus,
        declaredAmountFcfa: club.annualFeeFcfa,
        paymentReference: paymentReference.trim(),
        scholarshipRequested,
        joinedAt: new Date().toISOString(),
        expiresAt: "2027-07-31T23:59:59Z",
      };
      setState((prev) => ({
        ...prev,
        memberships: [mem, ...prev.memberships],
        clubs: prev.clubs.map((c) => (c.id === clubId ? { ...c, memberCount: c.memberCount + (club.annualFeeFcfa === 0 ? 1 : 0) } : c)),
        auditLogs: appendAudit(prev, currentUser, "MEMBERSHIP_REQUESTED", "Membership", mem.id, `Demande d'adhésion à ${club.name}`, "info"),
      }));
      pushToast({ tone: "success", title: club.annualFeeFcfa === 0 ? "Adhésion confirmée" : "Demande d'adhésion envoyée", detail: club.name });
    },
    [state.clubs, state.memberships, currentUser, pushToast]
  );

  const updateMembershipStatus: IugeeLifeContextValue["updateMembershipStatus"] = useCallback(
    (membershipId, status, reason, internalRole) => {
      setState((prev) => ({
        ...prev,
        memberships: prev.memberships.map((m) =>
          m.id === membershipId
            ? { ...m, status, decisionReason: reason ?? m.decisionReason, internalRole: internalRole ?? m.internalRole }
            : m
        ),
        auditLogs: appendAudit(prev, currentUser, "MEMBERSHIP_UPDATED", "Membership", membershipId, `Adhésion → ${status}`, "governance"),
      }));
      pushToast({ tone: "success", title: "Adhésion mise à jour" });
    },
    [currentUser, pushToast]
  );

  const verifyMembershipFee: IugeeLifeContextValue["verifyMembershipFee"] = useCallback(
    (membershipId) => {
      if (!isOnline) {
        pushToast({ tone: "warning", title: "Hors ligne", detail: "Validation financière verrouillée hors connexion." });
        return;
      }
      const receiptNumber = `REC-IL-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
      setState((prev) => ({
        ...prev,
        memberships: prev.memberships.map((m) =>
          m.id === membershipId
            ? { ...m, status: "active", feeStatus: "verified", receiptNumber, verifiedByName: `${currentUser.firstName} ${currentUser.lastName}` }
            : m
        ),
        auditLogs: appendAudit(prev, currentUser, "FEE_VERIFIED", "Membership", membershipId, `Cotisation vérifiée — reçu ${receiptNumber}`, "finance"),
      }));
      pushToast({ tone: "success", title: "Cotisation vérifiée & reçu émis", detail: receiptNumber });
    },
    [isOnline, currentUser, pushToast]
  );

  // ---- Events / Activities CRUD ----
  const createEvent: IugeeLifeContextValue["createEvent"] = useCallback(
    (input) => {
      const club = state.clubs.find((c) => c.id === input.clubId);
      const evt: CampusEvent = {
        id: `evt-${Date.now().toString(36)}`,
        clubId: input.clubId,
        clubName: club?.name || "Coordination Inter-Écoles IUGEE",
        schoolScope: input.schoolScope ?? [],
        title: input.title.trim(),
        description: input.description.trim(),
        objective: input.objective?.trim() || "",
        category: input.category,
        startsAt: input.startsAt,
        endsAt: input.endsAt,
        venue: input.venue.trim(),
        capacity: Math.max(1, input.capacity),
        costFcfa: Math.max(0, input.costFcfa || 0),
        isDropIn: Boolean(input.isDropIn),
        isMandatory: Boolean(input.isMandatory),
        attendanceRule: input.attendanceRule?.trim() || (input.isMandatory ? "Présence requise annoncée avant inscription." : "Participation volontaire."),
        speaker: input.speaker?.trim() || "",
        visibility: "public",
        organizerId: currentUser.id,
        status: input.status || (isGovernance(currentUser.role) ? "published" : "submitted"),
        registeredUserIds: [],
        waitlistUserIds: [],
      };
      setState((prev) => ({
        ...prev,
        events: [evt, ...prev.events],
        auditLogs: appendAudit(prev, currentUser, "EVENT_CREATED", "Event", evt.id, `Activité « ${evt.title} » (${evt.status})`, "governance"),
      }));
      pushToast({ tone: "success", title: "Activité enregistrée", detail: evt.title });
    },
    [state.clubs, currentUser, pushToast]
  );

  const updateEvent: IugeeLifeContextValue["updateEvent"] = useCallback(
    (eventId, patch) => {
      setState((prev) => ({
        ...prev,
        events: prev.events.map((e) => (e.id === eventId ? { ...e, ...patch } : e)),
        auditLogs: appendAudit(prev, currentUser, "EVENT_UPDATED", "Event", eventId, `Activité #${eventId} mise à jour`, "info"),
      }));
      pushToast({ tone: "success", title: "Activité mise à jour" });
    },
    [currentUser, pushToast]
  );

  const deleteEvent: IugeeLifeContextValue["deleteEvent"] = useCallback(
    (eventId) => {
      setState((prev) => ({
        ...prev,
        events: prev.events.filter((e) => e.id !== eventId),
        auditLogs: appendAudit(prev, currentUser, "EVENT_DELETED", "Event", eventId, `Activité #${eventId} supprimée`, "security"),
      }));
      pushToast({ tone: "warning", title: "Activité supprimée" });
    },
    [currentUser, pushToast]
  );

  const cancelEventWithReason: IugeeLifeContextValue["cancelEventWithReason"] = useCallback(
    (eventId, reason) => {
      const target = state.events.find((e) => e.id === eventId);
      setState((prev) => ({
        ...prev,
        events: prev.events.map((e) => (e.id === eventId ? { ...e, status: "cancelled", cancelReason: reason } : e)),
        notifications: target
          ? [
              {
                id: `notif-${Date.now()}`,
                title: `Activité annulée : ${target.title}`,
                message: reason,
                createdAt: new Date().toISOString(),
                read: false,
                category: "event",
                targetRoute: "/events",
              },
              ...prev.notifications,
            ]
          : prev.notifications,
        auditLogs: appendAudit(prev, currentUser, "EVENT_CANCELLED", "Event", eventId, `Annulée : ${reason}`, "governance"),
      }));
      pushToast({ tone: "warning", title: "Activité annulée et notifiée" });
    },
    [state.events, currentUser, pushToast]
  );

  const submitActivityReport: IugeeLifeContextValue["submitActivityReport"] = useCallback(
    (eventId, report) => {
      setState((prev) => ({
        ...prev,
        events: prev.events.map((e) =>
          e.id === eventId
            ? {
                ...e,
                status: "completed",
                report: { ...report, submittedByName: `${currentUser.firstName} ${currentUser.lastName}`, submittedAt: new Date().toISOString() },
              }
            : e
        ),
        auditLogs: appendAudit(prev, currentUser, "ACTIVITY_REPORT_SUBMITTED", "Event", eventId, `Fiche bilan déposée (satisfaction ${report.satisfactionScore}/5)`, "governance"),
      }));
      pushToast({ tone: "success", title: "Fiche bilan enregistrée" });
    },
    [currentUser, pushToast]
  );

  const registerForEvent: IugeeLifeContextValue["registerForEvent"] = useCallback(
    (eventId) => {
      setState((prev) => ({
        ...prev,
        events: prev.events.map((e) => {
          if (e.id !== eventId) return e;
          if (e.registeredUserIds.includes(currentUser.id) || e.waitlistUserIds.includes(currentUser.id)) return e;
          if (e.registeredUserIds.length >= e.capacity) {
            return { ...e, waitlistUserIds: [...e.waitlistUserIds, currentUser.id] };
          }
          return { ...e, registeredUserIds: [...e.registeredUserIds, currentUser.id] };
        }),
      }));
      pushToast({ tone: "success", title: "Inscription mise à jour" });
    },
    [currentUser.id, pushToast]
  );

  const cancelEventRegistration: IugeeLifeContextValue["cancelEventRegistration"] = useCallback(
    (eventId) => {
      setState((prev) => ({
        ...prev,
        events: prev.events.map((e) => {
          if (e.id !== eventId) return e;
          const nextReg = e.registeredUserIds.filter((id) => id !== currentUser.id);
          const nextWait = e.waitlistUserIds.filter((id) => id !== currentUser.id);
          if (nextReg.length < e.capacity && nextWait.length > 0) {
            const [promoted, ...rest] = nextWait;
            return { ...e, registeredUserIds: [...nextReg, promoted], waitlistUserIds: rest };
          }
          return { ...e, registeredUserIds: nextReg, waitlistUserIds: nextWait };
        }),
      }));
      pushToast({ tone: "info", title: "Désinscription confirmée" });
    },
    [currentUser.id, pushToast]
  );

  // ---- QR, Justifications & Disciplinary ----
  const issueQrTokenForEvent: IugeeLifeContextValue["issueQrTokenForEvent"] = useCallback(
    (eventId) => {
      const token: QRAttendanceToken = {
        token: generateOpaqueQrToken("ATT"),
        eventId,
        studentId: currentUser.id,
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      };
      setState((prev) => ({ ...prev, qrTokens: [token, ...prev.qrTokens] }));
      return token;
    },
    [currentUser.id]
  );

  const openQrSession: IugeeLifeContextValue["openQrSession"] = useCallback(
    async (eventId, durationMinutes) => {
      const evt = state.events.find((e) => e.id === eventId);
      if (!evt || !canScanAttendance(currentUser.role)) return null;
      if (dataMode === "production") {
        const res = await fetch("/api/attendance/session", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "open",
            eventId,
            eventTitle: evt.title,
            clubId: evt.clubId || "",
            durationMinutes,
            isMandatory: evt.isMandatory,
          }),
        });
        if (!res.ok) return null;
        const data = await res.json();
        skipNextSyncRef.current = true;
        setState((prev) => ({ ...prev, qrSessions: [data.session, ...prev.qrSessions] }));
        pushToast({ tone: "success", title: "Session QR serveur ouverte", detail: data.session.codePreview });
        return data.session;
      }
      const sess: QRSessionInfo = {
        id: `qrs-${Date.now()}`,
        eventId,
        eventTitle: evt.title,
        clubId: evt.clubId || "",
        codePreview: generateOpaqueQrToken("ATT"),
        isMandatory: Boolean(evt.isMandatory),
        startsAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + durationMinutes * 60 * 1000).toISOString(),
        isActive: true,
        createdByName: `${currentUser.firstName} ${currentUser.lastName}`,
      };
      setState((prev) => ({ ...prev, qrSessions: [sess, ...prev.qrSessions] }));
      return sess;
    },
    [dataMode, state.events, currentUser, pushToast]
  );

  const closeQrSession = useCallback(
    async (sessionId: string) => {
      if (dataMode === "production") {
        await fetch("/api/attendance/session", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "close", sessionId }),
        });
        skipNextSyncRef.current = true;
      }
      setState((prev) => ({
        ...prev,
        qrSessions: prev.qrSessions.map((s) => (s.id === sessionId ? { ...s, isActive: false } : s)),
      }));
      pushToast({ tone: "info", title: "Session QR clôturée" });
    },
    [dataMode, pushToast]
  );

  const scanQrToken: IugeeLifeContextValue["scanQrToken"] = useCallback(
    (eventId, rawToken, status = "present", correctionReason) => {
      if (!canScanAttendance(currentUser.role)) return { ok: false, message: t("Action non autorisée.") };
      const clean = rawToken.trim().toUpperCase();
      const match = state.qrTokens.find((tk) => tk.token === clean && tk.eventId === eventId);
      if (!match) return { ok: false, message: t("Jeton QR invalide ou introuvable pour cette activité.") };
      if (new Date(match.expiresAt).getTime() < Date.now()) {
        return { ok: false, message: t("Ce jeton QR a expiré (durée 15 min dépassée).") };
      }
      const already = state.attendances.some((a) => a.eventId === eventId && a.studentId === match.studentId);
      if (already && !correctionReason?.trim()) {
        return { ok: false, message: t("Présence déjà enregistrée — saisissez un motif de correction audité.") };
      }
      const stu = state.users.find((u) => u.id === match.studentId);
      const evt = state.events.find((e) => e.id === eventId);
      const rec: AttendanceRecord = {
        id: `att-${Date.now().toString(36)}`,
        eventId,
        eventTitle: evt?.title || eventId,
        studentId: match.studentId,
        studentName: stu ? `${stu.firstName} ${stu.lastName}` : match.studentId,
        studentSchool: stu?.schoolName || "",
        status,
        method: "qr_scan",
        scannedByName: `${currentUser.firstName} ${currentUser.lastName}`,
        scannedAt: new Date().toISOString(),
        correctionReason: correctionReason?.trim() || undefined,
      };
      setState((prev) => ({
        ...prev,
        attendances: [rec, ...prev.attendances],
        auditLogs: appendAudit(
          prev,
          currentUser,
          correctionReason?.trim() ? "ATTENDANCE_CORRECTED" : "ATTENDANCE_SCANNED",
          "Attendance",
          rec.id,
          `Présence (${status}) — ${rec.studentName}`,
          correctionReason?.trim() ? "governance" : "info"
        ),
      }));
      pushToast({ tone: "success", title: "Présence validée", detail: rec.studentName });
      return { ok: true, message: "Présence enregistrée." };
    },
    [state.qrTokens, state.attendances, state.users, state.events, currentUser, pushToast]
  );

  const recordManualAttendance: IugeeLifeContextValue["recordManualAttendance"] = useCallback(
    (eventId, studentId, studentName, status, reason) => {
      if (!canScanAttendance(currentUser.role) || !reason.trim()) return;
      const evt = state.events.find((e) => e.id === eventId);
      const rec: AttendanceRecord = {
        id: `att-man-${Date.now().toString(36)}`,
        eventId,
        eventTitle: evt?.title || eventId,
        studentId: studentId || `manual-${Date.now()}`,
        studentName: studentName.trim(),
        status,
        method: "manual_fallback",
        scannedByName: `${currentUser.firstName} ${currentUser.lastName}`,
        scannedAt: new Date().toISOString(),
        correctionReason: reason.trim(),
      };
      setState((prev) => ({
        ...prev,
        attendances: [rec, ...prev.attendances],
        auditLogs: appendAudit(prev, currentUser, "ATTENDANCE_MANUAL_FALLBACK", "Attendance", rec.id, `Saisie manuelle (${status}) — motif : ${reason}`, "governance"),
      }));
      pushToast({ tone: "success", title: "Présence manuelle auditée", detail: studentName });
    },
    [state.events, currentUser, pushToast]
  );

  const submitJustification: IugeeLifeContextValue["submitJustification"] = useCallback(
    async (input) => {
      if (dataMode === "production") {
        const res = await fetch("/api/justifications", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          return { ok: false, message: data.error || "Erreur" };
        }
        skipNextSyncRef.current = true;
        setState((prev) => ({ ...prev, justifications: [data.justification, ...prev.justifications] }));
        pushToast({ tone: "success", title: "Justificatif confidentiel transmis" });
        return { ok: true, message: "OK" };
      }
      const j: AbsenceJustification = {
        id: `just-${Date.now()}`,
        eventId: input.eventId,
        eventTitle: input.eventTitle,
        attendanceId: input.attendanceId || "",
        studentId: currentUser.id,
        studentName: `${currentUser.firstName} ${currentUser.lastName}`,
        clubId: input.clubId || "",
        category: input.category,
        privateNote: input.privateNote,
        attachmentName: input.attachmentName,
        reviewStatus: "submitted",
        submittedAt: new Date().toISOString(),
        reviewedAt: null,
      };
      setState((prev) => ({ ...prev, justifications: [j, ...prev.justifications] }));
      pushToast({ tone: "success", title: "Justificatif déposé (local)" });
      return { ok: true, message: "OK" };
    },
    [dataMode, currentUser, pushToast]
  );

  const reviewJustification = useCallback(
    async (id: string, decision: "excused" | "unjustified" | "contested", reason: string) => {
      if (!canReviewJustifications(currentUser.role)) return;
      if (dataMode === "production") {
        const res = await fetch("/api/justifications", {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, action: "review", decision, reason }),
        });
        if (!res.ok) return;
        skipNextSyncRef.current = true;
      }
      setState((prev) => ({
        ...prev,
        justifications: prev.justifications.map((j) =>
          j.id === id
            ? { ...j, reviewStatus: decision, decisionReason: reason, reviewerName: `${currentUser.firstName} ${currentUser.lastName}`, reviewedAt: new Date().toISOString() }
            : j
        ),
      }));
      pushToast({ tone: "success", title: "Décision justificatif enregistrée" });
    },
    [dataMode, currentUser, pushToast]
  );

  const appealJustification = useCallback(
    async (id: string, appealNote: string) => {
      if (dataMode === "production") {
        await fetch("/api/justifications", {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, action: "appeal", appealNote }),
        });
        skipNextSyncRef.current = true;
      }
      setState((prev) => ({
        ...prev,
        justifications: prev.justifications.map((j) =>
          j.id === id ? { ...j, reviewStatus: "under_appeal", appealNote } : j
        ),
      }));
      pushToast({ tone: "info", title: "Recours transmis pour réexamen humain" });
    },
    [dataMode, pushToast]
  );

  const openDisciplinaryCase = useCallback(
    async (input: { studentName: string; studentId?: string; eventId?: string; policyRef: string; reason: string }) => {
      if (!canManageDisciplinary(currentUser.role)) return;
      if (dataMode === "production") {
        const res = await fetch("/api/disciplinary", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        if (res.ok) {
          const data = await res.json();
          const d = data.disciplinaryCase;
          skipNextSyncRef.current = true;
          setState((prev) => ({
            ...prev,
            disciplinaryCases: [
              {
                id: d.id,
                reference: d.reference,
                attendanceId: d.attendance_id || "",
                eventId: d.event_id || "",
                studentId: d.student_id,
                studentName: d.student_name,
                clubId: d.club_id || "",
                policyRef: d.policy_ref,
                state: d.state,
                reason: d.reason,
                decision: d.decision || "",
                appealNote: d.appeal_note || "",
                openedByName: d.opened_by_name,
                reviewerName: d.reviewer_name || "",
                createdAt: new Date(d.created_at).toISOString(),
                updatedAt: new Date(d.updated_at).toISOString(),
              },
              ...prev.disciplinaryCases,
            ],
          }));
          pushToast({ tone: "warning", title: "Dossier institutionnel ouvert", detail: d.reference });
        }
        return;
      }
      const c: DisciplinaryCase = {
        id: `disc-${Date.now()}`,
        reference: `DOS-IL-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        attendanceId: "",
        eventId: input.eventId || "",
        studentId: input.studentId || "manual",
        studentName: input.studentName,
        clubId: "",
        policyRef: input.policyRef,
        state: "opened",
        reason: input.reason,
        decision: "",
        appealNote: "",
        openedByName: `${currentUser.firstName} ${currentUser.lastName}`,
        reviewerName: "",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, disciplinaryCases: [c, ...prev.disciplinaryCases] }));
      pushToast({ tone: "warning", title: "Dossier ouvert (local)" });
    },
    [dataMode, currentUser, pushToast]
  );

  const updateDisciplinaryCase = useCallback(
    async (id: string, nextState: DisciplinaryState, decision: string) => {
      if (currentUser.role !== "super_admin" && currentUser.role !== "institution_admin") return;
      if (dataMode === "production") {
        await fetch("/api/disciplinary", {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, state: nextState, decision }),
        });
        skipNextSyncRef.current = true;
      }
      setState((prev) => ({
        ...prev,
        disciplinaryCases: prev.disciplinaryCases.map((d) =>
          d.id === id ? { ...d, state: nextState, decision, reviewerName: `${currentUser.firstName} ${currentUser.lastName}`, updatedAt: new Date().toISOString() } : d
        ),
      }));
      pushToast({ tone: "success", title: "Décision disciplinaire mise à jour" });
    },
    [dataMode, currentUser, pushToast]
  );

  // ---- Tasks & Announcements ----
  const addTask: IugeeLifeContextValue["addTask"] = useCallback((input) => {
    setState((prev) => ({
      ...prev,
      tasks: [{ ...input, id: `task-${Date.now().toString(36)}`, createdAt: new Date().toISOString() }, ...prev.tasks],
    }));
    pushToast({ tone: "success", title: "Tâche ajoutée" });
  }, [pushToast]);

  const updateTask: IugeeLifeContextValue["updateTask"] = useCallback((id, patch) => {
    setState((prev) => ({ ...prev, tasks: prev.tasks.map((tk) => (tk.id === id ? { ...tk, ...patch } : tk)) }));
  }, []);

  const deleteTask: IugeeLifeContextValue["deleteTask"] = useCallback((id) => {
    setState((prev) => ({ ...prev, tasks: prev.tasks.filter((tk) => tk.id !== id) }));
    pushToast({ tone: "info", title: "Tâche supprimée" });
  }, [pushToast]);

  const addAnnouncement: IugeeLifeContextValue["addAnnouncement"] = useCallback((input) => {
    const ann: AnnouncementItem = {
      ...input,
      id: `ann-${Date.now().toString(36)}`,
      authorName: `${currentUser.firstName} ${currentUser.lastName}`,
      authorRole: currentUser.role,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      announcements: [ann, ...prev.announcements],
      notifications: [
        {
          id: `notif-${Date.now()}`,
          title: ann.title,
          message: ann.targetLabel,
          createdAt: new Date().toISOString(),
          read: false,
          category: "governance",
          targetRoute: "/events",
        },
        ...prev.notifications,
      ],
    }));
    pushToast({ tone: "success", title: "Annonce publiée" });
  }, [currentUser, pushToast]);

  const deleteAnnouncement: IugeeLifeContextValue["deleteAnnouncement"] = useCallback((id) => {
    setState((prev) => ({ ...prev, announcements: prev.announcements.filter((a) => a.id !== id) }));
  }, []);

  // ---- Surveys ----
  const createSurvey: IugeeLifeContextValue["createSurvey"] = useCallback((input) => {
    if (!isGovernance(currentUser.role)) return;
    const poll: SurveyPoll = {
      id: `srv-${Date.now().toString(36)}`,
      title: input.title,
      description: input.description,
      clubProposals: input.clubProposals,
      timeSlots: input.timeSlots,
      status: "open",
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, surveys: [poll, ...prev.surveys] }));
    pushToast({ tone: "success", title: "Enquête d'intérêt créée" });
  }, [currentUser.role, pushToast]);

  const toggleSurveyStatus = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      surveys: prev.surveys.map((s) => (s.id === id ? { ...s, status: s.status === "open" ? "closed" : "open" } : s)),
    }));
  }, []);

  const submitSurveyResponse: IugeeLifeContextValue["submitSurveyResponse"] = useCallback(
    (input) => {
      const resp: SurveyResponse = {
        ...input,
        id: `sresp-${Date.now().toString(36)}`,
        userId: currentUser.id,
        submittedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        surveyResponses: [resp, ...prev.surveyResponses.filter((r) => !(r.surveyId === input.surveyId && r.userId === currentUser.id))],
      }));
      pushToast({ tone: "success", title: "Merci pour votre réponse", detail: "Vos préférences orientent le lancement des clubs pilotes." });
    },
    [currentUser.id, pushToast]
  );

  // ---- Finance & Equipment CRUD ----
  const createBudget: IugeeLifeContextValue["createBudget"] = useCallback(
    (clubId, period, approvedFcfa) => {
      if (!isOnline) {
        pushToast({ tone: "warning", title: "Hors ligne", detail: "Écriture financière verrouillée hors connexion." });
        return;
      }
      const club = state.clubs.find((c) => c.id === clubId);
      setState((prev) => ({
        ...prev,
        budgets: [
          {
            id: `bud-${Date.now().toString(36)}`,
            clubId,
            clubName: club?.name || "Enveloppe commune IUGEE",
            period,
            approvedFcfa: Math.max(0, approvedFcfa),
            committedFcfa: 0,
            paidFcfa: 0,
          },
          ...prev.budgets,
        ],
        auditLogs: appendAudit(prev, currentUser, "BUDGET_CREATED", "Budget", clubId, `Budget ${period} : ${approvedFcfa} FCFA`, "finance"),
      }));
      pushToast({ tone: "success", title: "Budget créé" });
    },
    [isOnline, state.clubs, currentUser, pushToast]
  );

  const updateBudget = useCallback((budgetId: string, approvedFcfa: number, period: string) => {
    setState((prev) => ({
      ...prev,
      budgets: prev.budgets.map((b) => (b.id === budgetId ? { ...b, approvedFcfa: Math.max(0, approvedFcfa), period } : b)),
      auditLogs: appendAudit(prev, currentUser, "BUDGET_UPDATED", "Budget", budgetId, `Budget mis à jour : ${approvedFcfa} FCFA`, "finance"),
    }));
    pushToast({ tone: "success", title: "Budget mis à jour" });
  }, [currentUser, pushToast]);

  const deleteBudget = useCallback((budgetId: string) => {
    setState((prev) => ({
      ...prev,
      budgets: prev.budgets.filter((b) => b.id !== budgetId),
      auditLogs: appendAudit(prev, currentUser, "BUDGET_DELETED", "Budget", budgetId, `Budget #${budgetId} supprimé`, "security"),
    }));
    pushToast({ tone: "warning", title: "Budget supprimé" });
  }, [currentUser, pushToast]);

  const submitExpense: IugeeLifeContextValue["submitExpense"] = useCallback(
    (input) => {
      if (!isOnline) {
        pushToast({ tone: "warning", title: "Hors ligne" });
        return;
      }
      const club = state.clubs.find((c) => c.id === input.clubId);
      const exp: ExpenseRequest = {
        id: `exp-${Date.now().toString(36)}`,
        clubId: input.clubId,
        clubName: club?.name || "Enveloppe commune IUGEE",
        requestedById: currentUser.id,
        requestedByName: `${currentUser.firstName} ${currentUser.lastName}`,
        budgetLine: input.budgetLine,
        vendor: input.vendor?.trim() || "",
        activityName: input.activityName,
        purpose: input.purpose,
        amountFcfa: Math.max(0, input.amountFcfa),
        quoteReference: input.quoteReference,
        status: "submitted",
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        expenses: [exp, ...prev.expenses],
        budgets: prev.budgets.map((b) =>
          b.clubId === input.clubId ? { ...b, committedFcfa: b.committedFcfa + exp.amountFcfa } : b
        ),
        auditLogs: appendAudit(prev, currentUser, "EXPENSE_SUBMITTED", "Expense", exp.id, `${exp.activityName} (${exp.amountFcfa} FCFA)`, "finance"),
      }));
      pushToast({ tone: "success", title: "Demande de dépense soumise" });
    },
    [isOnline, state.clubs, currentUser, pushToast]
  );

  const reviewExpense: IugeeLifeContextValue["reviewExpense"] = useCallback(
    (expenseId, comment) => {
      const exp = state.expenses.find((e) => e.id === expenseId);
      if (!exp || !canReviewExpense(currentUser, exp).allowed) return;
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) =>
          e.id === expenseId
            ? { ...e, status: "coordinator_recommended", coordinatorComment: comment, reviewedByName: `${currentUser.firstName} ${currentUser.lastName}` }
            : e
        ),
        auditLogs: appendAudit(prev, currentUser, "EXPENSE_REVIEWED", "Expense", expenseId, `Recommandée : ${exp.amountFcfa} FCFA`, "finance"),
      }));
      pushToast({ tone: "success", title: "Dépense recommandée" });
    },
    [state.expenses, currentUser, pushToast]
  );

  const decideExpense: IugeeLifeContextValue["decideExpense"] = useCallback(
    (expenseId, decision, comment) => {
      const exp = state.expenses.find((e) => e.id === expenseId);
      if (!exp) return;
      const check = canApproveExpense(currentUser, exp);
      if (!check.allowed) {
        pushToast({ tone: "error", title: "Ségrégation des tâches", detail: check.reason });
        return;
      }
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) =>
          e.id === expenseId
            ? {
                ...e,
                status: decision === "approve" ? "approved" : "rejected",
                approvalComment: comment,
                approvedByName: `${currentUser.firstName} ${currentUser.lastName}`,
              }
            : e
        ),
        budgets:
          decision === "reject"
            ? prev.budgets.map((b) =>
                b.clubId === exp.clubId ? { ...b, committedFcfa: Math.max(0, b.committedFcfa - exp.amountFcfa) } : b
              )
            : prev.budgets,
        auditLogs: appendAudit(prev, currentUser, decision === "approve" ? "EXPENSE_APPROVED" : "EXPENSE_REJECTED", "Expense", expenseId, `${decision} : ${exp.amountFcfa} FCFA`, "finance"),
      }));
      pushToast({ tone: "success", title: decision === "approve" ? "Dépense approuvée" : "Dépense rejetée" });
    },
    [state.expenses, currentUser, pushToast]
  );

  const payExpense: IugeeLifeContextValue["payExpense"] = useCallback(
    (expenseId, receiptReference) => {
      if (!isOnline) {
        pushToast({ tone: "warning", title: "Hors ligne" });
        return;
      }
      const exp = state.expenses.find((e) => e.id === expenseId);
      if (!exp || exp.status !== "approved") return;
      const tx: FinancialTransaction = {
        id: `tx-${Date.now().toString(36)}`,
        reference: `DEP-IL-${Date.now().toString().slice(-5)}`,
        clubId: exp.clubId,
        clubName: exp.clubName,
        type: "expense",
        amountFcfa: exp.amountFcfa,
        description: `${exp.activityName} — ${exp.purpose}`,
        receiptRef: receiptReference.trim(),
        occurredAt: new Date().toISOString(),
        verifiedByName: `${currentUser.firstName} ${currentUser.lastName}`,
      };
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) =>
          e.id === expenseId ? { ...e, status: "closed", receiptReference: receiptReference.trim() } : e
        ),
        budgets: prev.budgets.map((b) =>
          b.clubId === exp.clubId
            ? { ...b, committedFcfa: Math.max(0, b.committedFcfa - exp.amountFcfa), paidFcfa: b.paidFcfa + exp.amountFcfa }
            : b
        ),
        transactions: [tx, ...prev.transactions],
        auditLogs: appendAudit(prev, currentUser, "EXPENSE_PAID_CLOSED", "Transaction", tx.reference, `Paiement rapproché (${tx.amountFcfa} FCFA)`, "finance"),
      }));
      pushToast({ tone: "success", title: "Paiement enregistré & clôturé", detail: tx.reference });
    },
    [isOnline, state.expenses, currentUser, pushToast]
  );

  const recordRevenueTransaction: IugeeLifeContextValue["recordRevenueTransaction"] = useCallback(
    (input) => {
      if (!isOnline) return;
      const club = state.clubs.find((c) => c.id === input.clubId);
      const tx: FinancialTransaction = {
        id: `tx-rev-${Date.now().toString(36)}`,
        reference: `REC-IL-${Date.now().toString().slice(-5)}`,
        clubId: input.clubId,
        clubName: club?.name || "Caisse centrale IUGEE",
        type: input.type,
        amountFcfa: Math.max(0, input.amountFcfa),
        description: input.description.trim(),
        paymentMethod: input.paymentMethod.trim(),
        receiptRef: input.receiptRef?.trim() || "",
        occurredAt: new Date().toISOString(),
        verifiedByName: `${currentUser.firstName} ${currentUser.lastName}`,
      };
      setState((prev) => ({
        ...prev,
        transactions: [tx, ...prev.transactions],
        auditLogs: appendAudit(prev, currentUser, "REVENUE_RECORDED", "Transaction", tx.reference, `Recette ${tx.type} : ${tx.amountFcfa} FCFA`, "finance"),
      }));
      pushToast({ tone: "success", title: "Recette enregistrée au grand livre", detail: tx.reference });
    },
    [isOnline, state.clubs, currentUser, pushToast]
  );

  const correctTransaction: IugeeLifeContextValue["correctTransaction"] = useCallback(
    (transactionId, reason) => {
      if (!reason.trim()) return;
      const orig = state.transactions.find((x) => x.id === transactionId);
      if (!orig) return;
      const corr: FinancialTransaction = {
        id: `tx-corr-${Date.now().toString(36)}`,
        reference: `CORR-IL-${Date.now().toString().slice(-5)}`,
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
        transactions: [corr, ...prev.transactions],
        auditLogs: appendAudit(prev, currentUser, "TRANSACTION_CORRECTED", "Transaction", corr.reference, `Contre-passation motivée de ${orig.reference}`, "finance"),
      }));
      pushToast({ tone: "warning", title: "Écriture corrective enregistrée", detail: corr.reference });
    },
    [state.transactions, currentUser, pushToast]
  );

  const addEquipment: IugeeLifeContextValue["addEquipment"] = useCallback((input) => {
    setState((prev) => ({
      ...prev,
      equipment: [{ ...input, id: `eq-${Date.now().toString(36)}` }, ...prev.equipment],
    }));
    pushToast({ tone: "success", title: "Équipement ajouté à l'inventaire" });
  }, [pushToast]);

  const updateEquipment: IugeeLifeContextValue["updateEquipment"] = useCallback((id, patch) => {
    setState((prev) => ({ ...prev, equipment: prev.equipment.map((e) => (e.id === id ? { ...e, ...patch } : e)) }));
    pushToast({ tone: "success", title: "Inventaire mis à jour" });
  }, [pushToast]);

  const deleteEquipment: IugeeLifeContextValue["deleteEquipment"] = useCallback((id) => {
    setState((prev) => ({ ...prev, equipment: prev.equipment.filter((e) => e.id !== id) }));
    pushToast({ tone: "warning", title: "Équipement retiré de l'inventaire" });
  }, [pushToast]);

  // ---- Press & Whispers ----
  const submitArticle: IugeeLifeContextValue["submitArticle"] = useCallback(
    (input) => {
      const isWhisper = input.rubric === "iugee_whispers" || input.isAnonymous;
      const art: PressArticle = {
        id: `art-${Date.now().toString(36)}`,
        rubric: input.rubric,
        title: input.title.trim(),
        excerpt: input.body.trim().slice(0, 140),
        body: input.body.trim(),
        authorId: currentUser.id,
        displayAuthor: isWhisper
          ? `Anonyme (${input.pseudonym?.trim() || "Voix Campus"})`
          : `${currentUser.firstName} ${currentUser.lastName}`,
        isAnonymous: isWhisper,
        pseudonym: input.pseudonym?.trim() || undefined,
        consentVerified: Boolean(input.consentVerified),
        moderationStatus: isWhisper || !canModeratePress(currentUser.role) ? "pending_moderation" : "published",
        publishedAt: !isWhisper && canModeratePress(currentUser.role) ? new Date().toISOString() : undefined,
        createdAt: new Date().toISOString(),
        readTimeMin: Math.max(1, Math.ceil(input.body.split(/\s+/).length / 180)),
        views: 0,
        clubTag: input.clubTag?.trim() || undefined,
      };
      setState((prev) => ({
        ...prev,
        articles: [art, ...prev.articles],
        auditLogs: appendAudit(
          prev,
          currentUser,
          isWhisper ? "WHISPER_SUBMITTED" : "PRESS_SUBMITTED",
          "PressArticle",
          art.id,
          isWhisper ? "Message anonyme soumis en file de modération (identité non exposée)" : `Article « ${art.title} » soumis`,
          "governance"
        ),
      }));
      pushToast({
        tone: "success",
        title: art.moderationStatus === "published" ? "Article publié" : "Transmis à la modération",
      });
    },
    [currentUser, pushToast]
  );

  const updateArticle: IugeeLifeContextValue["updateArticle"] = useCallback((articleId, patch) => {
    setState((prev) => ({ ...prev, articles: prev.articles.map((a) => (a.id === articleId ? { ...a, ...patch } : a)) }));
    pushToast({ tone: "success", title: "Publication mise à jour" });
  }, [pushToast]);

  const deleteArticle: IugeeLifeContextValue["deleteArticle"] = useCallback((articleId) => {
    setState((prev) => ({ ...prev, articles: prev.articles.filter((a) => a.id !== articleId) }));
    pushToast({ tone: "warning", title: "Publication supprimée" });
  }, [pushToast]);

  const moderateArticle: IugeeLifeContextValue["moderateArticle"] = useCallback(
    (articleId, decision, note) => {
      if (!canModeratePress(currentUser.role)) return;
      const map: Record<typeof decision, PressArticle["moderationStatus"]> = {
        publish: "published",
        needs_revision: "needs_revision",
        escalate: "escalated",
        reject: "rejected",
        retract: "retracted",
      };
      setState((prev) => ({
        ...prev,
        articles: prev.articles.map((a) =>
          a.id === articleId
            ? {
                ...a,
                moderationStatus: map[decision],
                moderationNote: note.trim() || a.moderationNote,
                moderatedByName: `${currentUser.firstName} ${currentUser.lastName}`,
                secondReviewByName: a.moderationStatus === "escalated" ? `${currentUser.firstName} ${currentUser.lastName}` : a.secondReviewByName,
                publishedAt: decision === "publish" ? new Date().toISOString() : a.publishedAt,
              }
            : a
        ),
        auditLogs: appendAudit(prev, currentUser, "PRESS_MODERATED", "PressArticle", articleId, `Modération : ${decision}`, "governance"),
      }));
      pushToast({ tone: "success", title: "Décision de modération enregistrée" });
    },
    [currentUser, pushToast]
  );

  const reportWhisperArticle: IugeeLifeContextValue["reportWhisperArticle"] = useCallback(
    async (input) => {
      if (dataMode === "production") {
        const res = await fetch("/api/whisper-reports", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        if (res.ok) {
          const data = await res.json();
          skipNextSyncRef.current = true;
          setState((prev) => ({ ...prev, whisperReports: [data.report, ...prev.whisperReports] }));
        }
      } else {
        const r: WhisperReportItem = {
          id: `rep-${Date.now()}`,
          ...input,
          status: "open",
          resolutionNote: "",
          resolvedByName: "",
          createdAt: new Date().toISOString(),
        };
        setState((prev) => ({ ...prev, whisperReports: [r, ...prev.whisperReports] }));
      }
      pushToast({ tone: "info", title: "Signalement enregistré", detail: "La cellule de modération va l'examiner rapidement." });
    },
    [dataMode, pushToast]
  );

  const resolveWhisperReport: IugeeLifeContextValue["resolveWhisperReport"] = useCallback(
    async (reportId, status, resolutionNote) => {
      if (!canModerateWhispers(currentUser.role)) return;
      if (dataMode === "production") {
        await fetch("/api/whisper-reports", {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: reportId, status, resolutionNote }),
        });
        skipNextSyncRef.current = true;
      }
      setState((prev) => ({
        ...prev,
        whisperReports: prev.whisperReports.map((r) =>
          r.id === reportId
            ? { ...r, status, resolutionNote, resolvedByName: `${currentUser.firstName} ${currentUser.lastName}`, resolvedAt: new Date().toISOString() }
            : r
        ),
      }));
      pushToast({ tone: "success", title: "Signalement traité" });
    },
    [dataMode, currentUser, pushToast]
  );

  // ---- Partners, Sponsors, Opportunities, Impact, Expo, Passport ----
  const updatePartnerStatus: IugeeLifeContextValue["updatePartnerStatus"] = useCallback((partnerId, status) => {
    setState((prev) => ({ ...prev, partners: prev.partners.map((p) => (p.id === partnerId ? { ...p, status } : p)) }));
    pushToast({ tone: "success", title: "Statut partenaire mis à jour" });
  }, [pushToast]);

  const addPartnerLead: IugeeLifeContextValue["addPartnerLead"] = useCallback((input) => {
    const p: PartnerLead = {
      id: `part-${Date.now().toString(36)}`,
      organization: input.organization,
      domain: input.domain,
      relevance: input.relevance,
      publicContact: input.publicContact,
      status: "to_qualify",
      consentVerified: false,
      targetClubs: [input.targetClub],
      upcomingInterventions: [],
    };
    setState((prev) => ({ ...prev, partners: [p, ...prev.partners] }));
    pushToast({ tone: "success", title: "Partenaire ajouté" });
  }, [pushToast]);

  const deletePartnerLead = useCallback((partnerId: string) => {
    setState((prev) => ({ ...prev, partners: prev.partners.filter((p) => p.id !== partnerId) }));
    pushToast({ tone: "warning", title: "Partenaire supprimé" });
  }, [pushToast]);

  const addSponsorNeed: IugeeLifeContextValue["addSponsorNeed"] = useCallback((input) => {
    setState((prev) => ({ ...prev, sponsorNeeds: [{ ...input, id: `sp-${Date.now().toString(36)}` }, ...prev.sponsorNeeds] }));
    pushToast({ tone: "success", title: "Besoin sponsoring publié" });
  }, [pushToast]);

  const deleteSponsorNeed = useCallback((id: string) => {
    setState((prev) => ({ ...prev, sponsorNeeds: prev.sponsorNeeds.filter((s) => s.id !== id) }));
  }, []);

  const addOpportunity: IugeeLifeContextValue["addOpportunity"] = useCallback((input) => {
    const opp: OpportunityItem = {
      ...input,
      id: `opp-${Date.now().toString(36)}`,
      verifiedBy: `${currentUser.firstName} ${currentUser.lastName}`,
      savedByUserIds: [],
    };
    setState((prev) => ({ ...prev, opportunities: [opp, ...prev.opportunities] }));
    pushToast({ tone: "success", title: "Opportunité publiée" });
  }, [currentUser, pushToast]);

  const deleteOpportunity = useCallback((id: string) => {
    setState((prev) => ({ ...prev, opportunities: prev.opportunities.filter((o) => o.id !== id) }));
    pushToast({ tone: "warning", title: "Opportunité supprimée" });
  }, [pushToast]);

  const toggleSaveOpportunity = useCallback((opportunityId: string) => {
    setState((prev) => ({
      ...prev,
      opportunities: prev.opportunities.map((o) =>
        o.id === opportunityId
          ? {
              ...o,
              savedByUserIds: o.savedByUserIds.includes(currentUser.id)
                ? o.savedByUserIds.filter((x) => x !== currentUser.id)
                : [...o.savedByUserIds, currentUser.id],
            }
          : o
      ),
    }));
  }, [currentUser.id]);

  const addImpactProject: IugeeLifeContextValue["addImpactProject"] = useCallback((input) => {
    const club = state.clubs.find((c) => c.id === input.clubId);
    const prj: ImpactProject = {
      id: `imp-${Date.now().toString(36)}`,
      title: input.title,
      clubId: input.clubId,
      clubName: club?.name || "IUGEE LIFE",
      schoolName: currentUser.schoolName || "",
      dimension: club?.dimension || "creative",
      authors: input.authors,
      summary: input.summary,
      outcomeMetric: input.outcomeMetric,
      consentVerified: input.consentVerified,
      publishedDate: new Date().toISOString().slice(0, 10),
      tags: input.tags,
      endorsements: 0,
    };
    setState((prev) => ({ ...prev, impactProjects: [prj, ...prev.impactProjects] }));
    pushToast({ tone: "success", title: "Projet ajouté à l'Impact Wall" });
  }, [state.clubs, currentUser.schoolName, pushToast]);

  const deleteImpactProject = useCallback((id: string) => {
    setState((prev) => ({ ...prev, impactProjects: prev.impactProjects.filter((p) => p.id !== id) }));
  }, []);

  const endorseImpactProject = useCallback((projectId: string) => {
    setState((prev) => ({
      ...prev,
      impactProjects: prev.impactProjects.map((p) => (p.id === projectId ? { ...p, endorsements: p.endorsements + 1 } : p)),
    }));
  }, []);

  const addExpoStand: IugeeLifeContextValue["addExpoStand"] = useCallback((input) => {
    const club = state.clubs.find((c) => c.id === input.clubId);
    const stand: ExpoStand = {
      id: `stand-${Date.now().toString(36)}`,
      standNumber: input.standNumber,
      clubId: input.clubId,
      clubName: club?.name || "Club IUGEE",
      dimension: club?.dimension || "leisure",
      zone: input.zone,
      demoTitle: input.demoTitle,
      demoDescription: input.demoDescription,
      sponsorPitch: input.sponsorPitch,
      qrStandCode: generateOpaqueQrToken("EXPO"),
      visitorsCount: 0,
    };
    setState((prev) => ({ ...prev, expoStands: [...prev.expoStands, stand] }));
    pushToast({ tone: "success", title: "Stand EXPO ajouté" });
  }, [state.clubs, pushToast]);

  const deleteExpoStand = useCallback((standId: string) => {
    setState((prev) => ({ ...prev, expoStands: prev.expoStands.filter((s) => s.id !== standId) }));
  }, []);

  const checkInExpoStand = useCallback((standId: string) => {
    setState((prev) => ({
      ...prev,
      expoStands: prev.expoStands.map((s) => (s.id === standId ? { ...s, visitorsCount: s.visitorsCount + 1 } : s)),
    }));
    pushToast({ tone: "success", title: "Visite stand enregistrée" });
  }, [pushToast]);

  const addPassportSkill = useCallback((skill: string) => {
    const clean = skill.trim();
    if (!clean) return;
    setState((prev) => ({
      ...prev,
      talentPassport: prev.talentPassport.skills.includes(clean)
        ? prev.talentPassport
        : { ...prev.talentPassport, skills: [...prev.talentPassport.skills, clean] },
    }));
  }, []);

  const removePassportSkill = useCallback((skill: string) => {
    setState((prev) => ({
      ...prev,
      talentPassport: { ...prev.talentPassport, skills: prev.talentPassport.skills.filter((s) => s !== skill) },
    }));
  }, []);

  const addPassportProject = useCallback((title: string, clubName: string, role: string) => {
    setState((prev) => ({
      ...prev,
      talentPassport: {
        ...prev.talentPassport,
        projects: [
          {
            id: `tp-${Date.now()}`,
            title: title.trim(),
            clubName: clubName.trim() || "IUGEE LIFE",
            role: role.trim() || "Contributeur",
            date: new Date().toLocaleDateString("fr-FR", { month: "long", year: "numeric" }),
            verified: false,
          },
          ...prev.talentPassport.projects,
        ],
      },
    }));
    pushToast({ tone: "success", title: "Réalisation ajoutée" });
  }, [pushToast]);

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
        .then((res) => (res.ok ? loadWorkspaceFromServer() : false))
        .then((ok) => {
          pushToast(
            ok
              ? { tone: "info", title: "Base neutre réinitialisée", detail: "Utilisateurs et écoles conservés." }
              : { tone: "error", title: "Action réservée à l'Administrateur technique." }
          );
        });
      return;
    }
    sessionStorage.removeItem(STORAGE_DEV_KEY);
    setState({ ...buildDevSandboxState(), darkMode: state.darkMode });
    pushToast({ tone: "info", title: "Sandbox de test réinitialisée" });
  }, [dataMode, loadWorkspaceFromServer, state.darkMode, pushToast]);

  return (
    <IugeeLifeContext.Provider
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
        logout,
        registerStudentAccount,
        updateOwnProfile,
        changeOwnPassword,
        saveConsent,
        adminCreateSchool,
        adminUpdateSchool,
        adminDeleteSchool,
        adminCreateUser,
        adminUpdateUser,
        adminDeleteUser,
        adminResetUserPassword,
        proposeClub,
        updateClub,
        deleteClub,
        reviewClubByCoordinator,
        decideClubByBde,
        addClubQuarterlyReview,
        joinClub,
        updateMembershipStatus,
        verifyMembershipFee,
        createEvent,
        updateEvent,
        deleteEvent,
        cancelEventWithReason,
        submitActivityReport,
        registerForEvent,
        cancelEventRegistration,
        issueQrTokenForEvent,
        openQrSession,
        closeQrSession,
        scanQrToken,
        recordManualAttendance,
        submitJustification,
        reviewJustification,
        appealJustification,
        openDisciplinaryCase,
        updateDisciplinaryCase,
        addTask,
        updateTask,
        deleteTask,
        addAnnouncement,
        deleteAnnouncement,
        createSurvey,
        toggleSurveyStatus,
        submitSurveyResponse,
        createBudget,
        updateBudget,
        deleteBudget,
        submitExpense,
        reviewExpense,
        decideExpense,
        payExpense,
        recordRevenueTransaction,
        correctTransaction,
        addEquipment,
        updateEquipment,
        deleteEquipment,
        submitArticle,
        updateArticle,
        deleteArticle,
        moderateArticle,
        reportWhisperArticle,
        resolveWhisperReport,
        updatePartnerStatus,
        addPartnerLead,
        deletePartnerLead,
        addSponsorNeed,
        deleteSponsorNeed,
        addOpportunity,
        deleteOpportunity,
        toggleSaveOpportunity,
        addImpactProject,
        deleteImpactProject,
        endorseImpactProject,
        addExpoStand,
        deleteExpoStand,
        checkInExpoStand,
        addPassportSkill,
        removePassportSkill,
        addPassportProject,
        markAllNotificationsRead,
        resetCurrentWorkspace,
      }}
    >
      {children}
    </IugeeLifeContext.Provider>
  );
}

export function useIugeeLife() {
  const ctx = useContext(IugeeLifeContext);
  if (!ctx) throw new Error("useIugeeLife must be used inside IugeeLifeProvider");
  return ctx;
}

// Backward-compatible aliases so existing imports stay valid during migration
export const KeyceLifeProvider = IugeeLifeProvider;
export const useKeyceLife = useIugeeLife;
