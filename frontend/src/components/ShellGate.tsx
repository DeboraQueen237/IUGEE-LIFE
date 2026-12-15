"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KeyceLogoMark } from "@/components/BrandSvgs";
import { useKeyceLife } from "@/context/KeyceLifeContext";
import { useI18n } from "@/i18n/I18nContext";

/**
 * Protects all application routes client-side (defense-in-depth alongside server middleware)
 * and renders responsive toasts on /auth without clipping on mobile viewports.
 */
export function ShellGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const { isAuthenticated, authLoading, toasts, dismissToast } = useKeyceLife();
  const { t } = useI18n();

  const isAuthRoute = pathname.startsWith("/auth");

  useEffect(() => {
    if (!authLoading && !isAuthenticated && !isAuthRoute) {
      router.replace("/auth");
    }
  }, [authLoading, isAuthenticated, isAuthRoute, router]);

  if (isAuthRoute) {
    return (
      <>
        {children}
        <div
          aria-live="polite"
          className="fixed bottom-4 inset-x-3 sm:inset-x-auto sm:right-5 sm:bottom-5 z-50 flex flex-col gap-2 sm:w-full sm:max-w-sm pointer-events-none"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              role="status"
              className={`pointer-events-auto surface-card rounded-xl border-l-4 p-3.5 shadow-xl flex items-start justify-between gap-3 ${
                toast.tone === "success"
                  ? "border-l-emerald-500"
                  : toast.tone === "error"
                  ? "border-l-rose-500"
                  : toast.tone === "warning"
                  ? "border-l-amber-500"
                  : "border-l-[#0891B2]"
              }`}
            >
              <div className="space-y-0.5 min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-white break-words">{toast.title}</p>
                {toast.detail && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 break-words leading-relaxed">
                    {toast.detail}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label={t("Fermer la notification")}
                className="text-slate-400 hover:text-slate-600 shrink-0 p-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </>
    );
  }

  if (authLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[var(--surface-canvas)] px-4">
        <KeyceLogoMark className="w-12 h-12 animate-pulse" />
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          {t("Vérification de votre session KEYCE LIFE...")}
        </p>
      </div>
    );
  }

  return <AppShell>{children}</AppShell>;
}
