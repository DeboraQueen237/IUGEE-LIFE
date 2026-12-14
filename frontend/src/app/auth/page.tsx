"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Moon,
  QrCode,
  ShieldCheck,
  Sun,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { useKeyceLife } from "@/context/KeyceLifeContext";
import { useI18n } from "@/i18n/I18nContext";
import { CampusHeroBackdrop, KeyceLogoMark } from "@/components/BrandSvgs";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { StatusBadge, roleBadgeTone } from "@/components/UiPrimitives";

export default function AuthPage() {
  const router = useRouter();
  const { t } = useI18n();
  const {
    users,
    currentUser,
    loginByEmail,
    registerStudentAccount,
    switchUser,
    darkMode,
    toggleDarkMode,
    pushToast,
  } = useKeyceLife();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("coordinatrice@keyce.cm");
  const [password, setPassword] = useState("KeyceLife2026!");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [regForm, setRegForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    programme: "Licence Informatique & IA",
    niveau: "L1",
  });
  const [error, setError] = useState("");

  const inputClass =
    "w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-10 pr-3.5 py-3 text-sm outline-none transition focus:border-[#6D28D9] focus:ring-4 focus:ring-[#6D28D9]/15";
  const plainInputClass =
    "w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#6D28D9] focus:ring-4 focus:ring-[#6D28D9]/15";

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const res = loginByEmail(email);
    if (res.ok) router.push("/");
    else setError(t("Compte introuvable. Utilisez un email KEYCE ou un profil de démonstration."));
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const res = registerStudentAccount(regForm);
    if (res.ok) router.push("/");
    else setError(t("Un compte existe déjà avec cette adresse email."));
  };

  const highlights = [
    {
      icon: <Users className="w-5 h-5" />,
      title: t("19 clubs, 4 dimensions"),
      text: t("Catalogue, adhésions et Club Health Score transparent."),
    },
    {
      icon: <QrCode className="w-5 h-5" />,
      title: t("Présences par QR sans donnée personnelle"),
      text: t("Jetons opaques à durée limitée, anti-doublon et audités."),
    },
    {
      icon: <Wallet className="w-5 h-5" />,
      title: t("Finances traçables"),
      text: t("Ségrégation des tâches et écritures correctives, jamais de suppression."),
    },
  ];

  return (
    <div className="min-h-screen grid lg:grid-cols-[1.05fr_1fr] bg-[var(--surface-canvas)]">
      {/* Brand panel */}
      <aside className="relative hidden lg:flex flex-col justify-between overflow-hidden keyce-gradient-header text-white p-12 xl:p-16">
        <CampusHeroBackdrop />
        <div className="relative z-10 flex items-center gap-3">
          <KeyceLogoMark className="w-12 h-12" />
          <div>
            <div className="font-display font-extrabold text-2xl tracking-tight leading-none">KEYCE LIFE</div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-cyan-200 mt-1">
              KEYCE Campus Life
            </div>
          </div>
        </div>

        <div className="relative z-10 space-y-8 max-w-lg">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-3.5 py-1.5 text-xs font-semibold text-cyan-100">
              <ShieldCheck className="w-3.5 h-3.5" />
              {t("Plateforme officielle de la vie associative")}
            </span>
            <h1 className="font-display text-4xl xl:text-5xl font-extrabold leading-[1.1] tracking-tight">
              {t("Apprendre. Créer. Oser. Partager.")}
            </h1>
            <p className="text-base text-indigo-100/90 leading-relaxed">
              {t("Pilotez clubs, événements, budgets et talents de KEYCE Informatique & IA, avec transparence et traçabilité.")}
            </p>
          </div>

          <ul className="space-y-4">
            {highlights.map((h) => (
              <li key={h.title} className="flex items-start gap-3.5">
                <span className="mt-0.5 rounded-xl bg-white/12 border border-white/15 p-2.5 text-cyan-200 shrink-0">
                  {h.icon}
                </span>
                <div>
                  <p className="text-sm font-bold">{h.title}</p>
                  <p className="text-sm text-indigo-100/80 leading-relaxed">{h.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 text-xs text-indigo-200/80">
          {t("Données personnelles minimisées. Actions sensibles journalisées dans l'audit.")}
        </p>
      </aside>

      {/* Form panel */}
      <main className="relative flex flex-col px-5 sm:px-10 py-6 overflow-y-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 lg:invisible">
            <KeyceLogoMark className="w-9 h-9" />
            <span className="font-display font-extrabold text-lg text-[#172554] dark:text-white">KEYCE LIFE</span>
          </div>
          <div className="flex items-center gap-2">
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

        <div className="flex-1 flex items-center justify-center py-8">
          <div className="w-full max-w-md space-y-6">
            <div className="space-y-1.5">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                {mode === "login" ? t("Bon retour parmi nous") : t("Rejoignez KEYCE LIFE")}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {mode === "login"
                  ? t("Connectez-vous pour accéder à votre espace.")
                  : t("Créez votre compte étudiant en quelques secondes.")}
              </p>
            </div>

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
                      ? "bg-white dark:bg-slate-800 shadow-sm text-[#172554] dark:text-white"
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
                    {t("Adresse email institutionnelle")}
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
                      className={inputClass}
                    />
                  </span>
                </label>

                <label className="block space-y-1.5">
                  <span className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Mot de passe")}</span>
                    <button
                      type="button"
                      onClick={() =>
                        pushToast({
                          tone: "info",
                          title: t("Réinitialisation du mot de passe"),
                          detail: t("Un lien sécurisé est envoyé par email en production."),
                        })
                      }
                      className="text-xs font-semibold text-[#6D28D9] dark:text-violet-400 hover:underline cursor-pointer"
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
                    className="accent-[#6D28D9]"
                  />
                  {t("Rester connecté sur cet appareil")}
                </label>

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#172554] via-[#4C1D95] to-[#6D28D9] hover:brightness-110 text-white py-3 text-sm font-bold shadow-lg shadow-indigo-900/20 transition cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" />
                  {t("Se connecter")}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Prénom")} *</span>
                    <input id="reg-first" name="firstName" required value={regForm.firstName} onChange={(e) => setRegForm({ ...regForm, firstName: e.target.value })} className={plainInputClass} />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Nom")} *</span>
                    <input id="reg-last" name="lastName" required value={regForm.lastName} onChange={(e) => setRegForm({ ...regForm, lastName: e.target.value })} className={plainInputClass} />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Email KEYCE")} *</span>
                  <input id="reg-email" name="email" type="email" required value={regForm.email} onChange={(e) => setRegForm({ ...regForm, email: e.target.value })} placeholder="prenom.nom@keyce.cm" className={plainInputClass} />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Filière")}</span>
                    <input id="reg-programme" name="programme" value={regForm.programme} onChange={(e) => setRegForm({ ...regForm, programme: e.target.value })} className={plainInputClass} />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{t("Niveau")}</span>
                    <select id="reg-level" name="niveau" value={regForm.niveau} onChange={(e) => setRegForm({ ...regForm, niveau: e.target.value })} className={plainInputClass}>
                      {["L1", "L2", "L3", "M1", "M2"].map((l) => (
                        <option key={l} value={l}>{l}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {t("Les nouveaux comptes reçoivent le rôle Étudiant. Les autres rôles sont attribués par un administrateur.")}
                </p>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0e7490] to-[#0891B2] hover:brightness-110 text-white py-3 text-sm font-bold shadow-lg shadow-cyan-900/20 transition cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  {t("Créer mon compte étudiant")}
                </button>
              </form>
            )}

            {/* Demo access */}
            <div className="pt-2">
              <div className="flex items-center gap-3 mb-3">
                <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {t("Accès rapide de démonstration")}
                </span>
                <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {users.map((u) => {
                  const active = u.id === currentUser.id;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        switchUser(u.id);
                        router.push("/");
                      }}
                      className={`group flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition cursor-pointer ${
                        active
                          ? "border-[#6D28D9] bg-violet-50/70 dark:bg-violet-500/15"
                          : "border-slate-200 dark:border-slate-800 hover:border-[#0891B2]"
                      }`}
                    >
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[11px] font-bold text-white shrink-0"
                        style={{ backgroundColor: u.accentColor }}
                      >
                        {u.avatarInitials}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-bold text-slate-900 dark:text-white truncate">
                          {u.firstName} {u.lastName}
                        </span>
                        <span className="block text-[11px] text-slate-500 truncate">{t(u.roleLabel)}</span>
                      </span>
                      {active ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-[#0891B2] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <StatusBadge tone={roleBadgeTone(currentUser.role)}>{t(currentUser.roleLabel)}</StatusBadge>
                <span className="text-[11px] text-slate-500">
                  {t("Mode démonstration : aucune donnée réelle n'est transmise.")}
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
