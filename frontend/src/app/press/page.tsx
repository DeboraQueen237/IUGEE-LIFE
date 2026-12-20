"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  Film,
  Flag,
  Mic,
  Newspaper,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useIugeeLife } from "@/context/KeyceLifeContext";
import { useI18n } from "@/i18n/I18nContext";
import { EmptyStateCard, PageHeader, StatusBadge, moderationStatusMeta } from "@/components/UiPrimitives";
import { canModeratePress, canModerateWhispers, formatDateFr } from "@/lib/rules";
import type { PressArticle, PressRubric, WhisperReportItem } from "@/types";

const RUBRICS: { key: PressRubric | "all"; label: string }[] = [
  { key: "all", label: "Tout" },
  { key: "iugee_daily", label: "DAILY" },
  { key: "iugee_talks", label: "TALKS" },
  { key: "iugee_podcast", label: "PODCAST" },
  { key: "iugee_magazine", label: "MAGAZINE" },
  { key: "iugee_tv", label: "TV" },
  { key: "iugee_talents", label: "TALENTS" },
  { key: "club_stories", label: "CLUB STORIES" },
  { key: "iugee_whispers", label: "WHISPERS" },
];

export default function PressPage() {
  const { t } = useI18n();
  const {
    currentUser,
    articles,
    whisperReports,
    submitArticle,
    deleteArticle,
    moderateArticle,
    reportWhisperArticle,
    resolveWhisperReport,
  } = useIugeeLife();

  const [rubric, setRubric] = useState<PressRubric | "all">("all");
  const [viewMode, setViewMode] = useState<"published" | "moderation" | "reports">("published");
  const [showCompose, setShowCompose] = useState(false);
  const [reading, setReading] = useState<PressArticle | null>(null);
  const [modNotes, setModNotes] = useState<Record<string, string>>({});

  const [form, setForm] = useState({
    rubric: "iugee_whispers" as PressRubric,
    title: "",
    body: "",
    pseudonym: "",
    clubTag: "",
    charterAccepted: false,
    consentVerified: false,
  });

  const isMod = canModeratePress(currentUser.role);
  const isWhisperMod = canModerateWhispers(currentUser.role);

  const pendingQueue = useMemo(
    () => articles.filter((a) => ["pending_moderation", "needs_revision", "escalated"].includes(a.moderationStatus)),
    [articles]
  );

  const visibleArticles = useMemo(() => {
    return articles.filter((a) => {
      if (viewMode === "published" && a.moderationStatus !== "published") return false;
      if (viewMode === "moderation" && a.moderationStatus === "published") return false;
      if (rubric !== "all" && a.rubric !== rubric) return false;
      return true;
    });
  }, [articles, rubric, viewMode]);

  const rubricIcon = (r: PressRubric) => {
    switch (r) {
      case "iugee_podcast": return <Mic className="w-4 h-4 text-[#0D9488]" />;
      case "iugee_tv": return <Film className="w-4 h-4 text-sky-600" />;
      case "iugee_whispers": return <ShieldCheck className="w-4 h-4 text-amber-600" />;
      case "iugee_talents": return <Sparkles className="w-4 h-4 text-violet-600" />;
      case "iugee_magazine": return <BookOpen className="w-4 h-4 text-[#0F2744] dark:text-slate-200" />;
      default: return <Newspaper className="w-4 h-4 text-[#0D9488]" />;
    }
  };

  const inputClass = "w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-xs outline-none focus:border-[#0D9488]";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Média Inter-Écoles & Modération Préalable")}
        title={t("IUGEE PRESS & IUGEE WHISPERS")}
        subtitle={t("Daily, Talks, Podcast, Magazine, TV, Talents, Club Stories et espace WHISPERS modéré avant publication avec signalement et procédure de retrait.")}
        actions={
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setViewMode("published")} className={`rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer ${viewMode === "published" ? "bg-[#0F2744] text-white" : "surface-card"}`}>
              {t("Publiés")}
            </button>
            {isMod && (
              <button type="button" onClick={() => setViewMode("moderation")} className={`rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer ${viewMode === "moderation" ? "bg-amber-600 text-white" : "surface-card"}`}>
                {t("Modération ({n})", { n: pendingQueue.length })}
              </button>
            )}
            {isWhisperMod && (
              <button type="button" onClick={() => setViewMode("reports")} className={`rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer ${viewMode === "reports" ? "bg-rose-600 text-white" : "surface-card"}`}>
                {t("Signalements ({n})", { n: whisperReports.filter((r) => r.status === "open").length })}
              </button>
            )}
            <button type="button" onClick={() => setShowCompose((v) => !v)} className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] text-white px-4 py-2 text-xs font-bold cursor-pointer">
              <Plus className="w-4 h-4" /> {t("Soumettre")}
            </button>
          </div>
        }
      />

      {/* Explicit WHISPERS safety & anonymity limits banner (§7.6) */}
      <div className="surface-card rounded-2xl p-4 flex items-start gap-3 text-xs text-slate-600 dark:text-slate-300 border-l-4 border-l-amber-500">
        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-slate-900 dark:text-white">{t("Charte IUGEE WHISPERS :")}</strong>{" "}
          {t("tout message passe obligatoirement par la modération avant publication. Menaces, harcèlement, doxxing, rumeurs accusatoires, discrimination et photos sans consentement sont interdits. L'anonymat public ne constitue pas une promesse d'anonymat absolu vis-à-vis de la plateforme ou d'une procédure légale.")}
        </p>
      </div>

      {showCompose && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitArticle({
              rubric: form.rubric,
              title: form.title,
              body: form.body,
              isAnonymous: form.rubric === "iugee_whispers",
              pseudonym: form.pseudonym,
              clubTag: form.clubTag,
              consentVerified: form.consentVerified,
            });
            setForm({ ...form, title: "", body: "", pseudonym: "", charterAccepted: false });
            setShowCompose(false);
          }}
          className="surface-card rounded-3xl p-6 space-y-3 max-w-2xl"
        >
          <h2 className="text-base font-extrabold">{t("Soumettre un contenu / Whisper")}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select value={form.rubric} onChange={(e) => setForm({ ...form, rubric: e.target.value as PressRubric })} className={inputClass}>
              {RUBRICS.filter((r) => r.key !== "all").map((r) => (
                <option key={r.key} value={r.key}>IUGEE {r.label}</option>
              ))}
            </select>
            <input placeholder={form.rubric === "iugee_whispers" ? t("Pseudonyme public (optionnel)") : t("Club / École (tag)")} value={form.rubric === "iugee_whispers" ? form.pseudonym : form.clubTag} onChange={(e) => setForm(form.rubric === "iugee_whispers" ? { ...form, pseudonym: e.target.value } : { ...form, clubTag: e.target.value })} className={inputClass} />
          </div>
          <input required placeholder={t("Titre...")} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputClass} />
          <textarea required rows={4} placeholder={t("Contenu du message ou de l'article...")} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} className={inputClass} />
          <label className="flex items-start gap-2 text-xs cursor-pointer">
            <input required type="checkbox" checked={form.charterAccepted} onChange={(e) => setForm({ ...form, charterAccepted: e.target.checked })} className="accent-[#0D9488] mt-0.5" />
            <span>{t("J'accepte la charte éditoriale IUGEE LIFE (zéro menace, harcèlement, doxxing ou rumeur ciblée).")}</span>
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowCompose(false)} className="rounded-xl border px-4 py-2 text-xs font-bold cursor-pointer">{t("Annuler")}</button>
            <button type="submit" disabled={!form.charterAccepted} className="rounded-xl bg-[#0D9488] disabled:opacity-40 text-white px-5 py-2 text-xs font-bold cursor-pointer">{t("Envoyer")}</button>
          </div>
        </form>
      )}

      {viewMode !== "reports" && (
        <>
          <div className="flex flex-wrap gap-1.5">
            {RUBRICS.map((r) => (
              <button key={r.key} type="button" onClick={() => setRubric(r.key)} className={`rounded-xl px-3 py-1.5 text-[11px] font-bold cursor-pointer ${rubric === r.key ? "bg-[#0D9488] text-white" : "surface-card"}`}>
                {r.label}
              </button>
            ))}
          </div>

          {visibleArticles.length === 0 ? (
            <EmptyStateCard icon={<Newspaper className="w-6 h-6" />} title={t("Aucun contenu dans cette section")} description={t("Soumettez votre premier article IUGEE PRESS ou message anonyme WHISPERS.")} />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {visibleArticles.map((a) => {
                const ms = moderationStatusMeta(a.moderationStatus);
                return (
                  <article key={a.id} className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase text-slate-500">
                          {rubricIcon(a.rubric)} {a.rubric.replace("iugee_", "IUGEE ")}
                        </span>
                        <StatusBadge tone={ms.tone}>{ms.label}</StatusBadge>
                      </div>
                      <h3 className="text-base font-extrabold">{a.title}</h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">{a.excerpt}</p>
                      <p className="text-[11px] text-slate-400">
                        {a.isAnonymous ? t("Publication anonyme (identité masquée)") : a.displayAuthor} • {formatDateFr(a.publishedAt || a.createdAt)}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                      <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => setReading(a)} className="rounded-lg bg-[#0F2744] text-white px-3 py-1 text-[11px] font-bold cursor-pointer">{t("Lire")}</button>
                        {a.moderationStatus === "published" && (
                          <button type="button" onClick={() => { const reason = window.prompt(t("Motif du signalement ou de la demande de retrait :")); if (reason) reportWhisperArticle({ articleId: a.id, articleTitle: a.title, reportType: "takedown" as WhisperReportItem["reportType"], reason }); }} className="inline-flex items-center gap-1 rounded-lg border border-rose-200 text-rose-600 px-2.5 py-1 text-[11px] font-bold cursor-pointer">
                            <Flag className="w-3 h-3" /> {t("Signaler")}
                          </button>
                        )}
                        {isMod && (
                          <button type="button" onClick={() => deleteArticle(a.id)} className="p-1 text-rose-500 cursor-pointer ml-auto"><Trash2 className="w-3.5 h-3.5" /></button>
                        )}
                      </div>
                      {viewMode === "moderation" && isMod && (
                        <div className="space-y-2 pt-2">
                          <input placeholder={t("Note de modération...")} value={modNotes[a.id] ?? ""} onChange={(e) => setModNotes({ ...modNotes, [a.id]: e.target.value })} className={inputClass} />
                          <div className="flex flex-wrap gap-1.5">
                            <button type="button" onClick={() => moderateArticle(a.id, "publish", modNotes[a.id] ?? "")} className="rounded-lg bg-emerald-600 text-white px-2.5 py-1 text-[10px] font-bold cursor-pointer">{t("Approuver & publier")}</button>
                            <button type="button" onClick={() => moderateArticle(a.id, "needs_revision", modNotes[a.id] ?? "")} className="rounded-lg bg-teal-600 text-white px-2.5 py-1 text-[10px] font-bold cursor-pointer">{t("Reformulation")}</button>
                            <button type="button" onClick={() => moderateArticle(a.id, "escalate", modNotes[a.id] ?? "")} className="rounded-lg bg-violet-600 text-white px-2.5 py-1 text-[10px] font-bold cursor-pointer">{t("Escalader")}</button>
                            <button type="button" onClick={() => moderateArticle(a.id, "reject", modNotes[a.id] ?? "")} className="rounded-lg bg-rose-600 text-white px-2.5 py-1 text-[10px] font-bold cursor-pointer">{t("Refuser")}</button>
                          </div>
                        </div>
                      )}
                      {viewMode === "published" && isMod && (
                        <button type="button" onClick={() => moderateArticle(a.id, "retract", "Retrait éditorial.")} className="text-[10px] font-bold text-slate-400 hover:text-rose-600 cursor-pointer">{t("Retirer de la publication")}</button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {viewMode === "reports" && isWhisperMod && (
        <div className="space-y-3">
          {whisperReports.length === 0 ? (
            <EmptyStateCard icon={<Flag className="w-6 h-6" />} title={t("Aucun signalement")} description={t("Les demandes de retrait et signalements WHISPERS apparaîtront ici.")} />
          ) : (
            whisperReports.map((r) => (
              <div key={r.id} className="surface-card rounded-2xl p-5 space-y-2">
                <div className="flex flex-wrap justify-between gap-2">
                  <p className="text-sm font-bold">{r.articleTitle}</p>
                  <StatusBadge tone={r.status === "open" ? "rose" : "emerald"}>{r.status}</StatusBadge>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{r.reportType} — {r.reason}</p>
                {r.status === "open" && (
                  <div className="flex gap-2">
                    <button type="button" onClick={() => { resolveWhisperReport(r.id, "resolved_retracted", "Retiré après examen."); moderateArticle(r.articleId, "retract", "Retrait suite à signalement."); }} className="rounded-lg bg-rose-600 text-white px-3 py-1 text-[11px] font-bold cursor-pointer">{t("Retirer le contenu")}</button>
                    <button type="button" onClick={() => resolveWhisperReport(r.id, "resolved_kept", "Conforme à la charte.")} className="rounded-lg bg-emerald-600 text-white px-3 py-1 text-[11px] font-bold cursor-pointer">{t("Maintenir")}</button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {reading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setReading(null)} />
          <div className="relative z-10 w-full max-w-xl rounded-3xl surface-card p-6 space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex justify-between items-start gap-2">
              <h3 className="text-xl font-extrabold">{reading.title}</h3>
              <button type="button" onClick={() => setReading(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-xs text-slate-400">{reading.isAnonymous ? t("Anonyme") : reading.displayAuthor} • {formatDateFr(reading.publishedAt || reading.createdAt)}</p>
            <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">{reading.body}</p>
          </div>
        </div>
      )}
    </div>
  );
}
