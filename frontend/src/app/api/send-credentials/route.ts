import { NextResponse } from "next/server";
import { getAuthenticatedUserRow } from "@/server/auth";
import { sendCredentialsEmail } from "@/server/mailer";
import { canManageUsers, normalizeRole } from "@/lib/rules";

export const dynamic = "force-dynamic";

interface CredentialsEmailBody {
  to: string;
  recipientName: string;
  roleLabel: string;
  initialPassword: string;
  lang?: "fr" | "en";
  isReset?: boolean;
  loginUrl?: string;
}

export async function POST(request: Request) {
  const actor = await getAuthenticatedUserRow();
  if (!actor || !canManageUsers(normalizeRole(actor.role))) {
    return NextResponse.json(
      { error: "Authentification administrateur requise." },
      { status: 401 }
    );
  }

  try {
    const payload = (await request.json()) as CredentialsEmailBody;
    const to = (payload.to || "").trim().toLowerCase();
    const recipientName = (payload.recipientName || "").trim();
    const roleLabel = (payload.roleLabel || "").trim();
    const initialPassword = payload.initialPassword || "";
    const lang = payload.lang === "en" ? "en" : "fr";
    const isReset = Boolean(payload.isReset);
    const origin =
      request.headers.get("origin") ||
      process.env.NEXT_PUBLIC_APP_URL ||
      "https://iugee-life.vercel.app";
    const loginUrl = payload.loginUrl || `${origin}/auth`;

    if (!to || !to.includes("@") || !initialPassword) {
      return NextResponse.json(
        { error: "Paramètres email invalides (destinataire et mot de passe requis)." },
        { status: 400 }
      );
    }

    const result = await sendCredentialsEmail({
      to,
      recipientName,
      roleLabel,
      initialPassword,
      lang,
      isReset,
      loginUrl,
    });

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Erreur lors de la préparation de l'email d'identifiants." },
      { status: 500 }
    );
  }
}
