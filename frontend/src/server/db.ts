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

/**
 * Neutral production workspace: zero fictional data.
 * Only empty arrays/maps ready for real IUGEE inter-school data.
 */
export const INITIAL_PRODUCTION_WORKSPACE = {
  clubs: [],
  memberships: [],
  events: [],
  qrTokens: [],
  attendances: [],
  budgets: [],
  expenses: [],
  transactions: [],
  equipment: [],
  tasks: [],
  announcements: [],
  surveys: [],
  surveyResponses: [],
  partners: [],
  sponsorNeeds: [],
  articles: [],
  opportunities: [],
  impactProjects: [],
  expoStands: [],
  talentPassports: {},
  notifications: [
    {
      id: "notif-welcome-iugee",
      title: "Base neutre IUGEE LIFE prête",
      message:
        "Votre espace inter-écoles IUGEE est connecté à PostgreSQL. Configurez d'abord vos écoles, puis vos utilisateurs, clubs et activités réels.",
      createdAt: new Date().toISOString(),
      read: false,
      category: "governance",
      targetRoute: "/admin",
    },
  ],
};

async function runSchemaInit(): Promise<void> {
  const pool = getPool();

  // Skip DDL if managed Supabase schema already exists (least-privilege app role)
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
        school_id TEXT NOT NULL DEFAULT '',
        school_name TEXT NOT NULL DEFAULT '',
        programme TEXT NOT NULL DEFAULT '',
        niveau TEXT NOT NULL DEFAULT '',
        student_code TEXT NOT NULL DEFAULT '',
        organization TEXT NOT NULL DEFAULT '',
        bio TEXT NOT NULL DEFAULT '',
        phone TEXT NOT NULL DEFAULT '',
        avatar_url TEXT NOT NULL DEFAULT '',
        avatar_is_public BOOLEAN NOT NULL DEFAULT TRUE,
        avatar_initials TEXT NOT NULL DEFAULT 'IL',
        accent_color TEXT NOT NULL DEFAULT '#0F2744',
        managed_club_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
        consent_version TEXT NOT NULL DEFAULT '',
        must_change_password BOOLEAN NOT NULL DEFAULT FALSE,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        email_verified BOOLEAN NOT NULL DEFAULT TRUE,
        failed_login_attempts INTEGER NOT NULL DEFAULT 0,
        locked_until TIMESTAMPTZ,
        last_login_at TIMESTAMPTZ,
        preferred_lang TEXT NOT NULL DEFAULT 'fr',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
  }

  // Seed ONLY when the database has zero users (one-time bootstrap Super Admin)
  const countRes = await pool.query<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM kl_users"
  );
  const userCount = parseInt(countRes.rows[0]?.count ?? "0", 10);

  if (userCount === 0) {
    const adminEmail = (process.env.INITIAL_ADMIN_EMAIL || "admin@iugee-life.cm").trim().toLowerCase();
    const adminPassword = process.env.INITIAL_ADMIN_PASSWORD || "IugeeAdmin!2026";
    const passwordHash = hashPasswordServer(adminPassword);

    await pool.query(
      `
      INSERT INTO kl_users (
        id, email, password_hash, first_name, last_name, role, role_label,
        programme, bio, phone, avatar_url, avatar_is_public, avatar_initials,
        accent_color, managed_club_ids, must_change_password, is_active, email_verified
      ) VALUES (
        'u-root-admin', $1, $2, 'Administrateur', 'IUGEE', 'super_admin', 'Administrateur technique',
        'Coordination Générale IUGEE Yaoundé', '', '', '', TRUE, 'AI',
        '#0F2744', '[]'::jsonb, TRUE, TRUE, TRUE
      )
      ON CONFLICT (email) DO NOTHING
      `,
      [adminEmail, passwordHash]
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
