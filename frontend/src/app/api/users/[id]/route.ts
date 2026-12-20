import { NextResponse } from "next/server";
import type { UserRole } from "@/types";
import {
  getAuthenticatedUserRow,
  insertAuditLog,
  mapUserRow,
  ROLE_COLORS,
  ROLE_LABELS,
  type DbUserRow,
} from "@/server/auth";
import { ensureDatabaseReady, getPool } from "@/server/db";
import { canManageUsers, normalizeRole } from "@/lib/rules";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getAuthenticatedUserRow();
  if (!actor) {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }
  const actorRole = normalizeRole(actor.role);
  if (!canManageUsers(actorRole)) {
    return NextResponse.json({ error: "Action réservée à l'administrateur." }, { status: 403 });
  }

  const { id } = await context.params;

  try {
    const body = (await request.json()) as {
      firstName?: string;
      lastName?: string;
      email?: string;
      role?: UserRole;
      schoolId?: string;
      schoolName?: string;
      programme?: string;
      niveau?: string;
      organization?: string;
      managedClubIds?: string[];
      isActive?: boolean;
    };

    await ensureDatabaseReady();
    const pool = getPool();

    const targetRes = await pool.query<DbUserRow>(`SELECT * FROM kl_users WHERE id = $1 LIMIT 1`, [id]);
    const target = targetRes.rows[0];
    if (!target) {
      return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 });
    }

    if (id === actor.id && body.isActive === false) {
      return NextResponse.json(
        { error: "Vous ne pouvez pas désactiver votre propre compte administrateur." },
        { status: 400 }
      );
    }

    const currentTargetRole = normalizeRole(target.role);
    const nextRole: UserRole = body.role ? normalizeRole(body.role) : currentTargetRole;

    if ((currentTargetRole === "super_admin" || nextRole === "super_admin") && actorRole !== "super_admin") {
      return NextResponse.json(
        { error: "Seul un Administrateur technique peut modifier ce rôle." },
        { status: 403 }
      );
    }

    const cleanEmail = (body.email ?? target.email).trim().toLowerCase();
    const conflict = await pool.query<{ id: string }>(
      `SELECT id FROM kl_users WHERE LOWER(email) = $1 AND id <> $2 LIMIT 1`,
      [cleanEmail, id]
    );
    if (conflict.rows.length > 0) {
      return NextResponse.json(
        { error: "Cette adresse email est déjà utilisée par un autre compte." },
        { status: 409 }
      );
    }

    const firstName = (body.firstName ?? target.first_name).trim() || target.first_name;
    const lastName = (body.lastName ?? target.last_name).trim() || target.last_name;
    const isActive = body.isActive !== undefined ? Boolean(body.isActive) : target.is_active;
    const initials = `${firstName[0] ?? "I"}${lastName[0] ?? "L"}`.toUpperCase();

    const updatedRes = await pool.query<DbUserRow>(
      `
      UPDATE kl_users
      SET first_name = $1,
          last_name = $2,
          email = $3,
          role = $4,
          role_label = $5,
          school_id = $6,
          school_name = $7,
          programme = $8,
          niveau = $9,
          organization = $10,
          managed_club_ids = $11::jsonb,
          is_active = $12,
          avatar_initials = $13,
          accent_color = $14,
          updated_at = NOW()
      WHERE id = $15
      RETURNING *
      `,
      [
        firstName,
        lastName,
        cleanEmail,
        nextRole,
        ROLE_LABELS[nextRole],
        (body.schoolId ?? target.school_id ?? "").trim(),
        (body.schoolName ?? target.school_name ?? "").trim(),
        (body.programme ?? target.programme).trim(),
        (body.niveau ?? target.niveau).trim(),
        (body.organization ?? target.organization).trim(),
        JSON.stringify(body.managedClubIds ?? target.managed_club_ids ?? []),
        isActive,
        initials,
        ROLE_COLORS[nextRole],
        id,
      ]
    );

    if (!isActive) {
      await pool.query(`DELETE FROM kl_sessions WHERE user_id = $1`, [id]);
    }

    await insertAuditLog({
      actorId: actor.id,
      actorName: `${actor.first_name} ${actor.last_name}`,
      actorRole,
      action: "USER_UPDATED_BY_ADMIN",
      entityType: "User",
      entityId: id,
      summary: `Compte ${cleanEmail} modifié (rôle : ${nextRole}, actif : ${isActive ? "oui" : "non"})`,
      severity: "security",
    });

    return NextResponse.json({
      ok: true,
      user: mapUserRow(updatedRes.rows[0], { id: actor.id, role: actorRole }),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Erreur de modification utilisateur.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getAuthenticatedUserRow();
  if (!actor) {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }
  const actorRole = normalizeRole(actor.role);
  if (actorRole !== "super_admin") {
    return NextResponse.json(
      { error: "Seul l'Administrateur technique peut supprimer un compte." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  if (id === actor.id) {
    return NextResponse.json(
      { error: "Vous ne pouvez pas supprimer votre propre compte." },
      { status: 400 }
    );
  }

  await ensureDatabaseReady();
  const pool = getPool();

  const targetRes = await pool.query<DbUserRow>(`SELECT * FROM kl_users WHERE id = $1 LIMIT 1`, [id]);
  const target = targetRes.rows[0];
  if (!target) {
    return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 });
  }

  await pool.query(`DELETE FROM kl_users WHERE id = $1`, [id]);

  await insertAuditLog({
    actorId: actor.id,
    actorName: `${actor.first_name} ${actor.last_name}`,
    actorRole,
    action: "USER_DELETED_BY_ADMIN",
    entityType: "User",
    entityId: id,
    summary: `Compte ${target.email} supprimé par l'administrateur technique`,
    severity: "security",
  });

  return NextResponse.json({ ok: true });
}
