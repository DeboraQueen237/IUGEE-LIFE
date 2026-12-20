import { NextResponse } from "next/server";
import type {
  AbsenceJustification,
  AuditLogEntry,
  ConsentRecord,
  DisciplinaryCase,
  EmailDispatchReceipt,
  QRSessionInfo,
  School,
  WhisperReportItem,
} from "@/types";
import {
  getAuthenticatedUserRow,
  insertAuditLog,
  mapUserRow,
  type DbUserRow,
} from "@/server/auth";
import {
  ensureDatabaseReady,
  getPool,
  INITIAL_PRODUCTION_WORKSPACE,
  isDatabaseConfigured,
} from "@/server/db";
import {
  canManageDisciplinary,
  canModerateWhispers,
  canReviewJustifications,
  isGovernance,
  normalizeRole,
} from "@/lib/rules";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Base de données PostgreSQL non configurée.", code: "DATABASE_NOT_CONFIGURED" },
      { status: 503 }
    );
  }

  const actor = await getAuthenticatedUserRow();
  if (!actor) {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }

  await ensureDatabaseReady();
  const pool = getPool();
  const actorRole = normalizeRole(actor.role);
  const gov = isGovernance(actorRole);
  const canSeeJustif = canReviewJustifications(actorRole);
  const canSeeDisc = canManageDisciplinary(actorRole);
  const canSeeReports = canModerateWhispers(actorRole) || actorRole === "press_editor";

  const [
    wsRes,
    usersRes,
    schoolsRes,
    auditRes,
    outboxRes,
    justifRes,
    discRes,
    reportsRes,
    consentsRes,
    qrSessionsRes,
  ] = await Promise.all([
    pool.query<{ data: Record<string, unknown>; version: number }>(
      `SELECT data, version FROM kl_workspace WHERE key = 'production' LIMIT 1`
    ),
    pool.query<DbUserRow>(`SELECT * FROM kl_users ORDER BY created_at DESC`),
    pool.query<{
      id: string; code: string; name: string; campus: string; description: string;
      director_name: string; student_count_estimate: number; status: "active" | "archived"; created_at: Date;
    }>(`SELECT * FROM il_schools ORDER BY name ASC`),
    pool.query<{
      id: string; timestamp: Date; actor_id: string; actor_name: string; actor_role: string;
      action: string; entity_type: string; entity_id: string; summary: string; severity: AuditLogEntry["severity"];
    }>(`SELECT * FROM kl_audit_logs ORDER BY timestamp DESC LIMIT 300`),
    gov
      ? pool.query<{
          id: string; to_email: string; recipient_name: string; role_label: string; subject: string;
          body: string; initial_password: string; delivery_mode: EmailDispatchReceipt["deliveryMode"];
          delivered: boolean; is_reset: boolean; sent_at: Date;
        }>(`SELECT * FROM kl_email_outbox ORDER BY sent_at DESC LIMIT 100`)
      : Promise.resolve({ rows: [] }),
    canSeeJustif
      ? pool.query(`SELECT * FROM il_justifications ORDER BY submitted_at DESC LIMIT 150`)
      : actorRole === "club_president"
      ? pool.query(
          `SELECT id, event_id, event_title, attendance_id, student_id, student_name, club_id, category, review_status, reviewer_name, decision_reason, submitted_at, reviewed_at
           FROM il_justifications WHERE club_id = ANY($1::text[]) ORDER BY submitted_at DESC LIMIT 100`,
          [actor.managed_club_ids ?? []]
        )
      : pool.query(`SELECT * FROM il_justifications WHERE student_id = $1 ORDER BY submitted_at DESC LIMIT 100`, [actor.id]),
    canSeeDisc
      ? pool.query(`SELECT * FROM il_disciplinary_cases ORDER BY created_at DESC LIMIT 100`)
      : Promise.resolve({ rows: [] }),
    canSeeReports
      ? pool.query(`SELECT * FROM il_whisper_reports ORDER BY created_at DESC LIMIT 100`)
      : Promise.resolve({ rows: [] }),
    pool.query(`SELECT * FROM il_consents WHERE user_id = $1 ORDER BY accepted_at DESC`, [actor.id]),
    pool.query(
      `SELECT id, event_id, event_title, club_id, code_preview, is_mandatory, starts_at, expires_at, is_active, created_by_name
       FROM il_qr_sessions WHERE expires_at > NOW() - INTERVAL '2 hours' ORDER BY created_at DESC LIMIT 50`
    ),
  ]);

  const viewer = { id: actor.id, role: actorRole };
  const workspaceData = wsRes.rows[0]?.data ?? INITIAL_PRODUCTION_WORKSPACE;

  const schools: School[] = schoolsRes.rows.map((s) => ({
    id: s.id,
    code: s.code,
    name: s.name,
    campus: s.campus,
    description: s.description,
    directorName: s.director_name,
    studentCountEstimate: s.student_count_estimate,
    status: s.status,
    createdAt: new Date(s.created_at).toISOString(),
  }));

  const auditLogs: AuditLogEntry[] = auditRes.rows.map((r) => ({
    id: r.id,
    timestamp: new Date(r.timestamp).toISOString(),
    actorId: r.actor_id,
    actorName: r.actor_name,
    actorRole: normalizeRole(r.actor_role),
    action: r.action,
    entityType: r.entity_type,
    entityId: r.entity_id,
    summary: r.summary,
    severity: r.severity,
  }));

  const emailReceipts: EmailDispatchReceipt[] = outboxRes.rows.map((r) => ({
    id: r.id,
    to: r.to_email,
    recipientName: r.recipient_name,
    roleLabel: r.role_label,
    subject: r.subject,
    body: r.body,
    initialPassword: r.initial_password,
    deliveryMode: r.delivery_mode,
    delivered: r.delivered,
    isReset: r.is_reset,
    sentAt: new Date(r.sent_at).toISOString(),
  }));

  const justifications: AbsenceJustification[] = justifRes.rows.map((j: Record<string, unknown>) => ({
    id: String(j.id),
    eventId: String(j.event_id),
    eventTitle: String(j.event_title || ""),
    attendanceId: String(j.attendance_id || ""),
    studentId: String(j.student_id),
    studentName: String(j.student_name),
    clubId: String(j.club_id || ""),
    category: (j.category as AbsenceJustification["category"]) || "other",
    // Privacy: club presidents never receive private notes or attachment references
    privateNote: canSeeJustif || j.student_id === actor.id ? String(j.private_note || "") : undefined,
    attachmentName: canSeeJustif || j.student_id === actor.id ? String(j.attachment_name || "") : undefined,
    attachmentRef: canSeeJustif || j.student_id === actor.id ? String(j.attachment_ref || "") : undefined,
    reviewStatus: (j.review_status as AbsenceJustification["reviewStatus"]) || "submitted",
    reviewerName: String(j.reviewer_name || ""),
    decisionReason: String(j.decision_reason || ""),
    appealNote: String(j.appeal_note || ""),
    submittedAt: new Date(j.submitted_at as string | Date).toISOString(),
    reviewedAt: j.reviewed_at ? new Date(j.reviewed_at as string | Date).toISOString() : null,
  }));

  const disciplinaryCases: DisciplinaryCase[] = discRes.rows.map((d: Record<string, unknown>) => ({
    id: String(d.id),
    reference: String(d.reference),
    attendanceId: String(d.attendance_id || ""),
    eventId: String(d.event_id || ""),
    studentId: String(d.student_id),
    studentName: String(d.student_name),
    clubId: String(d.club_id || ""),
    policyRef: String(d.policy_ref || ""),
    state: d.state as DisciplinaryCase["state"],
    reason: String(d.reason),
    decision: String(d.decision || ""),
    appealNote: String(d.appeal_note || ""),
    openedByName: String(d.opened_by_name),
    reviewerName: String(d.reviewer_name || ""),
    createdAt: new Date(d.created_at as string | Date).toISOString(),
    updatedAt: new Date(d.updated_at as string | Date).toISOString(),
  }));

  const whisperReports: WhisperReportItem[] = reportsRes.rows.map((r: Record<string, unknown>) => ({
    id: String(r.id),
    articleId: String(r.article_id),
    articleTitle: String(r.article_title || ""),
    reportType: (r.report_type as WhisperReportItem["reportType"]) || "other",
    reason: String(r.reason),
    status: (r.status as WhisperReportItem["status"]) || "open",
    resolutionNote: String(r.resolution_note || ""),
    resolvedByName: String(r.resolved_by_name || ""),
    createdAt: new Date(r.created_at as string | Date).toISOString(),
    resolvedAt: r.resolved_at ? new Date(r.resolved_at as string | Date).toISOString() : null,
  }));

  const consents: ConsentRecord[] = consentsRes.rows.map((c: Record<string, unknown>) => ({
    id: String(c.id),
    policyType: c.policy_type as ConsentRecord["policyType"],
    policyVersion: String(c.policy_version || "2026-2027.1"),
    accepted: Boolean(c.accepted),
    acceptedAt: new Date(c.accepted_at as string | Date).toISOString(),
    revokedAt: c.revoked_at ? new Date(c.revoked_at as string | Date).toISOString() : null,
  }));

  const qrSessions: QRSessionInfo[] = qrSessionsRes.rows.map((q: Record<string, unknown>) => ({
    id: String(q.id),
    eventId: String(q.event_id),
    eventTitle: String(q.event_title || ""),
    clubId: String(q.club_id || ""),
    codePreview: String(q.code_preview),
    isMandatory: Boolean(q.is_mandatory),
    startsAt: new Date(q.starts_at as string | Date).toISOString(),
    expiresAt: new Date(q.expires_at as string | Date).toISOString(),
    isActive: Boolean(q.is_active),
    createdByName: String(q.created_by_name),
  }));

  return NextResponse.json({
    currentUser: mapUserRow(actor, viewer),
    users: usersRes.rows.map((u) => mapUserRow(u, viewer)),
    schools,
    workspace: workspaceData,
    version: wsRes.rows[0]?.version ?? 1,
    auditLogs,
    emailReceipts,
    justifications,
    disciplinaryCases,
    whisperReports,
    consents,
    qrSessions,
  });
}

export async function PUT(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Base de données PostgreSQL non configurée." }, { status: 503 });
  }

  const actor = await getAuthenticatedUserRow();
  if (!actor) {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      workspace?: Record<string, unknown>;
      newAuditLogs?: AuditLogEntry[];
    };

    if (!body.workspace || typeof body.workspace !== "object") {
      return NextResponse.json({ error: "Payload workspace invalide." }, { status: 400 });
    }

    await ensureDatabaseReady();
    const pool = getPool();

    const wsPayload = {
      clubs: body.workspace.clubs ?? [],
      memberships: body.workspace.memberships ?? [],
      events: body.workspace.events ?? [],
      qrTokens: body.workspace.qrTokens ?? [],
      attendances: body.workspace.attendances ?? [],
      budgets: body.workspace.budgets ?? [],
      expenses: body.workspace.expenses ?? [],
      transactions: body.workspace.transactions ?? [],
      equipment: body.workspace.equipment ?? [],
      tasks: body.workspace.tasks ?? [],
      announcements: body.workspace.announcements ?? [],
      surveys: body.workspace.surveys ?? [],
      surveyResponses: body.workspace.surveyResponses ?? [],
      partners: body.workspace.partners ?? [],
      sponsorNeeds: body.workspace.sponsorNeeds ?? [],
      articles: body.workspace.articles ?? [],
      opportunities: body.workspace.opportunities ?? [],
      impactProjects: body.workspace.impactProjects ?? [],
      expoStands: body.workspace.expoStands ?? [],
      talentPassports: body.workspace.talentPassports ?? {},
      notifications: body.workspace.notifications ?? [],
    };

    const upRes = await pool.query<{ version: number }>(
      `
      INSERT INTO kl_workspace (key, data, version, updated_at)
      VALUES ('production', $1::jsonb, 1, NOW())
      ON CONFLICT (key) DO UPDATE
      SET data = $1::jsonb,
          version = kl_workspace.version + 1,
          updated_at = NOW()
      RETURNING version
      `,
      [JSON.stringify(wsPayload)]
    );

    const actorRole = normalizeRole(actor.role);
    if (Array.isArray(body.newAuditLogs) && body.newAuditLogs.length > 0) {
      for (const entry of body.newAuditLogs.slice(0, 20)) {
        await pool
          .query(
            `
            INSERT INTO kl_audit_logs (
              id, timestamp, actor_id, actor_name, actor_role, action, entity_type, entity_id, summary, severity
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            ON CONFLICT (id) DO NOTHING
            `,
            [
              entry.id,
              entry.timestamp || new Date().toISOString(),
              actor.id,
              `${actor.first_name} ${actor.last_name}`,
              actorRole,
              entry.action,
              entry.entityType,
              entry.entityId,
              entry.summary,
              entry.severity || "info",
            ]
          )
          .catch(() => undefined);
      }
    }

    return NextResponse.json({ ok: true, version: upRes.rows[0]?.version ?? 1 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Erreur de sauvegarde PostgreSQL.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const actor = await getAuthenticatedUserRow();
  if (!actor || normalizeRole(actor.role) !== "super_admin") {
    return NextResponse.json(
      { error: "Réinitialisation réservée à l'Administrateur technique." },
      { status: 403 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as { action?: string };
  if (body.action !== "reset_workspace") {
    return NextResponse.json({ error: "Action inconnue." }, { status: 400 });
  }

  await ensureDatabaseReady();
  const pool = getPool();

  await pool.query(
    `
    UPDATE kl_workspace
    SET data = $1::jsonb,
        version = version + 1,
        updated_at = NOW()
    WHERE key = 'production'
    `,
    [JSON.stringify(INITIAL_PRODUCTION_WORKSPACE)]
  );

  await insertAuditLog({
    actorId: actor.id,
    actorName: `${actor.first_name} ${actor.last_name}`,
    actorRole: "super_admin",
    action: "WORKSPACE_RESET",
    entityType: "System",
    entityId: "production",
    summary: "Données opérationnelles réinitialisées en base neutre (comptes utilisateurs et écoles conservés).",
    severity: "security",
  });

  return NextResponse.json({ ok: true });
}
