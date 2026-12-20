export type DataMode = "production" | "dev_test";

/**
 * 9 authenticated RBAC roles aligned with IUGEE LIFE Technical Spec §2
 * (plus unauthenticated visitor redirected to /auth).
 */
export type UserRole =
  | "super_admin"
  | "institution_admin"
  | "bde_president"
  | "coordinator"
  | "treasurer"
  | "press_editor"
  | "whisper_moderator"
  | "club_president"
  | "student"
  | "professional";

/**
 * 4 balanced pillars from IUGEE LIFE Strategic Dossier §2 & Presentation Slide 3:
 * "Un équilibre : plaisir + apprentissage"
 */
export type ClubDimension = "leisure" | "creative" | "academic" | "impact";

export type ClubStatus =
  | "submitted"
  | "changes_requested"
  | "coordinator_reviewed"
  | "pilot"
  | "active"
  | "paused"
  | "merged"
  | "rejected"
  | "suspended"
  | "archived";

export type MembershipStatus = "pending" | "active" | "rejected" | "suspended" | "exited" | "expired";
export type FeeStatus = "not_required" | "unpaid" | "pending_verification" | "verified";
export type ClubInternalRole =
  | "responsable"
  | "adjoint"
  | "communication"
  | "tresorier"
  | "ambassadeur"
  | "membre";

export type ExpenseStatus =
  | "draft"
  | "submitted"
  | "coordinator_recommended"
  | "approved"
  | "rejected"
  | "paid"
  | "closed";

export type PressRubric =
  | "iugee_daily"
  | "iugee_talks"
  | "iugee_podcast"
  | "iugee_magazine"
  | "iugee_tv"
  | "iugee_talents"
  | "club_stories"
  | "iugee_whispers";

export type ModerationStatus =
  | "pending_moderation"
  | "needs_revision"
  | "escalated"
  | "published"
  | "rejected"
  | "retracted";

export type AttendanceStatus = "present" | "late" | "absent" | "excused" | "contested";

export type JustificationStatus =
  | "submitted"
  | "excused"
  | "unjustified"
  | "contested"
  | "under_appeal";

export type DisciplinaryState =
  | "opened"
  | "under_review"
  | "warning"
  | "sanctioned"
  | "dismissed"
  | "appealed"
  | "closed";

export interface School {
  id: string;
  code: string;
  name: string;
  campus: string;
  description: string;
  directorName: string;
  studentCountEstimate: number;
  status: "active" | "archived";
  createdAt?: string;
}

export interface UserAccount {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  roleLabel: string;
  schoolId?: string;
  schoolName?: string;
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
  consentVersion?: string;
  mustChangePassword?: boolean;
  passwordHash?: string;
  passwordSalt?: string;
  failedLoginAttempts?: number;
  lockedUntil?: string | null;
  lastLoginAt?: string | null;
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

export interface ClubQuarterlyReview {
  id: string;
  quarter: string;
  decision: "maintain" | "adapt" | "merge" | "pause";
  note: string;
  reviewedByName: string;
  reviewedAt: string;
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
  schoolScope: string[]; // [] = inter-écoles (ouvert à toutes les écoles IUGEE)
  presidentName: string;
  treasurerName: string;
  mentorName: string;
  meetingSlot: string;
  room: string;
  capacity?: number;
  visibility?: "public" | "members_only";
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
  quarterlyReviews?: ClubQuarterlyReview[];
  decisionHistory: DecisionRecord[];
  createdByUserId: string;
  foundedAt?: string;
}

export interface Membership {
  id: string;
  studentId: string;
  studentName: string;
  studentSchool?: string;
  clubId: string;
  clubName: string;
  internalRole?: ClubInternalRole;
  status: MembershipStatus;
  feeStatus: FeeStatus;
  declaredAmountFcfa: number;
  paymentReference: string;
  scholarshipRequested: boolean;
  receiptNumber?: string;
  decisionReason?: string;
  verifiedByName?: string;
  joinedAt: string;
  expiresAt: string;
}

export interface ActivityReport {
  registeredCount: number;
  attendedCount: number;
  expenseFcfa: number;
  incomeFcfa: number;
  satisfactionScore: number; // 1-5
  incidents: string;
  feedbackSummary: string;
  submittedByName: string;
  submittedAt: string;
}

export interface CampusEvent {
  id: string;
  clubId: string | null;
  clubName: string;
  schoolScope?: string[]; // [] = inter-écoles
  title: string;
  description: string;
  objective?: string;
  category:
    | "friday_session"
    | "workshop"
    | "conference"
    | "expo"
    | "talent_show"
    | "meetup"
    | "discovery_day"
    | "drop_in"
    | "outing";
  startsAt: string;
  endsAt: string;
  venue: string;
  capacity: number;
  costFcfa?: number;
  isDropIn?: boolean;
  isMandatory?: boolean;
  attendanceRule?: string;
  equipmentNeeded?: string;
  speaker?: string;
  visibility?: "public" | "members_only";
  organizerId: string;
  status: "draft" | "submitted" | "approved" | "published" | "completed" | "cancelled";
  cancelReason?: string;
  registeredUserIds: string[];
  waitlistUserIds: string[];
  isFridayFlagship?: boolean;
  report?: ActivityReport;
}

export interface QRAttendanceToken {
  id?: string;
  token: string;
  eventId: string;
  studentId: string;
  expiresAt: string;
  createdAt: string;
}

export interface QRSessionInfo {
  id: string;
  eventId: string;
  eventTitle: string;
  clubId: string;
  codePreview: string;
  isMandatory: boolean;
  startsAt: string;
  expiresAt: string;
  isActive: boolean;
  createdByName: string;
}

export interface AttendanceRecord {
  id: string;
  eventId: string;
  eventTitle: string;
  studentId: string;
  studentName: string;
  studentSchool?: string;
  status?: AttendanceStatus;
  method?: "qr_scan" | "manual_fallback";
  scannedByName: string;
  scannedAt: string;
  correctionReason?: string;
}

export interface AbsenceJustification {
  id: string;
  eventId: string;
  eventTitle: string;
  attendanceId: string;
  studentId: string;
  studentName: string;
  clubId: string;
  category: "medical" | "academic" | "family" | "transport" | "other";
  privateNote?: string; // Hidden from club presidents!
  attachmentName?: string;
  attachmentRef?: string; // Hidden from club presidents!
  reviewStatus: JustificationStatus;
  reviewerName?: string;
  decisionReason?: string;
  appealNote?: string;
  submittedAt: string;
  reviewedAt?: string | null;
}

export interface DisciplinaryCase {
  id: string;
  reference: string;
  attendanceId: string;
  eventId: string;
  studentId: string;
  studentName: string;
  clubId: string;
  policyRef: string;
  state: DisciplinaryState;
  reason: string;
  decision: string;
  appealNote: string;
  openedByName: string;
  reviewerName: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaskItem {
  id: string;
  clubId: string | null;
  clubName: string;
  eventId?: string | null;
  title: string;
  assigneeName: string;
  dueDate: string;
  priority: "low" | "medium" | "high";
  status: "todo" | "in_progress" | "done";
  comment?: string;
  createdAt: string;
}

export interface AnnouncementItem {
  id: string;
  scope: "global" | "school" | "club" | "activity";
  targetLabel: string;
  title: string;
  body: string;
  authorName: string;
  authorRole: UserRole;
  createdAt: string;
}

export interface EquipmentItem {
  id: string;
  name: string;
  category: "audio" | "creative" | "sport_games" | "tech_lab" | "logistics" | "other";
  custodianName: string;
  clubName: string;
  storageLocation: string;
  purchaseDate: string;
  valueFcfa: number;
  condition: "new" | "good" | "needs_repair" | "retired";
  lendingStatus: "available" | "loaned" | "maintenance";
  loanedTo?: string;
}

export interface SurveyPoll {
  id: string;
  title: string;
  description: string;
  clubProposals: string[];
  timeSlots: string[];
  status: "open" | "closed";
  createdAt: string;
}

export interface SurveyResponse {
  id: string;
  surveyId: string;
  userId: string;
  schoolName: string;
  selectedClubs: string[];
  preferredSlots: string[];
  maxContributionFcfa: number;
  wantsToLead: boolean;
  talentArea: string;
  comment: string;
  submittedAt: string;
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
  vendor?: string;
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
  type: "income" | "expense" | "fee" | "sponsorship" | "institution_grant" | "correction";
  amountFcfa: number;
  description: string;
  paymentMethod?: string;
  receiptRef?: string;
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
  consentVerified?: boolean;
  moderationStatus: ModerationStatus;
  moderationNote?: string;
  moderatedByName?: string;
  secondReviewByName?: string;
  publishedAt?: string;
  createdAt: string;
  readTimeMin: number;
  views: number;
  clubTag?: string;
}

export interface WhisperReportItem {
  id: string;
  articleId: string;
  articleTitle: string;
  reportType:
    | "threat"
    | "harassment"
    | "doxxing"
    | "rumor"
    | "discrimination"
    | "privacy"
    | "takedown"
    | "other";
  reason: string;
  status: "open" | "reviewing" | "resolved_retracted" | "resolved_kept";
  resolutionNote: string;
  resolvedByName: string;
  createdAt: string;
  resolvedAt?: string | null;
}

export interface ConsentRecord {
  id: string;
  policyType: "privacy" | "image_rights" | "whispers_charter" | "club_charter";
  policyVersion: string;
  accepted: boolean;
  acceptedAt: string;
  revokedAt?: string | null;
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
  schoolName?: string;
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
    tier: "teal" | "navy" | "amber" | "emerald";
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
  category: "governance" | "finance" | "event" | "press" | "membership" | "justification";
  targetRoute: string;
}
