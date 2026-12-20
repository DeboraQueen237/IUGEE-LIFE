"use client";

import React, { useEffect, useState } from "react";
import {
  Award,
  CheckCircle2,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useIugeeLife } from "@/context/KeyceLifeContext";
import { useI18n } from "@/i18n/I18nContext";
import { CampusHeroBackdrop, IugeeLogoMark, SvgQrCode } from "@/components/BrandSvgs";
import { EmptyStateCard, PageHeader, StatusBadge } from "@/components/UiPrimitives";
import { generateOpaqueQrToken } from "@/lib/rules";

export default function PassportPage() {
  const { t } = useI18n();
  const {
    currentUser,
    clubs,
    talentPassport,
    memberships,
    addPassportSkill,
    removePassportSkill,
    addPassportProject,
    pushToast,
  } = useIugeeLife();

  const [campusToken, setCampusToken] = useState("IL-PASS-IUGE-2026-PASS-SAFE");

  useEffect(() => {
    setCampusToken(generateOpaqueQrToken("PASS"));
  }, [currentUser.id]);

  const [skillInput, setSkillInput] = useState("");
  const [projTitle, setProjTitle] = useState("");
  const [projClub, setProjClub] = useState("");
  const [projRole, setProjRole] = useState("");

  const myMemberships = memberships.filter((m) => m.studentId === currentUser.id);
  const selectedClubName = projClub || clubs[0]?.name || "IUGEE LIFE";

  const rotateToken = () => {
    setCampusToken(generateOpaqueQrToken("PASS"));
    pushToast({
      tone: "success",
      title: t("Jeton QR Campus Pass renouvelé"),
      detail: t("Nouveau jeton aléatoire opaque émis (zéro donnée personnelle)."),
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Reconnaissance & Accès Campus sans PII")}
        title={t("Talent Passport & QR Campus Pass")}
        subtitle={t(
          "Valorisez vos compétences, rôles associatifs, projets vérifiés et badges objectifs à travers toutes les écoles IUGEE, avec un pass QR rotatif respectueux de votre vie privée."
        )}
        actions={
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0F2744] hover:bg-[#0D9488] text-white px-4 py-2 text-xs font-bold cursor-pointer no-print transition-colors"
          >
            <Printer className="w-4 h-4" />
            {t("Imprimer mon attestation d'engagement")}
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-5">
          <div className="relative overflow-hidden rounded-3xl iugee-gradient-header p-6 text-white shadow-xl space-y-5">
            <CampusHeroBackdrop />
            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <IugeeLogoMark className="w-9 h-9" />
                <div>
                  <p className="text-xs font-extrabold tracking-wide">QR CAMPUS PASS</p>
                  <p className="text-[10px] text-teal-200 uppercase tracking-widest">
                    {currentUser.schoolName || t("IUGEE Yaoundé • Inter-Écoles")}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 border border-emerald-300/40 px-2.5 py-1 text-[10px] font-bold text-emerald-200 shrink-0">
                <ShieldCheck className="w-3 h-3" /> {t("Zéro PII")}
              </span>
            </div>

            <div className="relative z-10 bg-white rounded-2xl p-4 flex flex-col items-center gap-3 text-slate-900">
              <SvgQrCode value={campusToken} size={184} />
              <div className="text-center">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                  {t("Jeton opaque temporaire")}
                </p>
                <p className="text-xs font-mono-code font-bold text-[#0F2744] break-all">{campusToken}</p>
              </div>
            </div>

            <div className="relative z-10 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <p className="font-extrabold text-sm truncate">
                  {currentUser.firstName} {currentUser.lastName}
                </p>
                <p className="text-teal-100 text-[11px] truncate">
                  {t(currentUser.roleLabel)} {currentUser.studentCode ? `• ${currentUser.studentCode}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={rotateToken}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 px-3 py-2 text-xs font-bold cursor-pointer no-print shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {t("Régénérer")}
              </button>
            </div>
          </div>

          <div className="surface-card rounded-2xl p-5 space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <QrCode className="w-4 h-4 text-[#0D9488]" />
              {t("Garantie de confidentialité QR")}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {t(
                "Le QR affiché encode uniquement un jeton aléatoire jetable. Un scan externe par un téléphone non autorisé ne révèle ni votre identité, ni votre email, ni votre matricule."
              )}
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div className="surface-card rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-[#0D9488]">
                  {t("Attestation Talent Passport")}
                </p>
                <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  {currentUser.firstName} {currentUser.lastName}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {talentPassport.studentId === currentUser.id && talentPassport.headline
                    ? t(talentPassport.headline)
                    : `${t(currentUser.roleLabel)} • ${currentUser.schoolName || currentUser.programme || currentUser.organization || t("IUGEE LIFE")}`}
                </p>
              </div>
              <div className="flex gap-2.5 text-center">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900 px-3.5 py-2 border border-slate-100 dark:border-slate-800">
                  <div className="text-lg font-extrabold font-mono-code text-[#0F2744] dark:text-teal-300">
                    {talentPassport.hoursLogged}h
                  </div>
                  <div className="text-[10px] uppercase text-slate-500 font-semibold">{t("Engagement")}</div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900 px-3.5 py-2 border border-slate-100 dark:border-slate-800">
                  <div className="text-lg font-extrabold font-mono-code text-[#0D9488]">
                    {talentPassport.workshopsCompleted}
                  </div>
                  <div className="text-[10px] uppercase text-slate-500 font-semibold">{t("Ateliers")}</div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900 px-3.5 py-2 border border-slate-100 dark:border-slate-800">
                  <div className="text-lg font-extrabold font-mono-code text-[#D97706]">
                    {myMemberships.length}
                  </div>
                  <div className="text-[10px] uppercase text-slate-500 font-semibold">{t("Clubs")}</div>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                {t("Compétences déclarées & pratiquées")}
              </h3>
              {talentPassport.skills.length === 0 ? (
                <p className="text-xs text-slate-400 italic">
                  {t("Aucune compétence ajoutée pour le moment. Commencez ci-dessous.")}
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {talentPassport.skills.map((s) => (
                    <span
                      key={s}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#0F2744]/10 dark:bg-slate-200/15 text-[#0F2744] dark:text-slate-100 border border-[#0F2744]/20 dark:border-slate-500/30 px-2.5 py-1 text-xs font-semibold"
                    >
                      {t(s)}
                      <button
                        type="button"
                        onClick={() => removePassportSkill(s)}
                        aria-label={t("Retirer la compétence")}
                        className="text-slate-400 hover:text-rose-500 cursor-pointer no-print"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  addPassportSkill(skillInput);
                  setSkillInput("");
                }}
                className="flex gap-2 pt-1 no-print"
              >
                <input
                  id="passport-skill"
                  name="skill"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  placeholder={t("Ajouter une compétence (ex : Art oratoire, Python, Design, Organisation)...")}
                  className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-xl bg-[#0D9488] hover:bg-teal-700 text-white px-3 py-1.5 text-xs font-bold cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" /> {t("Ajouter")}
                </button>
              </form>
            </div>
          </div>

          <div className="surface-card rounded-2xl p-6 space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-[#D97706]" />
              {t("Badges de reconnaissance vérifiés (critères objectifs)")}
            </h3>
            {talentPassport.badges.length === 0 ? (
              <p className="text-xs text-slate-500">
                {t("Les badges officiels sont attribués automatiquement selon des critères objectifs (participation, ateliers animés, responsabilités associatives).")}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {talentPassport.badges.map((b) => (
                  <div key={b.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-1.5 bg-slate-50/70 dark:bg-slate-900/50">
                    <StatusBadge tone={b.tier}>{t(b.title)}</StatusBadge>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">{t(b.criteria)}</p>
                    <p className="text-[10px] font-mono-code text-slate-400">
                      {t("Attribué le {date}", { date: b.awardedAt })}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="surface-card rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              {t("Projets & réalisations associatives")}
            </h3>
            {talentPassport.projects.length === 0 ? (
              <EmptyStateCard
                icon={<Award className="w-6 h-6" />}
                title={t("Aucune réalisation enregistrée")}
                description={t("Ajoutez vos projets inter-écoles, ateliers, prototypes ou actions citoyennes pour bâtir votre portfolio.")}
              />
            ) : (
              <div className="space-y-2.5">
                {talentPassport.projects.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 p-3.5">
                    <div>
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white">{t(p.title)}</p>
                      <p className="text-[11px] text-slate-500">
                        {p.clubName} • {t(p.role)} • {t(p.date)}
                      </p>
                    </div>
                    <StatusBadge tone={p.verified ? "emerald" : "amber"}>
                      <CheckCircle2 className="w-3 h-3" /> {p.verified ? t("Vérifié") : t("Déclaré")}
                    </StatusBadge>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                addPassportProject(projTitle, selectedClubName, projRole);
                setProjTitle("");
                setProjRole("");
              }}
              className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 no-print"
            >
              <input
                id="passport-proj-title"
                name="projectTitle"
                required
                value={projTitle}
                onChange={(e) => setProjTitle(e.target.value)}
                placeholder={t("Titre du projet *")}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs sm:col-span-2"
              />
              {clubs.length > 0 ? (
                <select
                  aria-label={t("Club associé")}
                  value={selectedClubName}
                  onChange={(e) => setProjClub(e.target.value)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
                >
                  {clubs.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                  <option value="IUGEE LIFE">IUGEE LIFE</option>
                </select>
              ) : (
                <input
                  value={projClub}
                  onChange={(e) => setProjClub(e.target.value)}
                  placeholder={t("Club / École")}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
                />
              )}
              <input
                id="passport-proj-role"
                name="projectRole"
                required
                value={projRole}
                onChange={(e) => setProjRole(e.target.value)}
                placeholder={t("Votre rôle *")}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs sm:col-span-3"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#0F2744] hover:bg-[#0D9488] text-white px-3 py-2 text-xs font-bold cursor-pointer transition-colors"
              >
                {t("Ajouter au portfolio")}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
