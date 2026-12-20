import { NextResponse } from "next/server";
import { getAuthenticatedUserRow, insertAuditLog } from "@/server/auth";
import { ensureDatabaseReady, getPool } from "@/server/db";
import { normalizeRole } from "@/lib/rules";
import {
  hashPasswordServer,
  validatePasswordStrengthServer,
  verifyPasswordServer,
} from "@/server/passwords";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const actor = await getAuthenticatedUserRow();
  if (!actor) {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      currentPassword?: string;
      newPassword?: string;
    };
    const currentPassword = body.currentPassword || "";
    const newPassword = body.newPassword || "";

    if (!verifyPasswordServer(currentPassword, actor.password_hash)) {
      return NextResponse.json(
        { error: "Le mot de passe actuel est incorrect." },
        { status: 400 }
      );
    }

    const strength = validatePasswordStrengthServer(newPassword);
    if (!strength.valid) {
      return NextResponse.json({ error: strength.reason }, { status: 400 });
    }

    const newHash = hashPasswordServer(newPassword);
    await ensureDatabaseReady();
    const pool = getPool();

    await pool.query(
      `
      UPDATE kl_users
      SET password_hash = $1,
          must_change_password = FALSE,
          failed_login_attempts = 0,
          locked_until = NULL,
          updated_at = NOW()
      WHERE id = $2
      `,
      [newHash, actor.id]
    );

    await insertAuditLog({
      actorId: actor.id,
      actorName: `${actor.first_name} ${actor.last_name}`,
      actorRole: normalizeRole(actor.role),
      action: "PASSWORD_CHANGED",
      entityType: "User",
      entityId: actor.id,
      summary: `Mot de passe personnel modifié par ${actor.email}`,
      severity: "security",
    });

    return NextResponse.json({ ok: true, message: "Mot de passe mis à jour." });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Erreur de changement de mot de passe.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
