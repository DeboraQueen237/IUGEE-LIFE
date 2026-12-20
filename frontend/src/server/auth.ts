import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import type { AuditLogEntry, UserAccount, UserRole } from "@/types";
import { normalizeRole, ROLE_COLORS, ROLE_LABELS } from "@/lib/rules";
import { ensureDatabaseReady, getPool } from "./db";
import { generateSessionToken, hashOpaqueToken } from "./passwords";

export const SESSION_COOKIE_NAME = "il_session";
export const LEGACY_SESSION_COOKIE_NAME = "kl_session";
const REMEMBER_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days
const SHORT_SESSION_SECONDS = 60 * 60 * 12; // 12 hours

export { ROLE_COLORS, ROLE_LABELS };

export interface DbUserRow {
  id: string;
  email: string;
  password_hash: string;
  first_name: string;
  last_name: string;
  role: string;
  role_label: string;
  school_id?: string;
  school_name?: string;
  programme: string;
  niveau: string;
  student_code: string;
  organization: string;
  bio: string;
  phone: string;
  avatar_url: string;
  avatar_is_public: boolean;
  avatar_initials: string;
  accent_color: string;
  managed_club_ids: string[] | null;
  consent_version?: string;
  must_change_password: boolean;
  is_active: boolean;
  email_verified: boolean;
  failed_login_attempts: number;
  locked_until: string | Date | null;
  last_login_at?: string | Date | null;
  preferred_lang: string;
  created_at: string | Date;
}

export function mapUserRow(
  row: DbUserRow,
  viewer?: { id: string; role: UserRole } | null
): UserAccount {
  const role = normalizeRole(row.role);
  const isOwner = viewer?.id === row.id;
  const isGov =
    viewer?.role === "super_admin" ||
    viewer?.role === "institution_admin" ||
    viewer?.role === "bde_president" ||
    viewer?.role === "coordinator";
  const canSeeAvatar = isOwner || isGov || row.avatar_is_public;

  return {
    id: row.id,
    email: row.email,
    firstName: row.first_name,
    lastName: row.last_name,
    role,
    roleLabel: ROLE_LABELS[role] || row.role_label || "Étudiant",
    schoolId: row.school_id || "",
    schoolName: row.school_name || "",
    programme: row.programme || "",
    niveau: row.niveau || "",
    studentCode: row.student_code || "",
    organization: row.organization || "",
    bio: row.bio || "",
    phone: isOwner || isGov ? row.phone || "" : "",
    avatarUrl: canSeeAvatar ? row.avatar_url || "" : "",
    avatarIsPublic: row.avatar_is_public,
    avatarInitials: row.avatar_initials || "IL",
    accentColor: row.accent_color || ROLE_COLORS[role] || "#0E7490",
    managedClubIds: Array.isArray(row.managed_club_ids) ? row.managed_club_ids : [],
    consentVersion: row.consent_version || "",
    mustChangePassword: Boolean(row.must_change_password),
    isActive: Boolean(row.is_active),
    emailVerified: Boolean(row.email_verified),
    failedLoginAttempts: isGov ? row.failed_login_attempts : undefined,
    lockedUntil: isGov && row.locked_until ? new Date(row.locked_until).toISOString() : null,
    lastLoginAt: row.last_login_at ? new Date(row.last_login_at).toISOString() : null,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  };
}

export async function createSessionForUser(
  userId: string,
  remember = true
): Promise<{
  rawToken: string;
  maxAge: number;
}> {
  await ensureDatabaseReady();
  const pool = getPool();
  const rawToken = generateSessionToken();
  const tokenHash = hashOpaqueToken(rawToken);
  const maxAge = remember ? REMEMBER_MAX_AGE_SECONDS : SHORT_SESSION_SECONDS;
  const expiresAt = new Date(Date.now() + maxAge * 1000);

  await pool.query(
    `INSERT INTO kl_sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)`,
    [tokenHash, userId, expiresAt.toISOString()]
  );

  await pool.query(`DELETE FROM kl_sessions WHERE expires_at < NOW()`).catch(() => undefined);

  return { rawToken, maxAge };
}

export function attachSessionCookie(
  res: NextResponse,
  rawToken: string,
  maxAge: number,
  remember = true
): void {
  res.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: rawToken,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(remember ? { maxAge } : {}),
  });
}

export function clearSessionCookie(res: NextResponse): void {
  for (const name of [SESSION_COOKIE_NAME, LEGACY_SESSION_COOKIE_NAME]) {
    res.cookies.set({
      name,
      value: "",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
  }
}

export async function getAuthenticatedUserRow(): Promise<DbUserRow | null> {
  try {
    const cookieStore = await cookies();
    const rawToken =
      cookieStore.get(SESSION_COOKIE_NAME)?.value ||
      cookieStore.get(LEGACY_SESSION_COOKIE_NAME)?.value;
    if (!rawToken) return null;

    await ensureDatabaseReady();
    const pool = getPool();
    const tokenHash = hashOpaqueToken(rawToken);

    const res = await pool.query<DbUserRow>(
      `
      SELECT u.*
      FROM kl_sessions s
      JOIN kl_users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > NOW() AND u.is_active = TRUE
      LIMIT 1
      `,
      [tokenHash]
    );
    return res.rows[0] ?? null;
  } catch {
    return null;
  }
}

export async function revokeCurrentSession(): Promise<void> {
  try {
    const cookieStore = await cookies();
    const rawToken =
      cookieStore.get(SESSION_COOKIE_NAME)?.value ||
      cookieStore.get(LEGACY_SESSION_COOKIE_NAME)?.value;
    if (!rawToken) return;
    await ensureDatabaseReady();
    const pool = getPool();
    await pool.query(`DELETE FROM kl_sessions WHERE token_hash = $1`, [hashOpaqueToken(rawToken)]);
  } catch {
    // ignore
  }
}

export async function insertAuditLog(entry: Omit<AuditLogEntry, "id" | "timestamp">): Promise<void> {
  try {
    await ensureDatabaseReady();
    const pool = getPool();
    const id = `aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    await pool.query(
      `
      INSERT INTO kl_audit_logs (
        id, actor_id, actor_name, actor_role, action, entity_type, entity_id, summary, severity
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      `,
      [
        id,
        entry.actorId,
        entry.actorName,
        entry.actorRole,
        entry.action,
        entry.entityType,
        entry.entityId,
        entry.summary,
        entry.severity,
      ]
    );
  } catch {
    // non-blocking
  }
}
