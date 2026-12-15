import { NextResponse } from "next/server";
import { ensureDatabaseReady, getPool, isDatabaseConfigured } from "@/server/db";
import {
  attachSessionCookie,
  createSessionForUser,
  insertAuditLog,
  mapUserRow,
  type DbUserRow,
} from "@/server/auth";
import { hashPasswordServer, validatePasswordStrengthServer } from "@/server/passwords";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error: "Base de données PostgreSQL non connectée sur le serveur.",
        code: "DATABASE_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as {
      firstName?: string;
      lastName?: string;
      email?: string;
      password?: string;
      programme?: string;
      niveau?: string;
    };

    const firstName = (body.firstName || "").trim();
    const lastName = (body.lastName || "").trim();
    const cleanEmail = (body.email || "").trim().toLowerCase();
    const password = body.password || "";
    const programme = (body.programme || "Licence Informatique & IA").trim();
    const niveau = (body.niveau || "L1").trim();

    if (!firstName || !lastName || !cleanEmail || !cleanEmail.includes("@")) {
      return NextResponse.json(
        { error: "Veuillez renseigner votre prénom, nom et une adresse email valide." },
        { status: 400 }
      );
    }

    const strength = validatePasswordStrengthServer(password);
    if (!strength.valid) {
      return NextResponse.json({ error: strength.reason }, { status: 400 });
    }

    await ensureDatabaseReady();
    const pool = getPool();

    const existing = await pool.query<{ id: string }>(
      `SELECT id FROM kl_users WHERE LOWER(email) = $1 LIMIT 1`,
      [cleanEmail]
    );
    if (existing.rows.length > 0) {
      return NextResponse.json(
        { error: "Un compte existe déjà avec cette adresse email." },
        { status: 409 }
      );
    }

    const userId = `u-stu-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const studentCode = `KYC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const initials = `${firstName[0] ?? "E"}${lastName[0] ?? "K"}`.toUpperCase();
    const passwordHash = hashPasswordServer(password);

    const insertRes = await pool.query<DbUserRow>(
      `
      INSERT INTO kl_users (
        id, email, password_hash, first_name, last_name, role, role_label,
        programme, niveau, student_code, avatar_is_public, avatar_initials,
        accent_color, must_change_password, is_active, email_verified
      ) VALUES (
        $1, $2, $3, $4, $5, 'student', 'Étudiant',
        $6, $7, $8, TRUE, $9,
        '#0891B2', FALSE, TRUE, TRUE
      )
      RETURNING *
      `,
      [userId, cleanEmail, passwordHash, firstName, lastName, programme, niveau, studentCode, initials]
    );

    const createdRow = insertRes.rows[0];
    const { rawToken, maxAge } = await createSessionForUser(createdRow.id, true);

    await insertAuditLog({
      actorId: createdRow.id,
      actorName: `${firstName} ${lastName}`,
      actorRole: "student",
      action: "AUTH_REGISTER",
      entityType: "User",
      entityId: createdRow.id,
      summary: `Inscription étudiant ${cleanEmail} (${studentCode})`,
      severity: "security",
    });

    const user = mapUserRow(createdRow, { id: createdRow.id, role: "student" });
    const response = NextResponse.json({ ok: true, user });
    attachSessionCookie(response, rawToken, maxAge, true);
    return response;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Erreur lors de l'inscription.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
