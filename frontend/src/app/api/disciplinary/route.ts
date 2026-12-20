import { NextResponse } from "next/server";
import type { DisciplinaryCase, DisciplinaryState } from "@/types";
import { getAuthenticatedUserRow, insertAuditLog } from "@/server/auth";
import { ensureDatabaseReady, getPool } from "@/server/db";
import { canManageDisciplinary, normalizeRole } from "@/lib/rules";

export const dynamic = "force-dynamic";

export async function GET() {
  const actor = await getAuthenticatedUserRow();
  if (!actor) return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  const role = normalizeRole(actor.role);
  if (!canManageDisciplinary(role)) {
    return NextResponse.json({ error: "Accès institutionnel restreint." }, { status: 403 });
  }

  await ensureDatabaseReady();
  const pool = getPool();
  const res = await pool.query(`SELECT * FROM il_disciplinary_cases ORDER BY created_at DESC LIMIT 100`);
  const cases: DisciplinaryCase[] = res.rows.map((d: Record<string, unknown>) => ({
    id: String(d.id),
    reference: String(d.reference),
    attendanceId: String(d.attendance_id || ""),
    eventId: String(d.event_id || ""),
    studentId: String(d.student_id),
    studentName: String(d.student_name),
    clubId: String(d.club_id || ""),
    policyRef: String(d.policy_ref || ""),
    state: d.state as DisciplinaryState,
    reason: String(d.reason),
    decision: String(d.decision || ""),
    appealNote: String(d.appeal_note || ""),
    openedByName: String(d.opened_by_name),
    reviewerName: String(d.reviewer_name || ""),
    createdAt: new Date(d.created_at as string | Date).toISOString(),
    updatedAt: new Date(d.updated_at as string | Date).toISOString(),
  }));
  return NextResponse.json({ disciplinaryCases: cases });
}

export async function POST(request: Request) {
  const actor = await getAuthenticatedUserRow();
  if (!actor) return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  const role = normalizeRole(actor.role);
  if (!canManageDisciplinary(role)) {
    return NextResponse.json({ error: "Seule l'administration institutionnelle peut ouvrir un dossier." }, { status: 403 });
  }

  try {
    const body = (await request.json()) as {
      attendanceId?: string;
      eventId?: string;
      studentId?: string;
      studentName?: string;
      clubId?: string;
      policyRef?: string;
      reason?: string;
    };
    if (!body.studentName?.trim() || !body.reason?.trim()) {
      return NextResponse.json({ error: "Étudiant et motif documenté requis." }, { status: 400 });
    }

    await ensureDatabaseReady();
    const pool = getPool();
    const id = `disc-${Date.now().toString(36)}`;
    const reference = `DOS-IL-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const res = await pool.query(
      `
      INSERT INTO il_disciplinary_cases (
        id, reference, attendance_id, event_id, student_id, student_name,
        club_id, policy_ref, state, reason, opened_by_id, opened_by_name
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'opened', $9, $10, $11)
      RETURNING *
      `,
      [
        id,
        reference,
        body.attendanceId || "",
        body.eventId || "",
        body.studentId || "manual",
        body.studentName.trim(),
        body.clubId || "",
        (body.policyRef || "Charte IUGEE LIFE").trim(),
        body.reason.trim(),
        actor.id,
        `${actor.first_name} ${actor.last_name}`,
      ]
    );

    await insertAuditLog({
      actorId: actor.id,
      actorName: `${actor.first_name} ${actor.last_name}`,
      actorRole: role,
      action: "DISCIPLINARY_CASE_OPENED",
      entityType: "DisciplinaryCase",
      entityId: reference,
      summary: `Dossier disciplinaire humain ouvert (${reference}) — règle : ${body.policyRef || "Charte IUGEE LIFE"}`,
      severity: "security",
    });

    return NextResponse.json({ ok: true, disciplinaryCase: res.rows[0] }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Erreur serveur." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const actor = await getAuthenticatedUserRow();
  if (!actor) return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  const role = normalizeRole(actor.role);
  if (role !== "super_admin" && role !== "institution_admin") {
    return NextResponse.json({ error: "Décision réservée à l'administration institutionnelle." }, { status: 403 });
  }

  const body = (await request.json()) as {
    id?: string;
    state?: DisciplinaryState;
    decision?: string;
  };
  if (!body.id || !body.state) {
    return NextResponse.json({ error: "ID et nouveau statut requis." }, { status: 400 });
  }

  await ensureDatabaseReady();
  const pool = getPool();
  const res = await pool.query(
    `
    UPDATE il_disciplinary_cases
    SET state = $1,
        decision = COALESCE($2, decision),
        reviewer_id = $3,
        reviewer_name = $4,
        updated_at = NOW()
    WHERE id = $5
    RETURNING *
    `,
    [body.state, body.decision?.trim() ?? "", actor.id, `${actor.first_name} ${actor.last_name}`, body.id]
  );

  await insertAuditLog({
    actorId: actor.id,
    actorName: `${actor.first_name} ${actor.last_name}`,
    actorRole: role,
    action: "DISCIPLINARY_CASE_UPDATED",
    entityType: "DisciplinaryCase",
    entityId: body.id,
    summary: `Décision humaine enregistrée sur dossier #${body.id} : ${body.state}`,
    severity: "security",
  });

  return NextResponse.json({ ok: true, disciplinaryCase: res.rows[0] });
}
