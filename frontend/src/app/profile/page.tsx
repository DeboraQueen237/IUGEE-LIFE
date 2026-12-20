"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Save,
  ShieldCheck,
  Trash2,
  User,
} from "lucide-react";
import { useIugeeLife } from "@/context/KeyceLifeContext";
import { useI18n } from "@/i18n/I18nContext";
import { UserAvatar } from "@/components/UserAvatar";
import { PageHeader, StatusBadge, roleBadgeTone } from "@/components/UiPrimitives";
import { compressAvatarFile, evaluatePasswordStrength } from "@/lib/security";
import { formatDateFr } from "@/lib/rules";
import type { ConsentRecord } from "@/types";

const POLICY_ITEMS: { key: ConsentRecord["policyType"]; title: string; desc: string }[] = [
  { key: "privacy", title: "Politique de confidentialité", desc: "Traitement minimal des données nécessaires à la vie associative inter-écoles." },
  { key: "image_rights", title: "Consentement photos / vidéos", desc: "Autorisation révocable pour apparaître sur les récaps IUGEE PRESS & Impact Wall." },
  { key: "whispers_charter", title: "Charte IUGEE WHISPERS", desc: "Engagement contre le harcèlement, le doxxing, les menaces et les rumeurs ciblées." },
  { key: "club_charter", title: "Charte des clubs IUGEE", desc: "Respect des règles collectives, d'inclusion et de non-discrimination." },
];

export default function ProfilePage() {
  const { t } = useI18n();
  const {
    currentUser,
    schools,
    consents,
    auditLogs,
    updateOwnProfile,
    changeOwnPassword,
    saveConsent,
    pushToast,
  } = useIugeeLife();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [tab, setTab] = useState<"profile" | "security" | "privacy">(
    currentUser.mustChangePassword ? "security" : "profile"
  );

  const [form, setForm] = useState({
    firstName: currentUser.firstName,
    lastName: currentUser.lastName,
    schoolId: currentUser.schoolId || "",
    schoolName: currentUser.schoolName || "",
    programme: currentUser.programme || "",
    niveau: currentUser.niveau || "",
    organization: currentUser.organization || "",
    phone: currentUser.phone || "",
    bio: currentUser.bio || "",
    avatarUrl: currentUser.avatarUrl || "",
    avatarIsPublic: currentUser.avatarIsPublic ?? true,
  });

  const [pwdForm, setPwdForm] = useState({ current: "", next: "", confirm: "" });
  const [showPwd, setShowPwd] = useState(false);
  const [pwdError, setPwdError] = useState("");
  const [savingPwd, setSavingPwd] = useState(false);

  useEffect(() => {
    setForm({
      firstName: currentUser.firstName,
      lastName: currentUser.lastName,
      schoolId: currentUser.schoolId || "",
      schoolName: currentUser.schoolName || "",
      programme: currentUser.programme || "",
      niveau: currentUser.niveau || "",
      organization: currentUser.organization || "",
      phone: currentUser.phone || "",
      bio: currentUser.bio || "",
      avatarUrl: currentUser.avatarUrl || "",
      avatarIsPublic: currentUser.avatarIsPublic ?? true,
    });
  }, [currentUser]);

  const strength = useMemo(() => evaluatePasswordStrength(pwdForm.next), [pwdForm.next]);
  const mySecurityLogs = useMemo(() => auditLogs.filter((l) => l.actorId === currentUser.id).slice(0, 8), [auditLogs, currentUser.id]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressAvatarFile(file);
      setForm((prev) => ({ ...prev, avatarUrl: compressed }));
      await updateOwnProfile({ ...form, avatarUrl: compressed });
    } catch (err) {
      pushToast({ tone: "error", title: t("Import photo impossible"), detail: err instanceof Error ? err.message : t("Image invalide.") });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const inputClass = "w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm outline-none focus:border-[#0D9488]";

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <PageHeader
        eyebrow={t("Espace Personnel & Confidentialité")}
        title={t("Mon Profil, Sécurité & Consentements")}
        subtitle={t("Gérez votre école, votre photo de profil publique, votre mot de passe et vos consentements révocables.")}
        actions={
          <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 dark:bg-slate-900 p-1">
            {[
              { key: "profile", label: t("Profil & Photo"), icon: User },
              { key: "security", label: t("Sécurité"), icon: KeyRound },
              { key: "privacy", label: t("Consentements"), icon: ShieldCheck },
            ].map((tb) => {
              const Icon = tb.icon;
              return (
                <button key={tb.key} type="button" onClick={() => setTab(tb.key as typeof tab)} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold cursor-pointer ${tab === tb.key ? "bg-white dark:bg-slate-800 shadow-xs text-[#0F2744] dark:text-white" : "text-slate-500"}`}>
                  <Icon className="w-3.5 h-3.5" /> {tb.label}
                  {tb.key === "security" && currentUser.mustChangePassword && <span className="h-2 w-2 rounded-full bg-amber-500" />}
                </button>
              );
            })}
          </div>
        }
      />

      {tab === "profile" && (
        <form onSubmit={(e) => { e.preventDefault(); const s = schools.find((x) => x.id === form.schoolId); updateOwnProfile({ ...form, schoolName: s?.name || form.schoolName }); }} className="surface-card rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-slate-100 dark:border-slate-800">
            <UserAvatar firstName={form.firstName} lastName={form.lastName} initials={currentUser.avatarInitials} avatarUrl={form.avatarUrl} avatarIsPublic={form.avatarIsPublic} isOwnProfile accentColor={currentUser.accentColor} size="xl" />
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-extrabold">{form.firstName} {form.lastName}</h2>
                <StatusBadge tone={roleBadgeTone(currentUser.role)}>{t(currentUser.roleLabel)}</StatusBadge>
              </div>
              <p className="text-xs font-mono-code text-slate-500">{currentUser.email}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                <button type="button" onClick={() => fileInputRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] text-white px-3.5 py-2 text-xs font-bold cursor-pointer"><Camera className="w-3.5 h-3.5" /> {t("Changer la photo")}</button>
                {form.avatarUrl && (
                  <button type="button" onClick={() => { setForm({ ...form, avatarUrl: "" }); updateOwnProfile({ ...form, avatarUrl: "" }); }} className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 text-rose-600 px-3 py-2 text-xs font-bold cursor-pointer"><Trash2 className="w-3.5 h-3.5" /> {t("Retirer")}</button>
                )}
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer pt-1">
                <input type="checkbox" checked={form.avatarIsPublic} onChange={(e) => setForm({ ...form, avatarIsPublic: e.target.checked })} className="accent-[#0D9488]" />
                {t("Afficher ma photo de profil publiquement aux autres membres IUGEE")}
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1 block"><span className="text-xs font-bold">{t("Prénom")}</span><input required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} className={inputClass} /></label>
            <label className="space-y-1 block"><span className="text-xs font-bold">{t("Nom")}</span><input required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} className={inputClass} /></label>
            <label className="space-y-1 block">
              <span className="text-xs font-bold">{t("École IUGEE")}</span>
              {schools.length > 0 ? (
                <select value={form.schoolId} onChange={(e) => setForm({ ...form, schoolId: e.target.value })} className={inputClass}>
                  <option value="">{t("Sélectionner...")}</option>
                  {schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              ) : (
                <input value={form.schoolName} onChange={(e) => setForm({ ...form, schoolName: e.target.value })} placeholder="Ex : KEYCE Informatique & IA" className={inputClass} />
              )}
            </label>
            <label className="space-y-1 block"><span className="text-xs font-bold">{t("Filière / Service")}</span><input value={form.programme} onChange={(e) => setForm({ ...form, programme: e.target.value })} className={inputClass} /></label>
            <label className="space-y-1 block"><span className="text-xs font-bold">{t("Niveau")}</span><input value={form.niveau} onChange={(e) => setForm({ ...form, niveau: e.target.value })} className={inputClass} /></label>
            <label className="space-y-1 block"><span className="text-xs font-bold">{t("Téléphone (privé)")}</span><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputClass} /></label>
          </div>
          <label className="space-y-1 block"><span className="text-xs font-bold">{t("Biographie / centres d'intérêt")}</span><textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} className={inputClass} /></label>
          <div className="flex justify-end">
            <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-[#0F2744] hover:bg-[#0D9488] text-white px-5 py-2.5 text-xs font-bold cursor-pointer"><Save className="w-4 h-4" /> {t("Enregistrer mon profil")}</button>
          </div>
        </form>
      )}

      {tab === "security" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setPwdError("");
              if (pwdForm.next !== pwdForm.confirm) {
                setPwdError(t("La confirmation ne correspond pas."));
                return;
              }
              setSavingPwd(true);
              const res = await changeOwnPassword(pwdForm.current, pwdForm.next);
              setSavingPwd(false);
              if (res.ok) setPwdForm({ current: "", next: "", confirm: "" });
              else setPwdError(res.message);
            }}
            className="lg:col-span-7 surface-card rounded-3xl p-6 space-y-4"
          >
            <h2 className="text-base font-extrabold">{t("Modifier mon mot de passe")}</h2>
            {pwdError && <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">{pwdError}</div>}
            <label className="block space-y-1">
              <span className="text-xs font-bold">{t("Mot de passe actuel")}</span>
              <div className="relative">
                <input required type={showPwd ? "text" : "password"} value={pwdForm.current} onChange={(e) => setPwdForm({ ...pwdForm, current: e.target.value })} className={`${inputClass} pr-10`} />
                <button type="button" onClick={() => setShowPwd((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer">{showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
              </div>
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-bold">{t("Nouveau mot de passe")}</span>
              <input required type={showPwd ? "text" : "password"} value={pwdForm.next} onChange={(e) => setPwdForm({ ...pwdForm, next: e.target.value })} className={inputClass} />
              {pwdForm.next && <span className={`text-[11px] font-semibold ${strength.valid ? "text-emerald-600" : "text-amber-600"}`}>{strength.label}</span>}
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-bold">{t("Confirmer")}</span>
              <input required type={showPwd ? "text" : "password"} value={pwdForm.confirm} onChange={(e) => setPwdForm({ ...pwdForm, confirm: e.target.value })} className={inputClass} />
            </label>
            <button type="submit" disabled={savingPwd || !strength.valid} className="inline-flex items-center gap-2 rounded-xl bg-[#0D9488] disabled:opacity-40 text-white px-5 py-2.5 text-xs font-bold cursor-pointer">
              <KeyRound className="w-4 h-4" /> {savingPwd ? t("Mise à jour...") : t("Mettre à jour")}
            </button>
          </form>

          <div className="lg:col-span-5 surface-card rounded-3xl p-6 space-y-3 h-fit">
            <h3 className="text-sm font-extrabold">{t("Activité récente du compte")}</h3>
            {mySecurityLogs.length === 0 ? (
              <p className="text-xs text-slate-500">{t("Aucune opération récente.")}</p>
            ) : (
              <div className="space-y-2 text-xs">
                {mySecurityLogs.map((l) => (
                  <div key={l.id} className="border-b border-slate-100 dark:border-slate-800 pb-2">
                    <p className="font-mono-code font-bold text-[#0F2744] dark:text-teal-300 text-[11px]">{l.action}</p>
                    <p className="text-[11px] text-slate-500">{formatDateFr(l.timestamp, true)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "privacy" && (
        <div className="surface-card rounded-3xl p-6 space-y-4">
          <div>
            <h2 className="text-base font-extrabold">{t("Centre de consentements révocables (v2026-2027.1)")}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{t("Conformité privacy-by-design : chaque consentement est horodaté en base PostgreSQL et peut être retiré à tout moment.")}</p>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {POLICY_ITEMS.map((item) => {
              const existing = consents.find((c) => c.policyType === item.key);
              const accepted = Boolean(existing?.accepted && !existing?.revokedAt);
              return (
                <div key={item.key} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold">{t(item.title)}</h3>
                      {accepted && <StatusBadge tone="emerald"><CheckCircle2 className="w-3 h-3" /> {t("Accepté")}</StatusBadge>}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{t(item.desc)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => saveConsent(item.key, !accepted)}
                    className={`shrink-0 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${accepted ? "border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300" : "bg-[#0D9488] text-white"}`}
                  >
                    {accepted ? t("Révoquer") : t("Accepter")}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
