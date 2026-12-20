import { NextResponse } from "next/server";
import type { AbsenceJustification } from "@/types";
import { getAuthenticatedUserRow, insertAuditLog } from "@/server/auth";
import { ensureDatabaseReady, getPool } from "@/server/db";
import { canReviewJustifications, normalizeRole } from "@/lib/rules";

export const dynamic = "force-dynamic";

export async function GET() {
  const actor = await getAuthenticatedUserRow();
  if (!actor) return NextResponse.json({ error: "Authentification requise." }, { status: 401 });

  await ensureDatabaseReady();
  const pool = getPool();
  const role = normalizeRole(actor.role);
  const canSeePrivate = canReviewJustifications(role);

  const res = canSeePrivate
    ? await pool.query(`SELECT * FROM il_justifications ORDER BY submitted_at DESC LIMIT 150`)
    : role === "club_president"
    ? await pool.query(
        `SELECT id, event_id, event_title, attendance_id, student_id, student_name, club_id, category, review_status, reviewer_name, decision_reason, submitted_at, reviewed_at
         FROM il_justifications WHERE club_id = ANY($1::text[]) ORDER BY submitted_at DESC LIMIT 100`,
        [actor.managed_club_ids ?? []]
      )
    : await pool.query(`SELECT * FROM il_justifications WHERE student_id = $1 ORDER BY submitted_at DESC LIMIT 100`, [actor.id]);

  const justifications: AbsenceJustification[] = res.rows.map((j: Record<string, unknown>) => ({
    id: String(j.id),
    eventId: String(j.event_id),
    eventTitle: String(j.event_title || ""),
    attendanceId: String(j.attendance_id || ""),
    studentId: String(j.student_id),
    studentName: String(j.student_name),
    clubId: String(j.club_id || ""),
    category: (j.category as AbsenceJustification["category"]) || "other",
    privateNote: canSeePrivate || j.student_id === actor.id ? String(j.private_note || "") : undefined,
    attachmentName: canSeePrivate || j.student_id === actor.id ? String(j.attachment_name || "") : undefined,
    attachmentRef: canSeePrivate || j.student_id === actor.id ? String(j.attachment_ref || "") : undefined,
    reviewStatus: (j.review_status as AbsenceJustification["reviewStatus"]) || "submitted",
    reviewerName: String(j.reviewer_name || ""),
    decisionReason: String(j.decision_reason || ""),
    appealNote: String(j.appeal_note || ""),
    submittedAt: new Date(j.submitted_at as string | Date).toISOString(),
    reviewedAt: j.reviewed_at ? new Date(j.reviewed_at as string | Date).toISOString() : null,
  }));

  return NextResponse.json({ justifications });
}

export async function POST(request: Request) {
  const actor = await getAuthenticatedUserRow();
  if (!actor) return NextResponse.json({ error: "Authentification requise." }, { status: 401 });

  try {
    const body = (await request.json()) as {
      eventId?: string;
      eventTitle?: string;
      attendanceId?: string;
      clubId?: string;
      category?: AbsenceJustification["category"];
      privateNote?: string;
      attachmentName?: string;
      attachmentRef?: string;
    };

    if (!body.eventId || !body.privateNote?.trim()) {
      return NextResponse.json({ error: "Activité et motif confidentiel requis." }, { status: 400 });
    }

    await ensureDatabaseReady();
    const pool = getPool();
    const id = `just-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;

    const res = await pool.query(
      `
      INSERT INTO il_justifications (
        id, event_id, event_title, attendance_id, student_id, student_name, club_id,
        category, private_note, attachment_name, attachment_ref, review_status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'submitted')
      RETURNING *
      `,
      [
        id,
        body.eventId,
        (body.eventTitle || "").trim(),
        (body.attendanceId || "").trim(),
        actor.id,
        `${actor.first_name} ${actor.last_name}`,
        (body.clubId || "").trim(),
        body.category || "other",
        body.privateNote.trim(),
        (body.attachmentName || "").trim(),
        (body.attachmentRef || "").trim().slice(0, 200),
      ]
    );

    await insertAuditLog({
      actorId: actor.id,
      actorName: `${actor.first_name} ${actor.last_name}`,
      actorRole: normalizeRole(actor.role),
      action: "JUSTIFICATION_SUBMITTED",
      entityType: "Justification",
      entityId: id,
      summary: `Justificatif confidentiel déposé pour l'activité ${body.eventTitle || body.eventId} (contenu privé non journalisé)`,
      severity: "governance",
    });

    const j = res.rows[0];
    return NextResponse.json(
      {
        ok: true,
        justification: {
          id: j.id,
          eventId: j.event_id,
          eventTitle: j.event_title,
          attendanceId: j.attendance_id,
          studentId: j.student_id,
          studentName: j.student_name,
          clubId: j.club_id,
          category: j.category,
          privateNote: j.private_note,
          attachmentName: j.attachment_name,
          attachmentRef: j.attachment_ref,
          reviewStatus: j.review_status,
          submittedAt: new Date(j.submitted_at).toISOString(),
          reviewedAt: null,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Erreur serveur." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const actor = await getAuthenticatedUserRow();
  if (!actor) return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  const role = normalizeRole(actor.role);

  try {
    const body = (await request.json()) as {
      id?: string;
      action?: "review" | "appeal";
      decision?: "excused" | "unjustified" | "contested";
      reason?: string;
      appealNote?: string;
    };

    if (!body.id) return NextResponse.json({ error: "ID requis." }, { status: 400 });

    await ensureDatabaseReady();
    const pool = getPool();

    if (body.action === "appeal") {
      const res = await pool.query(
        `
        UPDATE il_justifications
        SET review_status = 'under_appeal',
            appeal_note = $1
        WHERE id = $2 AND student_id = $3
        RETURNING *
        `,
        [(body.appealNote || "").trim(), body.id, actor.id]
      );
      if (!res.rows[0]) return NextResponse.json({ error: "Justificatif introuvable." }, { status: 404 });

      await insertAuditLog({
        actorId: actor.id,
        actorName: `${actor.first_name} ${actor.last_name}`,
        actorRole: role,
        action: "JUSTIFICATION_APPEALED",
        entityType: "Justification",
        entityId: body.id,
        summary: `Recours / contestation déposé sur justificatif #${body.id}`,
        severity: "governance",
      });
      return NextResponse.json({ ok: true, justification: res.rows[0] });
    }

    if (!canReviewJustifications(role)) {
      return NextResponse.json({ error: "Décision réservée à la gouvernance autorisée." }, { status: 403 });
    }

    const decision = body.decision || "excused";
    const res = await pool.query(
      `
      UPDATE il_justifications
      SET review_status = $1,
          decision_reason = $2,
          reviewer_id = $3,
          reviewer_name = $4,
          reviewed_at = NOW()
      WHERE id = $5
      RETURNING *
      `,
      [decision, (body.reason || "").trim(), actor.id, `${actor.first_name} ${actor.last_name}`, body.id]
    );
    if (!res.rows[0]) return NextResponse.json({ error: "Justificatif introuvable." }, { status: 404 });

    await insertAuditLog({
      actorId: actor.id,
      actorName: `${actor.first_name} ${actor.last_name}`,
      actorRole: role,
      action: "JUSTIFICATION_REVIEWED",
      entityType: "Justification",
      entityId: body.id,
      summary: `Justificatif #${body.id} statué : ${decision} (motif enregistré)`,
      severity: "governance",
    });

    return NextResponse.json({ ok: true, justification: res.rows[0] });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Erreur serveur." }, { status: 500 });
  }
}
