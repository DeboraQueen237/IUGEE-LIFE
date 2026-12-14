"use client";

import React, { useMemo, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  MapPin,
  Plus,
  QrCode,
  ScanLine,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useKeyceLife } from "@/context/KeyceLifeContext";
import { useI18n } from "@/i18n/I18nContext";
import { SvgQrCode } from "@/components/BrandSvgs";
import { PageHeader, StatusBadge } from "@/components/UiPrimitives";
import { canScanAttendance, formatDateFr } from "@/lib/rules";
import { FRIDAY_SCHEDULE } from "@/lib/seedData";
import type { CampusEvent, QRAttendanceToken } from "@/types";

export default function EventsPage() {
  const { t } = useI18n();
  const {
    currentUser,
    clubs,
    events,
    qrTokens,
    attendances,
    createEvent,
    registerForEvent,
    cancelEventRegistration,
    issueQrTokenForEvent,
    scanQrToken,
    pushToast,
  } = useKeyceLife();

  const [activeTab, setActiveTab] = useState<"calendar" | "scanner">("calendar");
  const [selectedEventId, setSelectedEventId] = useState<string>(events[0]?.id ?? "");
  const [generatedQr, setGeneratedQr] = useState<{ event: CampusEvent; token: QRAttendanceToken } | null>(null);
  const [scanInput, setScanInput] = useState("");
  const [correctionReason, setCorrectionReason] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [newEvt, setNewEvt] = useState({
    clubId: clubs.find((c) => c.status === "active")?.id ?? "",
    title: "",
    description: "",
    category: "workshop" as CampusEvent["category"],
    startsAt: "2026-12-26T14:00",
    endsAt: "2026-12-26T16:00",
    venue: "Lab IA 201",
    capacity: "30",
    speaker: "",
  });

  const canScan = canScanAttendance(currentUser.role);
  const selectedEvent = events.find((e) => e.id === selectedEventId) ?? events[0];
  const eventAttendances = useMemo(
    () => attendances.filter((a) => a.eventId === selectedEvent?.id),
    [attendances, selectedEvent]
  );

  const exportAttendanceCsv = () => {
    if (!selectedEvent) return;
    const rows = [
      [t("ID"), t("Événement"), t("Participant"), t("Scanné par"), t("Horodatage"), t("Correction motivée")],
      ...eventAttendances.map((a) => [
        a.id,
        t(selectedEvent.title),
        a.studentName,
        a.scannedByName,
        a.scannedAt,
        a.correctionReason ? t(a.correctionReason) : "",
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `presences-${selectedEvent.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ tone: "success", title: t("Export CSV téléchargé"), detail: t("{n} présence(s) exportée(s).", { n: eventAttendances.length }) });
  };

  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    createEvent({
      clubId: newEvt.clubId || null,
      title: newEvt.title,
      description: newEvt.description,
      category: newEvt.category,
      startsAt: newEvt.startsAt,
      endsAt: newEvt.endsAt,
      venue: newEvt.venue,
      capacity: Number(newEvt.capacity) || 30,
      speaker: newEvt.speaker,
    });
    setShowCreateModal(false);
    setNewEvt({ ...newEvt, title: "", description: "", speaker: "" });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Calendrier campus & Pointage QR sans PII")}
        title={t("Événements, Vendredis KEYCE & Présences")}
        subtitle={t("Inscriptions avec contrôle strict de capacité et liste d'attente automatique, jetons QR temporaires sans données personnelles, anti-doublon et export CSV.")}
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("calendar")}
              className={`rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
                activeTab === "calendar"
                  ? "bg-[#172554] text-white"
                  : "surface-card text-slate-700 dark:text-slate-200"
              }`}
            >
              {t("Calendrier ({n})", { n: events.length })}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("scanner")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
                activeTab === "scanner"
                  ? "bg-[#0891B2] text-white"
                  : "surface-card text-slate-700 dark:text-slate-200"
              }`}
            >
              <ScanLine className="w-4 h-4" />
              {t("Pointage QR & Présences")}
            </button>
            {canScan && (
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#6D28D9] hover:bg-violet-700 text-white px-4 py-2 text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {t("Créer un événement")}
              </button>
            )}
          </div>
        }
      />

      {/* Friday Schedule Banner */}
      <div className="surface-card rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#172554] dark:text-cyan-300">
            {t("Structure type — Rendez-vous du Vendredi (13h30 à 17h00)")}
          </span>
          <StatusBadge tone="violet">{t("Modulaire par club")}</StatusBadge>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {FRIDAY_SCHEDULE.map((s) => (
            <div key={s.slot} className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3 border border-slate-200/70 dark:border-slate-800">
              <span className="text-[11px] font-mono-code font-bold text-[#6D28D9] dark:text-violet-400">{s.slot}</span>
              <p className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">{t(s.title)}</p>
            </div>
          ))}
        </div>
      </div>

      {activeTab === "calendar" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {events.map((evt) => {
            const isReg = evt.registeredUserIds.includes(currentUser.id);
            const isWait = evt.waitlistUserIds.includes(currentUser.id);
            const full = evt.registeredUserIds.length >= evt.capacity;
            const fillPct = Math.min(100, Math.round((evt.registeredUserIds.length / evt.capacity) * 100));

            return (
              <article key={evt.id} className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge tone="navy">{t(evt.clubName)}</StatusBadge>
                      {evt.isFridayFlagship && <StatusBadge tone="violet">{t("Vendredi KEYCE")}</StatusBadge>}
                      {full && <StatusBadge tone="amber">{t("Complet • Liste d'attente")}</StatusBadge>}
                    </div>
                    {isReg && <StatusBadge tone="emerald">{t("Inscrit")}</StatusBadge>}
                    {isWait && <StatusBadge tone="amber">{t("Liste d'attente")}</StatusBadge>}
                  </div>

                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
                      {t(evt.title)}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                      {t(evt.description)}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-400">
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-[#0891B2] shrink-0" />
                      <span>{formatDateFr(evt.startsAt, true)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#6D28D9] shrink-0" />
                      <span>{t(evt.venue)}</span>
                    </div>
                    {evt.speaker && (
                      <div className="flex items-center gap-2 sm:col-span-2">
                        <UserCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{t("Intervenant :")} <strong>{t(evt.speaker)}</strong></span>
                      </div>
                    )}
                  </div>

                  {/* Capacity Progress */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-semibold">
                      <span className="text-slate-500">
                        {t("Places : {n} / {cap}", { n: evt.registeredUserIds.length, cap: evt.capacity })}
                        {evt.waitlistUserIds.length > 0 && ` ${t("(+{n} en attente)", { n: evt.waitlistUserIds.length })}`}
                      </span>
                      <span className="font-mono-code text-slate-700 dark:text-slate-300">{fillPct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${full ? "bg-amber-500" : "bg-[#0891B2]"}`}
                        style={{ width: `${fillPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  {isReg || isWait ? (
                    <>
                      {isReg && (
                        <button
                          type="button"
                          onClick={() => {
                            const tok = issueQrTokenForEvent(evt.id);
                            if (tok) setGeneratedQr({ event: evt, token: tok });
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#172554] hover:bg-[#6D28D9] text-white px-3.5 py-2 text-xs font-bold cursor-pointer"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          {t("Mon QR de présence (15 min)")}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => cancelEventRegistration(evt.id)}
                        className="rounded-xl border border-slate-200 dark:border-slate-700 hover:border-rose-400 hover:text-rose-600 px-3.5 py-2 text-xs font-semibold cursor-pointer"
                      >
                        {t("Annuler")}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => registerForEvent(evt.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer ${
                        full ? "bg-amber-600 hover:bg-amber-700" : "bg-[#0891B2] hover:bg-cyan-700"
                      }`}
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      {full ? t("Rejoindre la liste d'attente") : t("S'inscrire")}
                    </button>
                  )}

                  {canScan && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedEventId(evt.id);
                        setActiveTab("scanner");
                      }}
                      className="ml-auto text-xs font-bold text-[#6D28D9] dark:text-violet-400 hover:underline cursor-pointer"
                    >
                      {t("Pointer / Liste ({n})", { n: attendances.filter((a) => a.eventId === evt.id).length })}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {activeTab === "scanner" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Scanner Panel */}
          <div className="lg:col-span-1 surface-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-[#172554] dark:text-cyan-300">
              <ScanLine className="w-5 h-5" />
              <h2 className="text-base font-extrabold">{t("Poste de pointage QR")}</h2>
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">{t("Événement ciblé")}</span>
              <select
                value={selectedEvent?.id ?? ""}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-semibold"
              >
                {events.map((e) => (
                  <option key={e.id} value={e.id}>
                    {t(e.title)}
                  </option>
                ))}
              </select>
            </label>

            {!canScan ? (
              <div className="rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 p-4 text-xs text-amber-800 dark:text-amber-200">
                {t("Seuls les présidents/trésoriers de clubs, la coordinatrice et le BDE sont habilités à scanner les présences. Changez de rôle dans le sélecteur en haut à droite pour tester le scan.")}
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <label className="block space-y-1">
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                      {t("Jeton QR opaque (sans PII)")}
                    </span>
                    <input
                      value={scanInput}
                      onChange={(e) => setScanInput(e.target.value)}
                      placeholder="KL-ATT-XXXX-XXXX-XXXX-XXXX"
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2.5 text-xs font-mono-code"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                      {t("Motif de correction (optionnel — obligatoire en cas de doublon/expiration)")}
                    </span>
                    <input
                      value={correctionReason}
                      onChange={(e) => setCorrectionReason(e.target.value)}
                      placeholder={t("Ex : Batterie téléphone déchargée, présence vérifiée")}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (!selectedEvent) return;
                      const res = scanQrToken(selectedEvent.id, scanInput, correctionReason);
                      if (res.ok) setCorrectionReason("");
                    }}
                    className="w-full rounded-xl bg-[#0891B2] hover:bg-cyan-700 text-white py-2.5 text-xs font-bold cursor-pointer"
                  >
                    {t("Valider le scan QR")}
                  </button>
                </div>

                {/* Helper: recent active tokens for easy testing */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase text-slate-500">
                      {t("Jetons actifs émis pour cet événement")}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (!selectedEvent) return;
                        const tok = issueQrTokenForEvent(selectedEvent.id);
                        if (tok) setScanInput(tok.token);
                      }}
                      className="text-[11px] font-bold text-[#6D28D9] hover:underline cursor-pointer"
                    >
                      {t("+ Émettre jeton test")}
                    </button>
                  </div>
                  {qrTokens.filter((q) => q.eventId === selectedEvent?.id).slice(0, 3).map((q) => (
                    <button
                      key={q.token}
                      type="button"
                      onClick={() => setScanInput(q.token)}
                      className="w-full flex items-center justify-between rounded-lg bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 text-[11px] font-mono-code hover:bg-cyan-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <span className="truncate">{q.token}</span>
                      <span className="text-[#0891B2] font-sans font-bold ml-2">{t("Charger")}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Attendance Table */}
          <div className="lg:col-span-2 surface-card rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#6D28D9]" />
                  {t("Feuille de présence ({n})", { n: eventAttendances.length })}
                </h2>
                <p className="text-xs text-slate-500">{selectedEvent ? t(selectedEvent.title) : null}</p>
              </div>
              {canScan && (
                <button
                  type="button"
                  onClick={exportAttendanceCsv}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#0891B2] px-3.5 py-2 text-xs font-bold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  {t("Exporter CSV")}
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase text-[11px]">
                    <th className="py-2.5 pr-4">{t("Participant")}</th>
                    <th className="py-2.5 pr-4">{t("Pointé par")}</th>
                    <th className="py-2.5 pr-4">{t("Horodatage")}</th>
                    <th className="py-2.5">{t("Audit / Correction")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {eventAttendances.map((a) => (
                    <tr key={a.id}>
                      <td className="py-3 pr-4 font-bold text-slate-900 dark:text-white">{a.studentName}</td>
                      <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">{a.scannedByName}</td>
                      <td className="py-3 pr-4 font-mono-code text-slate-500">{formatDateFr(a.scannedAt, true)}</td>
                      <td className="py-3">
                        {a.correctionReason ? (
                          <StatusBadge tone="amber">{t("Corrigé :")} {t(a.correctionReason)}</StatusBadge>
                        ) : (
                          <StatusBadge tone="emerald">
                            <CheckCircle2 className="w-3 h-3" /> {t("QR vérifié")}
                          </StatusBadge>
                        )}
                      </td>
                    </tr>
                  ))}
                  {eventAttendances.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-500">
                        {t("Aucune présence enregistrée pour cet événement. Émettez un jeton QR test et validez-le !")}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Opaque QR Token Modal */}
      {generatedQr && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs" onClick={() => setGeneratedQr(null)} />
          <div className="relative z-10 w-full max-w-md rounded-3xl surface-card p-6 text-center space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <StatusBadge tone="emerald">
                <ShieldCheck className="w-3.5 h-3.5" /> {t("Zéro donnée personnelle (PII)")}
              </StatusBadge>
              <button
                type="button"
                onClick={() => setGeneratedQr(null)}
                aria-label={t("Fermer")}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                {t("Pass QR Temporaire (15 min)")}
              </h3>
              <p className="text-xs text-slate-500 mt-1">{t(generatedQr.event.title)}</p>
            </div>
            <div className="flex justify-center py-2">
              <SvgQrCode value={generatedQr.token.token} size={196} />
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-3 flex items-center justify-between gap-2">
              <code className="text-xs font-mono-code font-bold text-[#172554] dark:text-cyan-300 truncate">
                {generatedQr.token.token}
              </code>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(generatedQr.token.token);
                  setScanInput(generatedQr.token.token);
                  setSelectedEventId(generatedQr.event.id);
                  pushToast({ tone: "info", title: t("Jeton copié & prêt pour le scanner") });
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-[#0891B2] text-white px-2.5 py-1.5 text-[11px] font-bold cursor-pointer shrink-0"
              >
                <Copy className="w-3 h-3" /> {t("Copier")}
              </button>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              {t("Ce QR code ne contient ni votre nom, ni votre matricule, ni votre téléphone. Expire le {date}.", { date: formatDateFr(generatedQr.token.expiresAt, true) })}
            </p>
          </div>
        </div>
      )}

      {/* Create Event Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs" onClick={() => setShowCreateModal(false)} />
          <form
            onSubmit={handleCreateEvent}
            className="relative z-10 w-full max-w-lg rounded-3xl surface-card p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">{t("Publier un événement")}</h3>
              <button type="button" onClick={() => setShowCreateModal(false)} className="p-1.5 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-bold">{t("Organisateur")}</span>
                <select
                  value={newEvt.clubId}
                  onChange={(e) => setNewEvt({ ...newEvt, clubId: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
                >
                  <option value="">{t("BDE KEYCE (Campus entier)")}</option>
                  {clubs.filter((c) => c.status === "active").map((c) => (
                    <option key={c.id} value={c.id}>{t(c.name)}</option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-bold">{t("Capacité maximale")}</span>
                <input
                  type="number"
                  min={1}
                  required
                  value={newEvt.capacity}
                  onChange={(e) => setNewEvt({ ...newEvt, capacity: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-mono-code"
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-xs font-bold">{t("Titre *")}</span>
              <input
                required
                value={newEvt.title}
                onChange={(e) => setNewEvt({ ...newEvt, title: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-bold">{t("Description *")}</span>
              <textarea
                required
                rows={2}
                value={newEvt.description}
                onChange={(e) => setNewEvt({ ...newEvt, description: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
              />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-bold">{t("Lieu *")}</span>
                <input
                  required
                  value={newEvt.venue}
                  onChange={(e) => setNewEvt({ ...newEvt, venue: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-bold">{t("Intervenant")}</span>
                <input
                  value={newEvt.speaker}
                  onChange={(e) => setNewEvt({ ...newEvt, speaker: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowCreateModal(false)} className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-bold cursor-pointer">
                {t("Annuler")}
              </button>
              <button type="submit" className="rounded-xl bg-[#6D28D9] text-white px-4 py-2 text-xs font-bold cursor-pointer">
                {t("Publier")}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
