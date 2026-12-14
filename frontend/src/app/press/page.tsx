"use client";

import React, { useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Eye,
  Film,
  Mic,
  Newspaper,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { useKeyceLife } from "@/context/KeyceLifeContext";
import { useI18n } from "@/i18n/I18nContext";
import { PageHeader, StatusBadge, moderationStatusMeta } from "@/components/UiPrimitives";
import { canModeratePress, formatDateFr } from "@/lib/rules";
import type { PressArticle, PressRubric } from "@/types";

const RUBRICS: { key: PressRubric | "all"; label: string; desc: string }[] = [
  { key: "all", label: "Toutes rubriques", desc: "Vue complète KEYCE PRESS" },
  { key: "keyce_daily", label: "KEYCE DAILY", desc: "Brèves, annonces & calendrier" },
  { key: "keyce_talks", label: "KEYCE TALKS", desc: "Entretiens étudiants, alumni & pros" },
  { key: "keyce_podcast", label: "KEYCE PODCAST", desc: "Discussions de fond & carrières" },
  { key: "keyce_magazine", label: "KEYCE MAGAZINE", desc: "Dossiers, portraits & bilans" },
  { key: "keyce_tv", label: "KEYCE TV", desc: "Capsules vidéo & captations" },
  { key: "keyce_whispers", label: "KEYCE WHISPERS", desc: "Expression anonyme pré-modérée" },
];

export default function PressPage() {
  const { t } = useI18n();
  const { currentUser, articles, clubs, submitArticle, moderateArticle } = useKeyceLife();
  const [rubric, setRubric] = useState<PressRubric | "all">("all");
  const [viewMode, setViewMode] = useState<"published" | "moderation">("published");
  const [showCompose, setShowCompose] = useState(false);
  const [reading, setReading] = useState<PressArticle | null>(null);
  const [modNotes, setModNotes] = useState<Record<string, string>>({});

  const [form, setForm] = useState({
    rubric: "keyce_whispers" as PressRubric,
    title: "",
    body: "",
    pseudonym: "",
    clubTag: "",
    charterAccepted: false,
  });

  const isMod = canModeratePress(currentUser.role);

  const pendingQueue = useMemo(
    () => articles.filter((a) => a.moderationStatus === "pending_moderation"),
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
      case "keyce_podcast":
        return <Mic className="w-4 h-4 text-[#6D28D9]" />;
      case "keyce_tv":
        return <Film className="w-4 h-4 text-[#0891B2]" />;
      case "keyce_whispers":
        return <ShieldCheck className="w-4 h-4 text-amber-600" />;
      case "keyce_magazine":
        return <BookOpen className="w-4 h-4 text-[#172554] dark:text-indigo-300" />;
      default:
        return <Newspaper className="w-4 h-4 text-[#0891B2]" />;
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Média Campus & Charte Éditoriale")}
        title={t("KEYCE PRESS Studio & KEYCE WHISPERS")}
        subtitle={t(
          "La voix du campus : brèves, entretiens, podcasts, dossiers, capsules vidéo et espace participatif KEYCE WHISPERS soumis à une modération préalable stricte."
        )}
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setViewMode("published")}
              className={`rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
                viewMode === "published" ? "bg-[#172554] text-white" : "surface-card"
              }`}
            >
              {t("Éditions publiées")}
            </button>
            {isMod && (
              <button
                type="button"
                onClick={() => setViewMode("moderation")}
                className={`rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
                  viewMode === "moderation" ? "bg-amber-600 text-white" : "surface-card"
                }`}
              >
                {t("File de modération ({n})", { n: pendingQueue.length })}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowCompose((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#6D28D9] hover:bg-violet-700 text-white px-4 py-2 text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t("Soumettre un article / Whisper")}
            </button>
          </div>
        }
      />

      <div className="rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-[#6D28D9] shrink-0 mt-0.5" />
          <div className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            <strong>{t("Charte KEYCE PRESS & KEYCE WHISPERS :")}</strong>{" "}
            {t(
              "aucun contenu anonyme n'est publié automatiquement. Toute accusation personnelle, rumeur, donnée privée ou harcèlement est systématiquement refusé. Un droit de réponse et une procédure de retrait immédiat s'appliquent."
            )}
          </div>
        </div>
        <StatusBadge tone="violet">{t("Modération préalable active")}</StatusBadge>
      </div>

      {showCompose && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitArticle({
              rubric: form.rubric,
              title: form.title,
              body: form.body,
              isAnonymous: form.rubric === "keyce_whispers",
              pseudonym: form.pseudonym,
              clubTag: form.clubTag || undefined,
            });
            setShowCompose(false);
            setForm({
              rubric: "keyce_whispers",
              title: "",
              body: "",
              pseudonym: "",
              clubTag: "",
              charterAccepted: false,
            });
          }}
          className="surface-card rounded-2xl p-6 space-y-4 border-l-4 border-l-[#6D28D9]"
        >
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            {t("Soumettre une contribution éditoriale")}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="space-y-1 block">
              <span className="text-xs font-bold">{t("Rubrique")} *</span>
              <select
                id="press-rubric"
                name="rubric"
                value={form.rubric}
                onChange={(e) => setForm({ ...form, rubric: e.target.value as PressRubric })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
              >
                {RUBRICS.filter((r) => r.key !== "all").map((r) => (
                  <option key={r.key} value={r.key}>{t(r.label)}</option>
                ))}
              </select>
            </label>
            {form.rubric === "keyce_whispers" ? (
              <label className="space-y-1 block">
                <span className="text-xs font-bold">{t("Pseudonyme (optionnel)")}</span>
                <input
                  id="press-pseudo"
                  name="pseudonym"
                  value={form.pseudonym}
                  onChange={(e) => setForm({ ...form, pseudonym: e.target.value })}
                  placeholder={t("Ex : CodeurSerein")}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
                />
              </label>
            ) : (
              <label className="space-y-1 block">
                <span className="text-xs font-bold">{t("Club associé (optionnel)")}</span>
                <select
                  id="press-club"
                  name="clubTag"
                  value={form.clubTag}
                  onChange={(e) => setForm({ ...form, clubTag: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
                >
                  <option value="">{t("Campus général")}</option>
                  {clubs.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </label>
            )}
            <label className="space-y-1 block">
              <span className="text-xs font-bold">{t("Titre")} *</span>
              <input
                id="press-title"
                name="title"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder={t("Titre clair et respectueux")}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
              />
            </label>
          </div>
          <label className="space-y-1 block">
            <span className="text-xs font-bold">{t("Contenu")} *</span>
            <textarea
              id="press-body"
              name="body"
              required
              rows={4}
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              placeholder={t("Rédigez votre article ou message constructif...")}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
            />
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              id="press-charter"
              name="charterAccepted"
              required
              type="checkbox"
              checked={form.charterAccepted}
              onChange={(e) => setForm({ ...form, charterAccepted: e.target.checked })}
            />
            {t(
              "Je m'engage à respecter la charte éditoriale KEYCE PRESS (aucune donnée privée, diffamation ou attaque ciblée)."
            )}
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCompose(false)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-bold cursor-pointer"
            >
              {t("Annuler")}
            </button>
            <button type="submit" className="rounded-xl bg-[#6D28D9] text-white px-4 py-2 text-xs font-bold cursor-pointer">
              {t("Envoyer en modération préalable")}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap gap-2">
        {RUBRICS.map((r) => (
          <button
            key={r.key}
            type="button"
            onClick={() => setRubric(r.key)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
              rubric === r.key
                ? "bg-[#172554] text-white"
                : "surface-card text-slate-700 dark:text-slate-300 hover:border-[#6D28D9]"
            }`}
          >
            {t(r.label)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {visibleArticles.map((art) => {
          const ms = moderationStatusMeta(art.moderationStatus);
          return (
            <article key={art.id} className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#172554] dark:text-cyan-300">
                    {rubricIcon(art.rubric)}
                    {art.rubric.replace("_", " ")}
                  </span>
                  <StatusBadge tone={ms.tone}>{ms.label}</StatusBadge>
                </div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                  {t(art.title)}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                  {t(art.excerpt)}
                </p>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>{t(art.displayAuthor)}</span>
                  <span className="flex items-center gap-1 font-mono-code">
                    <Eye className="w-3 h-3" /> {art.views} • {art.readTimeMin} min
                  </span>
                </div>

                {viewMode === "moderation" && isMod ? (
                  <div className="space-y-2">
                    <input
                      id={`mod-note-${art.id}`}
                      name={`modNote-${art.id}`}
                      value={modNotes[art.id] ?? ""}
                      onChange={(e) => setModNotes({ ...modNotes, [art.id]: e.target.value })}
                      placeholder={t("Note de modération (auditée)...")}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => moderateArticle(art.id, "publish", modNotes[art.id] ?? "")}
                        className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white py-1.5 text-xs font-bold cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> {t("Publier")}
                      </button>
                      <button
                        type="button"
                        onClick={() => moderateArticle(art.id, "reject", modNotes[art.id] ?? "")}
                        className="flex-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white py-1.5 text-xs font-bold cursor-pointer"
                      >
                        {t("Refuser")}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setReading(art)}
                      className="text-xs font-bold text-[#0891B2] hover:underline cursor-pointer"
                    >
                      {t("Lire l'article complet")}
                    </button>
                    {isMod && art.moderationStatus === "published" && (
                      <button
                        type="button"
                        onClick={() =>
                          moderateArticle(art.id, "retract", t("Retrait appliqué selon la charte éditoriale"))
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                        title={t("Procédure de retrait")}
                      >
                        <Trash2 className="w-3 h-3" /> {t("Retirer")}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {reading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs" onClick={() => setReading(null)} />
          <div className="relative z-10 w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl surface-card p-6 sm:p-8 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <StatusBadge tone="violet">{reading.rubric.replace("_", " ").toUpperCase()}</StatusBadge>
              <button
                type="button"
                onClick={() => setReading(null)}
                aria-label={t("Fermer")}
                className="p-1.5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white leading-tight">
              {t(reading.title)}
            </h2>
            <p className="text-xs text-slate-500">
              {t("Par {author} • Publié le {date}", {
                author: t(reading.displayAuthor),
                date: formatDateFr(reading.publishedAt || reading.createdAt),
              })}
            </p>
            <div className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line pt-2 border-t border-slate-200 dark:border-slate-800">
              {t(reading.body)}
            </div>
            {reading.moderationNote && (
              <div className="rounded-xl bg-emerald-50 dark:bg-emerald-500/10 p-3 text-xs text-emerald-800 dark:text-emerald-300">
                <strong>{t("Validation éditoriale ({name}) :", { name: reading.moderatedByName ?? "" })}</strong>{" "}
                {t(reading.moderationNote)}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
