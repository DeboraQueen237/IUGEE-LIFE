"use client";

import React from "react";
import { Award, CheckCircle2, HeartHandshake, ShieldCheck, Sparkles, ThumbsUp } from "lucide-react";
import { useKeyceLife } from "@/context/KeyceLifeContext";
import { useI18n } from "@/i18n/I18nContext";
import { DimensionEmblem } from "@/components/BrandSvgs";
import { PageHeader, StatusBadge, clubDimensionMeta } from "@/components/UiPrimitives";

export default function TalentLabAndImpactPage() {
  const { t } = useI18n();
  const { impactProjects, endorseImpactProject } = useKeyceLife();

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={t("Concept Signature & Galerie de Réalisations")}
        title={t("TALENT LAB & Impact Wall")}
        subtitle={t(
          "Révéler avant de sélectionner : trois parcours inclusifs (Découverte, Progression, Scène) et le mur des projets étudiants validés avec autorisation de diffusion."
        )}
      />

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#6D28D9]" />
            {t("TALENT LAB — Parcours progressif & bienveillant")}
          </h2>
          <StatusBadge tone="amber">{t("Ouvert aux débutants")}</StatusBadge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              step: t("Parcours 01"),
              title: t("Découverte"),
              color: "#0891B2",
              desc: t(
                "Séances d'essai dans plusieurs disciplines (voix, éloquence, danse, tech créative, design) et mini-défis sans pression."
              ),
              deliverable: t("Aucun prérequis exigé"),
            },
            {
              step: t("Parcours 02"),
              title: t("Progression"),
              color: "#6D28D9",
              desc: t(
                "Ateliers réguliers en binômes, coaching technique, objectifs personnels et retours constructifs chaque vendredi."
              ),
              deliverable: t("Suivi personnalisé"),
            },
            {
              step: t("Parcours 03"),
              title: t("Scène & KEYCE TALENT SHOW"),
              color: "#D97706",
              desc: t(
                "Auditions volontaires, répétitions scéniques et présentation publique devant un jury pluraliste aux critères publiés à l'avance."
              ),
              deliverable: t("Prix utiles & bourses"),
            },
          ].map((track) => (
            <div key={track.step} className="surface-card rounded-2xl p-6 space-y-3 border-t-4" style={{ borderTopColor: track.color }}>
              <span className="text-xs font-mono-code font-bold uppercase" style={{ color: track.color }}>
                {track.step}
              </span>
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">{track.title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{track.desc}</p>
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4" /> {track.deliverable}
              </div>
            </div>
          ))}
        </div>

        <div className="surface-card rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-violet-50/40 dark:bg-violet-950/20">
          <div className="flex items-start gap-3">
            <HeartHandshake className="w-5 h-5 text-[#6D28D9] shrink-0 mt-0.5" />
            <div className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              <strong>{t("Garde-fous KEYCE TALENT SHOW :")}</strong>{" "}
              {t(
                "participation strictement volontaire, autorisation écrite d'image/voix, respect des droits musicaux, jury pluraliste (professionnels, enseignants, alumni, étudiants), zéro humiliation et distinction nette entre atelier et compétition."
              )}
            </div>
          </div>
          <StatusBadge tone="emerald">
            <Award className="w-3.5 h-3.5" /> {t("Critères publics")}
          </StatusBadge>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              {t("Impact Wall — Réalisations & Livrables Campus")}
            </h2>
            <p className="text-xs text-slate-500">
              {t("Chaque réalisation publiée dispose d'une autorisation de diffusion d'image vérifiée.")}
            </p>
          </div>
          <StatusBadge tone="cyan">{t("{n} projets publiés", { n: impactProjects.length })}</StatusBadge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {impactProjects.map((proj) => {
            const dim = clubDimensionMeta(proj.dimension);
            return (
              <article key={proj.id} className="surface-card rounded-2xl p-6 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg p-1.5 text-white" style={{ backgroundColor: dim.hex }}>
                        <DimensionEmblem dimension={proj.dimension} className="w-4 h-4" />
                      </span>
                      <StatusBadge tone="navy">{proj.clubName}</StatusBadge>
                    </div>
                    {proj.consentVerified && (
                      <StatusBadge tone="emerald">
                        <ShieldCheck className="w-3 h-3" /> {t("Diffusion autorisée")}
                      </StatusBadge>
                    )}
                  </div>

                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">{t(proj.title)}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                      {t(proj.summary)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 p-3 text-xs">
                    <span className="text-slate-500">{t("Résultat mesuré :")} </span>
                    <strong className="text-[#172554] dark:text-cyan-300">{t(proj.outcomeMetric)}</strong>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {proj.tags.map((tag) => (
                      <span key={tag} className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                        {t(tag)}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-[11px] text-slate-500">
                    {t("Équipe :")} <strong>{proj.authors.join(", ")}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => endorseImpactProject(proj.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-violet-50 dark:bg-violet-500/15 hover:bg-[#6D28D9] hover:text-white text-[#6D28D9] dark:text-violet-300 px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer shrink-0"
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    {t("Saluer ({n})", { n: proj.endorsements })}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
