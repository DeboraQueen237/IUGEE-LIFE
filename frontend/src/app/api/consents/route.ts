import { NextResponse } from "next/server";
import type { ConsentRecord } from "@/types";
import { getAuthenticatedUserRow, insertAuditLog } from "@/server/auth";
import { ensureDatabaseReady, getPool } from "@/server/db";
import { normalizeRole } from "@/lib/rules";

export const dynamic = "force-dynamic";

export async function GET() {
  const actor = await getAuthenticatedUserRow();
  if (!actor) return NextResponse.json({ error: "Authentification requise." }, { status: 401 });

  await ensureDatabaseReady();
  const pool = getPool();
  const res = await pool.query(`SELECT * FROM il_consents WHERE user_id = $1 ORDER BY accepted_at DESC`, [actor.id]);
  const consents: ConsentRecord[] = res.rows.map((c: Record<string, unknown>) => ({
    id: String(c.id),
    policyType: c.policy_type as ConsentRecord["policyType"],
    policyVersion: String(c.policy_version),
    accepted: Boolean(c.accepted),
    acceptedAt: new Date(c.accepted_at as string | Date).toISOString(),
    revokedAt: c.revoked_at ? new Date(c.revoked_at as string | Date).toISOString() : null,
  }));
  return NextResponse.json({ consents });
}

export async function POST(request: Request) {
  const actor = await getAuthenticatedUserRow();
  if (!actor) return NextResponse.json({ error: "Authentification requise." }, { status: 401 });

  const body = (await request.json()) as {
    policyType?: ConsentRecord["policyType"];
    policyVersion?: string;
    accepted?: boolean;
  };
  if (!body.policyType) return NextResponse.json({ error: "Type de consentement requis." }, { status: 400 });

  const version = body.policyVersion || "2026-2027.1";
  const accepted = Boolean(body.accepted);
  const id = `cns-${actor.id}-${body.policyType}`;

  await ensureDatabaseReady();
  const pool = getPool();

  const res = await pool.query(
    `
    INSERT INTO il_consents (id, user_id, policy_type, policy_version, accepted, accepted_at, revoked_at)
    VALUES ($1, $2, $3, $4, $5, NOW(), $6)
    ON CONFLICT (user_id, policy_type) DO UPDATE
    SET policy_version = $4,
        accepted = $5,
        accepted_at = CASE WHEN $5 THEN NOW() ELSE il_consents.accepted_at END,
        revoked_at = $6
    RETURNING *
    `,
    [id, actor.id, body.policyType, version, accepted, accepted ? null : new Date().toISOString()]
  );

  if (body.policyType === "privacy" && accepted) {
    await pool.query(`UPDATE kl_users SET consent_version = $1 WHERE id = $2`, [version, actor.id]);
  }

  await insertAuditLog({
    actorId: actor.id,
    actorName: `${actor.first_name} ${actor.last_name}`,
    actorRole: normalizeRole(actor.role),
    action: accepted ? "CONSENT_GRANTED" : "CONSENT_REVOKED",
    entityType: "Consent",
    entityId: body.policyType,
    summary: `Consentement « ${body.policyType} » (${version}) : ${accepted ? "accepté" : "révoqué"}`,
    severity: "info",
  });

  const c = res.rows[0];
  return NextResponse.json({
    ok: true,
    consent: {
      id: c.id,
      policyType: c.policy_type,
      policyVersion: c.policy_version,
      accepted: c.accepted,
      acceptedAt: new Date(c.accepted_at).toISOString(),
      revokedAt: c.revoked_at ? new Date(c.revoked_at).toISOString() : null,
    },
  });
}
