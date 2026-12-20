import { NextResponse } from "next/server";
import type { EmailDispatchReceipt, UserRole } from "@/types";
import {
  getAuthenticatedUserRow,
  insertAuditLog,
  mapUserRow,
  ROLE_COLORS,
  ROLE_LABELS,
  type DbUserRow,
} from "@/server/auth";
import { ensureDatabaseReady, getPool } from "@/server/db";
import { sendCredentialsEmail } from "@/server/mailer";
import { generateServerPassword, hashPasswordServer } from "@/server/passwords";
import { canManageUsers, normalizeRole } from "@/lib/rules";

export const dynamic = "force-dynamic";

export async function GET() {
  const actor = await getAuthenticatedUserRow();
  if (!actor) {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }

  await ensureDatabaseReady();
  const pool = getPool();
  const res = await pool.query<DbUserRow>(`SELECT * FROM kl_users ORDER BY created_at DESC`);
  const viewer = { id: actor.id, role: normalizeRole(actor.role) };
  return NextResponse.json({
    users: res.rows.map((row) => mapUserRow(row, viewer)),
  });
}

export async function POST(request: Request) {
  const actor = await getAuthenticatedUserRow();
  if (!actor) {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }
  const actorRole = normalizeRole(actor.role);
  if (!canManageUsers(actorRole)) {
    return NextResponse.json(
      { error: "Action réservée à l'administrateur technique, institutionnel ou au BDE / Président." },
      { status: 403 }
    );
  }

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
      studentCode?: string;
      organization?: string;
      managedClubIds?: string[];
      sendEmail?: boolean;
      lang?: "fr" | "en";
    };

    const firstName = (body.firstName || "").trim();
    const lastName = (body.lastName || "").trim();
    const cleanEmail = (body.email || "").trim().toLowerCase();
    const role: UserRole = normalizeRole(body.role || "student");

    if (!firstName || !lastName || !cleanEmail || !cleanEmail.includes("@")) {
      return NextResponse.json(
        { error: "Prénom, nom et adresse email valide requis." },
        { status: 400 }
      );
    }

    if (role === "super_admin" && actorRole !== "super_admin") {
      return NextResponse.json(
        { error: "Seul un Administrateur technique peut attribuer ce rôle." },
        { status: 403 }
      );
    }

    await ensureDatabaseReady();
    const pool = getPool();

    const exists = await pool.query<{ id: string }>(
      `SELECT id FROM kl_users WHERE LOWER(email) = $1 LIMIT 1`,
      [cleanEmail]
    );
    if (exists.rows.length > 0) {
      return NextResponse.json(
        { error: "Un compte existe déjà avec cette adresse email." },
        { status: 409 }
      );
    }

    const userId = `u-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const initialPassword = generateServerPassword(12);
    const passwordHash = hashPasswordServer(initialPassword);
    const roleLabel = ROLE_LABELS[role];
    const accentColor = ROLE_COLORS[role];
    const initials = `${firstName[0] ?? "I"}${lastName[0] ?? "L"}`.toUpperCase();
    const studentCode =
      (body.studentCode || "").trim() ||
      (role === "student" ? `IUG-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}` : "");

    const insertRes = await pool.query<DbUserRow>(
      `
      INSERT INTO kl_users (
        id, email, password_hash, first_name, last_name, role, role_label,
        school_id, school_name, programme, niveau, student_code, organization, managed_club_ids,
        avatar_is_public, avatar_initials, accent_color,
        must_change_password, is_active, email_verified
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7,
        $8, $9, $10, $11, $12, $13, $14::jsonb,
        TRUE, $15, $16,
        TRUE, TRUE, TRUE
      )
      RETURNING *
      `,
      [
        userId,
        cleanEmail,
        passwordHash,
        firstName,
        lastName,
        role,
        roleLabel,
        (body.schoolId || "").trim(),
        (body.schoolName || "").trim(),
        (body.programme || "").trim(),
        (body.niveau || "").trim(),
        studentCode,
        (body.organization || "").trim(),
        JSON.stringify(body.managedClubIds ?? []),
        initials,
        accentColor,
      ]
    );

    const origin =
      request.headers.get("origin") ||
      process.env.NEXT_PUBLIC_APP_URL ||
      "https://iugee-life.vercel.app";

    const mailResult =
      body.sendEmail === false
        ? {
            delivered: false,
            deliveryMode: "local_preview" as const,
            subject: "[IUGEE LIFE] Identifiants initiaux (envoi manuel)",
            body: `Identifiant : ${cleanEmail}\nMot de passe initial : ${initialPassword}\nPortail : ${origin}/auth`,
          }
        : await sendCredentialsEmail({
            to: cleanEmail,
            recipientName: `${firstName} ${lastName}`,
            roleLabel,
            initialPassword,
            lang: body.lang === "en" ? "en" : "fr",
            isReset: false,
            loginUrl: `${origin}/auth`,
          });

    const receiptId = `mail-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
    const sentAt = new Date().toISOString();

    await pool.query(
      `
      INSERT INTO kl_email_outbox (
        id, to_email, recipient_name, role_label, subject, body,
        initial_password, delivery_mode, delivered, is_reset, sent_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, FALSE, $10)
      `,
      [
        receiptId,
        cleanEmail,
        `${firstName} ${lastName}`,
        roleLabel,
        mailResult.subject,
        mailResult.body,
        initialPassword,
        mailResult.deliveryMode,
        mailResult.delivered,
        sentAt,
      ]
    );

    await insertAuditLog({
      actorId: actor.id,
      actorName: `${actor.first_name} ${actor.last_name}`,
      actorRole,
      action: "USER_CREATED_BY_ADMIN",
      entityType: "User",
      entityId: userId,
      summary: `Compte créé pour ${cleanEmail} (${role}) — identifiants initiaux émis (${
        mailResult.delivered ? mailResult.deliveryMode : "aperçu prêt"
      })`,
      severity: "security",
    });

    const receipt: EmailDispatchReceipt = {
      id: receiptId,
      to: cleanEmail,
      recipientName: `${firstName} ${lastName}`,
      roleLabel,
      subject: mailResult.subject,
      body: mailResult.body,
      initialPassword,
      deliveryMode: mailResult.deliveryMode,
      delivered: mailResult.delivered,
      sentAt,
      isReset: false,
    };

    const user = mapUserRow(insertRes.rows[0], { id: actor.id, role: actorRole });
    return NextResponse.json({ ok: true, user, receipt }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Erreur lors de la création de l'utilisateur.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
