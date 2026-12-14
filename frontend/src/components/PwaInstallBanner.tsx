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

  const handleInstall = async () => {
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setDeferredPrompt(null);
    }
  };

  return (
    <div className="mb-5 rounded-2xl bg-gradient-to-r from-[#172554] to-[#6D28D9] text-white p-4 flex flex-wrap items-center justify-between gap-3 shadow-md no-print">
      <div className="space-y-0.5">
        <p className="text-xs font-extrabold tracking-wide uppercase text-cyan-300">
          {t("Application Progressive (PWA)")}
        </p>
        <p className="text-xs sm:text-sm font-medium">
          {t("Installez KEYCE LIFE sur votre écran d'accueil pour un accès rapide à vos clubs et votre QR Campus Pass.")}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleInstall}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white text-[#172554] hover:bg-cyan-50 px-3.5 py-2 text-xs font-bold cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          {t("Installer l'application")}
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="rounded-lg p-1.5 hover:bg-white/15 cursor-pointer"
          aria-label={t("Fermer la bannière PWA")}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
