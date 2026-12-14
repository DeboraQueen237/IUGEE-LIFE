"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  Download,
  FileSpreadsheet,
  Lock,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { useKeyceLife } from "@/context/KeyceLifeContext";
import { useI18n } from "@/i18n/I18nContext";
import { PageHeader, StatCard, StatusBadge, roleBadgeTone } from "@/components/UiPrimitives";
import { formatDateFr, isGovernance } from "@/lib/rules";
import type { AuditLogEntry, UserRole } from "@/types";

export default function AdminAuditPage() {
  const { t } = useI18n();
  const {
    currentUser,
    users,
    clubs,
    events,
    expenses,
    transactions,
    auditLogs,
    updateUserRole,
    resetDemoState,
    pushToast,
  } = useKeyceLife();

  const [severityFilter, setSeverityFilter] = useState<AuditLogEntry["severity"] | "all">("all");
  const [query, setQuery] = useState("");

  const hasAccess = isGovernance(currentUser.role);

  const severityCounts = useMemo(() => {
    return {
      all: auditLogs.length,
      finance: auditLogs.filter((l) => l.severity === "finance").length,
      governance: auditLogs.filter((l) => l.severity === "governance").length,
      security: auditLogs.filter((l) => l.severity === "security").length,
      info: auditLogs.filter((l) => l.severity === "info").length,
    };
  }, [auditLogs]);

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return auditLogs.filter((l) => {
      if (severityFilter !== "all" && l.severity !== severityFilter) return false;
      if (
        q &&
        !`${l.action} ${l.actorName} ${l.summary} ${t(l.summary)} ${l.entityType} ${l.entityId}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [auditLogs, severityFilter, query, t]);

  if (!hasAccess) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow={t("Administration & Journal d'Audit")}
          title={t("Accès réservé à la gouvernance")}
          subtitle={t(
            "Le journal d'audit immuable et la gestion des rôles sont réservés à la coordinatrice, au BDE et au super administrateur."
          )}
        />
        <div className="surface-card rounded-2xl p-6 max-w-xl flex items-start gap-3 text-xs text-slate-600 dark:text-slate-300 border-l-4 border-l-[#172554]">
          <Lock className="w-5 h-5 text-[#172554] dark:text-cyan-400 shrink-0" />
          <p>
            {t(
              "Votre rôle actuel ({role}) ne dispose pas des privilèges d'audit. Sélectionnez le rôle Super Administrateur ou Coordinatrice dans l'en-tête pour inspecter le journal complet.",
              { role: t(currentUser.roleLabel) }
            )}
          </p>
        </div>
      </div>
    );
  }

  const exportBackupJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      exportedBy: currentUser.email,
      stats: {
        users: users.length,
        clubs: clubs.length,
        events: events.length,
        expenses: expenses.length,
        transactions: transactions.length,
        auditLogs: auditLogs.length,
      },
      clubs,
      expenses,
      transactions,
      auditLogs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `keyce-life-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({
      tone: "success",
      title: t("Sauvegarde JSON exportée"),
      detail: t("Copie d'audit prête pour archivage."),
    });
  };

  const exportAuditCsv = () => {
    const rows = [
      [t("Horodatage"), t("Catégorie"), t("Action"), t("Entité"), t("Acteur"), t("Rôle"), t("Résumé")],
      ...filteredLogs.map((l) => [
        l.timestamp,
        l.severity,
        l.action,
        `${l.entityType}#${l.entityId}`,
        l.actorName,
        l.actorRole,
        t(l.summary),
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `keyce-life-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ tone: "success", title: t("Journal d'audit exporté en CSV") });
  };

  const severityStyle = (s: AuditLogEntry["severity"]) => {
    switch (s) {
      case "finance":
        return { border: "border-l-amber-500", dot: "bg-amber-500", badge: "amber" as const, label: t("Finances") };
      case "governance":
        return { border: "border-l-[#6D28D9]", dot: "bg-[#6D28D9]", badge: "violet" as const, label: t("Gouvernance") };
      case "security":
        return { border: "border-l-rose-500", dot: "bg-rose-500", badge: "rose" as const, label: t("Sécurité") };
      default:
        return { border: "border-l-[#0891B2]", dot: "bg-[#0891B2]", badge: "cyan" as const, label: t("Activité") };
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Traçabilité, Rôles & Continuité • Journal Immuable")}
        title={t("Administration & Journal d'Audit")}
        subtitle={t(
          "Consultez toutes les opérations sensibles (validations de clubs, changements de rôles, approbations financières, contre-passations, corrections de présence et modérations)."
        )}
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={exportAuditCsv}
              className="inline-flex items-center gap-1.5 rounded-xl surface-card hover:border-[#0891B2] px-3.5 py-2 text-xs font-bold cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#0891B2]" />
              {t("Export CSV Audit")}
            </button>
            <button
              type="button"
              onClick={exportBackupJson}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#172554] hover:bg-[#6D28D9] text-white px-4 py-2 text-xs font-bold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {t("Sauvegarde JSON")}
            </button>
            <button
              type="button"
              onClick={resetDemoState}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-amber-500 px-3.5 py-2 text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              {t("Réinitialiser démo")}
            </button>
          </div>
        }
      />

      {/* Audit KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label={t("Événements tracés")}
          value={severityCounts.all}
          hint={t("Journal append-only immuable")}
          icon={<Activity className="w-5 h-5" />}
          accent="navy"
        />
        <StatCard
          label={t("Opérations financières")}
          value={severityCounts.finance}
          hint={t("Dépenses, paiements & contre-passations")}
          icon={<Wallet className="w-5 h-5" />}
          accent="amber"
        />
        <StatCard
          label={t("Décisions gouvernance")}
          value={severityCounts.governance}
          hint={t("Clubs, partenaires & KEYCE PRESS")}
          icon={<ShieldCheck className="w-5 h-5" />}
          accent="violet"
        />
        <StatCard
          label={t("Alertes sécurité & rôles")}
          value={severityCounts.security}
          hint={t("Connexions, RBAC & corrections QR")}
          icon={<ShieldAlert className="w-5 h-5" />}
          accent="cyan"
        />
      </section>

      {/* Immutable Audit Log Timeline */}
      <section className="surface-card rounded-3xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#0891B2]" />
              {t("Journal d'Audit Immuable ({n} événements)", { n: filteredLogs.length })}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {t("Chaque action critique est horodatée, attribuée à son acteur et protégée contre toute suppression.")}
            </p>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="audit-search"
              name="auditSearch"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("Filtrer par action, acteur ou entité...")}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-9 pr-3 py-2 text-xs outline-none focus:border-[#0891B2]"
            />
          </div>
        </div>

        {/* Severity Filter Pills */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: "all", label: t("Toutes ({n})", { n: severityCounts.all }) },
              { key: "finance", label: t("Finances ({n})", { n: severityCounts.finance }) },
              { key: "governance", label: t("Gouvernance ({n})", { n: severityCounts.governance }) },
              { key: "security", label: t("Sécurité ({n})", { n: severityCounts.security }) },
              { key: "info", label: t("Activité ({n})", { n: severityCounts.info }) },
            ] as const
          ).map((pill) => (
            <button
              key={pill.key}
              type="button"
              onClick={() => setSeverityFilter(pill.key)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                severityFilter === pill.key
                  ? "bg-[#172554] text-white"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        {/* Styled Audit Feed */}
        <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
          {filteredLogs.map((log) => {
            const st = severityStyle(log.severity);
            const actorUser = users.find((u) => u.id === log.actorId);
            const initials =
              actorUser?.avatarInitials ||
              log.actorName
                .split(" ")
                .map((p) => p[0])
                .join("")
                .slice(0, 2)
                .toUpperCase();

            return (
              <div
                key={log.id}
                className={`rounded-2xl border border-slate-200 dark:border-slate-800 border-l-4 ${st.border} p-4 bg-white dark:bg-slate-900/50 hover:border-slate-300 dark:hover:border-slate-700 transition-colors`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-xs font-bold text-white shrink-0 mt-0.5"
                      style={{ backgroundColor: actorUser?.accentColor ?? "#172554" }}
                    >
                      {initials}
                    </span>
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${st.dot}`} />
                        <code className="font-mono-code text-xs font-bold text-[#172554] dark:text-cyan-300">
                          {log.action}
                        </code>
                        <StatusBadge tone={st.badge}>{st.label}</StatusBadge>
                        <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-mono-code text-slate-500">
                          {log.entityType} #{log.entityId}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                        {t(log.summary)}
                      </p>
                    </div>
                  </div>

                  <div className="sm:text-right text-[11px] shrink-0 pl-12 sm:pl-0">
                    <div className="font-bold text-slate-900 dark:text-white">{log.actorName}</div>
                    <div className="font-mono-code text-slate-500">{formatDateFr(log.timestamp, true)}</div>
                  </div>
                </div>
              </div>
            );
          })}
          {filteredLogs.length === 0 && (
            <div className="py-10 text-center text-xs text-slate-500">
              {t("Aucune entrée d'audit ne correspond à ce filtre.")}
            </div>
          )}
        </div>
      </section>

      {/* Users & Roles Management */}
      <section className="surface-card rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-[#6D28D9]" />
            {t("Comptes & Matrice des 7 Rôles ({n})", { n: users.length })}
          </h2>
          {currentUser.role !== "super_admin" && (
            <StatusBadge tone="slate">{t("Lecture seule (Super Admin requis pour modifier)")}</StatusBadge>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase text-[11px]">
                <th className="py-2.5 pr-3">{t("Utilisateur")}</th>
                <th className="py-2.5 pr-3">{t("Email")}</th>
                <th className="py-2.5 pr-3">{t("Rôle actuel")}</th>
                <th className="py-2.5">{t("Modification rôle (audité)")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-[11px] font-bold text-white shrink-0"
                        style={{ backgroundColor: u.accentColor }}
                      >
                        {u.avatarInitials}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {u.firstName} {u.lastName}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 pr-3 font-mono-code text-slate-500">{u.email}</td>
                  <td className="py-3 pr-3">
                    <StatusBadge tone={roleBadgeTone(u.role)}>{t(u.roleLabel)}</StatusBadge>
                  </td>
                  <td className="py-3">
                    {currentUser.role === "super_admin" ? (
                      <select
                        aria-label={t("Changer rôle de {email}", { email: u.email })}
                        value={u.role}
                        onChange={(e) => updateUserRole(u.id, e.target.value as UserRole)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium"
                      >
                        <option value="student">{t("Étudiant")}</option>
                        <option value="club_president">{t("Président de club")}</option>
                        <option value="club_treasurer">{t("Trésorier de club")}</option>
                        <option value="coordinator">{t("Coordinatrice")}</option>
                        <option value="bde_president">{t("BDE / Président")}</option>
                        <option value="professional">{t("Professionnel / Mentor")}</option>
                        <option value="super_admin">{t("Super Administrateur")}</option>
                      </select>
                    ) : (
                      <span className="text-slate-400">{t("Verrouillé")}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
