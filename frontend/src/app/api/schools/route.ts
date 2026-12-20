import { NextResponse } from "next/server";
import type { School } from "@/types";
import { getAuthenticatedUserRow, insertAuditLog } from "@/server/auth";
import { ensureDatabaseReady, getPool, isDatabaseConfigured } from "@/server/db";
import { canManageSchools, normalizeRole } from "@/lib/rules";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ schools: [] });
  }
  await ensureDatabaseReady();
  const pool = getPool();
  const res = await pool.query(`SELECT * FROM il_schools WHERE status = 'active' ORDER BY name ASC`);
  const schools: School[] = res.rows.map((s: Record<string, unknown>) => ({
    id: String(s.id),
    code: String(s.code),
    name: String(s.name),
    campus: String(s.campus || "Yaoundé"),
    description: String(s.description || ""),
    directorName: String(s.director_name || ""),
    studentCountEstimate: Number(s.student_count_estimate || 0),
    status: (s.status as "active" | "archived") || "active",
    createdAt: new Date(s.created_at as string | Date).toISOString(),
  }));
  return NextResponse.json({ schools });
}

export async function POST(request: Request) {
  const actor = await getAuthenticatedUserRow();
  if (!actor) return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  const role = normalizeRole(actor.role);
  if (!canManageSchools(role)) {
    return NextResponse.json({ error: "Action réservée à la direction / administration." }, { status: 403 });
  }

  try {
    const body = (await request.json()) as {
      code?: string;
      name?: string;
      campus?: string;
      description?: string;
      directorName?: string;
      studentCountEstimate?: number;
    };
    const code = (body.code || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    const name = (body.name || "").trim();
    if (!code || !name) {
      return NextResponse.json({ error: "Code et nom officiel de l'école requis." }, { status: 400 });
    }

    await ensureDatabaseReady();
    const pool = getPool();
    const id = `sch-${code.toLowerCase()}-${Date.now().toString(36).slice(-4)}`;

    const res = await pool.query(
      `
      INSERT INTO il_schools (id, code, name, campus, description, director_name, student_count_estimate, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7, 'active')
      RETURNING *
      `,
      [
        id,
        code,
        name,
        (body.campus || "Yaoundé").trim(),
        (body.description || "").trim(),
        (body.directorName || "").trim(),
        Math.max(0, Number(body.studentCountEstimate) || 0),
      ]
    );

    await insertAuditLog({
      actorId: actor.id,
      actorName: `${actor.first_name} ${actor.last_name}`,
      actorRole: role,
      action: "SCHOOL_CREATED",
      entityType: "School",
      entityId: id,
      summary: `École IUGEE créée : ${name} (${code})`,
      severity: "governance",
    });

    const s = res.rows[0];
    return NextResponse.json(
      {
        ok: true,
        school: {
          id: s.id,
          code: s.code,
          name: s.name,
          campus: s.campus,
          description: s.description,
          directorName: s.director_name,
          studentCountEstimate: s.student_count_estimate,
          status: s.status,
          createdAt: new Date(s.created_at).toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Erreur de création d'école.";
    const status = msg.includes("duplicate") || msg.includes("unique") ? 409 : 500;
    return NextResponse.json(
      { error: status === 409 ? "Une école avec ce code existe déjà." : msg },
      { status }
    );
  }
}

export async function PATCH(request: Request) {
  const actor = await getAuthenticatedUserRow();
  if (!actor) return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  const role = normalizeRole(actor.role);
  if (!canManageSchools(role)) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  try {
    const body = (await request.json()) as Partial<School> & { id?: string };
    if (!body.id) return NextResponse.json({ error: "ID d'école requis." }, { status: 400 });

    await ensureDatabaseReady();
    const pool = getPool();
    const res = await pool.query(
      `
      UPDATE il_schools
      SET name = COALESCE(NULLIF($1, ''), name),
          campus = COALESCE(NULLIF($2, ''), campus),
          description = COALESCE($3, description),
          director_name = COALESCE($4, director_name),
          student_count_estimate = COALESCE($5, student_count_estimate),
          status = COALESCE($6, status),
          updated_at = NOW()
      WHERE id = $7
      RETURNING *
      `,
      [
        body.name?.trim() ?? "",
        body.campus?.trim() ?? "",
        body.description ?? "",
        body.directorName ?? "",
        body.studentCountEstimate ?? 0,
        body.status ?? "active",
        body.id,
      ]
    );
    if (!res.rows[0]) return NextResponse.json({ error: "École introuvable." }, { status: 404 });

    await insertAuditLog({
      actorId: actor.id,
      actorName: `${actor.first_name} ${actor.last_name}`,
      actorRole: role,
      action: "SCHOOL_UPDATED",
      entityType: "School",
      entityId: body.id,
      summary: `École IUGEE mise à jour : ${res.rows[0].name}`,
      severity: "governance",
    });

    const s = res.rows[0];
    return NextResponse.json({
      ok: true,
      school: {
        id: s.id,
        code: s.code,
        name: s.name,
        campus: s.campus,
        description: s.description,
        directorName: s.director_name,
        studentCountEstimate: s.student_count_estimate,
        status: s.status,
        createdAt: new Date(s.created_at).toISOString(),
      },
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Erreur serveur." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const actor = await getAuthenticatedUserRow();
  if (!actor) return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  const role = normalizeRole(actor.role);
  if (role !== "super_admin" && role !== "institution_admin") {
    return NextResponse.json({ error: "Suppression réservée à l'administrateur." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID requis." }, { status: 400 });

  await ensureDatabaseReady();
  const pool = getPool();
  await pool.query(`DELETE FROM il_schools WHERE id = $1`, [id]);

  await insertAuditLog({
    actorId: actor.id,
    actorName: `${actor.first_name} ${actor.last_name}`,
    actorRole: role,
    action: "SCHOOL_DELETED",
    entityType: "School",
    entityId: id,
    summary: `École IUGEE supprimée (${id})`,
    severity: "security",
  });

  return NextResponse.json({ ok: true });
}
