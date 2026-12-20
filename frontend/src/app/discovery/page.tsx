"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ClipboardCheck, Compass, Plus, RotateCcw } from "lucide-react";
import { useIugeeLife } from "@/context/KeyceLifeContext";
import { useI18n } from "@/i18n/I18nContext";
import { DimensionEmblem, HealthScoreRing, SvgBarList } from "@/components/BrandSvgs";
import { EmptyStateCard, PageHeader, StatusBadge, clubDimensionMeta } from "@/components/UiPrimitives";
import { computeClubHealthScore, isGovernance, scoreClubMatch, type DiscoveryAnswers } from "@/lib/rules";
import type { ClubDimension } from "@/types";

const DEFAULT_PROPOSED_CLUBS = [
  "IUGEE GAME & FUN",
  "IUGEE POP CULTURE",
  "IUGEE MUSIC & VIBES",
  "IUGEE DANCE CREW",
  "IUGEE SPORTS & WELLNESS",
  "IUGEE SOCIAL & DISCOVERY",
  "IUGEE ART & IMAGINATION",
  "IUGEE FASHION & STYLE",
  "IUGEE THEATRE & EXPRESSION",
  "IUGEE TALENT LAB",
  "IUGEE CULTURE & LANGUAGES",
  "IUGEE BOOKS & STORIES",
  "IUGEE INNOVATION LAB",
  "CYBER & DIGITAL SECURITY",
  "DATA FOR IMPACT",
  "IUGEE STARTUP & BUSINESS",
  "LEADERSHIP & CAREER",
  "WOMEN'S EMPOWERMENT & LEADERSHIP",
  "HEALTH & HUMANITARIAN",
  "IUGEE ENVIRONMENT & COMMUNITY",
];

export default function DiscoveryPage() {
  const { t, lang } = useI18n();
  const {
    currentUser,
    clubs,
    surveys,
    surveyResponses,
    createSurvey,
    toggleSurveyStatus,
    submitSurveyResponse,
    joinClub,
  } = useIugeeLife();

  const [tab, setTab] = useState<"match" | "survey">("survey");
  const [answers, setAnswers] = useState<DiscoveryAnswers>({
    dimensions: ["leisure", "academic"],
    goal: "relax",
    style: "drop_in",
    beginnerFriendly: true,
  });

  // Poll creation
  const [showNewPoll, setShowNewPoll] = useState(false);
  const [pollForm, setPollForm] = useState({
    title: "Enquête d'intérêt inter-écoles 2026–2027",
    description: "Ne pas créer des clubs sur le papier : choisissez les clubs que vous souhaitez réellement rejoindre avant leur lancement pilote.",
    clubsText: DEFAULT_PROPOSED_CLUBS.join("\n"),
    slotsText: "Vendredi 13h30–15h00\nVendredi 15h30–17h30\nSamedi matin 09h30–12h00\nMercredi pause 12h30–14h00",
  });

  // Student response
  const activePoll = surveys.find((s) => s.status === "open") ?? surveys[0];
  const [pickedClubs, setPickedClubs] = useState<string[]>([]);
  const [pickedSlots, setPickedSlots] = useState<string[]>([]);
  const [maxFee, setMaxFee] = useState("2500");
  const [wantsLead, setWantsLead] = useState(false);
  const [talentArea, setTalentArea] = useState("");
  const [comment, setComment] = useState("");

  const recommendations = useMemo(() => {
    return clubs
      .filter((c) => c.status === "active" || c.status === "pilot")
      .map((club) => ({ club, ...scoreClubMatch(club, answers) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clubs, answers, lang]);

  const pollResults = useMemo(() => {
    if (!activePoll) return [];
    const responses = surveyResponses.filter((r) => r.surveyId === activePoll.id);
    const counts = new Map<string, number>();
    responses.forEach((r) => r.selectedClubs.forEach((c) => counts.set(c, (counts.get(c) ?? 0) + 1)));
    return Array.from(counts.entries())
      .map(([label, value]) => ({ label, value, color: "#0D9488", hint: t("vote(s)") }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 12);
  }, [activePoll, surveyResponses, t]);

  const toggleArr = (arr: string[], v: string, setter: (n: string[]) => void) => {
    setter(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  };

  const inputClass = "w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-xs outline-none focus:border-[#0D9488]";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Ne pas créer des clubs sur le papier")}
        title={t("Découverte & Enquête d'Intérêt")}
        subtitle={t("Consultez les étudiants de toutes les écoles IUGEE avant le lancement des clubs pilotes, ou utilisez le moteur de recommandation transparent sur les 4 piliers.")}
        actions={
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setTab("survey")} className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${tab === "survey" ? "bg-[#0F2744] text-white" : "surface-card"}`}>
              <ClipboardCheck className="w-3.5 h-3.5" /> {t("Enquête inter-écoles")}
            </button>
            <button type="button" onClick={() => setTab("match")} className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${tab === "match" ? "bg-[#0D9488] text-white" : "surface-card"}`}>
              <Compass className="w-3.5 h-3.5" /> {t("Club Discovery")}
            </button>
          </div>
        }
      />

      {tab === "survey" && (
        <div className="space-y-5">
          {isGovernance(currentUser.role) && (
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowNewPoll((v) => !v)} className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] text-white px-4 py-2 text-xs font-bold cursor-pointer">
                <Plus className="w-4 h-4" /> {t("Créer une enquête")}
              </button>
            </div>
          )}

          {showNewPoll && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createSurvey({
                  title: pollForm.title,
                  description: pollForm.description,
                  clubProposals: pollForm.clubsText.split("\n").map((s) => s.trim()).filter(Boolean),
                  timeSlots: pollForm.slotsText.split("\n").map((s) => s.trim()).filter(Boolean),
                });
                setShowNewPoll(false);
              }}
              className="surface-card rounded-3xl p-6 space-y-3"
            >
              <input required value={pollForm.title} onChange={(e) => setPollForm({ ...pollForm, title: e.target.value })} className={inputClass} />
              <textarea rows={2} value={pollForm.description} onChange={(e) => setPollForm({ ...pollForm, description: e.target.value })} className={inputClass} />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="space-y-1 block"><span className="text-xs font-bold">{t("Clubs proposés (1 par ligne)")}</span><textarea rows={6} value={pollForm.clubsText} onChange={(e) => setPollForm({ ...pollForm, clubsText: e.target.value })} className={inputClass} /></label>
                <label className="space-y-1 block"><span className="text-xs font-bold">{t("Créneaux proposés (1 par ligne)")}</span><textarea rows={6} value={pollForm.slotsText} onChange={(e) => setPollForm({ ...pollForm, slotsText: e.target.value })} className={inputClass} /></label>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowNewPoll(false)} className="rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer">{t("Annuler")}</button>
                <button type="submit" className="rounded-xl bg-[#0F2744] text-white px-4 py-1.5 text-xs font-bold cursor-pointer">{t("Publier l'enquête")}</button>
              </div>
            </form>
          )}

          {!activePoll ? (
            <EmptyStateCard
              icon={<ClipboardCheck className="w-6 h-6" />}
              title={t("Aucune enquête ouverte pour le moment")}
              description={t("La coordination peut lancer l'enquête d'intérêt inter-écoles avec les 20 clubs prévisionnels pour mesurer la demande réelle avant structuration.")}
              action={isGovernance(currentUser.role) ? <button type="button" onClick={() => setShowNewPoll(true)} className="rounded-xl bg-[#0D9488] text-white px-4 py-2 text-xs font-bold cursor-pointer">{t("Lancer l'enquête")}</button> : undefined}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitSurveyResponse({
                    surveyId: activePoll.id,
                    schoolName: currentUser.schoolName || currentUser.programme || "IUGEE",
                    selectedClubs: pickedClubs,
                    preferredSlots: pickedSlots,
                    maxContributionFcfa: Number(maxFee) || 0,
                    wantsToLead: wantsLead,
                    talentArea,
                    comment,
                  });
                }}
                className="lg:col-span-7 surface-card rounded-3xl p-6 space-y-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <StatusBadge tone={activePoll.status === "open" ? "emerald" : "slate"}>
                      {activePoll.status === "open" ? t("Consultation ouverte") : t("Clôturée")}
                    </StatusBadge>
                    <h2 className="text-lg font-extrabold mt-2">{activePoll.title}</h2>
                    <p className="text-xs text-slate-500 mt-1">{activePoll.description}</p>
                  </div>
                  {isGovernance(currentUser.role) && (
                    <button type="button" onClick={() => toggleSurveyStatus(activePoll.id)} className="rounded-lg border px-3 py-1 text-[11px] font-bold cursor-pointer">
                      {activePoll.status === "open" ? t("Clôturer") : t("Rouvrir")}
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-extrabold">{t("1. Quels clubs vous donnent vraiment envie ? ({n} sélectionné(s))", { n: pickedClubs.length })}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {activePoll.clubProposals.map((name) => {
                      const on = pickedClubs.includes(name);
                      return (
                        <button key={name} type="button" onClick={() => toggleArr(pickedClubs, name, setPickedClubs)} className={`rounded-xl border px-3 py-1.5 text-[11px] font-semibold transition cursor-pointer ${on ? "bg-[#0D9488] text-white border-[#0D9488]" : "border-slate-200 dark:border-slate-700 hover:border-[#0D9488]"}`}>
                          {name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-extrabold">{t("2. Vos créneaux idéaux")}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {activePoll.timeSlots.map((slot) => {
                      const on = pickedSlots.includes(slot);
                      return (
                        <button key={slot} type="button" onClick={() => toggleArr(pickedSlots, slot, setPickedSlots)} className={`rounded-xl border px-3 py-1.5 text-[11px] font-semibold cursor-pointer ${on ? "bg-[#0F2744] text-white border-[#0F2744]" : "border-slate-200 dark:border-slate-700"}`}>
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1 block"><span className="text-xs font-bold">{t("Cotisation acceptable max (FCFA)")}</span><input type="number" min={0} step={500} value={maxFee} onChange={(e) => setMaxFee(e.target.value)} className={inputClass} /></label>
                  <label className="space-y-1 block"><span className="text-xs font-bold">{t("Votre talent / centre d'intérêt")}</span><input value={talentArea} onChange={(e) => setTalentArea(e.target.value)} placeholder={t("Ex : chant, jeux, design, IA...")} className={inputClass} /></label>
                </div>

                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input type="checkbox" checked={wantsLead} onChange={(e) => setWantsLead(e.target.checked)} className="accent-[#0D9488]" />
                  {t("Je souhaite contribuer comme ambassadeur ou équipe fondatrice")}
                </label>

                <textarea rows={2} value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t("Une idée de club ou d'activité ? (optionnel)")} className={inputClass} />

                <button type="submit" disabled={activePoll.status !== "open" || pickedClubs.length === 0} className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] disabled:opacity-40 text-white px-5 py-2.5 text-xs font-bold cursor-pointer">
                  <CheckCircle2 className="w-4 h-4" /> {t("Envoyer ma réponse")}
                </button>
              </form>

              <div className="lg:col-span-5 surface-card rounded-3xl p-6 space-y-4 h-fit">
                <h3 className="text-base font-extrabold">{t("Résultats en direct ({n} répondant(s))", { n: surveyResponses.filter((r) => r.surveyId === activePoll.id).length })}</h3>
                {pollResults.length === 0 ? (
                  <p className="text-xs text-slate-500 py-8 text-center">{t("En attente des premières réponses étudiantes.")}</p>
                ) : (
                  <SvgBarList items={pollResults} />
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "match" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 surface-card rounded-3xl p-6 space-y-5 h-fit">
            <div className="flex justify-between items-center">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#0D9488]">{t("Vos préférences (sans profilage sensible)")}</p>
              <button type="button" onClick={() => setAnswers({ dimensions: ["leisure", "creative"], goal: "relax", style: "drop_in", beginnerFriendly: true })} className="text-xs text-slate-400 hover:text-slate-600 inline-flex items-center gap-1 cursor-pointer"><RotateCcw className="w-3 h-3" /> {t("Réinit.")}</button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(["leisure", "creative", "academic", "impact"] as ClubDimension[]).map((dim) => {
                const meta = clubDimensionMeta(dim);
                const on = answers.dimensions.includes(dim);
                return (
                  <button key={dim} type="button" onClick={() => setAnswers((p) => { const next = on ? p.dimensions.filter((d) => d !== dim) : [...p.dimensions, dim]; return { ...p, dimensions: next.length ? next : [dim] }; })} className={`flex items-center gap-2 rounded-xl border p-3 text-left text-xs font-bold cursor-pointer ${on ? "border-[#0D9488] bg-teal-50/70 dark:bg-teal-950/30" : "border-slate-200 dark:border-slate-700"}`}>
                    <DimensionEmblem dimension={dim} className="w-4 h-4 shrink-0" />
                    <span className="truncate">{meta.short}</span>
                  </button>
                );
              })}
            </div>
            <select value={answers.goal} onChange={(e) => setAnswers({ ...answers, goal: e.target.value as DiscoveryAnswers["goal"] })} className={inputClass}>
              <option value="relax">{t("Objectif : se détendre & rencontrer du monde")}</option>
              <option value="create">{t("Objectif : créer & exprimer un talent")}</option>
              <option value="build">{t("Objectif : pratiquer & booster sa carrière")}</option>
              <option value="impact">{t("Objectif : santé, solidarité & impact")}</option>
            </select>
            <select value={answers.style} onChange={(e) => setAnswers({ ...answers, style: e.target.value as DiscoveryAnswers["style"] })} className={inputClass}>
              <option value="drop_in">{t("Format : souple / drop-in")}</option>
              <option value="hands_on">{t("Format : ateliers pratiques")}</option>
              <option value="stage">{t("Format : scène ouverte / démos")}</option>
              <option value="mentorship">{t("Format : mentorat & accompagnement")}</option>
            </select>
            <label className="flex items-center gap-2 text-xs cursor-pointer"><input type="checkbox" checked={answers.beginnerFriendly} onChange={(e) => setAnswers({ ...answers, beginnerFriendly: e.target.checked })} className="accent-[#0D9488]" />{t("Prioriser les clubs ouverts aux débutants")}</label>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {recommendations.length === 0 ? (
              <EmptyStateCard icon={<Compass className="w-6 h-6" />} title={t("Aucun club actif à recommander")} description={t("Dès que vos clubs pilotes ou actifs sont enregistrés, ils apparaîtront ici selon vos préférences.")} action={<Link href="/clubs" className="rounded-xl bg-[#0F2744] text-white px-4 py-2 text-xs font-bold">{t("Voir les clubs")}</Link>} />
            ) : (
              recommendations.map(({ club, score, reasons }) => (
                <div key={club.id} className="surface-card rounded-2xl p-5 flex items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-extrabold">{club.name}</h3>
                      <StatusBadge tone="teal">{score}% {t("affinité")}</StatusBadge>
                    </div>
                    <p className="text-xs text-slate-500">{club.tagline}</p>
                    <p className="text-[11px] text-teal-700 dark:text-teal-300">{reasons.join(" • ")}</p>
                  </div>
                  <div className="flex flex-col items-center gap-2 shrink-0">
                    <HealthScoreRing score={computeClubHealthScore(club.health)} size={48} strokeWidth={4} />
                    <button type="button" onClick={() => joinClub(club.id, "", false)} className="rounded-lg bg-[#0D9488] text-white px-3 py-1 text-[11px] font-bold cursor-pointer">{t("Rejoindre")}</button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
