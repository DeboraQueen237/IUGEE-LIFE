import { EN } from "./dictionary";

export type Lang = "fr" | "en";

export const LANG_STORAGE_KEY = "keyce_life_lang";

let activeLang: Lang = "fr";

export function setActiveLang(lang: Lang): void {
  activeLang = lang;
}

export function getActiveLang(): Lang {
  return activeLang;
}

export function localeTag(lang: Lang = activeLang): string {
  return lang === "en" ? "en-GB" : "fr-FR";
}

/**
 * Translate a French source string. The French text IS the key.
 * - FR: returns the source (with {var} interpolation).
 * - EN: returns the English entry, falls back to the source when missing
 *   (user-generated content, proper nouns, etc.).
 * Placeholders use {name} syntax.
 */
export function translate(fr: string, vars?: Record<string, string | number>): string {
  const base = activeLang === "en" ? EN[fr] ?? fr : fr;
  if (!vars) return base;
  return base.replace(/\{(\w+)\}/g, (_, k: string) => (k in vars ? String(vars[k]) : `{${k}}`));
}
