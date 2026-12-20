"use client";

import React, { useMemo, useState } from "react";
import {
  Calendar,
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  Copy,
  Download,
  FileText,
  Lock,
  Megaphone,
  Plus,
  QrCode,
  ScanLine,
  Trash2,
  X,
} from "lucide-react";
import { useIugeeLife } from "@/context/KeyceLifeContext";
import { useI18n } from "@/i18n/I18nContext";
import { SvgQrCode } from "@/components/BrandSvgs";
import {
  EmptyStateCard,
  PageHeader,
  StatusBadge,
  attendanceStatusMeta,
  justificationStatusMeta,
} from "@/components/UiPrimitives";
import {
  buildEventIcs,
  canManageTasksAndAnnouncements,
  canReviewJustifications,
  canScanAttendance,
  formatDateFr,
  isGovernance,
} from "@/lib/rules";
import type { AbsenceJustification, AttendanceStatus, CampusEvent, QRAttendanceToken } from "@/types";

export default function EventsPage() {
  const { t } = useI18n();
  const {
    currentUser,
    clubs,
    events,
    attendances,
    qrSessions,
    justifications,
    tasks,
    announcements,
    createEvent,
    updateEvent,
    deleteEvent,
    cancelEventWithReason,
    submitActivityReport,
    registerForEvent,
    cancelEventRegistration,
    issueQrTokenForEvent,
    openQrSession,
    closeQrSession,
    scanQrToken,
    recordManualAttendance,
    submitJustification,
    reviewJustification,
    appealJustification,
    addTask,
    updateTask,
    deleteTask,
    addAnnouncement,
    deleteAnnouncement,
    pushToast,
  } = useIugeeLife();

  const [tab, setTab] = useState<"calendar" | "qr" | "justifications" | "tasks">("calendar");
  const [selectedEventId, setSelectedEventId] = useState<string>(events[0]?.id ?? "");
  const [generatedQr, setGeneratedQr] = useState<{ event: CampusEvent; token: QRAttendanceToken } | null>(null);
  const [scanToken, setScanToken] = useState("");
  const [scanStatus, setScanStatus] = useState<AttendanceStatus>("present");
  const [correctionReason, setCorrectionReason] = useState("");
  const [manualName, setManualName] = useState("");
  const [manualReason, setManualReason] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [reportModal, setReportModal] = useState<CampusEvent | null>(null);
  const [reportForm, setReportForm] = useState({ attendedCount: "20", expenseFcfa: "0", incomeFcfa: "0", satisfactionScore: "4", incidents: "", feedbackSummary: "" });

  const [evtForm, setEvtForm] = useState({
    clubId: clubs[0]?.id ?? "",
    title: "",
    description: "",
    category: "friday_session" as CampusEvent["category"],
    startsAt: "2027-01-09T13:30",
    endsAt: "2027-01-09T15:30",
    venue: "",
    capacity: "40",
    costFcfa: "0",
    isDropIn: true,
    isMandatory: false,
    attendanceRule: "",
  });

  const [justForm, setJustForm] = useState({
    eventId: events[0]?.id ?? "",
    category: "academic" as AbsenceJustification["category"],
    privateNote: "",
    attachmentName: "",
  });

  const [taskForm, setTaskForm] = useState({ title: "", assigneeName: "", dueDate: "2027-01-10", clubId: clubs[0]?.id ?? "", priority: "medium" as const });
  const [annForm, setAnnForm] = useState({ title: "", body: "", targetLabel: "Toutes les écoles IUGEE", scope: "global" as const });

  const canScan = canScanAttendance(currentUser.role);
  const canReviewJust = canReviewJustifications(currentUser.role);
  const canManageOps = canManageTasksAndAnnouncements(currentUser.role);
  const selectedEvent = events.find((e) => e.id === selectedEventId) ?? events[0];
  const eventAttendances = useMemo(() => attendances.filter((a) => a.eventId === selectedEvent?.id), [attendances, selectedEvent]);

  const inputClass = "w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-xs outline-none focus:border-[#0D9488]";

  const downloadIcs = (evt: CampusEvent) => {
    const ics = buildEventIcs(evt);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${evt.id}.ics`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ tone: "success", title: t("Fichier agenda .ics téléchargé") });
  };

  const exportAttendanceCsv = () => {
    if (!selectedEvent) return;
    const rows = [
      [t("ID"), t("Activité"), t("Participant"), t("Statut"), t("Méthode"), t("Scanné par"), t("Date"), t("Motif")],
      ...eventAttendances.map((a) => [a.id, selectedEvent.title, a.studentName, a.status || "present", a.method || "qr_scan", a.scannedByName, a.scannedAt, a.correctionReason || ""]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `presences-${selectedEvent.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Agenda Inter-Écoles • Présence Équitable • Zéro PII")}
        title={t("Calendrier, QR & Justificatifs")}
        subtitle={t("Activités drop-in et obligatoires annoncées à l'avance, export .ics, pointage QR temporaire, justificatifs confidentiels, tâches et annonces.")}
        actions={
          <div className="flex flex-wrap gap-2">
            {[
              { key: "calendar", label: t("Calendrier ({n})", { n: events.length }) },
              { key: "qr", label: t("Présences QR") },
              { key: "justifications", label: t("Justificatifs ({n})", { n: justifications.length }) },
              { key: "tasks", label: t("Tâches & Annonces") },
            ].map((tb) => (
              <button key={tb.key} type="button" onClick={() => setTab(tb.key as typeof tab)} className={`rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer ${tab === tb.key ? "bg-[#0F2744] text-white" : "surface-card"}`}>
                {tb.label}
              </button>
            ))}
            {canScan && (
              <button type="button" onClick={() => setShowCreateModal(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] text-white px-4 py-2 text-xs font-bold cursor-pointer">
                <Plus className="w-4 h-4" /> {t("Nouvelle activité")}
              </button>
            )}
          </div>
        }
      />

      {tab === "calendar" && (
        <div className="space-y-4">
          {events.length === 0 ? (
            <EmptyStateCard
              icon={<Calendar className="w-6 h-6" />}
              title={t("Aucune activité programmée")}
              description={t("Créez la journée découverte, un atelier drop-in ou un rendez-vous inter-écoles du vendredi.")}
              action={canScan ? <button type="button" onClick={() => setShowCreateModal(true)} className="rounded-xl bg-[#0D9488] text-white px-4 py-2 text-xs font-bold cursor-pointer">{t("Planifier une activité")}</button> : undefined}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {events.map((evt) => {
                const isReg = evt.registeredUserIds.includes(currentUser.id);
                const isWait = evt.waitlistUserIds.includes(currentUser.id);
                const isFull = evt.registeredUserIds.length >= evt.capacity;
                return (
                  <article key={evt.id} className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        <StatusBadge tone="navy">{evt.clubName}</StatusBadge>
                        {evt.isDropIn && <StatusBadge tone="sky">{t("Drop-in")}</StatusBadge>}
                        <StatusBadge tone={evt.isMandatory ? "amber" : "teal"}>
                          {evt.isMandatory ? t("Présence requise") : t("Volontaire")}
                        </StatusBadge>
                        {evt.status === "cancelled" && <StatusBadge tone="rose">{t("Annulée")}</StatusBadge>}
                        {evt.status === "submitted" && <StatusBadge tone="amber">{t("En attente validation")}</StatusBadge>}
                        {evt.report && <StatusBadge tone="emerald">{t("Bilan déposé")}</StatusBadge>}
                      </div>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white">{evt.title}</h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{evt.description}</p>
                      <p className="text-[11px] text-slate-500">
                        {formatDateFr(evt.startsAt, true)} • {evt.venue} • {evt.registeredUserIds.length}/{evt.capacity}
                        {evt.waitlistUserIds.length > 0 ? ` (+${evt.waitlistUserIds.length} attente)` : ""}
                      </p>
                      {evt.attendanceRule && <p className="text-[11px] italic text-slate-400">{evt.attendanceRule}</p>}
                    </div>
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2">
                      {evt.status === "published" && !isReg && !isWait && (
                        <button type="button" onClick={() => registerForEvent(evt.id)} className="rounded-xl bg-[#0D9488] text-white px-3 py-1.5 text-[11px] font-bold cursor-pointer">
                          {isFull ? t("Liste d'attente") : t("S'inscrire")}
                        </button>
                      )}
                      {(isReg || isWait) && (
                        <button type="button" onClick={() => cancelEventRegistration(evt.id)} className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-[11px] font-bold cursor-pointer">
                          {isWait ? t("Quitter attente") : t("Se désinscrire")}
                        </button>
                      )}
                      <button type="button" onClick={() => { const tk = issueQrTokenForEvent(evt.id); if (tk) setGeneratedQr({ event: evt, token: tk }); }} className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-[11px] font-bold cursor-pointer">
                        <QrCode className="w-3.5 h-3.5 text-[#0D9488]" /> {t("Mon QR")}
                      </button>
                      <button type="button" onClick={() => downloadIcs(evt)} className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-[11px] font-bold cursor-pointer">
                        <CalendarPlus className="w-3.5 h-3.5" /> .ics
                      </button>
                      {isGovernance(currentUser.role) && evt.status === "submitted" && (
                        <button type="button" onClick={() => updateEvent(evt.id, { status: "published" })} className="rounded-xl bg-emerald-600 text-white px-3 py-1.5 text-[11px] font-bold cursor-pointer">{t("Publier")}</button>
                      )}
                      {canScan && (
                        <>
                          <button type="button" onClick={() => { setReportModal(evt); setReportForm({ attendedCount: String(evt.registeredUserIds.length), expenseFcfa: "0", incomeFcfa: "0", satisfactionScore: "4", incidents: "", feedbackSummary: "" }); }} className="inline-flex items-center gap-1 rounded-xl bg-[#0F2744] text-white px-3 py-1.5 text-[11px] font-bold cursor-pointer">
                            <FileText className="w-3 h-3" /> {t("Bilan")}
                          </button>
                          {evt.status !== "cancelled" && (
                            <button type="button" onClick={() => { const r = window.prompt(t("Motif d'annulation :")); if (r) cancelEventWithReason(evt.id, r); }} className="rounded-xl border border-amber-300 text-amber-700 px-2.5 py-1.5 text-[11px] font-bold cursor-pointer">{t("Annuler")}</button>
                          )}
                          {isGovernance(currentUser.role) && (
                            <button type="button" onClick={() => { if (window.confirm(t("Supprimer cette activité ?"))) deleteEvent(evt.id); }} className="rounded-xl p-1.5 text-rose-500 hover:bg-rose-50 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                          )}
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === "qr" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 surface-card rounded-3xl p-6 space-y-4">
            <h2 className="text-base font-extrabold flex items-center gap-2"><ScanLine className="w-4 h-4 text-[#0D9488]" /> {t("Contrôle QR & Fallback manuel")}</h2>
            <select value={selectedEvent?.id ?? ""} onChange={(e) => setSelectedEventId(e.target.value)} className={inputClass}>
              {events.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
            </select>

            {canScan && selectedEvent ? (
              <div className="space-y-4">
                <div className="flex gap-2">
                  <button type="button" onClick={() => openQrSession(selectedEvent.id, 15)} className="flex-1 rounded-xl bg-[#0F2744] hover:bg-[#0D9488] text-white py-2 text-xs font-bold cursor-pointer">
                    {t("Ouvrir session QR (15 min)")}
                  </button>
                </div>
                {qrSessions.filter((s) => s.eventId === selectedEvent.id && s.isActive).map((s) => (
                  <div key={s.id} className="rounded-xl bg-teal-50 dark:bg-teal-950/30 p-3 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-mono-code font-bold">{s.codePreview}</p>
                      <p className="text-[10px] text-slate-500">{t("Expire :")} {formatDateFr(s.expiresAt, true)}</p>
                    </div>
                    <button type="button" onClick={() => closeQrSession(s.id)} className="rounded-lg bg-rose-600 text-white px-2.5 py-1 text-[10px] font-bold cursor-pointer">{t("Clôturer")}</button>
                  </div>
                ))}

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <input value={scanToken} onChange={(e) => setScanToken(e.target.value)} placeholder="IL-ATT-XXXX-XXXX-XXXX" className={inputClass} />
                  <select value={scanStatus} onChange={(e) => setScanStatus(e.target.value as AttendanceStatus)} className={inputClass}>
                    <option value="present">{t("Présent")}</option>
                    <option value="late">{t("Retard")}</option>
                    <option value="absent">{t("Absent")}</option>
                    <option value="excused">{t("Justifié")}</option>
                    <option value="contested">{t("Contesté")}</option>
                  </select>
                  <input value={correctionReason} onChange={(e) => setCorrectionReason(e.target.value)} placeholder={t("Motif obligatoire si correction / doublon")} className={inputClass} />
                  <button type="button" onClick={() => { const res = scanQrToken(selectedEvent.id, scanToken, scanStatus, correctionReason); if (res.ok) { setScanToken(""); setCorrectionReason(""); } }} className="w-full rounded-xl bg-[#0D9488] text-white py-2 text-xs font-bold cursor-pointer">
                    {t("Valider le scan QR")}
                  </button>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <p className="text-[11px] font-bold text-slate-500">{t("Fallback manuel (réseau coupé / urgence, sans sanction auto)")}</p>
                  <input value={manualName} onChange={(e) => setManualName(e.target.value)} placeholder={t("Nom complet de l'étudiant")} className={inputClass} />
                  <input value={manualReason} onChange={(e) => setManualReason(e.target.value)} placeholder={t("Motif audité obligatoire")} className={inputClass} />
                  <button type="button" onClick={() => { if (manualName && manualReason) { recordManualAttendance(selectedEvent.id, "", manualName, scanStatus, manualReason); setManualName(""); setManualReason(""); } }} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 py-2 text-xs font-bold cursor-pointer">
                    {t("Enregistrer manuellement")}
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">{t("Générez votre QR personnel depuis l'onglet Calendrier pour valider votre présence.")}</p>
            )}
          </div>

          <div className="lg:col-span-7 surface-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold">{t("Feuille de présence ({n})", { n: eventAttendances.length })}</h2>
              <button type="button" onClick={exportAttendanceCsv} className="inline-flex items-center gap-1 rounded-xl bg-[#0F2744] text-white px-3 py-1.5 text-xs font-bold cursor-pointer">
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
            </div>
            {eventAttendances.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">{t("Aucun pointage enregistré pour cette activité.")}</p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {eventAttendances.map((a) => {
                  const am = attendanceStatusMeta(a.status);
                  return (
                    <div key={a.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <p className="font-bold">{a.studentName} {a.studentSchool ? `• ${a.studentSchool}` : ""}</p>
                        <p className="text-[11px] text-slate-500">{a.method === "manual_fallback" ? t("Saisie manuelle") : t("Scan QR")} • {formatDateFr(a.scannedAt, true)} {a.correctionReason ? `— ${a.correctionReason}` : ""}</p>
                      </div>
                      <StatusBadge tone={am.tone}>{am.label}</StatusBadge>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "justifications" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const evt = events.find((x) => x.id === justForm.eventId);
              const res = await submitJustification({
                eventId: justForm.eventId || "general",
                eventTitle: evt?.title || "Activité IUGEE",
                clubId: evt?.clubId || "",
                category: justForm.category,
                privateNote: justForm.privateNote,
                attachmentName: justForm.attachmentName,
              });
              if (res.ok) setJustForm({ ...justForm, privateNote: "", attachmentName: "" });
            }}
            className="lg:col-span-5 surface-card rounded-3xl p-6 space-y-4 h-fit"
          >
            <div className="flex items-start gap-2 text-xs text-slate-500 bg-slate-50 dark:bg-slate-900 rounded-xl p-3">
              <Lock className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" />
              <p>{t("Confidentialité stricte : les responsables de club voient uniquement le statut (justifié / en examen), jamais vos détails médicaux ou familiaux.")}</p>
            </div>
            <h2 className="text-base font-extrabold">{t("Déposer un justificatif d'absence")}</h2>
            <select value={justForm.eventId} onChange={(e) => setJustForm({ ...justForm, eventId: e.target.value })} className={inputClass}>
              <option value="general">{t("Séance / activité générale")}</option>
              {events.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
            </select>
            <select value={justForm.category} onChange={(e) => setJustForm({ ...justForm, category: e.target.value as AbsenceJustification["category"] })} className={inputClass}>
              <option value="academic">{t("Motif académique / examen")}</option>
              <option value="medical">{t("Motif médical (confidentiel)")}</option>
              <option value="family">{t("Motif familial (confidentiel)")}</option>
              <option value="transport">{t("Transport / imprévu")}</option>
              <option value="other">{t("Autre")}</option>
            </select>
            <textarea required rows={3} value={justForm.privateNote} onChange={(e) => setJustForm({ ...justForm, privateNote: e.target.value })} placeholder={t("Expliquez votre situation...")} className={inputClass} />
            <input value={justForm.attachmentName} onChange={(e) => setJustForm({ ...justForm, attachmentName: e.target.value })} placeholder={t("Référence / nom de pièce justificative (optionnel)")} className={inputClass} />
            <button type="submit" className="w-full rounded-xl bg-[#0D9488] text-white py-2.5 text-xs font-bold cursor-pointer">{t("Transmettre en confidentialité")}</button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {justifications.length === 0 ? (
              <EmptyStateCard icon={<CheckCircle2 className="w-6 h-6" />} title={t("Aucun justificatif")} description={t("Les justificatifs déposés et leur suivi de décision humaine apparaîtront ici.")} />
            ) : (
              justifications.map((j) => {
                const jm = justificationStatusMeta(j.reviewStatus);
                return (
                  <div key={j.id} className="surface-card rounded-2xl p-5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold">{j.studentName} — {j.eventTitle}</p>
                        <p className="text-[11px] text-slate-400">{j.category} • {formatDateFr(j.submittedAt, true)}</p>
                      </div>
                      <StatusBadge tone={jm.tone}>{jm.label}</StatusBadge>
                    </div>
                    {j.privateNote ? (
                      <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900 rounded-xl p-3">{j.privateNote}</p>
                    ) : (
                      <p className="text-[11px] italic text-slate-400">{t("Contenu confidentiel masqué pour votre rôle.")}</p>
                    )}
                    {j.decisionReason && <p className="text-xs font-medium text-teal-700 dark:text-teal-300">{t("Motif :")} {j.decisionReason}</p>}
                    <div className="flex flex-wrap gap-2">
                      {canReviewJust && (
                        <>
                          <button type="button" onClick={() => reviewJustification(j.id, "excused", "Justificatif validé après examen humain.")} className="rounded-lg bg-emerald-600 text-white px-3 py-1 text-[11px] font-bold cursor-pointer">{t("Accepter")}</button>
                          <button type="button" onClick={() => { const r = window.prompt(t("Motif du refus :")) || "Pièce insuffisante"; reviewJustification(j.id, "unjustified", r); }} className="rounded-lg bg-rose-600 text-white px-3 py-1 text-[11px] font-bold cursor-pointer">{t("Non justifié")}</button>
                        </>
                      )}
                      {j.studentId === currentUser.id && j.reviewStatus === "unjustified" && (
                        <button type="button" onClick={() => { const note = window.prompt(t("Motif du recours / contestation :")); if (note) appealJustification(j.id, note); }} className="rounded-lg border border-teal-500 text-teal-700 px-3 py-1 text-[11px] font-bold cursor-pointer">{t("Déposer un recours")}</button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {tab === "tasks" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="surface-card rounded-3xl p-6 space-y-4">
            <h2 className="text-base font-extrabold flex items-center gap-2"><ClipboardList className="w-4 h-4 text-[#0D9488]" /> {t("Tâches d'organisation ({n})", { n: tasks.length })}</h2>
            {canManageOps && (
              <form onSubmit={(e) => { e.preventDefault(); const c = clubs.find((x) => x.id === taskForm.clubId); addTask({ title: taskForm.title, clubId: taskForm.clubId || null, clubName: c?.name || "Inter-écoles", assigneeName: taskForm.assigneeName || "Équipe", dueDate: taskForm.dueDate, priority: taskForm.priority, status: "todo" }); setTaskForm({ ...taskForm, title: "", assigneeName: "" }); }} className="space-y-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <input required placeholder={t("Nouvelle tâche...")} value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} className={inputClass} />
                <div className="grid grid-cols-3 gap-2">
                  <input placeholder={t("Responsable")} value={taskForm.assigneeName} onChange={(e) => setTaskForm({ ...taskForm, assigneeName: e.target.value })} className={inputClass} />
                  <input type="date" value={taskForm.dueDate} onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })} className={inputClass} />
                  <button type="submit" className="rounded-xl bg-[#0D9488] text-white text-xs font-bold cursor-pointer">{t("Ajouter")}</button>
                </div>
              </form>
            )}
            <div className="space-y-2">
              {tasks.map((tk) => (
                <div key={tk.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className={`font-bold ${tk.status === "done" ? "line-through text-slate-400" : ""}`}>{tk.title}</p>
                    <p className="text-[11px] text-slate-500">{tk.clubName} • {tk.assigneeName} • {tk.dueDate}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <select value={tk.status} onChange={(e) => updateTask(tk.id, { status: e.target.value as typeof tk.status })} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-1.5 py-1 text-[10px]">
                      <option value="todo">{t("À faire")}</option>
                      <option value="in_progress">{t("En cours")}</option>
                      <option value="done">{t("Terminé")}</option>
                    </select>
                    {canManageOps && <button type="button" onClick={() => deleteTask(tk.id)} className="p-1 text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="surface-card rounded-3xl p-6 space-y-4">
            <h2 className="text-base font-extrabold flex items-center gap-2"><Megaphone className="w-4 h-4 text-[#D97706]" /> {t("Annonces ciblées ({n})", { n: announcements.length })}</h2>
            {canManageOps && (
              <form onSubmit={(e) => { e.preventDefault(); addAnnouncement(annForm); setAnnForm({ ...annForm, title: "", body: "" }); }} className="space-y-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <input required placeholder={t("Titre de l'annonce...")} value={annForm.title} onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })} className={inputClass} />
                <textarea required rows={2} placeholder={t("Message (sans donnée sensible)...")} value={annForm.body} onChange={(e) => setAnnForm({ ...annForm, body: e.target.value })} className={inputClass} />
                <div className="flex gap-2">
                  <input value={annForm.targetLabel} onChange={(e) => setAnnForm({ ...annForm, targetLabel: e.target.value })} className={inputClass} />
                  <button type="submit" className="shrink-0 rounded-xl bg-[#0F2744] text-white px-4 py-2 text-xs font-bold cursor-pointer">{t("Publier")}</button>
                </div>
              </form>
            )}
            <div className="space-y-2">
              {announcements.map((a) => (
                <div key={a.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-1 text-xs">
                  <div className="flex justify-between gap-2">
                    <p className="font-bold">{a.title}</p>
                    {canManageOps && <button type="button" onClick={() => deleteAnnouncement(a.id)} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>}
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">{a.body}</p>
                  <p className="text-[10px] text-slate-400">{a.targetLabel} • {a.authorName}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CREATE EVENT MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setShowCreateModal(false)} />
          <form onSubmit={(e) => { e.preventDefault(); createEvent({ ...evtForm, clubId: evtForm.clubId || null, capacity: Number(evtForm.capacity) || 30, costFcfa: Number(evtForm.costFcfa) || 0 }); setShowCreateModal(false); setEvtForm({ ...evtForm, title: "", description: "" }); }} className="relative z-10 w-full max-w-lg rounded-3xl surface-card p-6 space-y-3 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-extrabold">{t("Planifier une activité")}</h3>
              <button type="button" onClick={() => setShowCreateModal(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <input required placeholder={t("Titre de l'activité")} value={evtForm.title} onChange={(e) => setEvtForm({ ...evtForm, title: e.target.value })} className={inputClass} />
            <select value={evtForm.clubId} onChange={(e) => setEvtForm({ ...evtForm, clubId: e.target.value })} className={inputClass}>
              <option value="">{t("Coordination Inter-Écoles IUGEE")}</option>
              {clubs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <textarea rows={2} required placeholder={t("Description et objectif")} value={evtForm.description} onChange={(e) => setEvtForm({ ...evtForm, description: e.target.value })} className={inputClass} />
            <div className="grid grid-cols-2 gap-2">
              <input type="datetime-local" value={evtForm.startsAt} onChange={(e) => setEvtForm({ ...evtForm, startsAt: e.target.value })} className={inputClass} />
              <input type="datetime-local" value={evtForm.endsAt} onChange={(e) => setEvtForm({ ...evtForm, endsAt: e.target.value })} className={inputClass} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input required placeholder={t("Lieu / Salle")} value={evtForm.venue} onChange={(e) => setEvtForm({ ...evtForm, venue: e.target.value })} className={inputClass} />
              <input type="number" min={1} placeholder={t("Capacité")} value={evtForm.capacity} onChange={(e) => setEvtForm({ ...evtForm, capacity: e.target.value })} className={inputClass} />
            </div>
            <div className="flex flex-wrap gap-4 text-xs">
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={evtForm.isDropIn} onChange={(e) => setEvtForm({ ...evtForm, isDropIn: e.target.checked })} className="accent-[#0D9488]" />{t("Format drop-in libre")}</label>
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={evtForm.isMandatory} onChange={(e) => setEvtForm({ ...evtForm, isMandatory: e.target.checked })} className="accent-amber-600" />{t("Présence requise")}</label>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowCreateModal(false)} className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-bold cursor-pointer">{t("Annuler")}</button>
              <button type="submit" className="rounded-xl bg-[#0D9488] text-white px-5 py-2 text-xs font-bold cursor-pointer">{t("Enregistrer")}</button>
            </div>
          </form>
        </div>
      )}

      {/* GENERATED QR MODAL */}
      {generatedQr && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setGeneratedQr(null)} />
          <div className="relative z-10 w-full max-w-sm rounded-3xl surface-card p-6 text-center space-y-4 shadow-2xl">
            <h3 className="text-base font-extrabold">{generatedQr.event.title}</h3>
            <div className="flex justify-center"><SvgQrCode value={generatedQr.token.token} size={184} /></div>
            <code className="block font-mono-code text-xs font-bold text-[#0F2744] dark:text-teal-300">{generatedQr.token.token}</code>
            <p className="text-[11px] text-slate-500">{t("Jeton opaque valide 15 min — zéro donnée personnelle.")}</p>
            <div className="flex justify-center gap-2">
              <button type="button" onClick={() => { navigator.clipboard?.writeText(generatedQr.token.token); pushToast({ tone: "success", title: t("Jeton copié") }); }} className="inline-flex items-center gap-1 rounded-xl bg-[#0D9488] text-white px-4 py-2 text-xs font-bold cursor-pointer"><Copy className="w-3.5 h-3.5" />{t("Copier")}</button>
              <button type="button" onClick={() => setGeneratedQr(null)} className="rounded-xl bg-[#0F2744] text-white px-4 py-2 text-xs font-bold cursor-pointer">{t("Fermer")}</button>
            </div>
          </div>
        </div>
      )}

      {/* POST-ACTIVITY REPORT MODAL */}
      {reportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setReportModal(null)} />
          <form onSubmit={(e) => { e.preventDefault(); submitActivityReport(reportModal.id, { registeredCount: reportModal.registeredUserIds.length, attendedCount: Number(reportForm.attendedCount) || 0, expenseFcfa: Number(reportForm.expenseFcfa) || 0, incomeFcfa: Number(reportForm.incomeFcfa) || 0, satisfactionScore: Number(reportForm.satisfactionScore) || 4, incidents: reportForm.incidents, feedbackSummary: reportForm.feedbackSummary }); setReportModal(null); }} className="relative z-10 w-full max-w-md rounded-3xl surface-card p-6 space-y-3 shadow-2xl">
            <h3 className="text-base font-extrabold">{t("Fiche bilan")} — {reportModal.title}</h3>
            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1"><span className="text-[11px] font-bold">{t("Présents")}</span><input type="number" value={reportForm.attendedCount} onChange={(e) => setReportForm({ ...reportForm, attendedCount: e.target.value })} className={inputClass} /></label>
              <label className="block space-y-1"><span className="text-[11px] font-bold">{t("Satisfaction /5")}</span><input type="number" min={1} max={5} value={reportForm.satisfactionScore} onChange={(e) => setReportForm({ ...reportForm, satisfactionScore: e.target.value })} className={inputClass} /></label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1"><span className="text-[11px] font-bold">{t("Dépenses FCFA")}</span><input type="number" value={reportForm.expenseFcfa} onChange={(e) => setReportForm({ ...reportForm, expenseFcfa: e.target.value })} className={inputClass} /></label>
              <label className="block space-y-1"><span className="text-[11px] font-bold">{t("Recettes FCFA")}</span><input type="number" value={reportForm.incomeFcfa} onChange={(e) => setReportForm({ ...reportForm, incomeFcfa: e.target.value })} className={inputClass} /></label>
            </div>
            <textarea rows={2} placeholder={t("Retours à chaud & apprentissages")} value={reportForm.feedbackSummary} onChange={(e) => setReportForm({ ...reportForm, feedbackSummary: e.target.value })} className={inputClass} />
            <input placeholder={t("Incidents éventuels")} value={reportForm.incidents} onChange={(e) => setReportForm({ ...reportForm, incidents: e.target.value })} className={inputClass} />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setReportModal(null)} className="rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer">{t("Annuler")}</button>
              <button type="submit" className="rounded-xl bg-[#0D9488] text-white px-4 py-1.5 text-xs font-bold cursor-pointer">{t("Enregistrer bilan")}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
