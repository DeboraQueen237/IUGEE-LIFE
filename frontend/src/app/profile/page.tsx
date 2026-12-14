"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Lock,
  Save,
  ShieldCheck,
  Trash2,
  User,
} from "lucide-react";
import { useKeyceLife } from "@/context/KeyceLifeContext";
import { useI18n } from "@/i18n/I18nContext";
import { UserAvatar } from "@/components/UserAvatar";
import { PageHeader, StatusBadge, roleBadgeTone } from "@/components/UiPrimitives";
import { compressAvatarFile, evaluatePasswordStrength } from "@/lib/security";
import { formatDateFr } from "@/lib/rules";

export default function ProfilePage() {
  const { t } = useI18n();
  const { currentUser, auditLogs, updateOwnProfile, changeOwnPassword, pushToast } = useKeyceLife();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [tab, setTab] = useState<"profile" | "security">(
    currentUser.mustChangePassword ? "security" : "profile"
  );

  const [form, setForm] = useState({
    firstName: currentUser.firstName,
    lastName: currentUser.lastName,
    programme: currentUser.programme || "",
    niveau: currentUser.niveau || "",
    organization: currentUser.organization || "",
    phone: currentUser.phone || "",
    bio: currentUser.bio || "",
    avatarUrl: currentUser.avatarUrl || "",
    avatarIsPublic: currentUser.avatarIsPublic ?? true,
  });

  const [pwdForm, setPwdForm] = useState({
    current: "",
    next: "",
    confirm: "",
  });
  const [showPwd, setShowPwd] = useState(false);
  const [pwdError, setPwdError] = useState("");
  const [savingPwd, setSavingPwd] = useState(false);

  useEffect(() => {
    setForm({
      firstName: currentUser.firstName,
      lastName: currentUser.lastName,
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
  const mySecurityLogs = useMemo(
    () => auditLogs.filter((l) => l.actorId === currentUser.id).slice(0, 8),
    [auditLogs, currentUser.id]
  );

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressAvatarFile(file);
      setForm((prev) => ({ ...prev, avatarUrl: compressed }));
      updateOwnProfile({ ...form, avatarUrl: compressed });
    } catch (err) {
      pushToast({
        tone: "error",
        title: t("Import photo impossible"),
        detail: err instanceof Error ? err.message : t("Image invalide."),
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemoveAvatar = () => {
    setForm((prev) => ({ ...prev, avatarUrl: "" }));
    updateOwnProfile({ ...form, avatarUrl: "" });
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateOwnProfile(form);
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError("");
    if (pwdForm.next !== pwdForm.confirm) {
      setPwdError(t("La confirmation ne correspond pas au nouveau mot de passe."));
      return;
    }
    setSavingPwd(true);
    const res = await changeOwnPassword(pwdForm.current, pwdForm.next);
    setSavingPwd(false);
    if (res.ok) {
      setPwdForm({ current: "", next: "", confirm: "" });
    } else {
      setPwdError(res.message);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#6D28D9] focus:ring-4 focus:ring-[#6D28D9]/10";

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <PageHeader
        eyebrow={t("Espace Personnel & Confidentialité")}
        title={t("Mon Profil & Sécurité")}
        subtitle={t(
          "Gérez votre photo de profil publique, vos informations campus et la sécurité de votre mot de passe."
        )}
        actions={
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-900 p-1 gap-1">
            <button
              type="button"
              onClick={() => setTab("profile")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                tab === "profile"
                  ? "bg-white dark:bg-slate-800 text-[#172554] dark:text-white shadow-xs"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              <User className="w-3.5 h-3.5" />
              {t("Profil & Photo")}
            </button>
            <button
              type="button"
              onClick={() => setTab("security")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                tab === "security"
                  ? "bg-white dark:bg-slate-800 text-[#172554] dark:text-white shadow-xs"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              {t("Sécurité & Mot de passe")}
              {currentUser.mustChangePassword && (
                <span className="h-2 w-2 rounded-full bg-amber-500" />
              )}
            </button>
          </div>
        }
      />

      {currentUser.mustChangePassword && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
              <strong>{t("Mot de passe initial actif :")}</strong>{" "}
              {t("Pour sécuriser votre compte, remplacez votre mot de passe temporaire par un mot de passe personnel.")}
            </div>
          </div>
          {tab !== "security" && (
            <button
              type="button"
              onClick={() => setTab("security")}
              className="rounded-xl bg-amber-600 hover:bg-amber-700 text-white px-3.5 py-2 text-xs font-bold shrink-0 cursor-pointer"
            >
              {t("Modifier maintenant")}
            </button>
          )}
        </div>
      )}

      {tab === "profile" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Avatar Card */}
          <div className="lg:col-span-4 space-y-4">
            <div className="surface-card rounded-2xl p-6 flex flex-col items-center text-center space-y-4">
              <div className="relative">
                <UserAvatar
                  firstName={form.firstName}
                  lastName={form.lastName}
                  avatarUrl={form.avatarUrl}
                  avatarIsPublic={form.avatarIsPublic}
                  isOwnProfile
                  accentColor={currentUser.accentColor}
                  size="xl"
                  rounded="full"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label={t("Changer la photo de profil")}
                  className="absolute bottom-0 right-0 rounded-full bg-[#172554] hover:bg-[#6D28D9] text-white p-2.5 shadow-md ring-2 ring-white dark:ring-slate-900 transition cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </div>

              <div className="space-y-1">
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {form.firstName} {form.lastName}
                </h2>
                <p className="text-xs font-mono-code text-slate-500">{currentUser.email}</p>
                <div className="pt-1">
                  <StatusBadge tone={roleBadgeTone(currentUser.role)}>
                    {t(currentUser.roleLabel)}
                  </StatusBadge>
                </div>
              </div>

              <div className="w-full pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3 text-left">
                <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    id="avatar-public-toggle"
                    name="avatarIsPublic"
                    type="checkbox"
                    checked={form.avatarIsPublic}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setForm((prev) => ({ ...prev, avatarIsPublic: next }));
                      updateOwnProfile({ ...form, avatarIsPublic: next });
                    }}
                    className="mt-0.5 accent-[#6D28D9]"
                  />
                  <span>
                    <strong className="flex items-center gap-1">
                      <Globe className="w-3.5 h-3.5 text-[#0891B2]" />
                      {t("Photo de profil publique")}
                    </strong>
                    <span className="text-[11px] text-slate-500 block mt-0.5">
                      {t("Visible par les autres membres sur les clubs, événements et annuaire.")}
                    </span>
                  </span>
                </label>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#0891B2] py-2 text-xs font-bold cursor-pointer"
                  >
                    {form.avatarUrl ? t("Changer photo") : t("Ajouter une photo")}
                  </button>
                  {form.avatarUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveAvatar}
                      aria-label={t("Supprimer la photo")}
                      className="rounded-xl border border-rose-200 dark:border-rose-900 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 px-3 py-2 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-slate-400">
                  {t("JPG, PNG ou WebP • Recadrage carré automatique (256×256).")}
                </p>
              </div>
            </div>
          </div>

          {/* Personal Info Form */}
          <form onSubmit={handleSaveProfile} className="lg:col-span-8 surface-card rounded-2xl p-6 sm:p-7 space-y-5">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                {t("Informations personnelles")}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {t("Votre email institutionnel et votre rôle sont gérés par l'administration KEYCE.")}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1.5 block">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Prénom")} *</span>
                <input
                  id="prof-first"
                  name="firstName"
                  required
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  className={inputClass}
                />
              </label>
              <label className="space-y-1.5 block">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Nom")} *</span>
                <input
                  id="prof-last"
                  name="lastName"
                  required
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  className={inputClass}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1.5 block">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Filière / Département")}</span>
                <input
                  id="prof-programme"
                  name="programme"
                  value={form.programme}
                  onChange={(e) => setForm({ ...form, programme: e.target.value })}
                  placeholder={t("Ex : Licence Informatique & IA")}
                  className={inputClass}
                />
              </label>
              <label className="space-y-1.5 block">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Niveau")}</span>
                <select
                  id="prof-niveau"
                  name="niveau"
                  value={form.niveau}
                  onChange={(e) => setForm({ ...form, niveau: e.target.value })}
                  className={inputClass}
                >
                  <option value="">{t("Non précisé")}</option>
                  {["L1", "L2", "L3", "M1", "M2", "Staff / Administration", "Intervenant externe"].map((lv) => (
                    <option key={lv} value={lv}>{lv}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1.5 block">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Organisation (optionnel)")}</span>
                <input
                  id="prof-org"
                  name="organization"
                  value={form.organization}
                  onChange={(e) => setForm({ ...form, organization: e.target.value })}
                  placeholder={t("KEYCE ou entreprise partenaire")}
                  className={inputClass}
                />
              </label>
              <label className="space-y-1.5 block">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Téléphone (privé, optionnel)")}</span>
                <input
                  id="prof-phone"
                  name="phone"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+237 6XX XXX XXX"
                  className={inputClass}
                />
              </label>
            </div>

            <label className="space-y-1.5 block">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Présentation publique (bio)")}</span>
              <textarea
                id="prof-bio"
                name="bio"
                rows={3}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder={t("Vos centres d'intérêt, projets ou rôle sur le campus...")}
                className={inputClass}
              />
            </label>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-[#172554] hover:bg-[#6D28D9] text-white px-5 py-2.5 text-xs font-bold transition cursor-pointer"
              >
                <Save className="w-4 h-4" />
                {t("Enregistrer mon profil")}
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === "security" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Change Password Form */}
          <form onSubmit={handleSavePassword} className="lg:col-span-7 surface-card rounded-2xl p-6 sm:p-7 space-y-5">
            <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
              <Lock className="w-5 h-5 text-[#6D28D9]" />
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {t("Modifier mon mot de passe")}
                </h2>
                <p className="text-xs text-slate-500">
                  {t("Hachage salé SHA-256 côté client et PBKDF2 côté serveur Django.")}
                </p>
              </div>
            </div>

            {pwdError && (
              <div role="alert" className="rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 p-3 text-xs font-medium text-rose-700 dark:text-rose-300">
                {pwdError}
              </div>
            )}

            <label className="space-y-1.5 block">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Mot de passe actuel (ou initial)")} *</span>
              <div className="relative">
                <input
                  id="pwd-current"
                  name="currentPassword"
                  type={showPwd ? "text" : "password"}
                  required
                  value={pwdForm.current}
                  onChange={(e) => setPwdForm({ ...pwdForm, current: e.target.value })}
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  aria-label={showPwd ? t("Masquer le mot de passe") : t("Afficher le mot de passe")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>

            <label className="space-y-1.5 block">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Nouveau mot de passe")} *</span>
              <input
                id="pwd-next"
                name="newPassword"
                type={showPwd ? "text" : "password"}
                required
                value={pwdForm.next}
                onChange={(e) => setPwdForm({ ...pwdForm, next: e.target.value })}
                className={inputClass}
              />
              {pwdForm.next && (
                <div className="pt-2 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">{t("Robustesse :")}</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{strength.label}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((lvl) => (
                      <span
                        key={lvl}
                        className={`h-1.5 rounded-full transition-colors ${
                          strength.score >= lvl
                            ? strength.score <= 1
                              ? "bg-rose-500"
                              : strength.score === 2
                              ? "bg-amber-500"
                              : "bg-emerald-500"
                            : "bg-slate-200 dark:bg-slate-800"
                        }`}
                      />
                    ))}
                  </div>
                  <ul className="grid grid-cols-2 gap-1 text-[11px] text-slate-500">
                    <li className={strength.checks.minLen ? "text-emerald-600 font-semibold" : ""}>
                      • {t("8 caractères minimum")}
                    </li>
                    <li className={strength.checks.upper ? "text-emerald-600 font-semibold" : ""}>
                      • {t("1 lettre majuscule")}
                    </li>
                    <li className={strength.checks.lower ? "text-emerald-600 font-semibold" : ""}>
                      • {t("1 lettre minuscule")}
                    </li>
                    <li className={strength.checks.digit ? "text-emerald-600 font-semibold" : ""}>
                      • {t("1 chiffre")}
                    </li>
                  </ul>
                </div>
              )}
            </label>

            <label className="space-y-1.5 block">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Confirmer le nouveau mot de passe")} *</span>
              <input
                id="pwd-confirm"
                name="confirmPassword"
                type={showPwd ? "text" : "password"}
                required
                value={pwdForm.confirm}
                onChange={(e) => setPwdForm({ ...pwdForm, confirm: e.target.value })}
                className={inputClass}
              />
            </label>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingPwd || !strength.valid}
                className="inline-flex items-center gap-2 rounded-xl bg-[#6D28D9] disabled:opacity-40 hover:bg-violet-700 text-white px-5 py-2.5 text-xs font-bold transition cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                {t("Mettre à jour le mot de passe")}
              </button>
            </div>
          </form>

          {/* Personal Activity Log */}
          <div className="lg:col-span-5 surface-card rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              {t("Mon activité récente de sécurité")}
            </h3>
            {mySecurityLogs.length === 0 ? (
              <p className="text-xs text-slate-500">{t("Aucune activité enregistrée pour le moment.")}</p>
            ) : (
              <div className="space-y-2.5">
                {mySecurityLogs.map((l) => (
                  <div key={l.id} className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3 text-xs space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <code className="font-mono-code text-[11px] font-bold text-[#172554] dark:text-cyan-300">
                        {l.action}
                      </code>
                      <span className="text-[10px] font-mono-code text-slate-400">
                        {formatDateFr(l.timestamp, true)}
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">{t(l.summary)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
