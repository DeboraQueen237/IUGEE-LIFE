import { NextResponse } from "next/server";
import {
  clearSessionCookie,
  getAuthenticatedUserRow,
  insertAuditLog,
  revokeCurrentSession,
} from "@/server/auth";
import { normalizeRole } from "@/lib/rules";

export const dynamic = "force-dynamic";

export async function POST() {
  const actor = await getAuthenticatedUserRow();
  if (actor) {
    await insertAuditLog({
      actorId: actor.id,
      actorName: `${actor.first_name} ${actor.last_name}`,
      actorRole: normalizeRole(actor.role),
      action: "AUTH_LOGOUT",
      entityType: "User",
      entityId: actor.id,
      summary: `Déconnexion de ${actor.email}`,
      severity: "security",
    });
  }
  await revokeCurrentSession();
  const response = NextResponse.json({ ok: true });
  clearSessionCookie(response);
  return response;
}
