import { NextResponse } from "next/server";
import type { WhisperReportItem } from "@/types";
import { getAuthenticatedUserRow, insertAuditLog } from "@/server/auth";
import { ensureDatabaseReady, getPool } from "@/server/db";
import { canModerateWhispers, normalizeRole } from "@/lib/rules";

export const dynamic = "force-dynamic";

export async function GET() {
  const actor = await getAuthenticatedUserRow();
  if (!actor) return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  const role = normalizeRole(actor.role);
  if (!canModerateWhispers(role) && role !== "press_editor") {
    return NextResponse.json({ error: "Accès réservé à la modération." }, { status: 403 });
  }

  await ensureDatabaseReady();
  const pool = getPool();
  const res = await pool.query(`SELECT * FROM il_whisper_reports ORDER BY created_at DESC LIMIT 100`);
  const reports: WhisperReportItem[] = res.rows.map((r: Record<string, unknown>) => ({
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
  return NextResponse.json({ reports });
}

export async function POST(request: Request) {
  const actor = await getAuthenticatedUserRow();
  if (!actor) return NextResponse.json({ error: "Authentification requise." }, { status: 401 });

  const body = (await request.json()) as {
    articleId?: string;
    articleTitle?: string;
    reportType?: WhisperReportItem["reportType"];
    reason?: string;
  };
  if (!body.articleId || !body.reason?.trim()) {
    return NextResponse.json({ error: "Contenu et motif du signalement requis." }, { status: 400 });
  }

  await ensureDatabaseReady();
  const pool = getPool();
  const id = `rep-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;

  const res = await pool.query(
    `
    INSERT INTO il_whisper_reports (id, article_id, article_title, reporter_id, report_type, reason, status)
    VALUES ($1, $2, $3, $4, $5, $6, 'open')
    RETURNING id, article_id, article_title, report_type, reason, status, resolution_note, resolved_by_name, created_at, resolved_at
    `,
    [id, body.articleId, (body.articleTitle || "").trim(), actor.id, body.reportType || "other", body.reason.trim()]
  );

  await insertAuditLog({
    actorId: actor.id,
    actorName: "Signalement confidentiel",
    actorRole: normalizeRole(actor.role),
    action: "WHISPER_REPORTED",
    entityType: "PressArticle",
    entityId: body.articleId,
    summary: `Signalement / demande de retrait (${body.reportType || "other"}) enregistré`,
    severity: "security",
  });

  const r = res.rows[0];
  return NextResponse.json(
    {
      ok: true,
      report: {
        id: r.id,
        articleId: r.article_id,
        articleTitle: r.article_title,
        reportType: r.report_type,
        reason: r.reason,
        status: r.status,
        resolutionNote: r.resolution_note,
        resolvedByName: r.resolved_by_name,
        createdAt: new Date(r.created_at).toISOString(),
        resolvedAt: null,
      },
    },
    { status: 201 }
  );
}

export async function PATCH(request: Request) {
  const actor = await getAuthenticatedUserRow();
  if (!actor) return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  const role = normalizeRole(actor.role);
  if (!canModerateWhispers(role)) {
    return NextResponse.json({ error: "Action réservée aux modérateurs WHISPERS." }, { status: 403 });
  }

  const body = (await request.json()) as {
    id?: string;
    status?: WhisperReportItem["status"];
    resolutionNote?: string;
  };
  if (!body.id || !body.status) {
    return NextResponse.json({ error: "ID et statut requis." }, { status: 400 });
  }

  await ensureDatabaseReady();
  const pool = getPool();
  const res = await pool.query(
    `
    UPDATE il_whisper_reports
    SET status = $1,
        resolution_note = $2,
        resolved_by_name = $3,
        resolved_at = NOW()
    WHERE id = $4
    RETURNING id, article_id, article_title, report_type, reason, status, resolution_note, resolved_by_name, created_at, resolved_at
    `,
    [body.status, (body.resolutionNote || "").trim(), `${actor.first_name} ${actor.last_name}`, body.id]
  );

  await insertAuditLog({
    actorId: actor.id,
    actorName: `${actor.first_name} ${actor.last_name}`,
    actorRole: role,
    action: "WHISPER_REPORT_RESOLVED",
    entityType: "WhisperReport",
    entityId: body.id,
    summary: `Signalement #${body.id} traité : ${body.status}`,
    severity: "governance",
  });

  return NextResponse.json({ ok: true, report: res.rows[0] });
}
