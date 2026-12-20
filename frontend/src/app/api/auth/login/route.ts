import { NextResponse } from "next/server";
import { ensureDatabaseReady, getPool, isDatabaseConfigured } from "@/server/db";
import {
  attachSessionCookie,
  createSessionForUser,
  insertAuditLog,
  mapUserRow,
  type DbUserRow,
} from "@/server/auth";
import { verifyPasswordServer } from "@/server/passwords";
import { normalizeRole } from "@/lib/rules";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error: "Base de données PostgreSQL non connectée sur le serveur. Contactez l'administrateur.",
        code: "DATABASE_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
      remember?: boolean;
    };
    const cleanEmail = (body.email || "").trim().toLowerCase();
    const password = body.password || "";
    const remember = body.remember !== false;

    if (!cleanEmail || !password) {
      return NextResponse.json(
        { error: "Veuillez renseigner votre adresse email et votre mot de passe." },
        { status: 400 }
      );
    }

    await ensureDatabaseReady();
    const pool = getPool();

    const res = await pool.query<DbUserRow>(
      `SELECT * FROM kl_users WHERE LOWER(email) = $1 LIMIT 1`,
      [cleanEmail]
    );
    const userRow = res.rows[0];

    if (!userRow) {
      return NextResponse.json(
        { error: "Identifiants invalides ou compte introuvable." },
        { status: 401 }
      );
    }

    if (!userRow.is_active) {
      return NextResponse.json(
        { error: "Ce compte a été désactivé par l'administrateur." },
        { status: 403 }
      );
    }

    if (userRow.locked_until && new Date(userRow.locked_until).getTime() > Date.now()) {
      return NextResponse.json(
        {
          error:
            "Compte temporairement verrouillé après 5 échecs. Réessayez dans quelques minutes ou contactez l'administrateur.",
        },
        { status: 429 }
      );
    }

    const valid = verifyPasswordServer(password, userRow.password_hash);
    if (!valid) {
      const nextAttempts = (userRow.failed_login_attempts || 0) + 1;
      const lockUntil = nextAttempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;

      await pool.query(
        `UPDATE kl_users SET failed_login_attempts = $1, locked_until = $2, updated_at = NOW() WHERE id = $3`,
        [nextAttempts, lockUntil ? lockUntil.toISOString() : null, userRow.id]
      );

      if (lockUntil) {
        await insertAuditLog({
          actorId: userRow.id,
          actorName: `${userRow.first_name} ${userRow.last_name}`,
          actorRole: normalizeRole(userRow.role),
          action: "AUTH_LOCKOUT",
          entityType: "User",
          entityId: userRow.id,
          summary: `Verrouillage temporaire (15 min) après 5 tentatives échouées pour ${userRow.email}`,
          severity: "security",
        });
        return NextResponse.json(
          { error: "Trop de tentatives échouées. Compte verrouillé 15 minutes." },
          { status: 429 }
        );
      }

      return NextResponse.json(
        { error: `Mot de passe incorrect (${nextAttempts}/5 tentatives).` },
        { status: 401 }
      );
    }

    await pool.query(
      `UPDATE kl_users SET failed_login_attempts = 0, locked_until = NULL, last_login_at = NOW(), updated_at = NOW() WHERE id = $1`,
      [userRow.id]
    );

    const { rawToken, maxAge } = await createSessionForUser(userRow.id, remember);

    await insertAuditLog({
      actorId: userRow.id,
      actorName: `${userRow.first_name} ${userRow.last_name}`,
      actorRole: normalizeRole(userRow.role),
      action: "AUTH_LOGIN",
      entityType: "User",
      entityId: userRow.id,
      summary: `Connexion sécurisée de ${userRow.email}`,
      severity: "security",
    });

    const role = normalizeRole(userRow.role);
    const user = mapUserRow(
      { ...userRow, failed_login_attempts: 0, locked_until: null, last_login_at: new Date().toISOString() },
      { id: userRow.id, role }
    );

    const response = NextResponse.json({
      ok: true,
      user,
      mustChangePassword: Boolean(userRow.must_change_password),
    });
    attachSessionCookie(response, rawToken, maxAge, remember);
    return response;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Erreur de connexion serveur.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
