"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Compass, RotateCcw, Sparkles } from "lucide-react";
import { useKeyceLife } from "@/context/KeyceLifeContext";
import { useI18n } from "@/i18n/I18nContext";
import { DimensionEmblem, HealthScoreRing } from "@/components/BrandSvgs";
import { PageHeader, StatusBadge, clubDimensionMeta } from "@/components/UiPrimitives";
import { computeClubHealthScore, scoreClubMatch, type DiscoveryAnswers } from "@/lib/rules";
import type { ClubDimension } from "@/types";

export default function DiscoveryPage() {
  const { t, lang } = useI18n();
  const { clubs, joinClub } = useKeyceLife();

  const [answers, setAnswers] = useState<DiscoveryAnswers>({
    dimensions: ["tech"],
    goal: "build",
    style: "hands_on",
    beginnerFriendly: true,
  });

  const toggleDim = (d: ClubDimension) => {
    setAnswers((prev) => {
      const has = prev.dimensions.includes(d);
      const next = has ? prev.dimensions.filter((x) => x !== d) : [...prev.dimensions, d];
      return { ...prev, dimensions: next.length > 0 ? next : [d] };
    });
  };

  const recommendations = useMemo(() => {
    return clubs
      .filter((c) => c.status === "active")
      .map((club) => ({
        club,
        ...scoreClubMatch(club, answers),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clubs, answers, lang]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Touche Originale • Sans profilage sensible")}
        title={t("Club Discovery — Trouvez vos clubs KEYCE")}
        subtitle={t(
          "Répondez à 4 préférences simples d'apprentissage : l'algorithme transparent calcule en temps réel les clubs les plus compatibles sans stocker aucune donnée sensible."
        )}
        actions={
          <button
            type="button"
            onClick={() =>
              setAnswers({
                dimensions: ["tech", "culture"],
                goal: "build",
                style: "hands_on",
                beginnerFriendly: true,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl surface-card px-4 py-2 text-xs font-bold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t("Réinitialiser")}
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 surface-card rounded-2xl p-6 space-y-6 h-fit">
          <div className="space-y-2.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#6D28D9] dark:text-violet-400">
              {t("1. Quelles dimensions vous attirent ?")}
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {(["tech", "business", "culture", "wellness"] as const).map((dim) => {
                const meta = clubDimensionMeta(dim);
                const active = answers.dimensions.includes(dim);
                return (
                  <button
                    key={dim}
                    type="button"
                    onClick={() => toggleDim(dim)}
                    className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                      active
                        ? "border-[#6D28D9] bg-violet-50 dark:bg-violet-500/15 text-slate-900 dark:text-white"
                        : "border-slate-200 dark:border-slate-800 hover:border-slate-300"
                    }`}
                  >
                    <span className="rounded-lg p-1.5 text-white shrink-0" style={{ backgroundColor: meta.hex }}>
                      <DimensionEmblem dimension={dim} className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-bold leading-tight">{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#6D28D9] dark:text-violet-400">
              {t("2. Votre objectif principal ce semestre")}
            </p>
            <div className="grid grid-cols-1 gap-2">
              {[
                { key: "build", label: t("Construire des projets techniques, code, IA ou hardware") },
                { key: "lead", label: t("Développer mon leadership, pitch, CV et réseau pro") },
                { key: "create", label: t("Créer (design, photo, vidéo, scène, presse, mode)") },
                { key: "impact", label: t("M'engager pour l'inclusion STEM et l'impact citoyen") },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setAnswers({ ...answers, goal: opt.key as DiscoveryAnswers["goal"] })}
                  className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-all cursor-pointer ${
                    answers.goal === opt.key
                      ? "border-[#0891B2] bg-cyan-50 dark:bg-cyan-500/15 text-[#172554] dark:text-cyan-200"
                      : "border-slate-200 dark:border-slate-800"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#6D28D9] dark:text-violet-400">
              {t("3. Format d'activité préféré")}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { key: "hands_on", label: t("Ateliers pratiques") },
                { key: "mentorship", label: t("Mentorat & coaching") },
                { key: "stage", label: t("Scène, démos & pitch") },
                { key: "competition", label: t("Défis, CTF & concours") },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setAnswers({ ...answers, style: opt.key as DiscoveryAnswers["style"] })}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition-all cursor-pointer ${
                    answers.style === opt.key
                      ? "border-[#172554] bg-[#172554] text-white"
                      : "border-slate-200 dark:border-slate-800"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 p-3 text-xs font-semibold cursor-pointer">
            <input
              id="discovery-beginner"
              name="beginnerFriendly"
              type="checkbox"
              checked={answers.beginnerFriendly}
              onChange={(e) => setAnswers({ ...answers, beginnerFriendly: e.target.checked })}
            />
            {t("Prioriser les clubs ouverts aux débutants / cotisation accessible")}
          </label>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Compass className="w-5 h-5 text-[#0891B2]" />
              {t("Vos 6 meilleures correspondances")}
            </h2>
            <StatusBadge tone="cyan">{t("Calcul local transparent")}</StatusBadge>
          </div>

          <div className="space-y-4">
            {recommendations.map(({ club, score, reasons }, idx) => {
              const dim = clubDimensionMeta(club.dimension);
              return (
                <div
                  key={club.id}
                  className="surface-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#6D28D9] transition-all"
                >
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-[#172554] text-white px-2 py-0.5 text-xs font-mono-code font-bold">
                        {t("#{rank} • {score}% match", { rank: idx + 1, score })}
                      </span>
                      <StatusBadge tone={dim.tone}>{dim.label}</StatusBadge>
                      {club.isSignature && (
                        <StatusBadge tone="amber">
                          <Sparkles className="w-3 h-3" /> {t("Signature")}
                        </StatusBadge>
                      )}
                    </div>
                    <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">{club.name}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{t(club.tagline)}</p>
                    <ul className="space-y-1 pt-1">
                      {reasons.map((r, i) => (
                        <li key={i} className="flex items-center gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          {r}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0">
                    <HealthScoreRing score={computeClubHealthScore(club.health)} size={50} strokeWidth={4.5} />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => joinClub(club.id, "DISCOVERY-INSCRIPTION", club.annualFeeFcfa === 0)}
                        className="rounded-xl bg-[#0891B2] hover:bg-cyan-700 text-white px-3.5 py-2 text-xs font-bold cursor-pointer"
                      >
                        {t("Adhérer")}
                      </button>
                      <Link
                        href="/clubs"
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-bold"
                      >
                        {t("Fiche")} <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
