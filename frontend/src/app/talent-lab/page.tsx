"use client";

import React, { useState } from "react";
import { Award, CheckCircle2, HeartHandshake, Plus, ShieldCheck, Sparkles, ThumbsUp, Trash2 } from "lucide-react";
import { useIugeeLife } from "@/context/KeyceLifeContext";
import { useI18n } from "@/i18n/I18nContext";
import { DimensionEmblem } from "@/components/BrandSvgs";
import { EmptyStateCard, PageHeader, StatusBadge, clubDimensionMeta } from "@/components/UiPrimitives";
import { isGovernance } from "@/lib/rules";

export default function TalentLabAndImpactPage() {
  const { t } = useI18n();
  const { currentUser, clubs, impactProjects, addImpactProject, deleteImpactProject, endorseImpactProject } = useIugeeLife();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    title: "",
    clubId: clubs[0]?.id || "",
    authors: "",
    summary: "",
    outcomeMetric: "",
    tags: "",
    consentVerified: false,
  });

  const canManage = isGovernance(currentUser.role) || currentUser.role === "club_president";

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={t("Concept Signature & Galerie de Réalisations")}
        title={t("IUGEE TALENT LAB & Impact Wall")}
        subtitle={t(
          "Révéler avant de sélectionner : trois parcours inclusifs (Découverte, Progression, Scène) et le mur des projets étudiants inter-écoles publiés avec autorisation écrite de diffusion."
        )}
        actions={
          canManage ? (
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t("Publier une réalisation")}
            </button>
          ) : undefined
        }
      />

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#0D9488]" />
            {t("TALENT LAB — Parcours progressif & bienveillant")}
          </h2>
          <StatusBadge tone="amber">{t("Ouvert aux débutants")}</StatusBadge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              step: t("Parcours 01"),
              title: t("Découverte"),
              color: "#0284C7",
              desc: t(
                "Séances d'essai dans plusieurs disciplines (voix, éloquence, danse, théâtre, photo, design, tech créative) et mini-défis sans pression."
              ),
              deliverable: t("Aucun prérequis exigé"),
            },
            {
              step: t("Parcours 02"),
              title: t("Progression"),
              color: "#0D9488",
              desc: t(
                "Ateliers réguliers en binômes, coaching technique, objectifs personnels et retours constructifs chaque vendredi."
              ),
              deliverable: t("Suivi personnalisé"),
            },
            {
              step: t("Parcours 03"),
              title: t("Scène & IUGEE TALENT SHOW"),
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

        <div className="surface-card rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-teal-50/40 dark:bg-teal-950/20">
          <div className="flex items-start gap-3">
            <HeartHandshake className="w-5 h-5 text-[#0D9488] shrink-0 mt-0.5" />
            <div className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              <strong>{t("Garde-fous IUGEE TALENT SHOW :")}</strong>{" "}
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

      {showAdd && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addImpactProject({
              title: form.title.trim(),
              clubId: form.clubId || clubs[0]?.id || "inter-ecoles",
              authors: form.authors.split(",").map((a) => a.trim()).filter(Boolean),
              summary: form.summary.trim(),
              outcomeMetric: form.outcomeMetric.trim(),
              tags: form.tags.split(",").map((x) => x.trim()).filter(Boolean),
              consentVerified: form.consentVerified,
            });
            setForm({ title: "", clubId: clubs[0]?.id || "", authors: "", summary: "", outcomeMetric: "", tags: "", consentVerified: false });
            setShowAdd(false);
          }}
          className="surface-card rounded-2xl p-6 space-y-4"
        >
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">{t("Ajouter une réalisation à l'Impact Wall")}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input required placeholder={t("Titre du projet ou spectacle *")} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs" />
            <select value={form.clubId} onChange={(e) => setForm({ ...form, clubId: e.target.value })} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs">
              <option value="">{t("Inter-écoles / Club à associer")}</option>
              {clubs.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <input required placeholder={t("Auteurs / Équipe (séparés par des virgules) *")} value={form.authors} onChange={(e) => setForm({ ...form, authors: e.target.value })} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs" />
            <input required placeholder={t("Résultat mesuré (ex : 120 participants, 3 écoles) *")} value={form.outcomeMetric} onChange={(e) => setForm({ ...form, outcomeMetric: e.target.value })} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs" />
          </div>
          <textarea required rows={2} placeholder={t("Résumé du livrable et de son impact *")} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs" />
          <input placeholder={t("Mots-clés (séparés par des virgules)")} value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs" />
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
            <input type="checkbox" checked={form.consentVerified} onChange={(e) => setForm({ ...form, consentVerified: e.target.checked })} className="rounded accent-[#0D9488]" />
            {t("Autorisation écrite d'image et de diffusion vérifiée pour tous les participants")}
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAdd(false)} className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-bold cursor-pointer">{t("Annuler")}</button>
            <button type="submit" className="rounded-xl bg-[#0F2744] hover:bg-[#0D9488] text-white px-4 py-2 text-xs font-bold cursor-pointer">{t("Publier")}</button>
          </div>
        </form>
      )}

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
          <StatusBadge tone="teal">{t("{n} projets publiés", { n: impactProjects.length })}</StatusBadge>
        </div>

        {impactProjects.length === 0 ? (
          <EmptyStateCard
            icon={<Sparkles className="w-6 h-6" />}
            title={t("Aucune réalisation publiée pour le moment")}
            description={t("Publiez ici les créations, actions solidaires, spectacles et prototypes réalisés par les clubs de l'IUGEE.")}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {impactProjects.map((proj) => {
              const dim = clubDimensionMeta(proj.dimension);
              return (
                <article key={proj.id} className="surface-card rounded-2xl p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="rounded-lg p-1.5 text-white shrink-0" style={{ backgroundColor: dim.hex }}>
                          <DimensionEmblem dimension={proj.dimension} className="w-4 h-4" />
                        </span>
                        <StatusBadge tone="navy">{proj.clubName}</StatusBadge>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {proj.consentVerified && (
                          <StatusBadge tone="emerald">
                            <ShieldCheck className="w-3 h-3" /> {t("Diffusion autorisée")}
                          </StatusBadge>
                        )}
                        {canManage && (
                          <button
                            type="button"
                            onClick={() => deleteImpactProject(proj.id)}
                            aria-label={t("Supprimer la réalisation")}
                            className="rounded-lg p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white">{t(proj.title)}</h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                        {t(proj.summary)}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 p-3 text-xs">
                      <span className="text-slate-500">{t("Résultat mesuré :")} </span>
                      <strong className="text-[#0F2744] dark:text-teal-300">{t(proj.outcomeMetric)}</strong>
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
                    <span className="text-[11px] text-slate-500 truncate">
                      {t("Équipe :")} <strong>{proj.authors.join(", ")}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => endorseImpactProject(proj.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-teal-50 dark:bg-teal-500/15 hover:bg-[#0D9488] hover:text-white text-[#0D9488] dark:text-teal-300 px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer shrink-0"
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      {t("Saluer ({n})", { n: proj.endorsements })}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
