import { NextResponse } from "next/server";
import {
  getAuthenticatedUserRow,
  insertAuditLog,
  mapUserRow,
  type DbUserRow,
} from "@/server/auth";
import { ensureDatabaseReady, getPool } from "@/server/db";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request) {
  const actor = await getAuthenticatedUserRow();
  if (!actor) {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      firstName?: string;
      lastName?: string;
      programme?: string;
      niveau?: string;
      organization?: string;
      bio?: string;
      phone?: string;
      avatarUrl?: string;
      avatarIsPublic?: boolean;
      preferredLang?: string;
    };

    const firstName = (body.firstName ?? actor.first_name).trim() || actor.first_name;
    const lastName = (body.lastName ?? actor.last_name).trim() || actor.last_name;
    const programme = (body.programme ?? actor.programme).trim();
    const niveau = (body.niveau ?? actor.niveau).trim();
    const organization = (body.organization ?? actor.organization).trim();
    const bio = (body.bio ?? actor.bio).trim();
    const phone = (body.phone ?? actor.phone).trim();
    const avatarUrl = body.avatarUrl !== undefined ? body.avatarUrl : actor.avatar_url;
    const avatarIsPublic =
      body.avatarIsPublic !== undefined ? Boolean(body.avatarIsPublic) : actor.avatar_is_public;
    const preferredLang = body.preferredLang === "en" ? "en" : "fr";
    const initials = `${firstName[0] ?? "K"}${lastName[0] ?? "L"}`.toUpperCase();

    if (avatarUrl && avatarUrl.length > 350_000) {
      return NextResponse.json(
        { error: "Image de profil trop volumineuse (max 250 Ko après compression)." },
        { status: 400 }
      );
    }

    await ensureDatabaseReady();
    const pool = getPool();

    const res = await pool.query<DbUserRow>(
      `
      UPDATE kl_users
      SET first_name = $1,
          last_name = $2,
          programme = $3,
          niveau = $4,
          organization = $5,
          bio = $6,
          phone = $7,
          avatar_url = $8,
          avatar_is_public = $9,
          avatar_initials = $10,
          preferred_lang = $11,
          updated_at = NOW()
      WHERE id = $12
      RETURNING *
      `,
      [
        firstName,
        lastName,
        programme,
        niveau,
        organization,
        bio,
        phone,
        avatarUrl,
        avatarIsPublic,
        initials,
        preferredLang,
        actor.id,
      ]
    );

    await insertAuditLog({
      actorId: actor.id,
      actorName: `${firstName} ${lastName}`,
      actorRole: actor.role,
      action: "PROFILE_UPDATED",
      entityType: "User",
      entityId: actor.id,
      summary: `Profil et avatar mis à jour pour ${actor.email}`,
      severity: "info",
    });

    const updated = res.rows[0];
    return NextResponse.json({
      ok: true,
      user: mapUserRow(updated, { id: updated.id, role: updated.role }),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Erreur de mise à jour du profil.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
