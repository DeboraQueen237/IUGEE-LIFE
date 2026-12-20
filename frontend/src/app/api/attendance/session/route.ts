import { NextResponse } from "next/server";
import { getAuthenticatedUserRow, insertAuditLog } from "@/server/auth";
import { ensureDatabaseReady, getPool } from "@/server/db";
import { hashOpaqueToken } from "@/server/passwords";
import { canScanAttendance, generateOpaqueQrToken, normalizeRole } from "@/lib/rules";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const actor = await getAuthenticatedUserRow();
  if (!actor) return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  const role = normalizeRole(actor.role);
  if (!canScanAttendance(role)) {
    return NextResponse.json({ error: "Seuls les responsables habilités peuvent ouvrir une session QR." }, { status: 403 });
  }

  try {
    const body = (await request.json()) as {
      action?: "open" | "close";
      sessionId?: string;
      eventId?: string;
      eventTitle?: string;
      clubId?: string;
      durationMinutes?: number;
      isMandatory?: boolean;
    };

    await ensureDatabaseReady();
    const pool = getPool();

    if (body.action === "close" && body.sessionId) {
      await pool.query(`UPDATE il_qr_sessions SET is_active = FALSE WHERE id = $1`, [body.sessionId]);
      await insertAuditLog({
        actorId: actor.id,
        actorName: `${actor.first_name} ${actor.last_name}`,
        actorRole: role,
        action: "QR_SESSION_CLOSED",
        entityType: "QRSession",
        entityId: body.sessionId,
        summary: `Session QR clôturée (#${body.sessionId})`,
        severity: "info",
      });
      return NextResponse.json({ ok: true });
    }

    if (!body.eventId) {
      return NextResponse.json({ error: "ID d'activité requis." }, { status: 400 });
    }

    const durationMin = Math.min(180, Math.max(5, Number(body.durationMinutes) || 15));
    const rawCode = generateOpaqueQrToken("ATT");
    const tokenHash = hashOpaqueToken(rawCode);
    const id = `qrs-${Date.now().toString(36)}`;
    const expiresAt = new Date(Date.now() + durationMin * 60 * 1000);

    const res = await pool.query(
      `
      INSERT INTO il_qr_sessions (
        id, event_id, event_title, club_id, token_hash, code_preview,
        is_mandatory, starts_at, expires_at, is_active, created_by_id, created_by_name
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), $8, TRUE, $9, $10)
      RETURNING *
      `,
      [
        id,
        body.eventId,
        (body.eventTitle || "").trim(),
        (body.clubId || "").trim(),
        tokenHash,
        rawCode,
        Boolean(body.isMandatory),
        expiresAt.toISOString(),
        actor.id,
        `${actor.first_name} ${actor.last_name}`,
      ]
    );

    await insertAuditLog({
      actorId: actor.id,
      actorName: `${actor.first_name} ${actor.last_name}`,
      actorRole: role,
      action: "QR_SESSION_OPENED",
      entityType: "QRSession",
      entityId: id,
      summary: `Session QR ouverte (${durationMin} min, zéro PII) pour ${body.eventTitle || body.eventId}`,
      severity: "info",
    });

    const q = res.rows[0];
    return NextResponse.json({
      ok: true,
      session: {
        id: q.id,
        eventId: q.event_id,
        eventTitle: q.event_title,
        clubId: q.club_id,
        codePreview: rawCode,
        isMandatory: q.is_mandatory,
        startsAt: new Date(q.starts_at).toISOString(),
        expiresAt: new Date(q.expires_at).toISOString(),
        isActive: q.is_active,
        createdByName: q.created_by_name,
      },
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Erreur serveur." }, { status: 500 });
  }
}
