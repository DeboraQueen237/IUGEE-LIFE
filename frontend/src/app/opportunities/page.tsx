"use client";

import React, { useMemo, useState } from "react";
import { Bookmark, BookmarkCheck, Briefcase, Calendar, CheckCircle2, MapPin } from "lucide-react";
import { useKeyceLife } from "@/context/KeyceLifeContext";
import { useI18n } from "@/i18n/I18nContext";
import { PageHeader, StatusBadge } from "@/components/UiPrimitives";
import type { OpportunityItem } from "@/types";

export default function OpportunitiesPage() {
  const { t } = useI18n();
  const { currentUser, opportunities, toggleSaveOpportunity } = useKeyceLife();
  const [typeFilter, setTypeFilter] = useState<OpportunityItem["type"] | "all" | "saved">("all");

  const typeMeta: Record<OpportunityItem["type"], { label: string; tone: "cyan" | "violet" | "amber" | "emerald" }> = {
    stage: { label: t("Stage"), tone: "cyan" },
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
        eyebrow={t("Passerelles Professionnelles • CAREER BOOST")}
        title={t("Opportunity Board")}
        subtitle={t(
          "Stages, bourses de certification, hackathons et appels à projets vérifiés par CAREER BOOST, WOMEN IN TECH et la coordination KEYCE."
        )}
      />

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
              typeFilter === item.key ? "bg-[#172554] text-white" : "surface-card"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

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
                  <button
                    type="button"
                    onClick={() => toggleSaveOpportunity(opp.id)}
                    className={`rounded-lg p-1.5 cursor-pointer ${
                      saved ? "text-[#6D28D9]" : "text-slate-400 hover:text-slate-600"
                    }`}
                    aria-label={t("Sauvegarder l'opportunité")}
                  >
                    {saved ? <BookmarkCheck className="w-5 h-5" /> : <Bookmark className="w-5 h-5" />}
                  </button>
                </div>

                <div>
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">{t(opp.title)}</h3>
                  <p className="text-xs font-semibold text-[#0891B2] mt-0.5 flex items-center gap-1.5">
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
    </div>
  );
}
