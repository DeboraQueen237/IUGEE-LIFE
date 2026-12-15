import { NextResponse } from "next/server";
import { ensureDatabaseReady, getPool, isDatabaseConfigured } from "@/server/db";
import { getConfiguredEmailTransport } from "@/server/mailer";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        database: "not_configured",
        message: "DATABASE_URL n'est pas encore configurée sur l'environnement serveur.",
      },
      { status: 503 }
    );
  }

  try {
    await ensureDatabaseReady();
    const pool = getPool();
    const [nowRes, usersRes] = await Promise.all([
      pool.query<{ now: string }>("SELECT NOW()::text AS now"),
      pool.query<{ count: string }>("SELECT COUNT(*)::text AS count FROM kl_users"),
    ]);

    return NextResponse.json({
      ok: true,
      database: "connected",
      engine: "postgresql",
      emailTransport: getConfiguredEmailTransport(),
      usersCount: parseInt(usersRes.rows[0]?.count ?? "0", 10),
      serverTime: nowRes.rows[0]?.now,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Database connection error";
    return NextResponse.json(
      {
        ok: false,
        database: "error",
        message: msg,
      },
      { status: 500 }
    );
  }
}
