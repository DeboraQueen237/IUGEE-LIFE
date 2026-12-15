import { NextResponse } from "next/server";
import type { AuditLogEntry, EmailDispatchReceipt } from "@/types";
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

export const dynamic = "force-dynamic";

interface AuditRow {
  id: string;
  timestamp: string | Date;
  actor_id: string;
  actor_name: string;
  actor_role: AuditLogEntry["actorRole"];
  action: string;
  entity_type: string;
  entity_id: string;
  summary: string;
  severity: AuditLogEntry["severity"];
}

interface OutboxRow {
  id: string;
  to_email: string;
  recipient_name: string;
  role_label: string;
  subject: string;
  body: string;
  initial_password: string;
  delivery_mode: EmailDispatchReceipt["deliveryMode"];
  delivered: boolean;
  is_reset: boolean;
  sent_at: string | Date;
}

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
  const isGov =
    actor.role === "super_admin" ||
    actor.role === "bde_president" ||
    actor.role === "coordinator";

  const [wsRes, usersRes, auditRes, outboxRes] = await Promise.all([
    pool.query<{ data: Record<string, unknown>; version: number }>(
      `SELECT data, version FROM kl_workspace WHERE key = 'production' LIMIT 1`
    ),
    pool.query<DbUserRow>(`SELECT * FROM kl_users ORDER BY created_at DESC`),
    pool.query<AuditRow>(`SELECT * FROM kl_audit_logs ORDER BY timestamp DESC LIMIT 250`),
    isGov
      ? pool.query<OutboxRow>(`SELECT * FROM kl_email_outbox ORDER BY sent_at DESC LIMIT 100`)
      : Promise.resolve({ rows: [] as OutboxRow[] }),
  ]);

  const viewer = { id: actor.id, role: actor.role };
  const workspaceData = wsRes.rows[0]?.data ?? INITIAL_PRODUCTION_WORKSPACE;

  const auditLogs: AuditLogEntry[] = auditRes.rows.map((r) => ({
    id: r.id,
    timestamp: new Date(r.timestamp).toISOString(),
    actorId: r.actor_id,
    actorName: r.actor_name,
    actorRole: r.actor_role,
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

  return NextResponse.json({
    currentUser: mapUserRow(actor, viewer),
    users: usersRes.rows.map((u) => mapUserRow(u, viewer)),
    workspace: workspaceData,
    version: wsRes.rows[0]?.version ?? 1,
    auditLogs,
    emailReceipts,
  });
}

export async function PUT(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Base de données PostgreSQL non configurée." },
      { status: 503 }
    );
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

    if (Array.isArray(body.newAuditLogs) && body.newAuditLogs.length > 0) {
      for (const entry of body.newAuditLogs.slice(0, 15)) {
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
              actor.role,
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
  if (!actor || actor.role !== "super_admin") {
    return NextResponse.json(
      { error: "Réinitialisation réservée au Super Administrateur." },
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
    actorRole: actor.role,
    action: "WORKSPACE_RESET",
    entityType: "System",
    entityId: "production",
    summary: "Données clubs/événements/finances réinitialisées en base neutre (comptes utilisateurs conservés).",
    severity: "security",
  });

  return NextResponse.json({ ok: true });
}
