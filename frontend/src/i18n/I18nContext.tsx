"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { LANG_STORAGE_KEY, localeTag, setActiveLang, translate, type Lang } from "./core";

interface I18nValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  /** Translate a French source string; {name} placeholders are interpolated. */
  t: (fr: string, vars?: Record<string, string | number>) => string;
  locale: string;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("fr");

  // Keep the module-level language in sync *during render* so helpers that call
  // translate() outside React (rules, toasts) always see the current language.
  setActiveLang(lang);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY) as Lang | null;
      if (saved === "fr" || saved === "en") {
        setLangState(saved);
      } else if (navigator.language?.toLowerCase().startsWith("en")) {
        setLangState("en");
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setActiveLang(next);
    setLangState(next);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo<I18nValue>(
    () => ({
      lang,
      setLang,
      t: (fr, vars) => translate(fr, vars),
      locale: localeTag(lang),
    }),
    [lang, setLang]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
