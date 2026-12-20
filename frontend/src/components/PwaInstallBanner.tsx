"use client";

import React, { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { useI18n } from "@/i18n/I18nContext";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaInstallBanner() {
  const { t } = useI18n();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (!deferredPrompt || dismissed) return null;

  return (
    <div className="mb-5 surface-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-l-4 border-l-[#0D9488] no-print">
      <div className="space-y-0.5">
        <p className="text-xs font-bold uppercase tracking-wider text-[#0D9488] dark:text-teal-400">
          {t("Application Progressive (PWA)")}
        </p>
        <p className="text-sm text-slate-700 dark:text-slate-200">
          {t("Installez IUGEE LIFE sur votre écran d'accueil pour un accès rapide à vos clubs, activités et QR Campus Pass.")}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={async () => {
            await deferredPrompt.prompt();
            await deferredPrompt.userChoice;
            setDeferredPrompt(null);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F2744] hover:bg-[#0D9488] text-white px-4 py-2 text-xs font-semibold transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4" />
          {t("Installer l'application")}
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label={t("Fermer la bannière PWA")}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
