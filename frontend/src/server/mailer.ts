import nodemailer from "nodemailer";

export interface CredentialsEmailParams {
  to: string;
  recipientName: string;
  roleLabel: string;
  initialPassword: string;
  lang?: "fr" | "en";
  isReset?: boolean;
  loginUrl?: string;
}

export interface CredentialsEmailResult {
  delivered: boolean;
  deliveryMode: "resend" | "smtp" | "webhook" | "local_preview";
  subject: string;
  body: string;
}

export function getConfiguredEmailTransport(): "resend" | "smtp" | "webhook" | "local_preview" {
  if (process.env.RESEND_API_KEY) return "resend";
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) return "smtp";
  if (process.env.SMTP_WEBHOOK_URL) return "webhook";
  return "local_preview";
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function sendCredentialsEmail(
  params: CredentialsEmailParams
): Promise<CredentialsEmailResult> {
  const to = params.to.trim().toLowerCase();
  const recipientName = params.recipientName.trim();
  const roleLabel = params.roleLabel.trim();
  const initialPassword = params.initialPassword;
  const lang = params.lang === "en" ? "en" : "fr";
  const isReset = Boolean(params.isReset);
  const loginUrl =
    params.loginUrl || `${process.env.NEXT_PUBLIC_APP_URL || "https://keyce-life.vercel.app"}/auth`;

  const subject =
    lang === "en"
      ? isReset
        ? "[KEYCE LIFE] Your password has been reset"
        : "[KEYCE LIFE] Your initial account credentials"
      : isReset
      ? "[KEYCE LIFE] Réinitialisation de votre mot de passe"
      : "[KEYCE LIFE] Vos identifiants initiaux de connexion";

  const textBody =
    lang === "en"
      ? `Hello ${recipientName},\n\n${
          isReset
            ? "An administrator has reset your KEYCE LIFE password."
            : "An administrator has created your KEYCE LIFE account."
        }\n\nRole: ${roleLabel}\nLogin email: ${to}\nTemporary password: ${initialPassword}\nSign-in portal: ${loginUrl}\n\nFor security, please sign in and update your password immediately in My Profile > Security.\n\n— KEYCE CAMPUS LIFE Administration`
      : `Bonjour ${recipientName},\n\n${
          isReset
            ? "Un administrateur a réinitialisé votre mot de passe sur KEYCE LIFE."
            : "Un administrateur vient de créer votre compte sur la plateforme KEYCE LIFE."
        }\n\nRôle attribué : ${roleLabel}\nIdentifiant (email) : ${to}\nMot de passe initial : ${initialPassword}\nPortail de connexion : ${loginUrl}\n\nPar sécurité, connectez-vous et modifiez immédiatement ce mot de passe dans Mon Profil > Sécurité.\n\n— Administration KEYCE CAMPUS LIFE`;

  const htmlBody = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
      <div style="background:#172554;color:#ffffff;padding:20px 24px;border-radius:16px 16px 0 0;">
        <strong style="font-size:18px;letter-spacing:-0.02em;">KEYCE LIFE</strong>
        <div style="font-size:11px;letter-spacing:0.14em;color:#67e8f9;text-transform:uppercase;margin-top:4px;">KEYCE Informatique &amp; IA</div>
      </div>
      <div style="background:#ffffff;padding:24px;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 16px 16px;">
        <p style="margin-top:0;font-size:14px;">${
          lang === "en"
            ? `Hello <strong>${escapeHtml(recipientName)}</strong>,`
            : `Bonjour <strong>${escapeHtml(recipientName)}</strong>,`
        }</p>
        <p style="font-size:14px;color:#475569;line-height:1.6;">
          ${
            lang === "en"
              ? isReset
                ? "An administrator has reset your KEYCE LIFE password."
                : "An administrator has created your account on KEYCE LIFE."
              : isReset
              ? "Un administrateur a réinitialisé votre mot de passe sur la plateforme KEYCE LIFE."
              : "Un administrateur vient de créer votre compte sur la plateforme KEYCE LIFE."
          }
        </p>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:16px;margin:18px 0;font-size:13px;">
          <div><strong>${lang === "en" ? "Role" : "Rôle"} :</strong> ${escapeHtml(roleLabel)}</div>
          <div style="margin-top:6px;"><strong>${lang === "en" ? "Login ID" : "Identifiant"} :</strong> <code>${escapeHtml(to)}</code></div>
          <div style="margin-top:6px;"><strong>${lang === "en" ? "Temporary password" : "Mot de passe initial"} :</strong> <code style="background:#ede9fe;color:#5b21b6;padding:2px 6px;border-radius:6px;font-weight:700;">${escapeHtml(initialPassword)}</code></div>
        </div>
        <p style="margin:20px 0;">
          <a href="${escapeHtml(loginUrl)}" style="display:inline-block;background:#6d28d9;color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;padding:10px 18px;border-radius:10px;">
            ${lang === "en" ? "Sign in to KEYCE LIFE" : "Se connecter à KEYCE LIFE"}
          </a>
        </p>
        <p style="font-size:12px;color:#64748b;margin-bottom:0;">
          ${
            lang === "en"
              ? "Please change this temporary password immediately after signing in via My Profile > Security."
              : "Modifiez ce mot de passe temporaire dès votre première connexion via Mon Profil > Sécurité."
          }
        </p>
      </div>
    </div>
  `;

  const fromAddress = process.env.EMAIL_FROM || process.env.SMTP_USER || "KEYCE LIFE <onboarding@resend.dev>";

  // 1. Resend API
  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [to],
          subject,
          text: textBody,
          html: htmlBody,
        }),
      });
      if (res.ok) {
        return { delivered: true, deliveryMode: "resend", subject, body: textBody };
      }
    } catch {
      // Fall through to next configured provider
    }
  }

  // 2. Direct SMTP (Gmail App Password, Brevo, university SMTP, Mailgun, etc.)
  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  if (smtpHost && smtpUser && smtpPass) {
    try {
      const port = Number(process.env.SMTP_PORT || 587);
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port,
        secure: port === 465,
        requireTLS: port === 587,
        connectionTimeout: 12000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
        auth: { user: smtpUser, pass: smtpPass },
      });
      await transporter.sendMail({
        from: fromAddress,
        to,
        subject,
        text: textBody,
        html: htmlBody,
      });
      return { delivered: true, deliveryMode: "smtp", subject, body: textBody };
    } catch (err) {
      console.error("[KEYCE LIFE Mailer] SMTP delivery failed:", err instanceof Error ? err.message : err);
      // Fall through to webhook or preview
    }
  }

  // 3. Generic SMTP webhook relay
  const webhookUrl = process.env.SMTP_WEBHOOK_URL;
  if (webhookUrl) {
    try {
      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to, subject, text: textBody, html: htmlBody }),
      });
      if (res.ok) {
        return { delivered: true, deliveryMode: "webhook", subject, body: textBody };
      }
    } catch {
      // Fall through to transparent preview
    }
  }

  return {
    delivered: false,
    deliveryMode: "local_preview",
    subject,
    body: textBody,
  };
}
