"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useKeyceLife } from "@/context/KeyceLifeContext";
import { useI18n } from "@/i18n/I18nContext";

/** The authentication screen is full-bleed (no sidebar); everything else uses the app shell. */
export function ShellGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "";
  const { toasts, dismissToast } = useKeyceLife();
  const { t } = useI18n();

  if (pathname.startsWith("/auth")) {
    return (
      <>
        {children}
        <div className="fixed bottom-5 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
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
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-slate-900 dark:text-white">{toast.title}</p>
                {toast.detail && <p className="text-xs text-slate-600 dark:text-slate-400">{toast.detail}</p>}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label={t("Fermer la notification")}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </>
    );
  }

  return <AppShell>{children}</AppShell>;
}
