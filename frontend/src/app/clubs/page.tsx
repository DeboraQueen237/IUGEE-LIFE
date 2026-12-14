"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Filter,
  Plus,
  Printer,
  Search,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useKeyceLife } from "@/context/KeyceLifeContext";
import { useI18n } from "@/i18n/I18nContext";
import { DimensionEmblem, HealthScoreRing } from "@/components/BrandSvgs";
import {
  PageHeader,
  StatusBadge,
  clubDimensionMeta,
  clubStatusMeta,
} from "@/components/UiPrimitives";
import {
  canApproveClub,
  canReviewClub,
  canScanAttendance,
  computeClubHealthScore,
  formatDateFr,
  formatFcfa,
  getHealthTier,
} from "@/lib/rules";
import type { Club, ClubDimension, Membership } from "@/types";

const DRAFT_KEY = "keyce_life_club_proposal_draft";

export default function ClubsPage() {
  const { t, locale } = useI18n();
  const {
    currentUser,
    clubs,
    memberships,
    proposeClub,
    reviewClubByCoordinator,
    decideClubByBde,
    joinClub,
    verifyMembershipFee,
  } = useKeyceLife();

  const [tab, setTab] = useState<"catalog" | "memberships" | "propose">("catalog");
  const [dimensionFilter, setDimensionFilter] = useState<ClubDimension | "all">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "pilot" | "pending">("all");
  const [query, setQuery] = useState("");
  const [selectedClub, setSelectedClub] = useState<Club | null>(null);
  const [decisionComment, setDecisionComment] = useState("");
  const [paymentRef, setPaymentRef] = useState("");
  const [scholarshipReq, setScholarshipReq] = useState(false);
  const [receiptModal, setReceiptModal] = useState<Membership | null>(null);

  const [form, setForm] = useState({
    name: "",
    tagline: "",
    mission: "",
    description: "",
    dimension: "tech" as ClubDimension,
    mentorName: "",
    annualFeeFcfa: "2500",
    estimatedBudgetFcfa: "180000",
    charterSummary: "",
    programText:
      "S1-S3 : Ateliers de découverte\nS4-S8 : Projet collectif encadré\nS9-S12 : Restitution KEYCE CLUB EXPO",
  });
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) setForm(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!form.name && !form.mission) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(form));
      setDraftSavedAt(new Date().toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" }));
    } catch {
      // ignore
    }
  }, [form, locale]);

  const activeModalClub = useMemo(
    () => (selectedClub ? clubs.find((c) => c.id === selectedClub.id) ?? null : null),
    [selectedClub, clubs]
  );

  const filteredClubs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clubs.filter((c) => {
      if (dimensionFilter !== "all" && c.dimension !== dimensionFilter) return false;
      if (statusFilter === "active" && c.status !== "active") return false;
      if (statusFilter === "pilot" && !c.isPilot) return false;
      if (
        statusFilter === "pending" &&
        c.status !== "submitted" &&
        c.status !== "coordinator_reviewed" &&
        c.status !== "changes_requested"
      )
        return false;
      if (
        q &&
        !`${c.name} ${c.mission} ${t(c.mission)} ${c.tagline} ${t(c.tagline)} ${c.tags.join(" ")}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [clubs, dimensionFilter, statusFilter, query, t]);

  const myMemberships = useMemo(
    () => memberships.filter((m) => m.studentId === currentUser.id),
    [memberships, currentUser.id]
  );

  const pendingFeeMemberships = useMemo(
    () => memberships.filter((m) => m.feeStatus === "pending_verification"),
    [memberships]
  );

  const decisionActionLabel = (action: string) => {
    const map: Record<string, string> = {
      submitted: t("Soumis"),
      recommend: t("Recommandé"),
      request_changes: t("Corrections demandées"),
      approve: t("Approuvé"),
      reject: t("Refusé"),
      suspend: t("Suspendu"),
      archive: t("Archivé"),
    };
    return map[action] ?? action;
  };

  const handleCreateClub = (e: React.FormEvent) => {
    e.preventDefault();
    const res = proposeClub({
      name: form.name,
      tagline: form.tagline,
      mission: form.mission,
      description: form.description,
      dimension: form.dimension,
      mentorName: form.mentorName,
      annualFeeFcfa: Number(form.annualFeeFcfa) || 0,
      estimatedBudgetFcfa: Number(form.estimatedBudgetFcfa) || 0,
      charterSummary: form.charterSummary,
      programLines: form.programText.split("\n").map((l) => l.trim()).filter(Boolean),
    });
    if (res.ok) {
      localStorage.removeItem(DRAFT_KEY);
      setForm({
        name: "",
        tagline: "",
        mission: "",
        description: "",
        dimension: "tech",
        mentorName: "",
        annualFeeFcfa: "2500",
        estimatedBudgetFcfa: "180000",
        charterSummary: "",
        programText:
          "S1-S3 : Ateliers de découverte\nS4-S8 : Projet collectif encadré\nS9-S12 : Restitution KEYCE CLUB EXPO",
      });
      setTab("catalog");
      setStatusFilter("pending");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Portefeuille associatif • {n} clubs structurés", { n: clubs.length })}
        title={t("Clubs, Candidatures & Adhésions")}
        subtitle={t(
          "Explorez le catalogue des 4 dimensions KEYCE, suivez le Club Health Score transparent, proposez un nouveau club ou gérez les cotisations vérifiées avec reçus officiels."
        )}
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTab("catalog")}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                tab === "catalog"
                  ? "bg-[#172554] text-white"
                  : "surface-card text-slate-700 dark:text-slate-200 hover:border-[#6D28D9]"
              }`}
            >
              {t("Catalogue ({n})", { n: clubs.length })}
            </button>
            <button
              type="button"
              onClick={() => setTab("memberships")}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                tab === "memberships"
                  ? "bg-[#172554] text-white"
                  : "surface-card text-slate-700 dark:text-slate-200 hover:border-[#6D28D9]"
              }`}
            >
              {t("Adhésions & Reçus ({n})", { n: memberships.length })}
            </button>
            <button
              type="button"
              onClick={() => setTab("propose")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#6D28D9] hover:bg-violet-700 text-white px-4 py-2 text-xs font-bold shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t("Proposer un club")}
            </button>
          </div>
        }
      />

      {tab === "catalog" && (
        <>
          {/* Filter Bar */}
          <div className="surface-card rounded-2xl p-4 flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="clubs-search"
                name="clubsSearch"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("Rechercher par nom, compétence, technologie...")}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-10 pr-4 py-2 text-sm outline-none focus:border-[#0891B2]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400 hidden sm:block" />
              {(["all", "tech", "business", "culture", "wellness"] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDimensionFilter(d)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    dimensionFilter === d
                      ? "bg-[#6D28D9] text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {d === "all" ? t("Toutes dimensions") : clubDimensionMeta(d).short}
                </button>
              ))}
              <select
                id="clubs-status-filter"
                name="statusFilter"
                aria-label={t("Filtrer par statut")}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold"
              >
                <option value="all">{t("Tous statuts")}</option>
                <option value="pilot">{t("10 Clubs Pilotes")}</option>
                <option value="active">{t("Actifs uniquement")}</option>
                <option value="pending">{t("En validation / Candidatures")}</option>
              </select>
            </div>
          </div>

          {/* Club Grid */}
          {filteredClubs.length === 0 ? (
            <div className="surface-card rounded-3xl p-10 text-center space-y-3 max-w-xl mx-auto">
              <Users className="w-8 h-8 text-[#0891B2] mx-auto" />
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                {clubs.length === 0
                  ? t("Aucun club enregistré pour le moment")
                  : t("Aucun club ne correspond à ces filtres")}
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                {clubs.length === 0
                  ? t("Votre base neutre est prête : créez le premier club réel de KEYCE pour lancer la vie associative.")
                  : t("Modifiez votre recherche ou réinitialisez les filtres ci-dessus.")}
              </p>
              <button
                type="button"
                onClick={() => setTab("propose")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#6D28D9] hover:bg-violet-700 text-white px-4 py-2.5 text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {t("Créer le premier club")}
              </button>
            </div>
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredClubs.map((club) => {
              const dim = clubDimensionMeta(club.dimension);
              const st = clubStatusMeta(club.status);
              const score = computeClubHealthScore(club.health);
              const isMember = myMemberships.some((m) => m.clubId === club.id);

              return (
                <article
                  key={club.id}
                  className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#6D28D9]/60 transition-all"
                >
                  <div className="space-y-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="rounded-xl p-2.5 text-white shrink-0" style={{ backgroundColor: dim.hex }}>
                          <DimensionEmblem dimension={club.dimension} className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="text-base font-extrabold text-slate-900 dark:text-white truncate">
                              {club.name}
                            </h3>
                            {club.isSignature && (
                              <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-100 dark:bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300">
                                <Sparkles className="w-2.5 h-2.5" /> {t("Signature")}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{dim.label}</p>
                        </div>
                      </div>
                      <HealthScoreRing score={score} size={46} strokeWidth={4.5} />
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <StatusBadge tone={st.tone}>{st.label}</StatusBadge>
                      {club.isPilot && <StatusBadge tone="navy">{t("Pilote")}</StatusBadge>}
                      {isMember && <StatusBadge tone="emerald">{t("Membre")}</StatusBadge>}
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                      {t(club.mission)}
                    </p>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
                      <div>
                        <div className="text-[10px] uppercase text-slate-400 font-semibold">{t("Membres")}</div>
                        <div className="text-xs font-bold font-mono-code text-slate-900 dark:text-white">
                          {club.memberCount}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase text-slate-400 font-semibold">{t("Cotisation")}</div>
                        <div className="text-xs font-bold font-mono-code text-slate-900 dark:text-white">
                          {club.annualFeeFcfa === 0 ? t("Gratuit") : `${club.annualFeeFcfa} F`}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase text-slate-400 font-semibold">{t("Femmes")}</div>
                        <div className="text-xs font-bold font-mono-code text-[#6D28D9] dark:text-violet-400">
                          {club.femaleParticipationPct}%
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2">
                    <span className="text-[11px] text-slate-500 truncate">{t(club.meetingSlot)}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedClub(club);
                        setDecisionComment("");
                        setPaymentRef("");
                        setScholarshipReq(false);
                      }}
                      className="rounded-xl bg-[#172554] hover:bg-[#6D28D9] text-white px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer shrink-0"
                    >
                      {t("Ouvrir l'espace")}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
          )}
        </>
      )}

      {tab === "memberships" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Student's Own Memberships */}
          <div className="surface-card rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-[#0891B2]" />
              {t("Mes adhésions ({n})", { n: myMemberships.length })}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t(
                "Un étudiant peut adhérer à plusieurs clubs. Les cotisations manuelles restent en attente jusqu'à vérification par le trésorier."
              )}
            </p>
            {myMemberships.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-xs text-slate-500">
                {t("Aucune adhésion enregistrée pour ce profil. Ouvrez un club actif dans le catalogue pour adhérer.")}
              </div>
            ) : (
              <div className="space-y-3">
                {myMemberships.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold text-slate-900 dark:text-white">{m.clubName}</span>
                        <StatusBadge tone={m.feeStatus === "verified" || m.feeStatus === "not_required" ? "emerald" : "amber"}>
                          {m.feeStatus === "verified"
                            ? t("Cotisation vérifiée")
                            : m.feeStatus === "not_required"
                            ? t("Exonéré / Gratuit")
                            : t("En attente de vérification")}
                        </StatusBadge>
                      </div>
                      <p className="text-xs text-slate-500">
                        {t("Montant : {amount} • Réf :", { amount: formatFcfa(m.declaredAmountFcfa) })}{" "}
                        <span className="font-mono-code">{m.paymentReference}</span>
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {t("Adhésion du {date} • Valide jusqu'au {exp}", {
                          date: formatDateFr(m.joinedAt),
                          exp: m.expiresAt,
                        })}
                      </p>
                    </div>
                    {m.receiptNumber && (
                      <button
                        type="button"
                        onClick={() => setReceiptModal(m)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-[#0891B2] hover:text-white px-3 py-2 text-xs font-bold transition-colors cursor-pointer shrink-0"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        {t("Reçu {n}", { n: m.receiptNumber })}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Treasurer / Governance Fee Verification Queue */}
          <div className="surface-card rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-[#6D28D9]" />
              {t("Vérification des cotisations manuelles ({n})", { n: pendingFeeMemberships.length })}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t(
                "Réservé aux trésoriers, présidents de clubs et à la gouvernance. La confirmation génère un numéro de reçu unique et une écriture comptable."
              )}
            </p>
            {pendingFeeMemberships.length === 0 ? (
              <div className="rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 p-4 text-xs text-emerald-700 dark:text-emerald-300">
                {t("Toutes les cotisations déclarées ont été vérifiées.")}
              </div>
            ) : (
              <div className="space-y-3">
                {pendingFeeMemberships.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {m.studentName} — {m.clubName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {t("Déclaré :")}{" "}
                        <span className="font-mono-code font-bold">{formatFcfa(m.declaredAmountFcfa)}</span> •{" "}
                        {t("Réf :")} <span className="font-mono-code">{m.paymentReference}</span>
                      </p>
                    </div>
                    {canScanAttendance(currentUser.role) ? (
                      <button
                        type="button"
                        onClick={() => verifyMembershipFee(m.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer shrink-0"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {t("Confirmer & émettre reçu")}
                      </button>
                    ) : (
                      <StatusBadge tone="slate">{t("Réservé trésorier")}</StatusBadge>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "propose" && (
        <form onSubmit={handleCreateClub} className="surface-card rounded-2xl p-6 sm:p-8 max-w-3xl space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                {t("Proposer la création d'un nouveau club KEYCE")}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {t(
                  "Règles minimales : mission, bureau, charte, programme 8–12 semaines et budget plausible. Validation par la coordinatrice puis le BDE."
                )}
              </p>
            </div>
            {draftSavedAt && (
              <StatusBadge tone="cyan">{t("Brouillon sauvegardé à {time}", { time: draftSavedAt })}</StatusBadge>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 block">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Nom du club")} *</span>
              <input
                id="club-name"
                name="clubName"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder={t("Ex : CLOUD ARCHITECTS KEYCE")}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm outline-none focus:border-[#6D28D9]"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Dimension KEYCE")} *</span>
              <select
                id="club-dimension"
                name="clubDimension"
                value={form.dimension}
                onChange={(e) => setForm({ ...form, dimension: e.target.value as ClubDimension })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm"
              >
                <option value="tech">Tech &amp; Innovation</option>
                <option value="business">Business &amp; Career</option>
                <option value="culture">Culture &amp; Media</option>
                <option value="wellness">Wellness &amp; Community</option>
              </select>
            </label>
          </div>

          <label className="space-y-1.5 block">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Slogan / promesse")} *</span>
            <input
              id="club-tagline"
              name="clubTagline"
              required
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              placeholder={t("Ex : Maîtriser le cloud natif et les architectures résilientes par la pratique")}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm outline-none focus:border-[#6D28D9]"
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Note d'intention & mission")} *</span>
            <textarea
              id="club-mission"
              name="clubMission"
              required
              rows={2}
              value={form.mission}
              onChange={(e) => setForm({ ...form, mission: e.target.value })}
              placeholder={t("Quel besoin étudiant ce club adresse-t-il et quelles réalisations concrètes produira-t-il ?")}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm outline-none focus:border-[#6D28D9]"
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Description détaillée")} *</span>
            <textarea
              id="club-description"
              name="clubDescription"
              required
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm outline-none focus:border-[#6D28D9]"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="space-y-1.5 block">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Référent / mentor envisagé")}</span>
              <input
                id="club-mentor"
                name="clubMentor"
                value={form.mentorName}
                onChange={(e) => setForm({ ...form, mentorName: e.target.value })}
                placeholder={t("Nom ou organisation")}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Cotisation semestrielle (FCFA)")}</span>
              <input
                id="club-fee"
                name="clubFee"
                type="number"
                min={0}
                value={form.annualFeeFcfa}
                onChange={(e) => setForm({ ...form, annualFeeFcfa: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm font-mono-code"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Budget prévisionnel (FCFA)")}</span>
              <input
                id="club-budget"
                name="clubBudget"
                type="number"
                min={0}
                value={form.estimatedBudgetFcfa}
                onChange={(e) => setForm({ ...form, estimatedBudgetFcfa: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm font-mono-code"
              />
            </label>
          </div>

          <label className="space-y-1.5 block">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Charte & règles internes")} *</span>
            <input
              id="club-charter"
              name="clubCharter"
              required
              value={form.charterSummary}
              onChange={(e) => setForm({ ...form, charterSummary: e.target.value })}
              placeholder={t("Ex : Bienveillance, sécurité, restitution publique et transparence budgétaire")}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm"
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              {t("Programme sur 8 à 12 semaines (une étape par ligne)")}
            </span>
            <textarea
              id="club-program"
              name="clubProgram"
              rows={4}
              value={form.programText}
              onChange={(e) => setForm({ ...form, programText: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm"
            />
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setTab("catalog")}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-xs font-bold cursor-pointer"
            >
              {t("Annuler")}
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#6D28D9] hover:bg-violet-700 text-white px-5 py-2.5 text-xs font-bold shadow-md cursor-pointer"
            >
              {t("Soumettre le dossier à la coordinatrice")}
            </button>
          </div>
        </form>
      )}

      {/* Club Detail & Governance Modal */}
      {activeModalClub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs" onClick={() => setSelectedClub(null)} />
          <div className="relative z-10 w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl surface-card p-6 sm:p-8 space-y-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div
                  className="rounded-2xl p-3 text-white"
                  style={{ backgroundColor: clubDimensionMeta(activeModalClub.dimension).hex }}
                >
                  <DimensionEmblem dimension={activeModalClub.dimension} className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                    {activeModalClub.name}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t(activeModalClub.tagline)}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedClub(null)}
                className="rounded-xl p-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label={t("Fermer")}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Health Score Breakdown */}
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row items-center gap-5">
              <HealthScoreRing score={computeClubHealthScore(activeModalClub.health)} size={68} strokeWidth={6} />
              <div className="flex-1 w-full space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    {t("Club Health Score transparent — {tier}", {
                      tier: getHealthTier(computeClubHealthScore(activeModalClub.health)).label,
                    })}
                  </span>
                  <StatusBadge tone={clubStatusMeta(activeModalClub.status).tone}>
                    {clubStatusMeta(activeModalClub.status).label}
                  </StatusBadge>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  {[
                    { label: t("Activités (30%)"), val: activeModalClub.health.activities },
                    { label: t("Présences (25%)"), val: activeModalClub.health.attendance },
                    { label: t("Livrables (25%)"), val: activeModalClub.health.deliverables },
                    { label: t("Finances (20%)"), val: activeModalClub.health.finance },
                  ].map((item) => (
                    <div key={item.label} className="rounded-lg bg-white dark:bg-slate-800 p-2">
                      <div className="text-[10px] text-slate-500">{item.label}</div>
                      <div className="font-mono-code font-bold text-slate-900 dark:text-white">{item.val}/100</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
              <div className="space-y-3">
                <div>
                  <h3 className="font-bold uppercase tracking-wider text-slate-500 mb-1">{t("Mission & Charte")}</h3>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{t(activeModalClub.description)}</p>
                  <p className="mt-2 rounded-lg bg-indigo-50/70 dark:bg-indigo-500/10 p-2.5 text-slate-700 dark:text-indigo-200">
                    <strong>{t("Charte :")}</strong> {t(activeModalClub.charterSummary)}
                  </p>
                </div>
                <div>
                  <h3 className="font-bold uppercase tracking-wider text-slate-500 mb-1">{t("Bureau & Logistique")}</h3>
                  <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                    <li>{t("Président(e) :")} <strong>{activeModalClub.presidentName}</strong></li>
                    <li>{t("Trésorier(ère) :")} <strong>{t(activeModalClub.treasurerName)}</strong></li>
                    <li>{t("Référent pro :")} <strong>{t(activeModalClub.mentorName)}</strong></li>
                    <li>{t("Créneau :")} <strong>{t(activeModalClub.meetingSlot)}</strong> ({t(activeModalClub.room)})</li>
                  </ul>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <h3 className="font-bold uppercase tracking-wider text-slate-500 mb-1">{t("Programme 8–12 semaines")}</h3>
                  <ul className="space-y-1.5">
                    {activeModalClub.program8To12Weeks.map((step, i) => (
                      <li key={i} className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                        <span className="mt-0.5 h-4 w-4 rounded-full bg-[#0891B2]/15 text-[#0891B2] flex items-center justify-center text-[10px] font-bold shrink-0">
                          {i + 1}
                        </span>
                        <span>{t(step)}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="font-bold uppercase tracking-wider text-slate-500 mb-1">
                    {t("Historique des décisions ({n})", { n: activeModalClub.decisionHistory.length })}
                  </h3>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {activeModalClub.decisionHistory.map((d) => (
                      <div key={d.id} className="rounded-lg bg-slate-50 dark:bg-slate-900 p-2 text-[11px]">
                        <span className="font-bold uppercase text-[#6D28D9] dark:text-violet-400">
                          {decisionActionLabel(d.action)}
                        </span>{" "}
                        {t("par {actor} ({date}) — {comment}", {
                          actor: d.actorName,
                          date: formatDateFr(d.at),
                          comment: t(d.comment),
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Join Club Box */}
            {activeModalClub.status === "active" && (
              <div className="rounded-2xl border border-cyan-200 dark:border-cyan-800 bg-cyan-50/50 dark:bg-cyan-950/20 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <UserPlus className="w-4 h-4 text-[#0891B2]" />
                    {t("Adhérer à {club}", { club: activeModalClub.name })}
                  </h3>
                  <span className="text-xs font-mono-code font-bold text-[#172554] dark:text-cyan-300">
                    {activeModalClub.annualFeeFcfa === 0
                      ? t("Adhésion gratuite")
                      : t("Cotisation : {amount}", { amount: formatFcfa(activeModalClub.annualFeeFcfa) })}
                  </span>
                </div>
                {activeModalClub.annualFeeFcfa > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      id="join-payment-ref"
                      name="paymentRef"
                      value={paymentRef}
                      onChange={(e) => setPaymentRef(e.target.value)}
                      placeholder={t("Référence paiement manuel (OM / MoMo / Caisse)")}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                    />
                    <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        id="join-scholarship"
                        name="scholarshipReq"
                        type="checkbox"
                        checked={scholarshipReq}
                        onChange={(e) => setScholarshipReq(e.target.checked)}
                      />
                      {t("Demander une place aidée / exonération solidaire")}
                    </label>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => joinClub(activeModalClub.id, paymentRef, scholarshipReq)}
                  className="rounded-xl bg-[#0891B2] hover:bg-cyan-700 text-white px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  {t("Confirmer ma demande d'adhésion")}
                </button>
              </div>
            )}

            {/* Governance Workflow Controls */}
            {(canReviewClub(currentUser.role) || canApproveClub(currentUser.role)) && (
              <div className="rounded-2xl border border-violet-200 dark:border-violet-800 bg-violet-50/50 dark:bg-violet-950/20 p-4 space-y-3">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#6D28D9]" />
                  {t("Arbitrage & Gouvernance ({role})", { role: t(currentUser.roleLabel) })}
                </h3>
                <input
                  id="club-decision-comment"
                  name="decisionComment"
                  value={decisionComment}
                  onChange={(e) => setDecisionComment(e.target.value)}
                  placeholder={t("Commentaire motivé (enregistré dans l'historique et le journal d'audit)")}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs"
                />
                <div className="flex flex-wrap gap-2">
                  {canReviewClub(currentUser.role) && activeModalClub.status !== "active" && (
                    <>
                      <button
                        type="button"
                        onClick={() => reviewClubByCoordinator(activeModalClub.id, "recommend", decisionComment)}
                        className="rounded-xl bg-[#0891B2] hover:bg-cyan-700 text-white px-3.5 py-2 text-xs font-bold cursor-pointer"
                      >
                        {t("Recommander au BDE")}
                      </button>
                      <button
                        type="button"
                        onClick={() => reviewClubByCoordinator(activeModalClub.id, "request_changes", decisionComment)}
                        className="rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 px-3.5 py-2 text-xs font-bold cursor-pointer"
                      >
                        {t("Demander des corrections")}
                      </button>
                    </>
                  )}
                  {canApproveClub(currentUser.role) && (
                    <>
                      {activeModalClub.status !== "active" && (
                        <button
                          type="button"
                          onClick={() => decideClubByBde(activeModalClub.id, "approve", decisionComment)}
                          className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 text-xs font-bold cursor-pointer"
                        >
                          {t("Approuver & Activer le club")}
                        </button>
                      )}
                      {activeModalClub.status !== "rejected" && activeModalClub.status !== "active" && (
                        <button
                          type="button"
                          onClick={() => decideClubByBde(activeModalClub.id, "reject", decisionComment)}
                          className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-2 text-xs font-bold cursor-pointer"
                        >
                          {t("Refuser")}
                        </button>
                      )}
                      {activeModalClub.status === "active" && (
                        <button
                          type="button"
                          onClick={() => decideClubByBde(activeModalClub.id, "suspend", decisionComment)}
                          className="rounded-xl bg-slate-700 hover:bg-slate-800 text-white px-3.5 py-2 text-xs font-bold cursor-pointer"
                        >
                          {t("Suspendre (procédure motivée)")}
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Official Receipt Modal */}
      {receiptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs" onClick={() => setReceiptModal(null)} />
          <div className="relative z-10 w-full max-w-md rounded-3xl surface-card p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#6D28D9]">
                  {t("KEYCE CAMPUS LIFE — Reçu Officiel")}
                </p>
                <p className="text-lg font-extrabold font-mono-code text-slate-900 dark:text-white">
                  {receiptModal.receiptNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReceiptModal(null)}
                aria-label={t("Fermer")}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between"><dt className="text-slate-500">{t("Étudiant")}</dt><dd className="font-bold">{receiptModal.studentName}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">{t("Club")}</dt><dd className="font-bold">{receiptModal.clubName}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">{t("Montant vérifié")}</dt><dd className="font-mono-code font-bold">{formatFcfa(receiptModal.declaredAmountFcfa)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">{t("Référence déclarée")}</dt><dd className="font-mono-code">{receiptModal.paymentReference}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">{t("Validé par")}</dt><dd className="font-bold">{receiptModal.verifiedByName || t("Système / Exonération")}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">{t("Validité")}</dt><dd>{receiptModal.expiresAt}</dd></div>
            </dl>
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#172554] hover:bg-[#6D28D9] text-white py-2.5 text-xs font-bold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              {t("Imprimer / Exporter PDF")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
