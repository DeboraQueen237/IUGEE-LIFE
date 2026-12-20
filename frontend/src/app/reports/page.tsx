"use client";

import React, { useMemo } from "react";
import { BarChart3, Download, Lock, Users, Wallet } from "lucide-react";
import { useIugeeLife } from "@/context/KeyceLifeContext";
import { useI18n } from "@/i18n/I18nContext";
import { SvgBarList } from "@/components/BrandSvgs";
import { PageHeader, StatCard, clubDimensionMeta } from "@/components/UiPrimitives";
import { formatFcfa, isGovernance } from "@/lib/rules";

export default function ReportsPage() {
  const { t } = useI18n();
  const { currentUser, users, schools, clubs, events, attendances, budgets, surveyResponses } = useIugeeLife();

  const allowed = isGovernance(currentUser.role) || currentUser.role === "treasurer";

  const pillarBars = useMemo(
    () =>
      (["leisure", "creative", "academic", "impact"] as const).map((dim) => ({
        label: clubDimensionMeta(dim).label,
        value: clubs.filter((c) => c.dimension === dim).length,
        color: clubDimensionMeta(dim).hex,
        hint: t("club(s)"),
      })),
    [clubs, t]
  );

  const schoolBars = useMemo(() => {
    return schools.map((s) => ({
      label: s.name,
      value: users.filter((u) => u.schoolId === s.id || u.schoolName === s.name).length,
      color: "#0F2744",
      hint: t("membre(s)"),
    }));
  }, [schools, users, t]);

  const budgetTotal = budgets.reduce((s, b) => s + b.approvedFcfa, 0);
  const paidTotal = budgets.reduce((s, b) => s + b.paidFcfa, 0);
  const completedReports = events.filter((e) => e.report);
  const avgSatisfaction =
    completedReports.length === 0
      ? "—"
      : `${(completedReports.reduce((s, e) => s + (e.report?.satisfactionScore ?? 0), 0) / completedReports.length).toFixed(1)}/5`;

  if (!allowed) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow={t("Accès restreint")} title={t("Rapports & Indicateurs")} subtitle={t("Réservé à la coordination, au BDE, à l'administration et à la trésorerie.")} />
        <div className="surface-card rounded-2xl p-6 max-w-xl flex items-start gap-3 text-xs border-l-4 border-l-[#0F2744]">
          <Lock className="w-5 h-5 shrink-0" />
          <p>{t("Ces indicateurs agrégés sont réservés aux équipes de pilotage.")}</p>
        </div>
      </div>
    );
  }

  const exportCsv = () => {
    const rows = [
      [t("Indicateur"), t("Valeur")],
      [t("Écoles IUGEE"), schools.length],
      [t("Utilisateurs actifs"), users.filter((u) => u.isActive).length],
      [t("Clubs actifs / pilotes"), clubs.filter((c) => c.status === "active" || c.status === "pilot").length],
      [t("Activités publiées"), events.length],
      [t("Présences enregistrées"), attendances.length],
      [t("Réponses enquête d'intérêt"), surveyResponses.length],
      [t("Budget approuvé FCFA"), budgetTotal],
      [t("Budget décaissé FCFA"), paidTotal],
      [t("Satisfaction moyenne"), avgSatisfaction],
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `iugee-life-rapport-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Pilotage Agrégé • Sans Classement Humiliant")}
        title={t("Rapports & Indicateurs de Réussite")}
        subtitle={t("Mesurez l'équilibre loisirs/création/académique/impact, la diversité inter-écoles, la satisfaction, les présences et le respect budgétaire.")}
        actions={
          <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2744] hover:bg-[#0D9488] text-white px-4 py-2 text-xs font-bold cursor-pointer">
            <Download className="w-4 h-4" /> {t("Exporter CSV")}
          </button>
        }
      />

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label={t("Clubs actifs / pilotes")} value={clubs.filter((c) => c.status === "active" || c.status === "pilot").length} hint={t("{n} clubs au total", { n: clubs.length })} icon={<Users className="w-5 h-5" />} accent="teal" />
        <StatCard label={t("Réponses enquête")} value={surveyResponses.length} hint={t("Intérêt réel vérifié")} icon={<BarChart3 className="w-5 h-5" />} accent="cyan" />
        <StatCard label={t("Satisfaction moyenne")} value={avgSatisfaction} hint={t("{n} fiche(s) bilan", { n: completedReports.length })} icon={<BarChart3 className="w-5 h-5" />} accent="amber" />
        <StatCard label={t("Exécution budget")} value={budgetTotal > 0 ? `${Math.round((paidTotal / budgetTotal) * 100)}%` : "0%"} hint={formatFcfa(paidTotal)} icon={<Wallet className="w-5 h-5" />} accent="navy" />
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="surface-card rounded-3xl p-6 space-y-4">
          <h2 className="text-base font-extrabold">{t("Équilibre des 4 piliers")}</h2>
          <SvgBarList items={pillarBars} />
        </div>
        <div className="surface-card rounded-3xl p-6 space-y-4">
          <h2 className="text-base font-extrabold">{t("Représentation par école IUGEE")}</h2>
          {schoolBars.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">{t("Ajoutez vos écoles dans Administration > Écoles IUGEE pour suivre la répartition.")}</p>
          ) : (
            <SvgBarList items={schoolBars} />
          )}
        </div>
      </section>

      <div className="surface-card rounded-2xl p-4 text-xs text-slate-500 border-l-4 border-l-[#0D9488]">
        {t("Engagement éthique IUGEE LIFE : aucun classement nominatif humiliant et aucune publication de listes d'absences individuelles.")}
      </div>
    </div>
  );
}
