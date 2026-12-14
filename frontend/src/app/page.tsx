"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Handshake,
  Newspaper,
  QrCode,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { useKeyceLife } from "@/context/KeyceLifeContext";
import {
  BudgetStackedBar,
  CampusHeroBackdrop,
  DimensionEmblem,
  HealthScoreRing,
  InclusionDonutSvg,
} from "@/components/BrandSvgs";
import { StatCard, StatusBadge, clubDimensionMeta, clubStatusMeta, expenseStatusMeta } from "@/components/UiPrimitives";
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
    clubs,
    memberships,
    events,
    budgets,
    expenses,
    articles,
    partners,
    talentPassport,
  } = useKeyceLife();

  const activeClubs = useMemo(() => clubs.filter((c) => c.status === "active"), [clubs]);
  const pilotClubs = useMemo(() => clubs.filter((c) => c.isPilot), [clubs]);
  const pendingClubs = useMemo(
    () => clubs.filter((c) => c.status === "submitted" || c.status === "coordinator_reviewed"),
    [clubs]
  );
  const clubsToFollowUp = useMemo(
    () => activeClubs.filter((c) => computeClubHealthScore(c.health) < 68),
    [activeClubs]
  );

  const avgHealth = useMemo(() => {
    if (activeClubs.length === 0) return 0;
    const sum = activeClubs.reduce((acc, c) => acc + computeClubHealthScore(c.health), 0);
    return Math.round(sum / activeClubs.length);
  }, [activeClubs]);

  const avgFemalePct = useMemo(() => {
    if (activeClubs.length === 0) return 0;
    const sum = activeClubs.reduce((acc, c) => acc + c.femaleParticipationPct, 0);
    return Math.round(sum / activeClubs.length);
  }, [activeClubs]);

  const visibleBudgets = useMemo(
    () => budgets.filter((b) => canViewClubFinance(currentUser, b.clubId)),
    [budgets, currentUser]
  );
  const totalBudgetApproved = visibleBudgets.reduce((s, b) => s + b.approvedFcfa, 0);
  const totalBudgetPaid = visibleBudgets.reduce((s, b) => s + b.paidFcfa, 0);
  const totalBudgetCommitted = visibleBudgets.reduce((s, b) => s + b.committedFcfa, 0);

  const pendingExpenses = useMemo(
    () =>
      expenses.filter(
        (e) =>
          (e.status === "submitted" || e.status === "coordinator_recommended") &&
          canViewClubFinance(currentUser, e.clubId)
      ),
    [expenses, currentUser]
  );

  const pendingPress = useMemo(
    () => articles.filter((a) => a.moderationStatus === "pending_moderation"),
    [articles]
  );

  const myMemberships = useMemo(
    () => memberships.filter((m) => m.studentId === currentUser.id),
    [memberships, currentUser.id]
  );

  const myEvents = useMemo(
    () => events.filter((e) => e.registeredUserIds.includes(currentUser.id)),
    [events, currentUser.id]
  );

  const governanceMode = isGovernance(currentUser.role);
  const financeMode = canManageFinance(currentUser.role);
  const isNeutralEmpty = dataMode === "production" && clubs.length === 0;

  return (
    <div className="space-y-7">
      {/* Guided Setup Banner when Production Neutral Base is fresh */}
      {isNeutralEmpty && (
        <section className="surface-card rounded-3xl p-6 sm:p-8 space-y-6 border-l-4 border-l-[#172554]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <StatusBadge tone="navy">{t("Base Neutre de Production — Données réelles KEYCE")}</StatusBadge>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white pt-1">
                {t("Démarrez votre espace KEYCE CAMPUS LIFE en 4 étapes")}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
                {t(
                  "Aucune donnée fictive n'encombre cet espace. Remplissez directement les comptes, clubs, budgets et événements réels de votre établissement."
                )}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              {
                num: "01",
                title: t("Profil & Sécurité"),
                desc: t("Ajoutez votre photo publique et personnalisez votre mot de passe initial."),
                href: "/profile",
                done: !currentUser.mustChangePassword && Boolean(currentUser.avatarUrl),
              },
              {
                num: "02",
                title: t("Créer les utilisateurs"),
                desc: t("Ajoutez la coordinatrice, le BDE, les présidents et étudiants (email auto)."),
                href: "/admin",
                done: users.length > 1,
              },
              {
                num: "03",
                title: t("Enregistrer vos clubs"),
                desc: t("Créez les clubs réels de KEYCE avec leurs missions, chartes et budgets."),
                href: "/clubs",
                done: clubs.length > 0,
              },
              {
                num: "04",
                title: t("Agenda & Vendredis"),
                desc: t("Planifiez vos premiers ateliers, conférences et QR de présence sans PII."),
                href: "/events",
                done: events.length > 0,
              },
            ].map((step) => (
              <Link
                key={step.num}
                href={step.href}
                className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 p-4 hover:border-[#6D28D9] transition-all flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-code text-xs font-extrabold text-[#6D28D9] dark:text-violet-400">
                      {step.num}
                    </span>
                    {step.done && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white group-hover:text-[#6D28D9] transition-colors">
                    {step.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{step.desc}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0891B2]">
                  {t("Commencer")} <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl keyce-gradient-header p-6 sm:p-8 text-white shadow-xl shadow-indigo-950/15">
        <CampusHeroBackdrop />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 px-3 py-1 text-xs font-semibold text-cyan-200">
                <ShieldCheck className="w-3.5 h-3.5" />
                {t("Vue active : {role}", { role: t(currentUser.roleLabel) })}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-300/30 px-3 py-1 text-xs font-semibold text-amber-200">
                {t("Cohorte Pilote : {n} clubs actifs • Horizon 50 clubs (Juin 2027)", { n: pilotClubs.length })}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight">
              {t("Bonjour {name}, bienvenue sur KEYCE LIFE", { name: currentUser.firstName })}
            </h1>
            <p className="text-sm sm:text-base text-indigo-100/90 leading-relaxed">
              {t("Apprendre. Créer. Oser. Partager. Révéler les talents. Pilotez la vie associative de KEYCE Informatique & IA avec transparence, traçabilité et impact mesurable.")}
              
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link
              href="/discovery"
              className="inline-flex items-center gap-2 rounded-xl bg-white text-[#172554] hover:bg-cyan-50 px-4 py-2.5 text-sm font-bold shadow-md transition-colors"
            >
              <Compass className="w-4 h-4 text-[#6D28D9]" />
              {t("Club Discovery")}
            </Link>
            <Link
              href="/passport"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0891B2] hover:bg-cyan-500 text-white px-4 py-2.5 text-sm font-bold shadow-md transition-colors"
            >
              <QrCode className="w-4 h-4" />
              {t("QR Campus Pass")}
            </Link>
            {governanceMode && (
              <Link
                href="/clubs"
                className="inline-flex items-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white px-4 py-2.5 text-sm font-semibold transition-colors"
              >
                {t("File de validations ({n})", { n: pendingClubs.length + pendingExpenses.length + pendingPress.length })}
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Role-Adapted KPI Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label={t("Clubs actifs")}
          value={`${activeClubs.length} / ${clubs.length}`}
          hint={t("{pilot} clubs pilotes • {pending} en validation", { pilot: pilotClubs.length, pending: pendingClubs.length })}
          icon={<Users className="w-5 h-5" />}
          accent="violet"
        />
        <StatCard
          label={t("Club Health Score moyen")}
          value={`${avgHealth} / 100`}
          hint={t("Activités, présences, livrables & finances")}
          icon={<TrendingUp className="w-5 h-5" />}
          accent="cyan"
        />
        {financeMode ? (
          <StatCard
            label={governanceMode ? t("Enveloppe budgétaire S1") : t("Budget de mes clubs")}
            value={formatFcfa(totalBudgetApproved)}
            hint={t("{paid} payés • {n} demande(s) en attente", { paid: formatFcfa(totalBudgetPaid), n: pendingExpenses.length })}
            icon={<Wallet className="w-5 h-5" />}
            accent="amber"
          />
        ) : (
          <StatCard
            label={t("Mes adhésions actives")}
            value={myMemberships.length}
            hint={t("{n} événement(s) à venir", { n: myEvents.length })}
            icon={<Award className="w-5 h-5" />}
            accent="emerald"
          />
        )}
        <StatCard
          label={currentUser.role === "professional" ? t("Partenaires & Mentors") : t("Prochains événements")}
          value={currentUser.role === "professional" ? partners.length : events.length}
          hint={
            currentUser.role === "professional"
              ? t("Pistes qualifiées & interventions")
              : t("Rendez-vous du vendredi & KEYCE CLUB EXPO")
          }
          icon={currentUser.role === "professional" ? <Handshake className="w-5 h-5" /> : <Calendar className="w-5 h-5" />}
          accent="navy"
        />
      </section>

      {/* Main Bento Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left 2 Columns */}
        <div className="xl:col-span-2 space-y-6">
          {/* Governance / Action Queue */}
          {governanceMode ? (
            <div className="surface-card rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    {t("Centre d'arbitrage & alertes coordination")}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t("Validations en attente et clubs nécessitant un accompagnement ciblé.")}
                  </p>
                </div>
                <StatusBadge tone="violet">
                  {t("{n} actions ouvertes", { n: pendingClubs.length + pendingExpenses.length + pendingPress.length })}
                </StatusBadge>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Pending clubs */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      {t("Candidatures de clubs")}
                    </span>
                    <Link href="/clubs" className="text-xs font-semibold text-[#0891B2] hover:underline">
                      {t("Tout voir")}
                    </Link>
                  </div>
                  {pendingClubs.length === 0 ? (
                    <p className="text-xs text-slate-500 py-2">{t("Aucun dossier club en attente.")}</p>
                  ) : (
                    pendingClubs.map((c) => {
                      const sm = clubStatusMeta(c.status);
                      return (
                        <div
                          key={c.id}
                          className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 dark:bg-slate-900/60 p-2.5"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{t(c.name)}</p>
                            <p className="text-[11px] text-slate-500 truncate">{c.presidentName}</p>
                          </div>
                          <StatusBadge tone={sm.tone}>{t(sm.label)}</StatusBadge>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Pending expenses */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      {t("Demandes de dépenses")}
                    </span>
                    <Link href="/finance" className="text-xs font-semibold text-[#0891B2] hover:underline">
                      {t("Ouvrir finances")}
                    </Link>
                  </div>
                  {pendingExpenses.slice(0, 3).map((e) => {
                    const em = expenseStatusMeta(e.status);
                    return (
                      <div
                        key={e.id}
                        className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 dark:bg-slate-900/60 p-2.5"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {t(e.clubName)} — {formatFcfa(e.amountFcfa)}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">{t(e.activityName)}</p>
                        </div>
                        <StatusBadge tone={em.tone}>{t(em.label)}</StatusBadge>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Clubs à relancer */}
              {clubsToFollowUp.length > 0 && (
                <div className="rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 p-4">
                  <div className="flex items-center gap-2 text-amber-800 dark:text-amber-200 text-xs font-bold mb-2.5">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    {t("Clubs à accompagner / relancer (Health Score inférieur à 68)")}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {clubsToFollowUp.map((c) => (
                      <Link
                        key={c.id}
                        href="/clubs"
                        className="flex items-center justify-between rounded-lg bg-white dark:bg-slate-900 px-3 py-2 border border-amber-200/70 dark:border-amber-500/20 hover:border-amber-400 transition-colors"
                      >
                        <div>
                          <div className="text-xs font-bold text-slate-900 dark:text-white">{t(c.name)}</div>
                          <div className="text-[11px] text-slate-500">{t("Président : {name}", { name: c.presidentName })}</div>
                        </div>
                        <HealthScoreRing score={computeClubHealthScore(c.health)} size={42} strokeWidth={4} />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Student / Club Officer / Mentor Personal Hub */
            <div className="surface-card rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    {currentUser.role === "professional"
                      ? t("Mes interventions & accompagnement")
                      : t("Mon parcours KEYCE CAMPUS LIFE")}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {currentUser.role === "professional"
                      ? t("Retrouvez vos interventions confirmées et les clubs qui sollicitent votre expertise.")
                      : t("Vos clubs actifs, cotisations et progression Talent Passport.")}
                  </p>
                </div>
                <Link
                  href={currentUser.role === "professional" ? "/partners" : "/passport"}
                  className="text-xs font-bold text-[#0891B2] hover:underline flex items-center gap-1"
                >
                  {t("Ouvrir")} <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {currentUser.role === "professional" ? (
                <div className="space-y-3">
                  {partners
                    .flatMap((p) => p.upcomingInterventions.map((i) => ({ ...i, org: p.organization })))
                    .map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800 p-4"
                      >
                        <div>
                          <p className="text-sm font-bold text-slate-900 dark:text-white">{t(item.title)}</p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {t(item.clubName)} • {t(item.org)} • {formatDateFr(item.date)}
                          </p>
                        </div>
                        <StatusBadge tone={item.status === "accepted" ? "emerald" : "amber"}>
                          {item.status === "accepted" ? t("Confirmée") : t("Proposée")}
                        </StatusBadge>
                      </div>
                    ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        {t("Mes clubs ({n})", { n: myMemberships.length })}
                      </span>
                      <Link href="/clubs" className="text-xs font-semibold text-[#0891B2] hover:underline">
                        {t("Explorer")}
                      </Link>
                    </div>
                    {myMemberships.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        {t("Aucune adhésion pour le moment. Essayez Club Discovery pour trouver vos clubs !")}
                      </p>
                    ) : (
                      myMemberships.map((m) => (
                        <div key={m.id} className="flex items-center justify-between rounded-lg bg-slate-50 dark:bg-slate-900/60 p-2.5">
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white">{t(m.clubName)}</p>
                            <p className="text-[11px] font-mono-code text-slate-500">
                              {m.receiptNumber ? t("Reçu {n}", { n: m.receiptNumber }) : t("Vérification trésorier en cours")}
                            </p>
                          </div>
                          <StatusBadge tone={m.feeStatus === "verified" || m.feeStatus === "not_required" ? "emerald" : "amber"}>
                            {m.feeStatus === "pending_verification" ? t("En attente") : t("Actif")}
                          </StatusBadge>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        {t("Talent Passport")}
                      </span>
                      <span className="text-xs font-mono-code font-bold text-[#6D28D9] dark:text-violet-400">
                        {t("{n} h vérifiées", { n: talentPassport.hoursLogged })}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {talentPassport.badges.slice(0, 3).map((b) => (
                        <div key={b.id} className="flex items-center gap-2.5 text-xs">
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                          <span className="font-semibold text-slate-800 dark:text-slate-200">{t(b.title)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Rendez-vous du Vendredi */}
          <div className="surface-card rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {t("Rendez-vous du Vendredi — Rythme Campus")}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t("Programmation type hebdomadaire sans uniformiser les formats propres à chaque club.")}
                </p>
              </div>
              <Link href="/events" className="text-xs font-bold text-[#0891B2] hover:underline flex items-center gap-1">
                {t("Calendrier & QR")} <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {FRIDAY_SCHEDULE.map((item) => (
                <div
                  key={item.slot}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 flex flex-col justify-between gap-2 bg-slate-50/70 dark:bg-slate-900/40"
                >
                  <div className="space-y-1.5">
                    <span
                      className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold font-mono-code text-white"
                      style={{ backgroundColor: item.accent }}
                    >
                      <Clock className="w-3 h-3" />
                      {t(item.slot)}
                    </span>
                    <h3 className="text-xs font-extrabold text-slate-900 dark:text-white leading-snug">
                      {t(item.title)}
                    </h3>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    {t(item.outcome)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* 4 Dimensions Portfolio Overview */}
          <div className="surface-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                {t("Les 4 dimensions KEYCE CAMPUS LIFE")}
              </h2>
              <Link href="/clubs" className="text-xs font-bold text-[#0891B2] hover:underline">
                {t("Catalogue complet ({n})", { n: clubs.length })}
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {(["tech", "business", "culture", "wellness"] as const).map((dim) => {
                const meta = clubDimensionMeta(dim);
                const dimClubs = clubs.filter((c) => c.dimension === dim);
                const dimActive = dimClubs.filter((c) => c.status === "active").length;
                return (
                  <Link
                    key={dim}
                    href={`/clubs?dimension=${dim}`}
                    className="group rounded-xl border border-slate-200 dark:border-slate-800 p-4 hover:border-[#6D28D9] transition-all flex items-start gap-3.5"
                  >
                    <div
                      className="rounded-xl p-2.5 text-white shrink-0"
                      style={{ backgroundColor: meta.hex }}
                    >
                      <DimensionEmblem dimension={dim} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white group-hover:text-[#6D28D9] transition-colors">
                          {t(meta.label)}
                        </h3>
                        <span className="text-xs font-mono-code font-bold text-slate-500">
                          {dimActive}/{dimClubs.length}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
                        {dimClubs.slice(0, 4).map((c) => t(c.name)).join(" • ")}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Sidebar Column */}
        <div className="space-y-6">
          {/* Inclusion & Parity Widget */}
          <div className="surface-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500">
                {t("Inclusion & Women in Tech")}
              </h2>
              <StatusBadge tone="violet">{t("Priorité Campus")}</StatusBadge>
            </div>
            <div className="flex items-center gap-5">
              <InclusionDonutSvg percentage={avgFemalePct} />
              <div className="space-y-1.5">
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {t("Participation féminine moyenne")}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {t("Portée par WOMEN IN TECH - KEYCE (86 %) et les bourses solidaires d'adhésion.")}
                </p>
              </div>
            </div>
            <Link
              href="/clubs?focus=women-in-tech-keyce"
              className="flex items-center justify-center gap-2 w-full rounded-xl bg-violet-50 dark:bg-violet-500/15 hover:bg-violet-100 dark:hover:bg-violet-500/25 text-[#6D28D9] dark:text-violet-300 py-2.5 text-xs font-bold transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {t("Voir le programme WOMEN IN TECH")}
            </Link>
          </div>

          {/* Budget Execution Widget (Finance Roles Only) */}
          {financeMode && (
            <div className="surface-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500">
                  {t("Exécution budgétaire S1")}
                </h2>
                <Link href="/finance" className="text-xs font-bold text-[#0891B2] hover:underline">
                  {t("Détails")}
                </Link>
              </div>
              <BudgetStackedBar
                approved={totalBudgetApproved}
                committed={totalBudgetCommitted}
                paid={totalBudgetPaid}
              />
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-slate-50 dark:bg-slate-900 p-2">
                  <div className="text-[10px] uppercase text-slate-500 font-semibold">{t("Payé")}</div>
                  <div className="text-xs font-bold font-mono-code text-emerald-600">
                    {Math.round(totalBudgetPaid / 1000)}k
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 dark:bg-slate-900 p-2">
                  <div className="text-[10px] uppercase text-slate-500 font-semibold">{t("Engagé")}</div>
                  <div className="text-xs font-bold font-mono-code text-amber-600">
                    {Math.round(totalBudgetCommitted / 1000)}k
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 dark:bg-slate-900 p-2">
                  <div className="text-[10px] uppercase text-slate-500 font-semibold">{t("Solde")}</div>
                  <div className="text-xs font-bold font-mono-code text-[#172554] dark:text-cyan-300">
                    {Math.round(Math.max(0, totalBudgetApproved - totalBudgetPaid - totalBudgetCommitted) / 1000)}k
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Upcoming Events */}
          <div className="surface-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500">
                {t("Temps forts à venir")}
              </h2>
              <Link href="/events" className="text-xs font-bold text-[#0891B2] hover:underline">
                {t("Agenda")}
              </Link>
            </div>
            <div className="space-y-3">
              {events.slice(0, 3).map((evt) => (
                <Link
                  key={evt.id}
                  href="/events"
                  className="block rounded-xl border border-slate-200 dark:border-slate-800 p-3 hover:border-[#0891B2] transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#6D28D9] dark:text-violet-400">
                    <span>{t(evt.clubName)}</span>
                    <span className="font-mono-code text-slate-500">
                      {evt.registeredUserIds.length}/{evt.capacity}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white mt-1 line-clamp-2">
                    {t(evt.title)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {formatDateFr(evt.startsAt, true)} • {t(evt.venue)}
                  </p>
                </Link>
              ))}
            </div>
          </div>

          {/* KEYCE PRESS Latest */}
          <div className="surface-card rounded-2xl p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Newspaper className="w-4 h-4 text-[#6D28D9]" />
                KEYCE PRESS
              </h2>
              <Link href="/press" className="text-xs font-bold text-[#0891B2] hover:underline">
                {t("Lire le média")}
              </Link>
            </div>
            {articles
              .filter((a) => a.moderationStatus === "published")
              .slice(0, 2)
              .map((art) => (
                <Link
                  key={art.id}
                  href="/press"
                  className="block rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#0891B2]">
                    {art.rubric.replace("_", " ")}
                  </span>
                  <p className="text-xs font-bold text-slate-900 dark:text-white mt-0.5 line-clamp-2">
                    {t(art.title)}
                  </p>
                </Link>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
