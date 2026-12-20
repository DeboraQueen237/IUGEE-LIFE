import { NextResponse } from "next/server";
import { getAuthenticatedUserRow, mapUserRow } from "@/server/auth";
import { isDatabaseConfigured } from "@/server/db";
import { normalizeRole } from "@/lib/rules";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { authenticated: false, databaseConfigured: false },
      { status: 503 }
    );
  }

  const userRow = await getAuthenticatedUserRow();
  if (!userRow) {
    return NextResponse.json(
      { authenticated: false, databaseConfigured: true },
      { status: 401 }
    );
  }

  return NextResponse.json({
    authenticated: true,
    databaseConfigured: true,
    user: mapUserRow(userRow, { id: userRow.id, role: normalizeRole(userRow.role) }),
  });
}
