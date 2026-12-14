"use client";

import React, { useState } from "react";
import { Building2, CheckCircle2, MapPin, QrCode, Sparkles, Users, X } from "lucide-react";
import { useKeyceLife } from "@/context/KeyceLifeContext";
import { useI18n } from "@/i18n/I18nContext";
import { DimensionEmblem, SvgQrCode } from "@/components/BrandSvgs";
import { PageHeader, StatusBadge, clubDimensionMeta } from "@/components/UiPrimitives";
import type { ExpoStand } from "@/types";

export default function ExpoPage() {
  const { t } = useI18n();
  const { expoStands, checkInExpoStand } = useKeyceLife();
  const [zoneFilter, setZoneFilter] = useState<string>("all");
  const [qrStand, setQrStand] = useState<ExpoStand | null>(null);

  const zones = Array.from(new Set(expoStands.map((s) => s.zone)));
  const filtered = zoneFilter === "all" ? expoStands : expoStands.filter((s) => s.zone === zoneFilter);
  const totalVisitors = expoStands.reduce((s, st) => s + st.visitorsCount, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Événement Signature Semestriel • Portes Ouvertes")}
        title={t("KEYCE CLUB EXPO — Le Campus en Vitrine")}
        subtitle={t(
          "Catalogue des stands, démonstrations en direct, pitchs de sponsoring, scène ouverte TALENT LAB et QR codes de découverte pour les visiteurs et entreprises partenaires."
        )}
        actions={
          <StatusBadge tone="violet">
            <Users className="w-3.5 h-3.5" /> {t("{n} passages stands enregistrés", { n: totalVisitors })}
          </StatusBadge>
        }
      />

      <div className="surface-card rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          {
            time: "09h30 - 11h00",
            title: t("Ouverture & Visite Stands"),
            desc: t("Démos prototypes IA, apps, design et créations mode."),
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
            desc: t("Performances, remise de prix utiles et couverture KEYCE PRESS."),
          },
        ].map((step) => (
          <div key={step.time} className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3.5 border border-slate-200/70 dark:border-slate-800 space-y-1">
            <span className="text-[11px] font-mono-code font-bold text-[#0891B2]">{step.time}</span>
            <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">{step.title}</h3>
            <p className="text-[11px] text-slate-500 leading-relaxed">{step.desc}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setZoneFilter("all")}
          className={`rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer ${
            zoneFilter === "all" ? "bg-[#172554] text-white" : "surface-card"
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
              zoneFilter === z ? "bg-[#6D28D9] text-white" : "surface-card"
            }`}
          >
            {t(z)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.map((stand) => {
          const dim = clubDimensionMeta(stand.dimension);
          return (
            <article key={stand.id} className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="rounded-xl p-2 text-white" style={{ backgroundColor: dim.hex }}>
                      <DimensionEmblem dimension={stand.dimension} className="w-4 h-4" />
                    </span>
                    <div>
                      <span className="text-[11px] font-mono-code font-bold text-[#6D28D9] dark:text-violet-400">
                        {t("STAND {num}", { num: stand.standNumber })}
                      </span>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white">{stand.clubName}</h3>
                    </div>
                  </div>
                  <StatusBadge tone="cyan">{t("{n} visites", { n: stand.visitorsCount })}</StatusBadge>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <MapPin className="w-3.5 h-3.5 text-[#0891B2]" />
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
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#172554] hover:bg-[#6D28D9] text-white py-2 text-xs font-bold cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  {t("QR Stand")}
                </button>
                <button
                  type="button"
                  onClick={() => checkInExpoStand(stand.id)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0891B2] hover:bg-cyan-700 text-white py-2 text-xs font-bold cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {t("Simuler visite")}
                </button>
              </div>
            </article>
          );
        })}
      </div>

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
            <p className="text-xs font-mono-code font-bold text-[#172554] dark:text-cyan-300">{qrStand.qrStandCode}</p>
            <p className="text-[11px] text-slate-500">
              {t("Scannez ce QR sur le stand pour découvrir les réalisations du club ou adhérer sur place.")}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
