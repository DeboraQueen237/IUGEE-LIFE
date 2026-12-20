"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Moon,
  QrCode,
  ShieldCheck,
  Sparkles,
  Sun,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { useIugeeLife } from "@/context/KeyceLifeContext";
import { useI18n } from "@/i18n/I18nContext";
import { CampusHeroBackdrop, IugeeLogoMark } from "@/components/BrandSvgs";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { evaluatePasswordStrength } from "@/lib/security";
import type { School } from "@/types";

export default function AuthPage() {
  const router = useRouter();
  const { t } = useI18n();
  const {
    isAuthenticated,
    authLoading,
    dbStatus,
    loginWithCredentials,
    registerStudentAccount,
    darkMode,
    toggleDarkMode,
    pushToast,
  } = useIugeeLife();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [publicSchools, setPublicSchools] = useState<School[]>([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [regForm, setRegForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    schoolId: "",
    schoolName: "",
    programme: "",
    niveau: "L1",
  });
  const [error, setError] = useState("");

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      router.replace("/");
    }
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    fetch("/api/schools")
      .then((r) => (r.ok ? r.json() : { schools: [] }))
      .then((d) => setPublicSchools(d.schools ?? []))
      .catch(() => undefined);
  }, []);

  const regStrength = useMemo(() => evaluatePasswordStrength(regForm.password), [regForm.password]);

  const inputClass =
    "w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-10 pr-3.5 py-3 text-sm outline-none transition focus:border-[#0D9488] focus:ring-4 focus:ring-[#0D9488]/15";
  const plainInputClass =
    "w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#0D9488] focus:ring-4 focus:ring-[#0D9488]/15";

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    const res = await loginWithCredentials(email, password, remember);
    setSubmitting(false);
    if (res.ok) {
      router.replace(res.mustChangePassword ? "/profile" : "/");
    } else {
      setError(res.message);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    const selectedSchool = publicSchools.find((s) => s.id === regForm.schoolId);
    const res = await registerStudentAccount({
      ...regForm,
      schoolName: selectedSchool?.name || regForm.schoolName,
    });
    setSubmitting(false);
    if (res.ok) router.replace("/");
    else setError(res.message);
  };

  const highlights = [
    {
      icon: <Users className="w-5 h-5" />,
      title: t("Vie associative inter-écoles"),
      text: t("Loisirs, créativité, académique et impact réunis pour toutes les écoles IUGEE de Yaoundé."),
    },
    {
      icon: <QrCode className="w-5 h-5" />,
      title: t("Présences QR fiables & équitables"),
      text: t("Jetons opaques limités dans le temps, justificatifs confidentiels et zéro sanction automatique."),
    },
    {
      icon: <Sparkles className="w-5 h-5" />,
      title: t("Talents, Presse & Transparence"),
      text: t("IUGEE PRESS / WHISPERS pré-modéré, Talent Passport et finances auditées."),
    },
    {
      icon: <Wallet className="w-5 h-5" />,
      title: t("Ségrégation & contrôle des fonds"),
      text: t("Enveloppes par club, devis, justificatifs, inventaire équipements et écritures correctives."),
    },
  ];

  return (
    <div className="min-h-screen grid lg:grid-cols-[1.08fr_1fr] bg-[var(--surface-canvas)] overflow-x-hidden">
      {/* Public Brand Panel */}
      <aside className="relative hidden lg:flex flex-col justify-between overflow-hidden iugee-gradient-header text-white p-12 xl:p-16">
        <CampusHeroBackdrop />
        <div className="relative z-10 flex items-center gap-3.5">
          <IugeeLogoMark className="w-12 h-12" />
          <div>
            <div className="font-display font-extrabold text-2xl tracking-tight leading-none">
              IUGEE LIFE
            </div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-teal-200 mt-1">
              {t("Vie associative inter-écoles • Yaoundé")}
            </div>
          </div>
        </div>

        <div className="relative z-10 space-y-8 max-w-lg">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-3.5 py-1.5 text-xs font-semibold text-teal-100">
              <ShieldCheck className="w-3.5 h-3.5" />
              {t("Clubs • Talents • Rencontres • Projets")}
            </span>
            <h1 className="font-display text-4xl xl:text-5xl font-extrabold leading-[1.1] tracking-tight">
              {t("Une vie de campus vivante, inclusive et organisée.")}
            </h1>
            <p className="text-base text-slate-200/90 leading-relaxed">
              {t("Plaisir, créativité, innovation et engagement citoyen pour l'ensemble des écoles du groupe IUGEE — dont KEYCE Informatique & IA.")}
            </p>
          </div>

          <ul className="space-y-4">
            {highlights.map((h) => (
              <li key={h.title} className="flex items-start gap-3.5">
                <span className="mt-0.5 rounded-xl bg-white/10 border border-white/15 p-2.5 text-teal-200 shrink-0">
                  {h.icon}
                </span>
                <div>
                  <p className="text-sm font-bold">{h.title}</p>
                  <p className="text-sm text-slate-200/80 leading-relaxed">{h.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 text-xs text-slate-300/80">
          {t("Accès sécurisé, protection anti force brute et journalisation complète des opérations.")}
        </p>
      </aside>

      {/* Public Auth Form Panel — ZERO internal or admin disclosures */}
      <main className="relative flex flex-col px-4 sm:px-10 py-6 pt-[max(1.5rem,env(safe-area-inset-top))] overflow-y-auto">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 lg:invisible min-w-0">
            <IugeeLogoMark className="w-9 h-9 shrink-0" />
            <span className="font-display font-extrabold text-lg text-[#0F2744] dark:text-white truncate">
              IUGEE LIFE
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <LanguageSwitcher />
            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label={t("Basculer thème clair ou sombre")}
              className="rounded-xl p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center py-8 sm:py-10">
          <div className="w-full max-w-md space-y-6">
            <div className="space-y-1.5">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                {mode === "login" ? t("Connexion à IUGEE LIFE") : t("Inscription étudiant IUGEE")}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {mode === "login"
                  ? t("Connectez-vous avec votre adresse email ou les identifiants reçus.")
                  : t("Rejoignez la plateforme inter-écoles en quelques secondes.")}
              </p>
            </div>

            {dbStatus === "not_configured" && (
              <div
                role="alert"
                className="rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/40 p-3.5 text-xs text-amber-800 dark:text-amber-200 leading-relaxed"
              >
                {t("La base de données PostgreSQL est en cours d'initialisation. Veuillez réessayer dans un instant.")}
              </div>
            )}

            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900" role="tablist">
              {(["login", "register"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => {
                    setMode(m);
                    setError("");
                  }}
                  className={`rounded-lg py-2 text-xs font-bold transition cursor-pointer ${
                    mode === m
                      ? "bg-white dark:bg-slate-800 shadow-xs text-[#0F2744] dark:text-white"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {m === "login" ? t("Connexion") : t("Créer un compte")}
                </button>
              ))}
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/40 p-3 text-xs font-medium text-rose-700 dark:text-rose-300"
              >
                {error}
              </div>
            )}

            {mode === "login" ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {t("Adresse email")}
                  </span>
                  <span className="relative block">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-email"
                      name="email"
                      type="email"
                      required
                      autoComplete="username"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="prenom.nom@ecole.cm"
                      className={inputClass}
                    />
                  </span>
                </label>

                <label className="block space-y-1.5">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Mot de passe")}</span>
                    <button
                      type="button"
                      onClick={() =>
                        pushToast({
                          tone: "info",
                          title: t("Réinitialisation du mot de passe"),
                          detail: t("Contactez la coordination IUGEE pour recevoir un nouveau mot de passe temporaire par email."),
                        })
                      }
                      className="text-xs font-semibold text-[#0D9488] dark:text-teal-400 hover:underline cursor-pointer"
                    >
                      {t("Mot de passe oublié ?")}
                    </button>
                  </span>
                  <span className="relative block">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className={`${inputClass} pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? t("Masquer le mot de passe") : t("Afficher le mot de passe")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </span>
                </label>

                <label className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    id="login-remember"
                    name="remember"
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="accent-[#0D9488]"
                  />
                  {t("Rester connecté sur cet appareil")}
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F2744] hover:bg-[#0D9488] disabled:opacity-60 text-white py-3 text-sm font-bold shadow-md transition cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" />
                  {submitting ? t("Vérification...") : t("Se connecter")}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Prénom")} *</span>
                    <input
                      required
                      value={regForm.firstName}
                      onChange={(e) => setRegForm({ ...regForm, firstName: e.target.value })}
                      className={plainInputClass}
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Nom")} *</span>
                    <input
                      required
                      value={regForm.lastName}
                      onChange={(e) => setRegForm({ ...regForm, lastName: e.target.value })}
                      className={plainInputClass}
                    />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Email")} *</span>
                  <input
                    type="email"
                    required
                    value={regForm.email}
                    onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                    placeholder="prenom.nom@ecole.cm"
                    className={plainInputClass}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("École IUGEE")}</span>
                  {publicSchools.length > 0 ? (
                    <select
                      value={regForm.schoolId}
                      onChange={(e) => setRegForm({ ...regForm, schoolId: e.target.value })}
                      className={plainInputClass}
                    >
                      <option value="">{t("Sélectionnez votre école...")}</option>
                      {publicSchools.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      value={regForm.schoolName}
                      onChange={(e) => setRegForm({ ...regForm, schoolName: e.target.value })}
                      placeholder={t("Ex : KEYCE Informatique & IA")}
                      className={plainInputClass}
                    />
                  )}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Filière")}</span>
                    <input
                      value={regForm.programme}
                      onChange={(e) => setRegForm({ ...regForm, programme: e.target.value })}
                      placeholder={t("Ex : Informatique, Design, Gestion...")}
                      className={plainInputClass}
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Niveau")}</span>
                    <select
                      value={regForm.niveau}
                      onChange={(e) => setRegForm({ ...regForm, niveau: e.target.value })}
                      className={plainInputClass}
                    >
                      {["L1", "L2", "L3", "M1", "M2", "BTS", "Licence Pro"].map((l) => (
                        <option key={l} value={l}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Mot de passe")} *</span>
                  <input
                    type="password"
                    required
                    value={regForm.password}
                    onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                    placeholder={t("8+ caractères, majuscule, minuscule, chiffre")}
                    className={plainInputClass}
                  />
                  {regForm.password && (
                    <span className={`text-[11px] font-semibold ${regStrength.valid ? "text-emerald-600" : "text-amber-600"}`}>
                      {t("Robustesse :")} {regStrength.label}
                    </span>
                  )}
                </label>
                <button
                  type="submit"
                  disabled={submitting || !regStrength.valid}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D9488] disabled:opacity-40 hover:bg-teal-700 text-white py-3 text-sm font-bold shadow-md transition cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  {submitting ? t("Création...") : t("Créer mon compte étudiant")}
                </button>
              </form>
            )}

            <p className="text-center text-[11px] text-slate-400 pt-2">
              {t("IUGEE LIFE — Plateforme inter-écoles sécurisée (Yaoundé).")}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
