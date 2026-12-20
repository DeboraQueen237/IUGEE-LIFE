"use client";

import React, { useMemo, useState } from "react";
import { Bookmark, BookmarkCheck, Briefcase, Calendar, CheckCircle2, MapPin, Plus, Trash2 } from "lucide-react";
import { useIugeeLife } from "@/context/KeyceLifeContext";
import { useI18n } from "@/i18n/I18nContext";
import { EmptyStateCard, PageHeader, StatusBadge } from "@/components/UiPrimitives";
import { isGovernance } from "@/lib/rules";
import type { OpportunityItem } from "@/types";

export default function OpportunitiesPage() {
  const { t } = useI18n();
  const { currentUser, opportunities, addOpportunity, deleteOpportunity, toggleSaveOpportunity } = useIugeeLife();
  const [typeFilter, setTypeFilter] = useState<OpportunityItem["type"] | "all" | "saved">("all");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    title: "",
    organization: "",
    type: "stage" as OpportunityItem["type"],
    deadline: "",
    location: "Yaoundé, Cameroun",
    summary: "",
    tags: "",
  });

  const canPublish = isGovernance(currentUser.role) || currentUser.role === "professional";

  const typeMeta: Record<OpportunityItem["type"], { label: string; tone: "teal" | "violet" | "amber" | "emerald" }> = {
    stage: { label: t("Stage"), tone: "teal" },
    bourse: { label: t("Bourse"), tone: "violet" },
    concours: { label: t("Concours / Hackathon"), tone: "amber" },
    appel_projets: { label: t("Appel à projets"), tone: "emerald" },
  };

  const filtered = useMemo(() => {
    return opportunities.filter((o) => {
      if (typeFilter === "saved") return o.savedByUserIds.includes(currentUser.id);
      if (typeFilter !== "all" && o.type !== typeFilter) return false;
      return true;
    });
  }, [opportunities, typeFilter, currentUser.id]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Passerelles Professionnelles Inter-Écoles")}
        title={t("Opportunity Board")}
        subtitle={t(
          "Stages, bourses de certification, hackathons et appels à projets vérifiés par les coordinateurs, les professionnels partenaires et la gouvernance IUGEE."
        )}
        actions={
          canPublish ? (
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t("Publier une opportunité")}
            </button>
          ) : undefined
        }
      />

      {showAdd && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addOpportunity({
              title: form.title.trim(),
              organization: form.organization.trim(),
              type: form.type,
              deadline: form.deadline || new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
              location: form.location.trim() || "Yaoundé",
              summary: form.summary.trim(),
              tags: form.tags.split(",").map((x) => x.trim()).filter(Boolean),
            });
            setForm({ title: "", organization: "", type: "stage", deadline: "", location: "Yaoundé, Cameroun", summary: "", tags: "" });
            setShowAdd(false);
          }}
          className="surface-card rounded-2xl p-6 space-y-4"
        >
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">{t("Nouvelle opportunité vérifiée")}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input required placeholder={t("Intitulé de l'offre *")} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs" />
            <input required placeholder={t("Organisation / Entreprise *")} value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs" />
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as OpportunityItem["type"] })} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs">
              <option value="stage">{t("Stage")}</option>
              <option value="bourse">{t("Bourse")}</option>
              <option value="concours">{t("Concours / Hackathon")}</option>
              <option value="appel_projets">{t("Appel à projets")}</option>
            </select>
            <input type="date" aria-label={t("Échéance")} value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs" />
            <input placeholder={t("Lieu (ex : Yaoundé / Hybride)")} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs" />
            <input placeholder={t("Mots-clés (séparés par des virgules)")} value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs" />
          </div>
          <textarea required rows={2} placeholder={t("Description, critères et procédure de candidature *")} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAdd(false)} className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-bold cursor-pointer">{t("Annuler")}</button>
            <button type="submit" className="rounded-xl bg-[#0F2744] hover:bg-[#0D9488] text-white px-4 py-2 text-xs font-bold cursor-pointer">{t("Publier l'opportunité")}</button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap gap-2">
        {[
          { key: "all", label: t("Toutes ({n})", { n: opportunities.length }) },
          { key: "stage", label: t("Stages") },
          { key: "bourse", label: t("Bourses") },
          { key: "concours", label: t("Concours & Hackathons") },
          { key: "appel_projets", label: t("Appels à projets") },
          { key: "saved", label: t("Mes favoris") },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTypeFilter(item.key as typeof typeFilter)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer ${
              typeFilter === item.key ? "bg-[#0F2744] text-white" : "surface-card"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyStateCard
          icon={<Briefcase className="w-6 h-6" />}
          title={t("Aucune opportunité dans cette catégorie")}
          description={t("Les stages, bourses et appels à projets vérifiés pour les étudiants de l'IUGEE apparaîtront ici dès leur publication.")}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((opp) => {
            const tm = typeMeta[opp.type];
            const saved = opp.savedByUserIds.includes(currentUser.id);
            return (
              <article key={opp.id} className="surface-card rounded-2xl p-6 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge tone={tm.tone}>{tm.label}</StatusBadge>
                      <StatusBadge tone="slate">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />{" "}
                        {t("Vérifié : {by}", { by: t(opp.verifiedBy) })}
                      </StatusBadge>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleSaveOpportunity(opp.id)}
                        className={`rounded-lg p-1.5 cursor-pointer ${
                          saved ? "text-[#0D9488]" : "text-slate-400 hover:text-slate-600"
                        }`}
                        aria-label={t("Sauvegarder l'opportunité")}
                      >
                        {saved ? <BookmarkCheck className="w-5 h-5" /> : <Bookmark className="w-5 h-5" />}
                      </button>
                      {canPublish && (
                        <button
                          type="button"
                          onClick={() => deleteOpportunity(opp.id)}
                          aria-label={t("Supprimer l'opportunité")}
                          className="rounded-lg p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">{t(opp.title)}</h3>
                    <p className="text-xs font-semibold text-[#0D9488] mt-0.5 flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5" /> {t(opp.organization)}
                    </p>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{t(opp.summary)}</p>

                  <div className="flex flex-wrap gap-1.5">
                    {opp.tags.map((tag) => (
                      <span key={tag} className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium">
                        {t(tag)}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {t(opp.location)}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono-code font-semibold text-amber-700 dark:text-amber-400">
                    <Calendar className="w-3.5 h-3.5" /> {t("Échéance : {date}", { date: opp.deadline })}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
