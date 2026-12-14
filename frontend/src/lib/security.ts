import { translate as t } from "@/i18n/core";

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  valid: boolean;
  checks: {
    minLen: boolean;
    upper: boolean;
    lower: boolean;
    digit: boolean;
    symbol: boolean;
  };
}

export function evaluatePasswordStrength(password: string): PasswordStrength {
  const checks = {
    minLen: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    digit: /[0-9]/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
  };
  const passed = Object.values(checks).filter(Boolean).length;
  const score = (passed <= 1 ? 0 : passed === 2 ? 1 : passed === 3 ? 2 : passed === 4 ? 3 : 4) as
    | 0
    | 1
    | 2
    | 3
    | 4;
  const labels = [t("Très faible"), t("Faible"), t("Moyen"), t("Robuste"), t("Très robuste")];
  const valid = checks.minLen && checks.upper && checks.lower && checks.digit;
  return { score, label: labels[score], valid, checks };
}

export function generateSecurePassword(length = 12): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const symbols = "!@#$%&*";
  const all = upper + lower + digits + symbols;

  const pick = (charset: string, seedByte: number) => charset[seedByte % charset.length];
  const bytes = new Uint8Array(Math.max(12, length) + 4);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = (Date.now() + i * 73) % 256;
  }

  const chars = [
    pick(upper, bytes[0]),
    pick(lower, bytes[1]),
    pick(digits, bytes[2]),
    pick(symbols, bytes[3]),
  ];
  for (let i = 4; i < Math.max(10, length); i++) {
    chars.push(pick(all, bytes[i]));
  }
  // Fisher-Yates shuffle
  for (let i = chars.length - 1; i > 0; i--) {
    const j = bytes[i % bytes.length] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

function generateSalt(): string {
  const bytes = new Uint8Array(12);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = (Date.now() + i * 41) % 256;
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Hachage SHA-256 salé côté navigateur/Node (Web Crypto API) avec repli synchrone sûr si non-HTTPS local.
 */
export async function hashPasswordSalted(
  password: string,
  providedSalt?: string
): Promise<{ hash: string; salt: string }> {
  const salt = providedSalt || generateSalt();
  const input = `keyce-life-v2:${salt}:${password}`;
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest("SHA-256", encoded);
    const hash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
    return { hash, salt };
  }
  // Fallback FNV-1a 128-bit style for insecure HTTP dev contexts without crypto.subtle
  let h1 = 2166136261;
  let h2 = 335903614;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 16777619);
    h2 = Math.imul(h2 ^ (c + i), 16777619);
  }
  return {
    hash: `fb-${(h1 >>> 0).toString(16).padStart(8, "0")}${(h2 >>> 0).toString(16).padStart(8, "0")}`,
    salt,
  };
}

export async function verifyPasswordSalted(
  password: string,
  expectedHash: string,
  salt: string
): Promise<boolean> {
  const { hash } = await hashPasswordSalted(password, salt);
  return hash === expectedHash;
}

/**
 * Valide et compresse une photo de profil publique en carré 256x256 (WebP/JPEG léger).
 */
export async function compressAvatarFile(file: File): Promise<string> {
  const allowed = ["image/jpeg", "image/png", "image/webp"];
  if (!allowed.includes(file.type)) {
    throw new Error(t("Format non supporté. Utilisez JPG, PNG ou WebP."));
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error(t("L'image dépasse 5 Mo. Veuillez choisir un fichier plus léger."));
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(t("Impossible de lire le fichier image.")));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error(t("Fichier image invalide.")));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const dataUrl = canvas.toDataURL("image/webp", 0.85);
        resolve(dataUrl.startsWith("data:image/webp") ? dataUrl : canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
