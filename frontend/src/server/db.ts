import { Pool } from "pg";
import { hashPasswordServer } from "./passwords";

export function getDatabaseUrl(): string | null {
  return (
    process.env.DATABASE_URL_POOLED ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    null
  );
}

export function isDatabaseConfigured(): boolean {
  return Boolean(getDatabaseUrl());
}

let poolInstance: Pool | null = null;
let initPromise: Promise<void> | null = null;

export function getPool(): Pool {
  const rawUrl = getDatabaseUrl();
  if (!rawUrl) {
    throw new Error("DATABASE_NOT_CONFIGURED");
  }
  if (!poolInstance) {
    const isLocal = rawUrl.includes("localhost") || rawUrl.includes("127.0.0.1");
    let cleanUrl = rawUrl;
    try {
      const parsed = new URL(rawUrl);
      parsed.searchParams.delete("sslmode");
      cleanUrl = parsed.toString();
    } catch {
      // keep rawUrl if non-standard
    }
    poolInstance = new Pool({
      connectionString: cleanUrl,
      ssl: isLocal ? false : { rejectUnauthorized: false },
      max: 5,
      idleTimeoutMillis: 15000,
      connectionTimeoutMillis: 10000,
    });
  }
  return poolInstance;
}

export const INITIAL_PRODUCTION_WORKSPACE = {
  clubs: [],
  memberships: [],
  events: [],
  qrTokens: [],
  attendances: [],
  budgets: [],
  expenses: [],
  transactions: [],
  partners: [],
  sponsorNeeds: [],
  articles: [],
  opportunities: [],
  impactProjects: [],
  expoStands: [],
  talentPassports: {},
  notifications: [
    {
      id: "notif-welcome-prod",
      title: "Base neutre KEYCE prête",
      message:
        "Votre espace KEYCE LIFE est connecté à la base PostgreSQL. Créez vos comptes, clubs et événements réels.",
      createdAt: new Date().toISOString(),
      read: false,
      category: "governance",
      targetRoute: "/admin",
    },
  ],
};

async function runSchemaInit(): Promise<void> {
  const pool = getPool();

  // Check if managed tables already exist (e.g. Supabase migration with least-privilege role)
  const tblCheck = await pool.query<{ exists: string | null }>(
    `SELECT to_regclass('public.kl_users')::text AS exists`
  );

  if (!tblCheck.rows[0]?.exists) {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS kl_users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'student',
        role_label TEXT NOT NULL DEFAULT 'Étudiant',
        programme TEXT NOT NULL DEFAULT '',
        niveau TEXT NOT NULL DEFAULT '',
        student_code TEXT NOT NULL DEFAULT '',
        organization TEXT NOT NULL DEFAULT '',
        bio TEXT NOT NULL DEFAULT '',
        phone TEXT NOT NULL DEFAULT '',
        avatar_url TEXT NOT NULL DEFAULT '',
        avatar_is_public BOOLEAN NOT NULL DEFAULT TRUE,
        avatar_initials TEXT NOT NULL DEFAULT 'KL',
        accent_color TEXT NOT NULL DEFAULT '#0891B2',
        managed_club_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
        must_change_password BOOLEAN NOT NULL DEFAULT FALSE,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        email_verified BOOLEAN NOT NULL DEFAULT TRUE,
        failed_login_attempts INTEGER NOT NULL DEFAULT 0,
        locked_until TIMESTAMPTZ,
        preferred_lang TEXT NOT NULL DEFAULT 'fr',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS kl_sessions (
        token_hash TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES kl_users(id) ON DELETE CASCADE,
        expires_at TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_kl_sessions_user_id ON kl_sessions(user_id);
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS kl_workspace (
        key TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        version INTEGER NOT NULL DEFAULT 1,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS kl_audit_logs (
        id TEXT PRIMARY KEY,
        timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        actor_id TEXT NOT NULL,
        actor_name TEXT NOT NULL,
        actor_role TEXT NOT NULL,
        action TEXT NOT NULL,
        entity_type TEXT NOT NULL,
        entity_id TEXT NOT NULL,
        summary TEXT NOT NULL,
        severity TEXT NOT NULL DEFAULT 'info'
      );
    `);

    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_kl_audit_timestamp ON kl_audit_logs(timestamp DESC);
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS kl_email_outbox (
        id TEXT PRIMARY KEY,
        to_email TEXT NOT NULL,
        recipient_name TEXT NOT NULL,
        role_label TEXT NOT NULL DEFAULT '',
        subject TEXT NOT NULL,
        body TEXT NOT NULL,
        initial_password TEXT NOT NULL DEFAULT '',
        delivery_mode TEXT NOT NULL DEFAULT 'local_preview',
        delivered BOOLEAN NOT NULL DEFAULT FALSE,
        is_reset BOOLEAN NOT NULL DEFAULT FALSE,
        sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
  }

  // Seed ONLY when the database has zero users (one-time bootstrap Super Admin)
  const countRes = await pool.query<{ count: string }>("SELECT COUNT(*)::text AS count FROM kl_users");
  const userCount = parseInt(countRes.rows[0]?.count ?? "0", 10);

  if (userCount === 0) {
    const adminEmail = (process.env.INITIAL_ADMIN_EMAIL || "admin@keyce.cm").trim().toLowerCase();
    const adminPassword = process.env.INITIAL_ADMIN_PASSWORD || "KeyceAdmin!2026";
    const passwordHash = hashPasswordServer(adminPassword);

    await pool.query(
      `
      INSERT INTO kl_users (
        id, email, password_hash, first_name, last_name, role, role_label,
        programme, bio, phone, avatar_url, avatar_is_public, avatar_initials,
        accent_color, managed_club_ids, must_change_password, is_active, email_verified
      ) VALUES (
        'u-root-admin', $1, $2, 'Administrateur', 'KEYCE', 'super_admin', 'Super Administrateur',
        'Direction KEYCE Informatique & IA', '', '', '', TRUE, 'AK',
        '#172554', '[]'::jsonb, TRUE, TRUE, TRUE
      )
      ON CONFLICT (email) DO NOTHING
      `,
      [adminEmail, passwordHash]
    );

    await pool.query(
      `
      INSERT INTO kl_audit_logs (
        id, actor_id, actor_name, actor_role, action, entity_type, entity_id, summary, severity
      ) VALUES (
        'aud-init-prod', 'u-root-admin', 'Système KEYCE LIFE', 'super_admin',
        'DATABASE_INITIALIZED', 'System', 'postgresql',
        'Base PostgreSQL de production initialisée — prête pour les données réelles de KEYCE.',
        'security'
      )
      ON CONFLICT (id) DO NOTHING
      `
    );
  }

  await pool.query(
    `
    INSERT INTO kl_workspace (key, data, version)
    VALUES ('production', $1::jsonb, 1)
    ON CONFLICT (key) DO NOTHING
    `,
    [JSON.stringify(INITIAL_PRODUCTION_WORKSPACE)]
  );
}

export async function ensureDatabaseReady(): Promise<void> {
  if (!initPromise) {
    initPromise = runSchemaInit().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}
