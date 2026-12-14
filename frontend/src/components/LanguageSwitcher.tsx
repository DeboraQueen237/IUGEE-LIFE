"use client";

import React from "react";
import { useI18n } from "@/i18n/I18nContext";

export function LanguageSwitcher({ tone = "light" }: { tone?: "light" | "dark" }) {
  const { lang, setLang, t } = useI18n();
  const base =
    tone === "dark"
      ? "bg-white/10 border-white/20 text-white"
      : "bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300";
  const active =
    tone === "dark" ? "bg-white text-[#172554]" : "bg-[#172554] text-white dark:bg-[#6D28D9]";

  return (
    <div
      role="group"
      aria-label={t("Langue de l'interface")}
      className={`inline-flex items-center rounded-xl border p-0.5 text-[11px] font-bold ${base}`}
    >
      {(["fr", "en"] as const).map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setLang(code)}
          aria-pressed={lang === code}
          className={`rounded-lg px-2.5 py-1 uppercase tracking-wide transition-colors cursor-pointer ${
            lang === code ? active : "opacity-70 hover:opacity-100"
          }`}
        >
          {code}
        </button>
      ))}
    </div>
  );
}
