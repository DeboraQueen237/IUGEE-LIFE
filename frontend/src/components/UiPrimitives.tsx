"use client";

import React from "react";
import type { ClubDimension, ClubStatus, ExpenseStatus, ModerationStatus, UserRole } from "@/types";
import { translate as t } from "@/i18n/core";

export function StatusBadge({
  tone = "slate",
  children,
}: {
  tone?: "navy" | "violet" | "cyan" | "amber" | "emerald" | "rose" | "slate";
  children: React.ReactNode;
}) {
  const styles: Record<string, string> = {
    navy: "bg-[#172554]/10 text-[#172554] dark:bg-indigo-500/20 dark:text-indigo-200 border-[#172554]/20",
    violet: "bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-200 border-violet-200 dark:border-violet-500/30",
    cyan: "bg-cyan-100 text-cyan-800 dark:bg-cyan-500/20 dark:text-cyan-200 border-cyan-200 dark:border-cyan-500/30",
    amber: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200 border-amber-200 dark:border-amber-500/30",
    emerald: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200 border-emerald-200 dark:border-emerald-500/30",
    rose: "bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200 border-rose-200 dark:border-rose-500/30",
    slate: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-tight ${styles[tone]}`}
    >
      {children}
    </span>
  );
}

export function clubDimensionMeta(dim: ClubDimension) {
  const map: Record<
    ClubDimension,
    { label: string; short: string; tone: "cyan" | "amber" | "violet" | "emerald"; hex: string }
  > = {
    tech: { label: "Tech & Innovation", short: "Tech", tone: "cyan", hex: "#0891B2" },
    business: { label: "Business & Career", short: "Business", tone: "amber", hex: "#D97706" },
    culture: { label: "Culture & Media", short: "Culture", tone: "violet", hex: "#6D28D9" },
    wellness: { label: "Wellness & Community", short: "Impact", tone: "emerald", hex: "#059669" },
  };
  return map[dim];
}

export function clubStatusMeta(status: ClubStatus) {
  const map: Record<ClubStatus, { label: string; tone: "emerald" | "amber" | "cyan" | "rose" | "slate" }> = {
    active: { label: t("Actif"), tone: "emerald" },
    submitted: { label: t("Soumis (Coordinatrice)"), tone: "amber" },
    changes_requested: { label: t("Corrections demandées"), tone: "rose" },
    coordinator_reviewed: { label: t("Recommandé (BDE)"), tone: "cyan" },
    rejected: { label: t("Refusé"), tone: "rose" },
    suspended: { label: t("Suspendu"), tone: "amber" },
    archived: { label: t("Archivé"), tone: "slate" },
  };
  return map[status];
}

export function expenseStatusMeta(status: ExpenseStatus) {
  const map: Record<ExpenseStatus, { label: string; tone: "amber" | "cyan" | "violet" | "emerald" | "rose" | "slate" }> = {
    submitted: { label: t("Soumise"), tone: "amber" },
    coordinator_recommended: { label: t("Recommandée"), tone: "cyan" },
    approved: { label: t("Approuvée BDE"), tone: "violet" },
    rejected: { label: t("Rejetée"), tone: "rose" },
    paid: { label: t("Payée"), tone: "emerald" },
    closed: { label: t("Clôturée & Auditée"), tone: "emerald" },
  };
  return map[status];
}

export function moderationStatusMeta(status: ModerationStatus) {
  const map: Record<ModerationStatus, { label: string; tone: "amber" | "emerald" | "rose" | "slate" }> = {
    pending_moderation: { label: t("En attente de modération"), tone: "amber" },
    published: { label: t("Publié"), tone: "emerald" },
    rejected: { label: t("Refusé"), tone: "rose" },
    retracted: { label: t("Retiré"), tone: "slate" },
  };
  return map[status];
}

export function roleBadgeTone(role: UserRole): "navy" | "violet" | "cyan" | "amber" | "emerald" | "slate" {
  switch (role) {
    case "super_admin":
      return "navy";
    case "bde_president":
      return "navy";
    case "coordinator":
      return "violet";
    case "club_president":
      return "violet";
    case "club_treasurer":
      return "amber";
    case "professional":
      return "emerald";
    default:
      return "cyan";
  }
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: string;
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between pb-6 border-b border-slate-200 dark:border-slate-800">
      <div className="space-y-1.5">
        {eyebrow && (
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#6D28D9] dark:text-violet-400">
            {eyebrow}
          </p>
        )}
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          {title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
          {subtitle}
        </p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  accent = "navy",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: React.ReactNode;
  accent?: "navy" | "violet" | "cyan" | "amber" | "emerald";
}) {
  const iconBg: Record<string, string> = {
    navy: "bg-[#172554]/10 text-[#172554] dark:bg-indigo-500/20 dark:text-indigo-300",
    violet: "bg-violet-100 text-[#6D28D9] dark:bg-violet-500/20 dark:text-violet-300",
    cyan: "bg-cyan-100 text-[#0891B2] dark:bg-cyan-500/20 dark:text-cyan-300",
    amber: "bg-amber-100 text-[#D97706] dark:bg-amber-500/20 dark:text-amber-300",
    emerald: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  };
  return (
    <div className="surface-card rounded-2xl p-5 flex items-start justify-between gap-4 transition-transform duration-200 hover:-translate-y-0.5">
      <div className="space-y-1 min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {label}
        </p>
        <p className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white font-display leading-tight break-words">
          {value}
        </p>
        {hint && <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
      </div>
      <div className={`shrink-0 rounded-xl p-2.5 ${iconBg[accent]}`}>{icon}</div>
    </div>
  );
}
