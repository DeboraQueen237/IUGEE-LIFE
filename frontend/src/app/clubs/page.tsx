"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  Pencil,
  Plus,
  Printer,
  QrCode,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useIugeeLife } from "@/context/KeyceLifeContext";
import { useI18n } from "@/i18n/I18nContext";
import { DimensionEmblem, HealthScoreRing, SvgQrCode } from "@/components/BrandSvgs";
import {
  EmptyStateCard,
  PageHeader,
  StatusBadge,
  clubDimensionMeta,
  clubStatusMeta,
} from "@/components/UiPrimitives";
import {
  canApproveClub,
  canEditClub,
  canReviewClub,
  canScanAttendance,
  computeClubHealthScore,
  formatDateFr,
  formatFcfa,
  getHealthTier,
  isGovernance,
} from "@/lib/rules";
import type { Club, ClubDimension, ClubInternalRole, ClubQuarterlyReview, Membership } from "@/types";

export default function ClubsPage() {
  const { t } = useI18n();
  const {
    currentUser,
    schools,
    clubs,
    memberships,
    proposeClub,
    updateClub,
    deleteClub,
    reviewClubByCoordinator,
    decideClubByBde,
    addClubQuarterlyReview,
    joinClub,
    updateMembershipStatus,
    verifyMembershipFee,
  } = useIugeeLife();

  const [tab, setTab] = useState<"catalog" | "memberships" | "propose">("catalog");
  const [dimFilter, setDimFilter] = useState<ClubDimension | "all">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "pilot" | "pending">("all");
  const [query, setQuery] = useState("");
  const [selectedClub, setSelectedClub] = useState<Club | null>(null);
  const [editingClub, setEditingClub] = useState<Club | null>(null);
  const [qrClub, setQrClub] = useState<Club | null>(null);
  const [receiptModal, setReceiptModal] = useState<Membership | null>(null);
  const [decisionComment, setDecisionComment] = useState("");
  const [paymentRef, setPaymentRef] = useState("");
  const [scholarshipReq, setScholarshipReq] = useState(false);
  const [revQuarter, setRevQuarter] = useState("T1 2027");
  const [revDecision, setRevDecision] = useState<ClubQuarterlyReview["decision"]>("maintain");
  const [revNote, setRevNote] = useState("");

  const [form, setForm] = useState({
    name: "",
    tagline: "",
    mission: "",
    description: "",
    dimension: "leisure" as ClubDimension,
    mentorName: "",
    meetingSlot: "Vendredi 13h30 – 15h00",
    room: "",
    capacity: "40",
    annualFeeFcfa: "2500",
    estimatedBudgetFcfa: "150000",
    charterSummary: "",
    programText: "S1-S3 : Ateliers découverte / drop-in\nS4-S8 : Projets collaboratifs inter-écoles\nS9-S12 : Restitution EXPO & revue trimestrielle",
  });

  const activeModalClub = useMemo(
    () => (selectedClub ? clubs.find((c) => c.id === selectedClub.id) ?? null : null),
    [selectedClub, clubs]
  );

  const filteredClubs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clubs.filter((c) => {
      if (dimFilter !== "all" && c.dimension !== dimFilter) return false;
      if (statusFilter === "active" && c.status !== "active") return false;
      if (statusFilter === "pilot" && !c.isPilot && c.status !== "pilot") return false;
      if (statusFilter === "pending" && !["submitted", "coordinator_reviewed", "changes_requested"].includes(c.status)) return false;
      if (q && !`${c.name} ${c.mission} ${c.tagline} ${c.tags.join(" ")}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [clubs, dimFilter, statusFilter, query]);

  const inputClass =
    "w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-xs outline-none focus:border-[#0D9488]";

  const handleSubmitClub = (e: React.FormEvent) => {
    e.preventDefault();
    const res = proposeClub({
      ...form,
      capacity: Number(form.capacity) || 40,
      annualFeeFcfa: Number(form.annualFeeFcfa) || 0,
      estimatedBudgetFcfa: Number(form.estimatedBudgetFcfa) || 0,
      programLines: form.programText.split("\n").map((l) => l.trim()).filter(Boolean),
    });
    if (res.ok) {
      setForm({ ...form, name: "", tagline: "", mission: "", description: "", mentorName: "", charterSummary: "" });
      setTab("catalog");
    }
  };

  const canVerifyFees = isGovernance(currentUser.role) || currentUser.role === "treasurer";
  const visibleMemberships = memberships.filter(
    (m) => isGovernance(currentUser.role) || canScanAttendance(currentUser.role) || currentUser.role === "treasurer" || m.studentId === currentUser.id
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("4 Piliers Équilibrés • Inter-Écoles IUGEE")}
        title={t("Clubs, Pilotes & Adhésions")}
        subtitle={t("Loisirs & Lien Social, Créativité & Talents, Académique & Pro, Santé & Impact — avec cycle de vie complet, revues trimestrielles et reçus officiels.")}
        actions={
          <div className="flex flex-wrap gap-2">
            {[
              { key: "catalog", label: t("Catalogue ({n})", { n: clubs.length }) },
              { key: "memberships", label: t("Adhésions ({n})", { n: visibleMemberships.length }) },
              { key: "propose", label: t("Créer / Proposer") },
            ].map((tb) => (
              <button
                key={tb.key}
                type="button"
                onClick={() => setTab(tb.key as typeof tab)}
                className={`rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
                  tab === tb.key ? "bg-[#0F2744] text-white" : "surface-card hover:border-[#0D9488]"
                }`}
              >
                {tb.label}
              </button>
            ))}
          </div>
        }
      />

      {tab === "catalog" && (
        <div className="space-y-5">
          <div className="surface-card rounded-2xl p-4 flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("Rechercher un club, un mot-clé...")} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-9 pr-3 py-2 text-xs outline-none focus:border-[#0D9488]" />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(["all", "leisure", "creative", "academic", "impact"] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDimFilter(d)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    dimFilter === d ? "bg-[#0D9488] text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {d === "all" ? t("Tous") : clubDimensionMeta(d).short}
                </button>
              ))}
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs">
                <option value="all">{t("Tous statuts")}</option>
                <option value="active">{t("Actifs")}</option>
                <option value="pilot">{t("Pilotes")}</option>
                <option value="pending">{t("En attente")}</option>
              </select>
            </div>
          </div>

          {filteredClubs.length === 0 ? (
            <EmptyStateCard
              icon={<Users className="w-6 h-6" />}
              title={t("Aucun club enregistré")}
              description={t("Commencez par l'enquête d'intérêt dans Découverte, puis créez vos premiers clubs pilotes équilibrés entre loisirs, création, académique et impact.")}
              action={
                <button type="button" onClick={() => setTab("propose")} className="rounded-xl bg-[#0D9488] text-white px-4 py-2 text-xs font-bold cursor-pointer">
                  {t("Créer le premier club")}
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredClubs.map((club) => {
                const dimMeta = clubDimensionMeta(club.dimension);
                const stMeta = clubStatusMeta(club.status);
                const score = computeClubHealthScore(club.health);
                return (
                  <article key={club.id} className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#0D9488] transition">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="rounded-xl p-2 shrink-0" style={{ backgroundColor: `${dimMeta.hex}18`, color: dimMeta.hex }}>
                            <DimensionEmblem dimension={club.dimension} className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">{club.name}</h3>
                            <p className="text-[11px] text-slate-500">{dimMeta.label}</p>
                          </div>
                        </div>
                        <HealthScoreRing score={score} size={46} strokeWidth={4} />
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">{club.tagline}</p>
                      <div className="flex flex-wrap gap-1.5">
                        <StatusBadge tone={stMeta.tone}>{stMeta.label}</StatusBadge>
                        {club.isPilot && <StatusBadge tone="teal">{t("Pilote")}</StatusBadge>}
                        <StatusBadge tone="slate">
                          {club.schoolScope.length === 0 ? t("Inter-écoles") : `${club.schoolScope.length} école(s)`}
                        </StatusBadge>
                      </div>
                    </div>
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono-code font-bold text-slate-700 dark:text-slate-200">
                        {club.annualFeeFcfa === 0 ? t("Gratuit") : formatFcfa(club.annualFeeFcfa)}
                      </span>
                      <div className="flex items-center gap-1">
                        <button type="button" onClick={() => setQrClub(club)} title={t("QR du club")} className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"><QrCode className="w-3.5 h-3.5 text-[#0D9488]" /></button>
                        {canEditClub(currentUser, club) && (
                          <button type="button" onClick={() => setEditingClub(club)} title={t("Modifier")} className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"><Pencil className="w-3.5 h-3.5" /></button>
                        )}
                        <button type="button" onClick={() => setSelectedClub(club)} className="rounded-xl bg-[#0F2744] hover:bg-[#0D9488] text-white px-3 py-1.5 text-[11px] font-bold cursor-pointer">
                          {t("Ouvrir")}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === "memberships" && (
        <section className="surface-card rounded-3xl p-5 sm:p-6 space-y-4">
          {visibleMemberships.length === 0 ? (
            <EmptyStateCard icon={<ClipboardCheck className="w-6 h-6" />} title={t("Aucune adhésion")} description={t("Les demandes d'adhésion et reçus de cotisation apparaîtront ici.")} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-2.5">{t("Membre")}</th>
                    <th className="py-2.5">{t("Club")}</th>
                    <th className="py-2.5">{t("Rôle interne")}</th>
                    <th className="py-2.5">{t("Cotisation")}</th>
                    <th className="py-2.5 text-right">{t("Actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {visibleMemberships.map((m) => (
                    <tr key={m.id}>
                      <td className="py-3">
                        <p className="font-bold">{m.studentName}</p>
                        <p className="text-[11px] text-slate-400">{m.studentSchool || "—"}</p>
                      </td>
                      <td className="py-3 font-semibold">{m.clubName}</td>
                      <td className="py-3">
                        {isGovernance(currentUser.role) || currentUser.role === "club_president" ? (
                          <select
                            value={m.internalRole || "membre"}
                            onChange={(e) => updateMembershipStatus(m.id, m.status, undefined, e.target.value as ClubInternalRole)}
                            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-1 text-[11px]"
                          >
                            {["membre", "ambassadeur", "communication", "tresorier", "adjoint", "responsable"].map((r) => (
                              <option key={r} value={r}>{r}</option>
                            ))}
                          </select>
                        ) : (
                          <span>{m.internalRole || "membre"}</span>
                        )}
                      </td>
                      <td className="py-3">
                        <StatusBadge tone={m.feeStatus === "verified" || m.feeStatus === "not_required" ? "emerald" : "amber"}>
                          {m.receiptNumber ? m.receiptNumber : m.feeStatus}
                        </StatusBadge>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          {canVerifyFees && m.feeStatus === "pending_verification" && (
                            <button type="button" onClick={() => verifyMembershipFee(m.id)} className="rounded-lg bg-emerald-600 text-white px-2.5 py-1 text-[11px] font-bold cursor-pointer">
                              {t("Valider reçu")}
                            </button>
                          )}
                          {m.receiptNumber && (
                            <button type="button" onClick={() => setReceiptModal(m)} className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-bold cursor-pointer">
                              {t("Reçu")}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === "propose" && (
        <form onSubmit={handleSubmitClub} className="surface-card rounded-3xl p-6 sm:p-8 max-w-3xl space-y-4">
          <h2 className="text-lg font-extrabold">{t("Créer ou proposer un club IUGEE")}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 block"><span className="text-xs font-bold">{t("Nom du club")} *</span><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex : IUGEE MUSIC & VIBES" className={inputClass} /></label>
            <label className="space-y-1 block">
              <span className="text-xs font-bold">{t("Pilier")} *</span>
              <select value={form.dimension} onChange={(e) => setForm({ ...form, dimension: e.target.value as ClubDimension })} className={inputClass}>
                <option value="leisure">{t("Loisirs & Lien Social")}</option>
                <option value="creative">{t("Créativité & Talents")}</option>
                <option value="academic">{t("Académique & Pro")}</option>
                <option value="impact">{t("Santé & Impact")}</option>
              </select>
            </label>
          </div>
          <label className="space-y-1 block"><span className="text-xs font-bold">{t("Accroche courte")} *</span><input required value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} className={inputClass} /></label>
          <label className="space-y-1 block"><span className="text-xs font-bold">{t("Mission & objectifs")} *</span><textarea required rows={3} value={form.mission} onChange={(e) => setForm({ ...form, mission: e.target.value })} className={inputClass} /></label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1 block"><span className="text-xs font-bold">{t("Cotisation (FCFA)")}</span><input type="number" min={0} value={form.annualFeeFcfa} onChange={(e) => setForm({ ...form, annualFeeFcfa: e.target.value })} className={inputClass} /></label>
            <label className="space-y-1 block"><span className="text-xs font-bold">{t("Budget estimé (FCFA)")}</span><input type="number" min={0} value={form.estimatedBudgetFcfa} onChange={(e) => setForm({ ...form, estimatedBudgetFcfa: e.target.value })} className={inputClass} /></label>
            <label className="space-y-1 block"><span className="text-xs font-bold">{t("Capacité max")}</span><input type="number" min={5} value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} className={inputClass} /></label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 block"><span className="text-xs font-bold">{t("Créneau habituel")}</span><input value={form.meetingSlot} onChange={(e) => setForm({ ...form, meetingSlot: e.target.value })} className={inputClass} /></label>
            <label className="space-y-1 block"><span className="text-xs font-bold">{t("Salle / Espace")}</span><input value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} className={inputClass} /></label>
          </div>
          <label className="space-y-1 block"><span className="text-xs font-bold">{t("Programme prévisionnel (1 ligne par étape)")}</span><textarea rows={3} value={form.programText} onChange={(e) => setForm({ ...form, programText: e.target.value })} className={inputClass} /></label>
          <div className="flex justify-end gap-2">
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] hover:bg-teal-700 text-white px-5 py-2.5 text-xs font-bold cursor-pointer">
              <Plus className="w-4 h-4" />
              {t("Enregistrer le club")}
            </button>
          </div>
        </form>
      )}

      {/* CLUB DETAIL MODAL */}
      {activeModalClub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setSelectedClub(null)} />
          <div className="relative z-10 w-full max-w-2xl rounded-3xl surface-card p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  <StatusBadge tone={clubDimensionMeta(activeModalClub.dimension).tone}>{clubDimensionMeta(activeModalClub.dimension).label}</StatusBadge>
                  <StatusBadge tone={clubStatusMeta(activeModalClub.status).tone}>{clubStatusMeta(activeModalClub.status).label}</StatusBadge>
                </div>
                <h3 className="text-xl font-extrabold">{activeModalClub.name}</h3>
                <p className="text-xs text-slate-500 mt-0.5">{activeModalClub.tagline}</p>
              </div>
              <button type="button" onClick={() => setSelectedClub(null)} className="p-1.5 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-3"><span className="text-slate-400 block">{t("Cotisation")}</span><strong>{activeModalClub.annualFeeFcfa === 0 ? t("Gratuit") : formatFcfa(activeModalClub.annualFeeFcfa)}</strong></div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-3"><span className="text-slate-400 block">{t("Membres")}</span><strong>{activeModalClub.memberCount}</strong></div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-3"><span className="text-slate-400 block">{t("Créneau")}</span><strong>{activeModalClub.meetingSlot}</strong></div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-3"><span className="text-slate-400 block">{t("Santé")}</span><strong>{computeClubHealthScore(activeModalClub.health)}/100 ({getHealthTier(computeClubHealthScore(activeModalClub.health)).label})</strong></div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{activeModalClub.mission}</p>

            {/* Join club section */}
            {["active", "pilot"].includes(activeModalClub.status) && (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#0D9488]">{t("Rejoindre ce club")}</h4>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input value={paymentRef} onChange={(e) => setPaymentRef(e.target.value)} placeholder={t("Réf. paiement manuel (ex. OM-2026-...)")} className={inputClass} />
                  <button
                    type="button"
                    onClick={() => { joinClub(activeModalClub.id, paymentRef, scholarshipReq); setPaymentRef(""); }}
                    className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0D9488] text-white px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    {t("Adhérer")}
                  </button>
                </div>
                <label className="flex items-center gap-2 text-[11px] text-slate-500 cursor-pointer">
                  <input type="checkbox" checked={scholarshipReq} onChange={(e) => setScholarshipReq(e.target.checked)} className="accent-[#0D9488]" />
                  {t("Demander un accompagnement / exonération de cotisation")}
                </label>
              </div>
            )}

            {/* Governance workflow & Quarterly review */}
            {isGovernance(currentUser.role) && (
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/70 p-4 space-y-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider">{t("Gouvernance & Cycle de vie")}</h4>
                <input value={decisionComment} onChange={(e) => setDecisionComment(e.target.value)} placeholder={t("Commentaire de décision...")} className={inputClass} />
                <div className="flex flex-wrap gap-2">
                  {canReviewClub(currentUser.role) && (
                    <>
                      <button type="button" onClick={() => reviewClubByCoordinator(activeModalClub.id, "recommend", decisionComment)} className="rounded-lg bg-teal-600 text-white px-3 py-1.5 text-[11px] font-bold cursor-pointer">{t("Recommander")}</button>
                      <button type="button" onClick={() => reviewClubByCoordinator(activeModalClub.id, "request_changes", decisionComment)} className="rounded-lg bg-amber-600 text-white px-3 py-1.5 text-[11px] font-bold cursor-pointer">{t("Demander corrections")}</button>
                    </>
                  )}
                  {canApproveClub(currentUser.role) && (
                    <>
                      <button type="button" onClick={() => decideClubByBde(activeModalClub.id, "pilot", decisionComment)} className="rounded-lg bg-sky-600 text-white px-3 py-1.5 text-[11px] font-bold cursor-pointer">{t("Passer pilote")}</button>
                      <button type="button" onClick={() => decideClubByBde(activeModalClub.id, "approve", decisionComment)} className="rounded-lg bg-emerald-600 text-white px-3 py-1.5 text-[11px] font-bold cursor-pointer">{t("Activer")}</button>
                      <button type="button" onClick={() => decideClubByBde(activeModalClub.id, "pause", decisionComment)} className="rounded-lg bg-amber-700 text-white px-3 py-1.5 text-[11px] font-bold cursor-pointer">{t("Pause")}</button>
                      <button type="button" onClick={() => decideClubByBde(activeModalClub.id, "archive", decisionComment)} className="rounded-lg bg-slate-600 text-white px-3 py-1.5 text-[11px] font-bold cursor-pointer">{t("Archiver")}</button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(t("Supprimer définitivement ce club ?"))) {
                            deleteClub(activeModalClub.id);
                            setSelectedClub(null);
                          }
                        }}
                        className="rounded-lg bg-rose-600 text-white px-3 py-1.5 text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" /> {t("Supprimer")}
                      </button>
                    </>
                  )}
                </div>

                {/* Quarterly review */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <p className="text-[11px] font-bold">{t("Revue trimestrielle (maintenir / adapter / fusionner / pause)")}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input value={revQuarter} onChange={(e) => setRevQuarter(e.target.value)} className={inputClass} />
                    <select value={revDecision} onChange={(e) => setRevDecision(e.target.value as ClubQuarterlyReview["decision"])} className={inputClass}>
                      <option value="maintain">{t("Maintenir")}</option>
                      <option value="adapt">{t("Adapter")}</option>
                      <option value="merge">{t("Fusionner")}</option>
                      <option value="pause">{t("Mettre en pause")}</option>
                    </select>
                    <button type="button" onClick={() => { addClubQuarterlyReview(activeModalClub.id, revQuarter, revDecision, revNote); setRevNote(""); }} className="rounded-xl bg-[#0F2744] text-white px-3 py-2 text-[11px] font-bold cursor-pointer">
                      {t("Valider revue")}
                    </button>
                  </div>
                  <input value={revNote} onChange={(e) => setRevNote(e.target.value)} placeholder={t("Observations de revue...")} className={inputClass} />
                </div>
              </div>
            )}

            {activeModalClub.decisionHistory.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{t("Historique des décisions")}</p>
                {activeModalClub.decisionHistory.slice(-4).map((d) => (
                  <div key={d.id} className="text-xs flex justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-1.5">
                    <span><strong>{d.action}</strong> — {d.comment}</span>
                    <span className="text-[11px] text-slate-400 shrink-0">{formatDateFr(d.at)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* EDIT CLUB MODAL */}
      {editingClub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setEditingClub(null)} />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateClub(editingClub.id, editingClub);
              setEditingClub(null);
            }}
            className="relative z-10 w-full max-w-lg rounded-3xl surface-card p-6 space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-extrabold">{t("Modifier le club")}</h3>
              <button type="button" onClick={() => setEditingClub(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <input value={editingClub.name} onChange={(e) => setEditingClub({ ...editingClub, name: e.target.value })} className={inputClass} />
            <input value={editingClub.tagline} onChange={(e) => setEditingClub({ ...editingClub, tagline: e.target.value })} className={inputClass} />
            <textarea rows={3} value={editingClub.mission} onChange={(e) => setEditingClub({ ...editingClub, mission: e.target.value })} className={inputClass} />
            <div className="grid grid-cols-2 gap-2">
              <input value={editingClub.meetingSlot} onChange={(e) => setEditingClub({ ...editingClub, meetingSlot: e.target.value })} className={inputClass} />
              <input value={editingClub.room} onChange={(e) => setEditingClub({ ...editingClub, room: e.target.value })} className={inputClass} />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingClub(null)} className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-bold cursor-pointer">{t("Annuler")}</button>
              <button type="submit" className="rounded-xl bg-[#0D9488] text-white px-4 py-2 text-xs font-bold cursor-pointer">{t("Enregistrer")}</button>
            </div>
          </form>
        </div>
      )}

      {/* QR CLUB MODAL */}
      {qrClub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setQrClub(null)} />
          <div className="relative z-10 w-full max-w-sm rounded-3xl surface-card p-6 text-center space-y-4 shadow-2xl">
            <h3 className="text-base font-extrabold">{qrClub.name}</h3>
            <div className="flex justify-center"><SvgQrCode value={`IL-CLUB-${qrClub.slug.toUpperCase()}`} size={180} /></div>
            <p className="text-xs text-slate-500">{t("QR ambassadeur pour découvrir et rejoindre ce club (zéro PII).")}</p>
            <button type="button" onClick={() => setQrClub(null)} className="rounded-xl bg-[#0F2744] text-white px-4 py-2 text-xs font-bold cursor-pointer">{t("Fermer")}</button>
          </div>
        </div>
      )}

      {/* PRINTABLE RECEIPT MODAL */}
      {receiptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setReceiptModal(null)} />
          <div className="relative z-10 w-full max-w-md rounded-3xl surface-card p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <StatusBadge tone="emerald"><CheckCircle2 className="w-3.5 h-3.5" /> {receiptModal.receiptNumber}</StatusBadge>
              <button type="button" onClick={() => setReceiptModal(null)} className="cursor-pointer no-print"><X className="w-4 h-4" /></button>
            </div>
            <h3 className="text-base font-extrabold">{t("Reçu officiel de cotisation IUGEE LIFE")}</h3>
            <div className="space-y-1 text-xs">
              <p><strong>{t("Membre")} :</strong> {receiptModal.studentName}</p>
              <p><strong>{t("Club")} :</strong> {receiptModal.clubName}</p>
              <p><strong>{t("Montant")} :</strong> {formatFcfa(receiptModal.declaredAmountFcfa)}</p>
              <p><strong>{t("Référence")} :</strong> {receiptModal.paymentReference}</p>
              <p><strong>{t("Validé par")} :</strong> {receiptModal.verifiedByName}</p>
            </div>
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2744] text-white px-4 py-2 text-xs font-bold cursor-pointer no-print">
              <Printer className="w-3.5 h-3.5" /> {t("Imprimer / PDF")}
            </button>
          </div>
        </div>
      )}
      {schools.length === -1 && null}
    </div>
  );
}
