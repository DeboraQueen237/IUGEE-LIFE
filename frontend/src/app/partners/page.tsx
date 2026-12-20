"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  Handshake,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useIugeeLife } from "@/context/KeyceLifeContext";
import { useI18n } from "@/i18n/I18nContext";
import { EmptyStateCard, PageHeader, StatusBadge } from "@/components/UiPrimitives";
import { formatFcfa, isGovernance } from "@/lib/rules";
import type { PartnerLead, SponsorNeed } from "@/types";

export default function PartnersPage() {
  const { t } = useI18n();
  const {
    currentUser,
    partners,
    sponsorNeeds,
    clubs,
    updatePartnerStatus,
    addPartnerLead,
    deletePartnerLead,
    addSponsorNeed,
    deleteSponsorNeed,
  } = useIugeeLife();
  const [tab, setTab] = useState<"directory" | "sponsor_corner">("directory");
  const [showAdd, setShowAdd] = useState(false);
  const [showAddSponsor, setShowAddSponsor] = useState(false);
  const [form, setForm] = useState({
    organization: "",
    domain: "",
    relevance: "",
    publicContact: "",
    targetClub: clubs[0]?.name ?? "IUGEE LIFE",
  });
  const [sponsorForm, setSponsorForm] = useState({
    clubId: clubs[0]?.id ?? "",
    title: "",
    category: "in_kind" as SponsorNeed["category"],
    amountOrValueFcfa: 150000,
    counterpart: "",
    tier: "soutien" as SponsorNeed["tier"],
    fundedPct: 0,
  });

  const gov = isGovernance(currentUser.role);

  const statusMeta: Record<PartnerLead["status"], { label: string; tone: "slate" | "teal" | "amber" | "emerald" }> = {
    to_qualify: { label: t("À qualifier"), tone: "slate" },
    contacted: { label: t("Contacté"), tone: "teal" },
    in_discussion: { label: t("En discussion"), tone: "amber" },
    confirmed: { label: t("Confirmé"), tone: "emerald" },
  };

  const tierLabel = (tier: string) => {
    const map: Record<string, string> = {
      soutien: t("Soutien"),
      officiel: t("Officiel"),
      principal: t("Principal"),
    };
    return map[tier] ?? tier;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Écosystème Cameroun & Sponsor Corner")}
        title={t("Professionnels, Partenaires & Sponsoring")}
        subtitle={t(
          "Prospection par besoin et proposition de valeur : mentorat inter-écoles, intervenants métiers, apports en nature et paliers de sponsoring transparents."
        )}
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTab("directory")}
              className={`rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
                tab === "directory" ? "bg-[#0F2744] text-white" : "surface-card"
              }`}
            >
              {t("Répertoire Partenaires ({n})", { n: partners.length })}
            </button>
            <button
              type="button"
              onClick={() => setTab("sponsor_corner")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
                tab === "sponsor_corner" ? "bg-[#0D9488] text-white" : "surface-card"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {t("Sponsor Corner ({n})", { n: sponsorNeeds.length })}
            </button>
            {gov && tab === "directory" && (
              <button
                type="button"
                onClick={() => setShowAdd((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] text-white px-4 py-2 text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {t("Ajouter une piste")}
              </button>
            )}
            {gov && tab === "sponsor_corner" && (
              <button
                type="button"
                onClick={() => setShowAddSponsor((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#D97706] text-white px-4 py-2 text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {t("Ajouter un besoin")}
              </button>
            )}
          </div>
        }
      />

      <div className="rounded-2xl bg-amber-50/80 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 p-4 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
        <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>{t("Principe de transparence institutionnelle :")}</strong>{" "}
          {t(
            "aucune organisation listée en prospection n'est présentée comme sponsor acquis sans accord écrit et convention signée. Vérifiez toujours l'interlocuteur officiel RSE/communication avant tout envoi."
          )}
        </p>
      </div>

      {showAdd && tab === "directory" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addPartnerLead(form);
            setShowAdd(false);
            setForm({ organization: "", domain: "", relevance: "", publicContact: "", targetClub: clubs[0]?.name ?? "IUGEE LIFE" });
          }}
          className="surface-card rounded-2xl p-6 space-y-4"
        >
          <h2 className="text-base font-extrabold">{t("Ajouter une piste partenaire ou professionnel")}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input id="part-org" name="organization" required placeholder={t("Nom organisation ou mentor *")} value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs" />
            <input id="part-domain" name="domain" required placeholder={t("Domaine d'expertise *")} value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs" />
            <input id="part-contact" name="publicContact" required placeholder={t("Contact public repéré (email/site/tél) *")} value={form.publicContact} onChange={(e) => setForm({ ...form, publicContact: e.target.value })} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs" />
            <select id="part-club" name="targetClub" value={form.targetClub} onChange={(e) => setForm({ ...form, targetClub: e.target.value })} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs">
              <option value="IUGEE LIFE">{t("Inter-écoles IUGEE")}</option>
              {clubs.map((c) => (<option key={c.id} value={c.name}>{c.name}</option>))}
            </select>
          </div>
          <textarea id="part-relevance" name="relevance" required rows={2} placeholder={t("Pertinence et proposition de valeur pour nos étudiants *")} value={form.relevance} onChange={(e) => setForm({ ...form, relevance: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAdd(false)} className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-bold cursor-pointer">{t("Annuler")}</button>
            <button type="submit" className="rounded-xl bg-[#0D9488] text-white px-4 py-2 text-xs font-bold cursor-pointer">{t("Enregistrer la piste")}</button>
          </div>
        </form>
      )}

      {showAddSponsor && tab === "sponsor_corner" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const club = clubs.find((c) => c.id === sponsorForm.clubId);
            addSponsorNeed({
              clubId: sponsorForm.clubId || "inter-ecoles",
              clubName: club?.name || "IUGEE LIFE",
              title: sponsorForm.title.trim(),
              category: sponsorForm.category,
              amountOrValueFcfa: Number(sponsorForm.amountOrValueFcfa) || 0,
              counterpart: sponsorForm.counterpart.trim(),
              tier: sponsorForm.tier,
              fundedPct: Math.min(100, Math.max(0, Number(sponsorForm.fundedPct) || 0)),
            });
            setShowAddSponsor(false);
            setSponsorForm({ clubId: clubs[0]?.id ?? "", title: "", category: "in_kind", amountOrValueFcfa: 150000, counterpart: "", tier: "soutien", fundedPct: 0 });
          }}
          className="surface-card rounded-2xl p-6 space-y-4"
        >
          <h2 className="text-base font-extrabold">{t("Publier un besoin de sponsoring")}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input required placeholder={t("Intitulé du besoin *")} value={sponsorForm.title} onChange={(e) => setSponsorForm({ ...sponsorForm, title: e.target.value })} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs" />
            <select value={sponsorForm.clubId} onChange={(e) => setSponsorForm({ ...sponsorForm, clubId: e.target.value })} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs">
              <option value="">{t("Inter-écoles IUGEE")}</option>
              {clubs.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
            </select>
            <select value={sponsorForm.category} onChange={(e) => setSponsorForm({ ...sponsorForm, category: e.target.value as SponsorNeed["category"] })} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs">
              <option value="in_kind">{t("Apport en nature")}</option>
              <option value="financial">{t("Soutien financier")}</option>
              <option value="mentorship">{t("Mentorat")}</option>
              <option value="venue">{t("Salle / Matériel")}</option>
            </select>
            <input type="number" min={0} placeholder={t("Valeur estimée (FCFA)")} value={sponsorForm.amountOrValueFcfa} onChange={(e) => setSponsorForm({ ...sponsorForm, amountOrValueFcfa: Number(e.target.value) })} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs" />
            <select value={sponsorForm.tier} onChange={(e) => setSponsorForm({ ...sponsorForm, tier: e.target.value as SponsorNeed["tier"] })} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs">
              <option value="soutien">{t("Soutien")}</option>
              <option value="officiel">{t("Officiel")}</option>
              <option value="principal">{t("Principal")}</option>
            </select>
            <input type="number" min={0} max={100} placeholder={t("% mobilisé")} value={sponsorForm.fundedPct} onChange={(e) => setSponsorForm({ ...sponsorForm, fundedPct: Number(e.target.value) })} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs" />
          </div>
          <textarea required rows={2} placeholder={t("Contrepartie transparente proposée *")} value={sponsorForm.counterpart} onChange={(e) => setSponsorForm({ ...sponsorForm, counterpart: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAddSponsor(false)} className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-bold cursor-pointer">{t("Annuler")}</button>
            <button type="submit" className="rounded-xl bg-[#0F2744] text-white px-4 py-2 text-xs font-bold cursor-pointer">{t("Publier le besoin")}</button>
          </div>
        </form>
      )}

      {tab === "directory" && (
        partners.length === 0 ? (
          <EmptyStateCard
            icon={<Handshake className="w-6 h-6" />}
            title={t("Aucune piste partenaire enregistrée")}
            description={t("Ajoutez les entreprises, ONG, écoles partenaires et mentors professionnels repérés pour les clubs de l'IUGEE.")}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {partners.map((p) => {
              const sm = statusMeta[p.status];
              return (
                <article key={p.id} className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-base font-extrabold text-slate-900 dark:text-white truncate">{p.organization}</h3>
                        <p className="text-xs font-semibold text-[#0D9488]">{t(p.domain)}</p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <StatusBadge tone={sm.tone}>{sm.label}</StatusBadge>
                        {gov && (
                          <button
                            type="button"
                            onClick={() => deletePartnerLead(p.id)}
                            aria-label={t("Supprimer le partenaire")}
                            className="rounded-lg p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{t(p.relevance)}</p>
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3 text-[11px] font-mono-code text-slate-600 dark:text-slate-300 break-all">
                      {t(p.publicContact)}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {p.targetClubs.map((c) => (
                        <span key={c} className="rounded-md bg-[#0F2744]/10 dark:bg-slate-200/15 px-2 py-0.5 text-[10px] font-bold text-[#0F2744] dark:text-slate-100">
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                    {p.website ? (
                      <a
                        href={p.website}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#0D9488] hover:underline"
                      >
                        {t("Site officiel")} <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <span className="text-[11px] text-slate-400">{t("Contact à vérifier")}</span>
                    )}

                    {gov && (
                      <select
                        aria-label={t("Statut de {org}", { org: p.organization })}
                        value={p.status}
                        onChange={(e) => updatePartnerStatus(p.id, e.target.value as PartnerLead["status"])}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[11px] font-semibold"
                      >
                        <option value="to_qualify">{t("À qualifier")}</option>
                        <option value="contacted">{t("Contacté")}</option>
                        <option value="in_discussion">{t("En discussion")}</option>
                        <option value="confirmed">{t("Confirmé")}</option>
                      </select>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )
      )}

      {tab === "sponsor_corner" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                tier: t("Partenaire Soutien"),
                range: t("100k - 250k FCFA ou nature"),
                perks: t("Mention supports numériques, remerciements IUGEE PRESS et bilan d'impact."),
              },
              {
                tier: t("Partenaire Officiel"),
                range: "250k - 500k FCFA",
                perks: t("Stand dédié IUGEE CLUB EXPO, atelier métier, logo supports officiels et rapport."),
              },
              {
                tier: t("Partenaire Principal"),
                range: t("500k+ FCFA / Saison"),
                perks: t("Co-parrainage IUGEE TALENT SHOW / EXPO, siège jury, recrutement stages et capsule IUGEE TV."),
              },
            ].map((tierItem) => (
              <div key={tierItem.tier} className="surface-card rounded-2xl p-5 space-y-2 border-t-4 border-t-[#0D9488]">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">{tierItem.tier}</h3>
                  <Handshake className="w-4 h-4 text-[#D97706]" />
                </div>
                <p className="text-xs font-mono-code font-bold text-[#0F2744] dark:text-teal-300">{tierItem.range}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{tierItem.perks}</p>
              </div>
            ))}
          </div>

          {sponsorNeeds.length === 0 ? (
            <EmptyStateCard
              icon={<Sparkles className="w-6 h-6" />}
              title={t("Aucun besoin de sponsoring publié")}
              description={t("Publiez des besoins précis (sonorisation, récompenses, matériel créatif, mentors) accompagnés d'une contrepartie transparente.")}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {sponsorNeeds.map((need) => (
                <div key={need.id} className="surface-card rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge tone="navy">{need.clubName}</StatusBadge>
                      <StatusBadge tone={need.category === "in_kind" ? "teal" : "amber"}>
                        {need.category === "in_kind" ? t("Apport en nature") : need.category === "mentorship" ? t("Mentorat") : need.category === "venue" ? t("Salle / Matériel") : t("Soutien financier")}
                      </StatusBadge>
                    </div>
                    {gov && (
                      <button
                        type="button"
                        onClick={() => deleteSponsorNeed(need.id)}
                        aria-label={t("Supprimer le besoin")}
                        className="rounded-lg p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">{t(need.title)}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    <strong>{t("Contrepartie proposée :")}</strong> {t(need.counterpart)}
                  </p>
                  <div className="space-y-1.5 pt-2">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="font-mono-code text-[#0F2744] dark:text-teal-300">
                        {t("Objectif : {amount}", { amount: formatFcfa(need.amountOrValueFcfa) })}
                      </span>
                      <span className="font-mono-code text-emerald-600">
                        {t("{pct}% mobilisé", { pct: need.fundedPct })}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-[#0F2744] via-[#0D9488] to-[#D97706] rounded-full" style={{ width: `${need.fundedPct}%` }} />
                    </div>
                  </div>
                  <div className="pt-2 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      {t("Convention écrite obligatoire")}
                    </span>
                    <span className="inline-flex items-center gap-1 font-bold uppercase text-[#0D9488]">
                      <FileText className="w-3 h-3" /> {t("Palier {tier}", { tier: tierLabel(need.tier) })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
