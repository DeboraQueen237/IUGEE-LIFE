"use client";

import React, { useState } from "react";
import { Building2, CheckCircle2, MapPin, Plus, QrCode, Sparkles, Trash2, Users, X } from "lucide-react";
import { useIugeeLife } from "@/context/KeyceLifeContext";
import { useI18n } from "@/i18n/I18nContext";
import { DimensionEmblem, SvgQrCode } from "@/components/BrandSvgs";
import { EmptyStateCard, PageHeader, StatusBadge, clubDimensionMeta } from "@/components/UiPrimitives";
import { isGovernance } from "@/lib/rules";
import type { ExpoStand } from "@/types";

export default function ExpoPage() {
  const { t } = useI18n();
  const { currentUser, clubs, expoStands, addExpoStand, deleteExpoStand, checkInExpoStand } = useIugeeLife();
  const [zoneFilter, setZoneFilter] = useState<string>("all");
  const [qrStand, setQrStand] = useState<ExpoStand | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    standNumber: "",
    clubId: clubs[0]?.id || "",
    zone: "",
    demoTitle: "",
    demoDescription: "",
    sponsorPitch: "",
  });

  const canManage = isGovernance(currentUser.role) || currentUser.role === "club_president";
  const zones = Array.from(new Set(expoStands.map((s) => s.zone)));
  const filtered = zoneFilter === "all" ? expoStands : expoStands.filter((s) => s.zone === zoneFilter);
  const totalVisitors = expoStands.reduce((s, st) => s + st.visitorsCount, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Événement Signature Semestriel • Inter-Écoles")}
        title={t("IUGEE CLUB EXPO — Le Campus en Vitrine")}
        subtitle={t(
          "Catalogue des stands, démonstrations en direct, pitchs de sponsoring, scène ouverte TALENT LAB et QR codes de découverte pour les étudiants et partenaires de tout l'IUGEE."
        )}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone="teal">
              <Users className="w-3.5 h-3.5" /> {t("{n} passages stands enregistrés", { n: totalVisitors })}
            </StatusBadge>
            {canManage && (
              <button
                type="button"
                onClick={() => setShowAdd((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {t("Ajouter un stand")}
              </button>
            )}
          </div>
        }
      />

      <div className="surface-card rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          {
            time: "09h30 - 11h00",
            title: t("Ouverture & Visite Stands"),
            desc: t("Démos clubs loisirs, créatifs, tech, science et impact."),
          },
          {
            time: "11h00 - 12h30",
            title: t("Pitchs de Sponsoring"),
            desc: t("Chaque club présente un besoin concret et sa contrepartie."),
          },
          {
            time: "13h30 - 15h30",
            title: t("Espace Entreprises & ONG"),
            desc: t("Rencontres stages, mentorat et adhésions sur place par QR."),
          },
          {
            time: "15h30 - 17h30",
            title: t("Scène Ouverte & Finale TALENT LAB"),
            desc: t("Performances, remise de prix utiles et couverture IUGEE PRESS."),
          },
        ].map((step) => (
          <div key={step.time} className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3.5 border border-slate-200/70 dark:border-slate-800 space-y-1">
            <span className="text-[11px] font-mono-code font-bold text-[#0D9488]">{step.time}</span>
            <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">{step.title}</h3>
            <p className="text-[11px] text-slate-500 leading-relaxed">{step.desc}</p>
          </div>
        ))}
      </div>

      {showAdd && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addExpoStand({
              standNumber: form.standNumber.trim() || `S-${expoStands.length + 1}`,
              clubId: form.clubId || clubs[0]?.id || "inter-ecoles",
              zone: form.zone.trim() || t("Hall Principal IUGEE"),
              demoTitle: form.demoTitle.trim(),
              demoDescription: form.demoDescription.trim(),
              sponsorPitch: form.sponsorPitch.trim() || t("À définir avec la trésorerie."),
            });
            setForm({ standNumber: "", clubId: clubs[0]?.id || "", zone: "", demoTitle: "", demoDescription: "", sponsorPitch: "" });
            setShowAdd(false);
          }}
          className="surface-card rounded-2xl p-6 space-y-4"
        >
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">{t("Créer un stand EXPO")}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input required placeholder={t("Numéro de stand (ex : A-01) *")} value={form.standNumber} onChange={(e) => setForm({ ...form, standNumber: e.target.value })} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs" />
            <select value={form.clubId} onChange={(e) => setForm({ ...form, clubId: e.target.value })} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs">
              <option value="">{t("Stand inter-écoles / Club à associer")}</option>
              {clubs.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <input required placeholder={t("Zone du campus (ex : Hall A, Esplanade) *")} value={form.zone} onChange={(e) => setForm({ ...form, zone: e.target.value })} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs" />
          </div>
          <input required placeholder={t("Titre de la démonstration *")} value={form.demoTitle} onChange={(e) => setForm({ ...form, demoTitle: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs" />
          <textarea required rows={2} placeholder={t("Description de l'animation sur le stand *")} value={form.demoDescription} onChange={(e) => setForm({ ...form, demoDescription: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs" />
          <input placeholder={t("Besoin sponsoring / contrepartie proposée")} value={form.sponsorPitch} onChange={(e) => setForm({ ...form, sponsorPitch: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAdd(false)} className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-bold cursor-pointer">{t("Annuler")}</button>
            <button type="submit" className="rounded-xl bg-[#0F2744] hover:bg-[#0D9488] text-white px-4 py-2 text-xs font-bold cursor-pointer">{t("Enregistrer le stand")}</button>
          </div>
        </form>
      )}

      {expoStands.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setZoneFilter("all")}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer ${
              zoneFilter === "all" ? "bg-[#0F2744] text-white" : "surface-card"
            }`}
          >
            {t("Toutes les zones ({n})", { n: expoStands.length })}
          </button>
          {zones.map((z) => (
            <button
              key={z}
              type="button"
              onClick={() => setZoneFilter(z)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer ${
                zoneFilter === z ? "bg-[#0D9488] text-white" : "surface-card"
              }`}
            >
              {t(z)}
            </button>
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyStateCard
          icon={<Building2 className="w-6 h-6" />}
          title={t("Aucun stand EXPO enregistré")}
          description={t("Préparez la prochaine édition d'IUGEE CLUB EXPO en ajoutant les stands officiels des clubs et leurs QR codes de découverte.")}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((stand) => {
            const dim = clubDimensionMeta(stand.dimension);
            return (
              <article key={stand.id} className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="rounded-xl p-2 text-white shrink-0" style={{ backgroundColor: dim.hex }}>
                        <DimensionEmblem dimension={stand.dimension} className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <span className="text-[11px] font-mono-code font-bold text-[#0D9488]">
                          {t("STAND {num}", { num: stand.standNumber })}
                        </span>
                        <h3 className="text-base font-extrabold text-slate-900 dark:text-white truncate">{stand.clubName}</h3>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <StatusBadge tone="teal">{t("{n} visites", { n: stand.visitorsCount })}</StatusBadge>
                      {canManage && (
                        <button
                          type="button"
                          onClick={() => deleteExpoStand(stand.id)}
                          aria-label={t("Supprimer le stand")}
                          className="rounded-lg p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <MapPin className="w-3.5 h-3.5 text-[#0D9488]" />
                    <span>{t(stand.zone)}</span>
                  </div>

                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">{t(stand.demoTitle)}</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                      {t(stand.demoDescription)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-500/30 p-3 text-xs text-amber-900 dark:text-amber-200">
                    <span className="font-bold flex items-center gap-1 mb-0.5">
                      <Sparkles className="w-3 h-3" /> {t("Besoin Sponsoring :")}
                    </span>
                    {t(stand.sponsorPitch)}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setQrStand(stand)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F2744] hover:bg-[#0D9488] text-white py-2 text-xs font-bold cursor-pointer transition-colors"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    {t("QR Stand")}
                  </button>
                  <button
                    type="button"
                    onClick={() => checkInExpoStand(stand.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0D9488] hover:bg-teal-700 text-white py-2 text-xs font-bold cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {t("Enregistrer visite")}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {qrStand && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs" onClick={() => setQrStand(null)} />
          <div className="relative z-10 w-full max-w-sm rounded-3xl surface-card p-6 text-center space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <StatusBadge tone="navy">
                <Building2 className="w-3.5 h-3.5" /> {t("Stand {num}", { num: qrStand.standNumber })}
              </StatusBadge>
              <button
                type="button"
                onClick={() => setQrStand(null)}
                aria-label={t("Fermer")}
                className="p-1.5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">{qrStand.clubName}</h3>
            <p className="text-xs text-slate-500">{t(qrStand.demoTitle)}</p>
            <div className="flex justify-center">
              <SvgQrCode value={qrStand.qrStandCode} size={184} />
            </div>
            <p className="text-xs font-mono-code font-bold text-[#0F2744] dark:text-teal-300 break-all">{qrStand.qrStandCode}</p>
            <p className="text-[11px] text-slate-500">
              {t("Scannez ce QR sur le stand pour découvrir les réalisations du club ou adhérer sur place.")}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
