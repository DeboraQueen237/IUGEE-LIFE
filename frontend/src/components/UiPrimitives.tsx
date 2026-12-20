"use client";

import React from "react";
import type {
  AttendanceStatus,
  ClubDimension,
  ClubStatus,
  ExpenseStatus,
  JustificationStatus,
  ModerationStatus,
  UserRole,
} from "@/types";
import { translate as t } from "@/i18n/core";

export function StatusBadge({
  tone = "slate",
  children,
}: {
  tone?: "navy" | "teal" | "violet" | "sky" | "amber" | "emerald" | "rose" | "slate" | "cyan";
  children: React.ReactNode;
}) {
  const styles: Record<string, string> = {
    navy: "bg-[#0F2744]/10 text-[#0F2744] dark:bg-slate-200/15 dark:text-slate-100 border-[#0F2744]/20 dark:border-slate-500/30",
    teal: "bg-teal-50 text-teal-800 dark:bg-teal-500/20 dark:text-teal-200 border-teal-200 dark:border-teal-500/30",
    violet: "bg-violet-50 text-violet-800 dark:bg-violet-500/20 dark:text-violet-200 border-violet-200 dark:border-violet-500/30",
    sky: "bg-sky-50 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200 border-sky-200 dark:border-sky-500/30",
    cyan: "bg-cyan-50 text-cyan-800 dark:bg-cyan-500/20 dark:text-cyan-200 border-cyan-200 dark:border-cyan-500/30",
    amber: "bg-amber-50 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200 border-amber-200 dark:border-amber-500/30",
    emerald: "bg-emerald-50 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200 border-emerald-200 dark:border-emerald-500/30",
    rose: "bg-rose-50 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200 border-rose-200 dark:border-rose-500/30",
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
    { label: string; short: string; tone: "sky" | "violet" | "teal" | "emerald"; hex: string }
  > = {
    leisure: { label: t("Loisirs & Lien Social"), short: t("Loisirs"), tone: "sky", hex: "#0284C7" },
    creative: { label: t("Créativité & Talents"), short: t("Créativité"), tone: "violet", hex: "#7C3AED" },
    academic: { label: t("Académique & Pro"), short: t("Académique"), tone: "teal", hex: "#0D9488" },
    impact: { label: t("Santé & Impact"), short: t("Impact"), tone: "emerald", hex: "#059669" },
  };
  return map[dim] ?? map.academic;
}

export function clubStatusMeta(status: ClubStatus) {
  const map: Record<ClubStatus, { label: string; tone: "emerald" | "amber" | "teal" | "rose" | "slate" }> = {
    active: { label: t("Actif"), tone: "emerald" },
    pilot: { label: t("Pilote"), tone: "teal" },
    submitted: { label: t("Proposé (En attente)"), tone: "amber" },
    changes_requested: { label: t("Corrections demandées"), tone: "rose" },
    coordinator_reviewed: { label: t("Recommandé (BDE)"), tone: "teal" },
    paused: { label: t("En pause"), tone: "amber" },
    merged: { label: t("Fusionné"), tone: "slate" },
    rejected: { label: t("Refusé"), tone: "rose" },
    suspended: { label: t("Suspendu"), tone: "amber" },
    archived: { label: t("Archivé"), tone: "slate" },
  };
  return map[status] ?? map.submitted;
}

export function expenseStatusMeta(status: ExpenseStatus) {
  const map: Record<ExpenseStatus, { label: string; tone: "amber" | "teal" | "violet" | "emerald" | "rose" | "slate" }> = {
    draft: { label: t("Brouillon"), tone: "slate" },
    submitted: { label: t("Soumise"), tone: "amber" },
    coordinator_recommended: { label: t("Recommandée"), tone: "teal" },
    approved: { label: t("Approuvée"), tone: "violet" },
    rejected: { label: t("Rejetée"), tone: "rose" },
    paid: { label: t("Payée"), tone: "emerald" },
    closed: { label: t("Clôturée & Auditée"), tone: "emerald" },
  };
  return map[status] ?? map.submitted;
}

export function moderationStatusMeta(status: ModerationStatus) {
  const map: Record<ModerationStatus, { label: string; tone: "amber" | "emerald" | "rose" | "slate" | "violet" | "teal" }> = {
    pending_moderation: { label: t("En attente de modération"), tone: "amber" },
    needs_revision: { label: t("Reformulation demandée"), tone: "teal" },
    escalated: { label: t("Escaladé (double examen)"), tone: "violet" },
    published: { label: t("Publié"), tone: "emerald" },
    rejected: { label: t("Refusé"), tone: "rose" },
    retracted: { label: t("Retiré"), tone: "slate" },
  };
  return map[status] ?? map.pending_moderation;
}

export function attendanceStatusMeta(status: AttendanceStatus = "present") {
  const map: Record<AttendanceStatus, { label: string; tone: "emerald" | "amber" | "rose" | "teal" | "violet" }> = {
    present: { label: t("Présent"), tone: "emerald" },
    late: { label: t("Retard"), tone: "amber" },
    absent: { label: t("Absent"), tone: "rose" },
    excused: { label: t("Justifié"), tone: "teal" },
    contested: { label: t("Contesté"), tone: "violet" },
  };
  return map[status] ?? map.present;
}

export function justificationStatusMeta(status: JustificationStatus) {
  const map: Record<JustificationStatus, { label: string; tone: "amber" | "emerald" | "rose" | "violet" | "teal" }> = {
    submitted: { label: t("Déposé"), tone: "amber" },
    excused: { label: t("Justifié"), tone: "emerald" },
    unjustified: { label: t("Non justifié"), tone: "rose" },
    contested: { label: t("Contesté"), tone: "violet" },
    under_appeal: { label: t("En recours"), tone: "teal" },
  };
  return map[status] ?? map.submitted;
}

export function roleBadgeTone(role: UserRole): "navy" | "teal" | "violet" | "sky" | "amber" | "emerald" | "slate" {
  switch (role) {
    case "super_admin":
    case "institution_admin":
      return "navy";
    case "bde_president":
    case "coordinator":
      return "teal";
    case "treasurer":
      return "amber";
    case "whisper_moderator":
      return "violet";
    case "press_editor":
      return "sky";
    case "professional":
      return "emerald";
    default:
      return "slate";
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
      <div className="space-y-1.5 min-w-0">
        {eyebrow && (
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#0D9488] dark:text-teal-400">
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
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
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
  accent?: "navy" | "teal" | "violet" | "cyan" | "amber" | "emerald";
}) {
  const iconBg: Record<string, string> = {
    navy: "bg-[#0F2744]/10 text-[#0F2744] dark:bg-slate-200/15 dark:text-slate-100",
    teal: "bg-teal-100/80 text-[#0D9488] dark:bg-teal-500/20 dark:text-teal-300",
    violet: "bg-violet-100/80 text-[#7C3AED] dark:bg-violet-500/20 dark:text-violet-300",
    cyan: "bg-sky-100/80 text-[#0284C7] dark:bg-sky-500/20 dark:text-sky-300",
    amber: "bg-amber-100/80 text-[#D97706] dark:bg-amber-500/20 dark:text-amber-300",
    emerald: "bg-emerald-100/80 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  };
  return (
    <div className="surface-card rounded-2xl p-5 flex items-start justify-between gap-4 transition-transform duration-200 hover:-translate-y-0.5">
      <div className="space-y-1 min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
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

export function EmptyStateCard({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="surface-card rounded-3xl p-8 sm:p-10 text-center space-y-4 border-dashed">
      <div className="mx-auto w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800/80 text-[#0D9488] flex items-center justify-center">
        {icon}
      </div>
      <div className="space-y-1.5 max-w-md mx-auto">
        <h3 className="text-base font-extrabold text-slate-900 dark:text-white">{title}</h3>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
          {description}
        </p>
      </div>
      {action && <div className="pt-1 flex justify-center">{action}</div>}
    </div>
  );
}
