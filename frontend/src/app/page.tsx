"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Compass,
  Megaphone,
  Newspaper,
  QrCode,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { useIugeeLife } from "@/context/KeyceLifeContext";
import {
  BudgetStackedBar,
  CampusHeroBackdrop,
  DimensionEmblem,
  InclusionDonutSvg,
} from "@/components/BrandSvgs";
import {
  EmptyStateCard,
  StatCard,
  StatusBadge,
  clubDimensionMeta,
  clubStatusMeta,
} from "@/components/UiPrimitives";
import {
  canManageFinance,
  canViewClubFinance,
  computeClubHealthScore,
  formatDateFr,
  formatFcfa,
  isGovernance,
} from "@/lib/rules";
import { FRIDAY_SCHEDULE } from "@/lib/seedData";
import { useI18n } from "@/i18n/I18nContext";

export default function DashboardPage() {
  const { t } = useI18n();
  const {
    dataMode,
    currentUser,
    users,
    schools,
    clubs,
    memberships,
    events,
    announcements,
    surveys,
    budgets,
    expenses,
    articles,
    justifications,
  } = useIugeeLife();

  const activeClubs = useMemo(
    () => clubs.filter((c) => c.status === "active" || c.status === "pilot"),
    [clubs]
  );
  const avgHealth = useMemo(() => {
    if (activeClubs.length === 0) return 0;
    return Math.round(
      activeClubs.reduce((s, c) => s + computeClubHealthScore(c.health), 0) / activeClubs.length
    );
  }, [activeClubs]);
  const avgFemalePct = useMemo(() => {
    if (activeClubs.length === 0) return 0;
    return Math.round(activeClubs.reduce((s, c) => s + c.femaleParticipationPct, 0) / activeClubs.length);
  }, [activeClubs]);

  const visibleBudgets = useMemo(
    () => budgets.filter((b) => canViewClubFinance(currentUser, b.clubId)),
    [budgets, currentUser]
  );
  const totalBudgetApproved = visibleBudgets.reduce((s, b) => s + b.approvedFcfa, 0);
  const totalBudgetPaid = visibleBudgets.reduce((s, b) => s + b.paidFcfa, 0);
  const totalBudgetCommitted = visibleBudgets.reduce((s, b) => s + b.committedFcfa, 0);

  const pendingClubsCount = clubs.filter(
    (c) => c.status === "submitted" || c.status === "coordinator_reviewed"
  ).length;
  const pendingExpensesCount = expenses.filter(
    (e) =>
      (e.status === "submitted" || e.status === "coordinator_recommended") &&
      canViewClubFinance(currentUser, e.clubId)
  ).length;
  const pendingPressCount = articles.filter(
    (a) => a.moderationStatus === "pending_moderation" || a.moderationStatus === "escalated"
  ).length;
  const pendingJustifCount = justifications.filter(
    (j) => j.reviewStatus === "submitted" || j.reviewStatus === "under_appeal"
  ).length;

  const governanceMode = isGovernance(currentUser.role);
  const financeMode = canManageFinance(currentUser.role);
  const isNeutralEmpty = dataMode === "production" && clubs.length === 0 && events.length === 0;

  const pillarStats = (["leisure", "creative", "academic", "impact"] as const).map((dim) => ({
    dim,
    meta: clubDimensionMeta(dim),
    count: clubs.filter((c) => c.dimension === dim).length,
  }));

  return (
    <div className="space-y-7">
      {/* Executive Welcome Hero */}
      <section className="relative overflow-hidden rounded-3xl iugee-gradient-header text-white p-6 sm:p-8 shadow-lg">
        <CampusHeroBackdrop />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 border border-white/20 px-3 py-1 text-[11px] font-bold text-teal-100">
                <ShieldCheck className="w-3.5 h-3.5" />
                {t(currentUser.roleLabel)}
              </span>
              {currentUser.schoolName && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-300/30 px-3 py-1 text-[11px] font-bold text-amber-200">
                  <Building2 className="w-3.5 h-3.5" />
                  {currentUser.schoolName}
                </span>
              )}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              {t("Bonjour {name}, bienvenue sur IUGEE LIFE", { name: currentUser.firstName })}
            </h1>
            <p className="text-sm text-slate-200/90 leading-relaxed">
              {governanceMode
                ? t("Pilotez les écoles, clubs pilotes, enquêtes étudiantes, activités inter-écoles, finances et modérations depuis un espace centralisé.")
                : t("Découvrez les clubs des 4 piliers, participez à l'enquête inter-écoles, inscrivez-vous aux activités et suivez votre Talent Passport.")}
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Link
                href="/clubs"
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 px-4 py-2 text-xs font-extrabold transition"
              >
                <Users className="w-3.5 h-3.5" />
                {t("Explorer les clubs")}
              </Link>
              <Link
                href="/discovery"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 text-white px-4 py-2 text-xs font-bold transition"
              >
                <Compass className="w-3.5 h-3.5" />
                {t("Enquête & Découverte")}
              </Link>
              <Link
                href="/passport"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 text-white px-4 py-2 text-xs font-bold transition"
              >
                <QrCode className="w-3.5 h-3.5" />
                {t("Mon QR Pass")}
              </Link>
            </div>
          </div>

          <div className="hidden sm:grid grid-cols-2 gap-3 shrink-0 min-w-[260px]">
            <div className="rounded-2xl bg-white/10 border border-white/15 p-3.5 backdrop-blur-xs">
              <p className="text-[10px] font-bold uppercase tracking-wider text-teal-200">{t("Écoles")}</p>
              <p className="text-2xl font-extrabold font-mono-code mt-0.5">{schools.length}</p>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/15 p-3.5 backdrop-blur-xs">
              <p className="text-[10px] font-bold uppercase tracking-wider text-teal-200">{t("Clubs")}</p>
              <p className="text-2xl font-extrabold font-mono-code mt-0.5">{clubs.length}</p>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/15 p-3.5 backdrop-blur-xs">
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-200">{t("Activités")}</p>
              <p className="text-2xl font-extrabold font-mono-code mt-0.5">{events.length}</p>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/15 p-3.5 backdrop-blur-xs">
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-200">{t("Comptes")}</p>
              <p className="text-2xl font-extrabold font-mono-code mt-0.5">{users.length}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Guided 5-step Launch Roadmap when Production Neutral Base is empty */}
      {isNeutralEmpty && governanceMode && (
        <section className="surface-card rounded-3xl p-6 sm:p-7 space-y-5 border-l-4 border-l-[#0D9488]">
          <div className="space-y-1">
            <StatusBadge tone="teal">{t("Base Neutre PostgreSQL — Zéro donnée fictive")}</StatusBadge>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white pt-1">
              {t("Déployez votre programme IUGEE LIFE en 5 étapes")}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              {t("Suivez la méthode progressive inter-écoles : écoles officielles, équipe, enquête d'intérêt, clubs pilotes et calendrier.")}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              { num: "01", title: t("Écoles IUGEE"), desc: t("Enregistrez les écoles officielles de Yaoundé."), href: "/admin", done: schools.length > 0 },
              { num: "02", title: t("Équipe & Rôles"), desc: t("Créez BDE, coordination, modérateurs et étudiants."), href: "/admin", done: users.length > 2 },
              { num: "03", title: t("Enquête d'intérêt"), desc: t("Consultez les étudiants avant de lancer."), href: "/discovery", done: surveys.length > 0 },
              { num: "04", title: t("Clubs pilotes"), desc: t("Ouvrez vos premiers clubs équilibrés."), href: "/clubs", done: clubs.length > 0 },
              { num: "05", title: t("Calendrier & QR"), desc: t("Planifiez la journée découverte."), href: "/events", done: events.length > 0 },
            ].map((s) => (
              <Link
                key={s.num}
                href={s.href}
                className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-4 hover:border-[#0D9488] transition flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-code text-xs font-extrabold text-[#0D9488]">{s.num}</span>
                    {s.done && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white group-hover:text-[#0D9488]">
                    {s.title}
                  </h3>
                  <p className="text-[11px] text-slate-500 leading-relaxed">{s.desc}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0F2744] dark:text-teal-300">
                  {t("Ouvrir")} <ArrowRight className="w-3 h-3" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* KPI Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label={t("Clubs actifs / pilotes")}
          value={activeClubs.length}
          hint={t("{n} en attente de décision", { n: pendingClubsCount })}
          icon={<Users className="w-5 h-5" />}
          accent="teal"
        />
        <StatCard
          label={t("Activités publiées")}
          value={events.filter((e) => e.status === "published" || e.status === "completed").length}
          hint={t("{n} justificatif(s) à traiter", { n: pendingJustifCount })}
          icon={<Calendar className="w-5 h-5" />}
          accent="amber"
        />
        {financeMode ? (
          <StatCard
            label={t("Budget approuvé")}
            value={formatFcfa(totalBudgetApproved)}
            hint={t("{n} demande(s) en cours", { n: pendingExpensesCount })}
            icon={<Wallet className="w-5 h-5" />}
            accent="navy"
          />
        ) : (
          <StatCard
            label={t("Mes adhésions")}
            value={memberships.filter((m) => m.studentId === currentUser.id).length}
            hint={t("Multi-clubs inter-écoles")}
            icon={<Sparkles className="w-5 h-5" />}
            accent="violet"
          />
        )}
        <StatCard
          label={governanceMode ? t("Modération PRESS") : t("Score santé moyen")}
          value={governanceMode ? pendingPressCount : `${avgHealth}/100`}
          hint={governanceMode ? t("Soumissions en file") : t("Critères objectifs transparents")}
          icon={governanceMode ? <Newspaper className="w-5 h-5" /> : <BarChart3 className="w-5 h-5" />}
          accent="emerald"
        />
      </section>

      {/* 4 Balanced Pillars Overview */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {pillarStats.map(({ dim, meta, count }) => (
          <Link
            key={dim}
            href={`/clubs?pillar=${dim}`}
            className="surface-card rounded-2xl p-4 flex items-center gap-3.5 hover:border-[#0D9488] transition"
          >
            <span
              className="rounded-xl p-2.5 shrink-0"
              style={{ backgroundColor: `${meta.hex}18`, color: meta.hex }}
            >
              <DimensionEmblem dimension={dim} className="w-5 h-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">{meta.label}</p>
              <p className="text-[11px] text-slate-500">
                {t("{n} club(s) recensé(s)", { n: count })}
              </p>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-300 shrink-0" />
          </Link>
        ))}
      </section>

      {/* Announcements + Upcoming Events / Finance Summary */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-5">
          {announcements.length > 0 && (
            <div className="surface-card rounded-2xl p-5 space-y-3 border-l-4 border-l-[#D97706]">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-[#D97706]" />
                {t("Annonces récentes")}
              </h2>
              <div className="space-y-2.5">
                {announcements.slice(0, 3).map((a) => (
                  <div key={a.id} className="rounded-xl bg-slate-50 dark:bg-slate-900/50 p-3 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">{a.title}</span>
                      <StatusBadge tone="amber">{a.targetLabel}</StatusBadge>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{a.body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="surface-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#0D9488]" />
                {t("Prochaines activités inter-écoles")}
              </h2>
              <Link href="/events" className="text-xs font-bold text-[#0D9488] hover:underline">
                {t("Voir le calendrier")}
              </Link>
            </div>
            {events.length === 0 ? (
              <EmptyStateCard
                icon={<Calendar className="w-6 h-6" />}
                title={t("Aucune activité programmée")}
                description={t("Planifiez votre journée découverte ou votre premier atelier du vendredi.")}
                action={
                  <Link
                    href="/events"
                    className="rounded-xl bg-[#0F2744] hover:bg-[#0D9488] text-white px-4 py-2 text-xs font-bold"
                  >
                    {t("Planifier une activité")}
                  </Link>
                }
              />
            ) : (
              <div className="space-y-2.5">
                {events.slice(0, 4).map((evt) => (
                  <Link
                    key={evt.id}
                    href="/events"
                    className="block rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 hover:border-[#0D9488] transition"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">{t(evt.title)}</span>
                      <div className="flex items-center gap-1.5">
                        {evt.isDropIn && <StatusBadge tone="sky">{t("Drop-in")}</StatusBadge>}
                        <StatusBadge tone={evt.isMandatory ? "amber" : "teal"}>
                          {evt.isMandatory ? t("Obligatoire") : t("Volontaire")}
                        </StatusBadge>
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {formatDateFr(evt.startsAt, true)} • {evt.venue} • {evt.registeredUserIds.length}/{evt.capacity}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          {financeMode && (
            <div className="surface-card rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-[#0F2744] dark:text-teal-300" />
                  {t("Exécution budgétaire")}
                </h2>
                <Link href="/finance" className="text-xs font-bold text-[#0D9488] hover:underline">
                  {t("Détails")}
                </Link>
              </div>
              <BudgetStackedBar
                approved={Math.max(1, totalBudgetApproved)}
                committed={totalBudgetCommitted}
                paid={totalBudgetPaid}
              />
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div>
                  <span className="block text-slate-500 text-[10px]">{t("Approuvé")}</span>
                  <span className="font-mono-code font-bold">{formatFcfa(totalBudgetApproved)}</span>
                </div>
                <div>
                  <span className="block text-slate-500 text-[10px]">{t("Engagé")}</span>
                  <span className="font-mono-code font-bold text-amber-600">{formatFcfa(totalBudgetCommitted)}</span>
                </div>
                <div>
                  <span className="block text-slate-500 text-[10px]">{t("Payé")}</span>
                  <span className="font-mono-code font-bold text-emerald-600">{formatFcfa(totalBudgetPaid)}</span>
                </div>
              </div>
            </div>
          )}

          <div className="surface-card rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-[#0D9488]" />
              {t("Format type — Vendredis IUGEE")}
            </h2>
            <div className="space-y-2">
              {FRIDAY_SCHEDULE.map((slot) => (
                <div key={slot.slot} className="flex items-start justify-between gap-3 text-xs border-b border-slate-100 dark:border-slate-800 pb-2 last:border-none last:pb-0">
                  <div>
                    <p className="font-mono-code font-bold text-[#0D9488]">{slot.slot}</p>
                    <p className="text-slate-600 dark:text-slate-300">{t(slot.label)}</p>
                  </div>
                  <StatusBadge tone="slate">{t(slot.focus)}</StatusBadge>
                </div>
              ))}
            </div>
          </div>

          {activeClubs.length > 0 && (
            <div className="surface-card rounded-2xl p-5 flex items-center gap-4">
              <InclusionDonutSvg percentage={avgFemalePct} />
              <div className="space-y-1 min-w-0">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {t("Participation féminine moyenne")}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {t("Suivi d'inclusion inter-écoles (sans classement nominatif).")}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {activeClubs.slice(0, 2).map((c) => {
                    const sm = clubStatusMeta(c.status);
                    return <StatusBadge key={c.id} tone={sm.tone}>{c.name}</StatusBadge>;
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
