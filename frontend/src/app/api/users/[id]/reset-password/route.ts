import { NextResponse } from "next/server";
import type { EmailDispatchReceipt } from "@/types";
import {
  getAuthenticatedUserRow,
  insertAuditLog,
  type DbUserRow,
} from "@/server/auth";
import { ensureDatabaseReady, getPool } from "@/server/db";
import { sendCredentialsEmail } from "@/server/mailer";
import { generateServerPassword, hashPasswordServer } from "@/server/passwords";
import { canManageUsers, normalizeRole } from "@/lib/rules";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getAuthenticatedUserRow();
  if (!actor) {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }
  const actorRole = normalizeRole(actor.role);
  if (!canManageUsers(actorRole)) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  const { id } = await context.params;
  let lang: "fr" | "en" = "fr";
  try {
    const body = (await request.json()) as { lang?: "fr" | "en" };
    if (body.lang === "en") lang = "en";
  } catch {
    // optional body
  }

  await ensureDatabaseReady();
  const pool = getPool();

  const targetRes = await pool.query<DbUserRow>(`SELECT * FROM kl_users WHERE id = $1 LIMIT 1`, [id]);
  const target = targetRes.rows[0];
  if (!target) {
    return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 });
  }
  if (normalizeRole(target.role) === "super_admin" && actorRole !== "super_admin") {
    return NextResponse.json(
      { error: "Seul un Administrateur technique peut réinitialiser ce compte." },
      { status: 403 }
    );
  }

  const nextPassword = generateServerPassword(12);
  const newHash = hashPasswordServer(nextPassword);

  await pool.query(
    `
    UPDATE kl_users
    SET password_hash = $1,
        must_change_password = TRUE,
        failed_login_attempts = 0,
        locked_until = NULL,
        updated_at = NOW()
    WHERE id = $2
    `,
    [newHash, id]
  );

  await pool.query(`DELETE FROM kl_sessions WHERE user_id = $1`, [id]);

  const origin =
    request.headers.get("origin") ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "https://iugee-life.vercel.app";

  const mailResult = await sendCredentialsEmail({
    to: target.email,
    recipientName: `${target.first_name} ${target.last_name}`,
    roleLabel: target.role_label,
    initialPassword: nextPassword,
    lang,
    isReset: true,
    loginUrl: `${origin}/auth`,
  });

  const receiptId = `mail-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
  const sentAt = new Date().toISOString();

  await pool.query(
    `
    INSERT INTO kl_email_outbox (
      id, to_email, recipient_name, role_label, subject, body,
      initial_password, delivery_mode, delivered, is_reset, sent_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, TRUE, $10)
    `,
    [
      receiptId,
      target.email,
      `${target.first_name} ${target.last_name}`,
      target.role_label,
      mailResult.subject,
      mailResult.body,
      nextPassword,
      mailResult.deliveryMode,
      mailResult.delivered,
      sentAt,
    ]
  );

  await insertAuditLog({
    actorId: actor.id,
    actorName: `${actor.first_name} ${actor.last_name}`,
    actorRole,
    action: "USER_PASSWORD_RESET",
    entityType: "User",
    entityId: id,
    summary: `Mot de passe réinitialisé pour ${target.email} et transmis (${
      mailResult.delivered ? mailResult.deliveryMode : "aperçu prêt"
    })`,
    severity: "security",
  });

  const receipt: EmailDispatchReceipt = {
    id: receiptId,
    to: target.email,
    recipientName: `${target.first_name} ${target.last_name}`,
    roleLabel: target.role_label,
    subject: mailResult.subject,
    body: mailResult.body,
    initialPassword: nextPassword,
    deliveryMode: mailResult.deliveryMode,
    delivered: mailResult.delivered,
    sentAt,
    isReset: true,
  };

  return NextResponse.json({ ok: true, receipt });
}
