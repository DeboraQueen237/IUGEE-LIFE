export type DataMode = "production" | "dev_test";

export type UserRole =
  | "super_admin"
  | "bde_president"
  | "coordinator"
  | "club_president"
  | "club_treasurer"
  | "student"
  | "professional";

export type ClubDimension = "tech" | "business" | "culture" | "wellness";

export type ClubStatus =
  | "submitted"
  | "changes_requested"
  | "coordinator_reviewed"
  | "active"
  | "rejected"
  | "suspended"
  | "archived";

export type MembershipStatus = "pending" | "active" | "rejected" | "expired";
export type FeeStatus = "not_required" | "unpaid" | "pending_verification" | "verified";

export type ExpenseStatus =
  | "submitted"
  | "coordinator_recommended"
  | "approved"
  | "rejected"
  | "paid"
  | "closed";

export type PressRubric =
  | "keyce_daily"
  | "keyce_talks"
  | "keyce_podcast"
  | "keyce_magazine"
  | "keyce_whispers"
  | "keyce_tv";

export type ModerationStatus = "pending_moderation" | "published" | "rejected" | "retracted";

export interface UserAccount {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  roleLabel: string;
  programme?: string;
  niveau?: string;
  studentCode?: string;
  managedClubIds?: string[];
  organization?: string;
  expertise?: string;
  bio?: string;
  phone?: string;
  avatarUrl?: string;
  avatarIsPublic?: boolean;
  mustChangePassword?: boolean;
  passwordHash?: string;
  passwordSalt?: string;
  failedLoginAttempts?: number;
  lockedUntil?: string | null;
  createdAt?: string;
  isActive: boolean;
  emailVerified: boolean;
  avatarInitials: string;
  accentColor: string;
}

export interface EmailDispatchReceipt {
  id: string;
  to: string;
  recipientName: string;
  roleLabel: string;
  subject: string;
  body: string;
  initialPassword: string;
  deliveryMode: "resend" | "smtp" | "webhook" | "local_preview";
  delivered: boolean;
  sentAt: string;
  isReset?: boolean;
}

export interface DecisionRecord {
  id: string;
  action: string;
  actorName: string;
  actorRole: UserRole;
  comment: string;
  at: string;
}

export interface ClubHealthBreakdown {
  activities: number; // 30%
  attendance: number; // 25%
  deliverables: number; // 25%
  finance: number; // 20%
}

export interface Club {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  mission: string;
  description: string;
  dimension: ClubDimension;
  status: ClubStatus;
  isPilot: boolean;
  isSignature?: boolean;
  presidentName: string;
  treasurerName: string;
  mentorName: string;
  meetingSlot: string;
  room: string;
  annualFeeFcfa: number;
  estimatedBudgetFcfa: number;
  memberCount: number;
  femaleParticipationPct: number;
  charterSummary: string;
  program8To12Weeks: string[];
  activitiesExamples: string[];
  partnerTargets: string[];
  tags: string[];
  health: ClubHealthBreakdown;
  decisionHistory: DecisionRecord[];
  createdByUserId: string;
  foundedAt?: string;
}

export interface Membership {
  id: string;
  studentId: string;
  studentName: string;
  clubId: string;
  clubName: string;
  status: MembershipStatus;
  feeStatus: FeeStatus;
  declaredAmountFcfa: number;
  paymentReference: string;
  scholarshipRequested: boolean;
  receiptNumber?: string;
  verifiedByName?: string;
  joinedAt: string;
  expiresAt: string;
}

export interface CampusEvent {
  id: string;
  clubId: string | null;
  clubName: string;
  title: string;
  description: string;
  category: "friday_session" | "workshop" | "conference" | "expo" | "talent_show" | "meetup";
  startsAt: string;
  endsAt: string;
  venue: string;
  capacity: number;
  speaker?: string;
  organizerId: string;
  status: "published" | "cancelled" | "completed";
  registeredUserIds: string[];
  waitlistUserIds: string[];
  isFridayFlagship?: boolean;
}

export interface QRAttendanceToken {
  token: string;
  eventId: string;
  studentId: string;
  expiresAt: string;
  createdAt: string;
}

export interface AttendanceRecord {
  id: string;
  eventId: string;
  eventTitle: string;
  studentId: string;
  studentName: string;
  scannedByName: string;
  scannedAt: string;
  correctionReason?: string;
}

export interface ClubBudget {
  id: string;
  clubId: string;
  clubName: string;
  period: string;
  approvedFcfa: number;
  committedFcfa: number;
  paidFcfa: number;
}

export interface ExpenseRequest {
  id: string;
  clubId: string;
  clubName: string;
  requestedById: string;
  requestedByName: string;
  budgetLine: string;
  activityName: string;
  purpose: string;
  amountFcfa: number;
  quoteReference: string;
  receiptReference?: string;
  status: ExpenseStatus;
  coordinatorComment?: string;
  reviewedByName?: string;
  approvalComment?: string;
  approvedByName?: string;
  createdAt: string;
}

export interface FinancialTransaction {
  id: string;
  reference: string;
  clubId: string;
  clubName: string;
  type: "income" | "expense" | "fee" | "sponsorship" | "correction";
  amountFcfa: number;
  description: string;
  occurredAt: string;
  verifiedByName: string;
  correctsTransactionId?: string;
}

export interface PartnerLead {
  id: string;
  organization: string;
  domain: string;
  relevance: string;
  publicContact: string;
  website?: string;
  status: "to_qualify" | "contacted" | "in_discussion" | "confirmed";
  consentVerified: boolean;
  targetClubs: string[];
  tier?: "soutien" | "officiel" | "principal";
  upcomingInterventions: {
    id: string;
    title: string;
    date: string;
    clubName: string;
    status: "proposed" | "accepted" | "completed";
  }[];
}

export interface SponsorNeed {
  id: string;
  clubId: string;
  clubName: string;
  title: string;
  category: "financial" | "in_kind" | "mentorship" | "venue";
  amountOrValueFcfa: number;
  counterpart: string;
  tier: "soutien" | "officiel" | "principal";
  fundedPct: number;
}

export interface PressArticle {
  id: string;
  rubric: PressRubric;
  title: string;
  excerpt: string;
  body: string;
  authorId: string;
  displayAuthor: string;
  isAnonymous: boolean;
  pseudonym?: string;
  moderationStatus: ModerationStatus;
  moderationNote?: string;
  moderatedByName?: string;
  publishedAt?: string;
  createdAt: string;
  readTimeMin: number;
  views: number;
  clubTag?: string;
}

export interface OpportunityItem {
  id: string;
  title: string;
  organization: string;
  type: "stage" | "bourse" | "concours" | "appel_projets";
  deadline: string;
  location: string;
  summary: string;
  tags: string[];
  verifiedBy: string;
  savedByUserIds: string[];
}

export interface ImpactProject {
  id: string;
  title: string;
  clubId: string;
  clubName: string;
  dimension: ClubDimension;
  authors: string[];
  summary: string;
  outcomeMetric: string;
  consentVerified: boolean;
  publishedDate: string;
  tags: string[];
  endorsements: number;
}

export interface ExpoStand {
  id: string;
  standNumber: string;
  clubId: string;
  clubName: string;
  dimension: ClubDimension;
  zone: string;
  demoTitle: string;
  demoDescription: string;
  sponsorPitch: string;
  qrStandCode: string;
  visitorsCount: number;
}

export interface TalentPassportData {
  studentId: string;
  studentCode: string;
  headline: string;
  skills: string[];
  projects: {
    id: string;
    title: string;
    clubName: string;
    role: string;
    date: string;
    verified: boolean;
  }[];
  badges: {
    id: string;
    title: string;
    criteria: string;
    awardedAt: string;
    tier: "violet" | "cyan" | "amber" | "emerald";
  }[];
  hoursLogged: number;
  workshopsCompleted: number;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  severity: "info" | "governance" | "finance" | "security";
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  category: "governance" | "finance" | "event" | "press" | "membership";
  targetRoute: string;
}
