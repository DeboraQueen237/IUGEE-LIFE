"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Compass,
  FileSearch,
  Handshake,
  LayoutDashboard,
  LogIn,
  Menu,
  Moon,
  Newspaper,
  QrCode,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
  Wallet,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { useKeyceLife } from "@/context/KeyceLifeContext";
import { KeyceLogoMark } from "@/components/BrandSvgs";
import { PwaInstallBanner } from "@/components/PwaInstallBanner";
import { canManageFinance, isGovernance } from "@/lib/rules";
import { useI18n } from "@/i18n/I18nContext";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  group: "core" | "campus" | "governance";
  badge?: number;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { t, lang } = useI18n();
  const {
    currentUser,
    users,
    switchUser,
    clubs,
    expenses,
    articles,
    notifications,
    markAllNotificationsRead,
    darkMode,
    toggleDarkMode,
    isOnline,
    simulatedOffline,
    setSimulatedOffline,
    toasts,
    dismissToast,
  } = useKeyceLife();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
        setRoleMenuOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const pendingClubsCount = clubs.filter(
    (c) => c.status === "submitted" || c.status === "coordinator_reviewed"
  ).length;
  const pendingExpensesCount = expenses.filter(
    (e) => e.status === "submitted" || e.status === "coordinator_recommended"
  ).length;
  const pendingPressCount = articles.filter(
    (a) => a.moderationStatus === "pending_moderation"
  ).length;
  const unreadNotifs = notifications.filter((n) => !n.read).length;

  const navItems: NavItem[] = useMemo(() => {
    const base: NavItem[] = [
      { href: "/", label: t("Tableau de bord"), shortLabel: t("Accueil"), icon: LayoutDashboard, group: "core" },
      { href: "/clubs", label: t("Clubs & Adhésions"), shortLabel: t("Clubs"), icon: Users, group: "core", badge: isGovernance(currentUser.role) ? pendingClubsCount : undefined },
      { href: "/discovery", label: t("Club Discovery"), shortLabel: t("Découvrir"), icon: Compass, group: "core" },
      { href: "/events", label: t("Événements & QR"), shortLabel: t("Agenda"), icon: Calendar, group: "core" },
      { href: "/press", label: t("KEYCE PRESS & Whispers"), shortLabel: t("Presse"), icon: Newspaper, group: "campus", badge: isGovernance(currentUser.role) ? pendingPressCount : undefined },
      { href: "/expo", label: t("KEYCE CLUB EXPO"), shortLabel: t("Expo"), icon: Building2, group: "campus" },
      { href: "/talent-lab", label: t("Talent Lab & Impact"), shortLabel: t("Talents"), icon: Sparkles, group: "campus" },
      { href: "/opportunities", label: t("Opportunity Board"), shortLabel: t("Offres"), icon: Briefcase, group: "campus" },
      { href: "/passport", label: t("Talent Passport & QR"), shortLabel: t("Pass"), icon: QrCode, group: "campus" },
      { href: "/partners", label: t("Partenaires & Sponsors"), shortLabel: t("Sponsors"), icon: Handshake, group: "governance" },
    ];

    if (canManageFinance(currentUser.role)) {
      base.splice(4, 0, {
        href: "/finance",
        label: t("Finances & Budgets"),
        shortLabel: t("Finances"),
        icon: Wallet,
        group: "governance",
        badge: pendingExpensesCount,
      });
    }

    if (isGovernance(currentUser.role)) {
      base.push({
        href: "/admin",
        label: t("Audit & Administration"),
        shortLabel: t("Audit"),
        icon: ShieldCheck,
        group: "governance",
      });
    }

    return base;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser.role, pendingClubsCount, pendingExpensesCount, pendingPressCount, lang]);

  const mobileTabs = useMemo(() => {
    return [
      navItems[0],
      navItems[1],
      navItems.find((i) => i.href === "/events")!,
      navItems.find((i) => i.href === "/passport")!,
      canManageFinance(currentUser.role)
        ? navItems.find((i) => i.href === "/finance")!
        : navItems.find((i) => i.href === "/press")!,
    ].filter(Boolean);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navItems, currentUser.role, lang]);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/" || pathname === "";
    return pathname?.startsWith(href);
  };

  const cmdMatches = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    const pages = navItems
      .filter((i) => !q || i.label.toLowerCase().includes(q))
      .map((i) => ({ kind: t("Module"), title: i.label, subtitle: i.href, href: i.href }));
    const clubHits = clubs
      .filter((c) => q && (c.name.toLowerCase().includes(q) || c.mission.toLowerCase().includes(q)))
      .slice(0, 5)
      .map((c) => ({ kind: t("Club"), title: c.name, subtitle: t(c.tagline), href: `/clubs?focus=${c.slug}` }));
    return [...pages, ...clubHits].slice(0, 10);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cmdQuery, navItems, clubs, lang]);

  return (
    <div className="min-h-screen flex bg-[var(--surface-canvas)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 bg-[#172554] text-slate-100 border-r border-indigo-950/60 z-30">
        <div className="flex items-center gap-3 px-6 py-5 border-b border-white/10">
          <KeyceLogoMark className="w-10 h-10 shrink-0" />
          <div className="min-w-0">
            <div className="font-display font-extrabold text-lg tracking-tight text-white leading-tight">
              KEYCE LIFE
            </div>
            <div className="text-[11px] font-medium text-cyan-300/90 uppercase tracking-[0.14em] truncate">
              {t("Campus Life PWA")}
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3.5 py-4 space-y-6" aria-label={t("Navigation principale")}>
          {(["core", "campus", "governance"] as const).map((group) => {
            const items = navItems.filter((i) => i.group === group);
            if (items.length === 0) return null;
            const titles = {
              core: t("Vie Associative"),
              campus: t("Média, Talents & Expo"),
              governance: t("Pilotage & Partenaires"),
            };
            return (
              <div key={group} className="space-y-1">
                <p className="px-3 text-[11px] font-bold uppercase tracking-[0.15em] text-indigo-300/75 mb-2">
                  {titles[group]}
                </p>
                {items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                        active
                          ? "bg-gradient-to-r from-[#6D28D9] to-[#0891B2] text-white shadow-md shadow-indigo-950/40"
                          : "text-slate-200/85 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <span className="flex items-center gap-3 truncate">
                        <Icon className={`w-4 h-4 shrink-0 ${active ? "text-white" : "text-cyan-300/80 group-hover:text-white"}`} />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.badge !== undefined && item.badge > 0 && (
                        <span className="ml-2 rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-bold text-slate-950 font-mono-code">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2.5 bg-[#0f1a3d]/70">
          <div className="flex items-center justify-between text-xs">
            <span className="text-indigo-200/80 flex items-center gap-1.5">
              {isOnline ? (
                <Wifi className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 text-amber-400" />
              )}
              {isOnline ? t("Connecté (Sync active)") : t("Consultation hors ligne")}
            </span>
            <button
              type="button"
              onClick={() => setSimulatedOffline(!simulatedOffline)}
              className="text-[11px] font-semibold text-cyan-300 hover:text-white underline underline-offset-2 cursor-pointer"
              title={t("Simuler une coupure réseau pour tester la sécurité PWA")}
            >
              {simulatedOffline ? t("Rétablir") : t("Tester offline")}
            </button>
          </div>
          <Link
            href="/auth"
            className="flex items-center justify-center gap-2 w-full rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 py-2 text-xs font-semibold text-white transition-colors"
          >
            <LogIn className="w-3.5 h-3.5" />
            {t("Portail Connexion / Comptes")}
          </Link>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col lg:pl-72 min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-20 h-16 bg-white/90 dark:bg-[#0d1426]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-xl p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label={t("Ouvrir le menu")}
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link href="/" className="lg:hidden flex items-center gap-2 shrink-0">
              <KeyceLogoMark className="w-8 h-8 shrink-0" />
              <span className="hidden sm:inline font-display font-extrabold text-base text-[#172554] dark:text-white whitespace-nowrap">
                KEYCE LIFE
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="hidden sm:flex items-center gap-2.5 w-64 md:w-80 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3.5 py-2 text-xs text-slate-500 dark:text-slate-400 hover:border-[#0891B2] transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4 text-slate-400" />
              <span className="flex-1 text-left truncate">{t("Rechercher un club, un module...")}</span>
              <kbd className="rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 text-[10px] font-mono-code text-slate-500">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Offline Pill */}
            {!isOnline && (
              <span className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-amber-100 dark:bg-amber-500/20 border border-amber-300 dark:border-amber-500/40 px-3 py-1 text-xs font-semibold text-amber-800 dark:text-amber-200">
                <WifiOff className="w-3.5 h-3.5" />
                {t("Hors ligne — Finances verrouillées")}
              </span>
            )}

            <LanguageSwitcher />

            {/* Theme toggle */}
            <button
              type="button"
              onClick={toggleDarkMode}
              className="rounded-xl p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label={t("Basculer thème clair ou sombre")}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setRoleMenuOpen(false);
                }}
                className="relative rounded-xl p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label={t("Notifications")}
              >
                <Bell className="w-4 h-4" />
                {unreadNotifs > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#6D28D9] text-[10px] font-bold text-white">
                    {unreadNotifs}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl surface-card p-4 shadow-xl z-40">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{t("Notifications")}</span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-xs font-semibold text-[#0891B2] hover:underline cursor-pointer"
                    >
                      {t("Tout marquer lu")}
                    </button>
                  </div>
                  <div className="mt-2 max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {notifications.map((n) => (
                      <Link
                        key={n.id}
                        href={n.targetRoute}
                        onClick={() => setNotifOpen(false)}
                        className="block py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 px-2 rounded-lg transition-colors"
                      >
                        <div className="flex items-start gap-2">
                          {!n.read && <span className="mt-1.5 h-2 w-2 rounded-full bg-[#6D28D9] shrink-0" />}
                          <div>
                            <p className="text-xs font-semibold text-slate-900 dark:text-white">{t(n.title)}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t(n.message)}</p>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 7-Role Persona Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setRoleMenuOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 hover:border-[#6D28D9] transition-colors cursor-pointer"
              >
                <span
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold text-white shrink-0"
                  style={{ backgroundColor: currentUser.accentColor }}
                >
                  {currentUser.avatarInitials}
                </span>
                <span className="hidden sm:block text-left leading-tight">
                  <span className="block text-xs font-bold text-slate-900 dark:text-white">
                    {currentUser.firstName} {currentUser.lastName}
                  </span>
                  <span className="block text-[11px] font-medium text-[#6D28D9] dark:text-violet-400">
                    {t(currentUser.roleLabel)}
                  </span>
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {roleMenuOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl surface-card p-3 shadow-2xl z-40">
                  <div className="px-2 pb-2 mb-2 border-b border-slate-200 dark:border-slate-800">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {t("Changer de rôle (7 profils RBAC)")}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {t("Testez instantanément les permissions de chaque acteur KEYCE.")}
                    </p>
                  </div>
                  <div className="space-y-1 max-h-80 overflow-y-auto">
                    {users.map((u) => {
                      const selected = u.id === currentUser.id;
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => {
                            switchUser(u.id);
                            setRoleMenuOpen(false);
                          }}
                          className={`w-full flex items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer ${
                            selected
                              ? "bg-[#172554] text-white"
                              : "hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200"
                          }`}
                        >
                          <span
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold text-white shrink-0"
                            style={{ backgroundColor: u.accentColor }}
                          >
                            {u.avatarInitials}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold truncate">
                              {u.firstName} {u.lastName}
                            </div>
                            <div className={`text-[11px] truncate ${selected ? "text-cyan-300" : "text-slate-500 dark:text-slate-400"}`}>
                              {t(u.roleLabel)}
                            </div>
                          </div>
                          {selected && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 max-w-[1440px] w-full mx-auto">
          <PwaInstallBanner />
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#0d1426]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-2 py-1.5 flex items-center justify-around"
        aria-label={t("Navigation mobile")}
      >
        {mobileTabs.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                active
                  ? "text-[#6D28D9] dark:text-cyan-400"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.shortLabel}</span>
            </Link>
          );
        })}
      </nav>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-[#172554] text-white h-full flex flex-col p-4 z-10 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <KeyceLogoMark className="w-9 h-9" />
                <span className="font-display font-extrabold text-lg">KEYCE LIFE</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 hover:bg-white/10 cursor-pointer"
                aria-label={t("Fermer le menu")}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 space-y-1 flex-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium ${
                      active ? "bg-[#6D28D9] text-white" : "text-slate-200 hover:bg-white/10"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4 text-cyan-300" />
                      {item.label}
                    </span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="rounded-full bg-amber-500 px-2 py-0.5 text-xs font-bold text-slate-950">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
            <div className="pt-4 border-t border-white/10 space-y-2">
              <div className="flex justify-center">
                <LanguageSwitcher tone="dark" />
              </div>
              <button
                type="button"
                onClick={() => setSimulatedOffline(!simulatedOffline)}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-white/10 py-2 text-xs font-semibold cursor-pointer"
              >
                {isOnline ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
                {isOnline ? t("Tester le mode hors ligne") : t("Revenir en ligne")}
              </button>
              <Link
                href="/auth"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-white/20 py-2 text-xs font-semibold"
              >
                <LogIn className="w-3.5 h-3.5" />
                {t("Connexion / Inscription")}
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Command Palette Ctrl+K */}
      {cmdOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setCmdOpen(false)} />
          <div className="relative w-full max-w-lg rounded-2xl surface-card shadow-2xl overflow-hidden z-10">
            <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
              <FileSearch className="w-4 h-4 text-[#0891B2]" />
              <input
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder={t("Aller vers un module ou rechercher un club...")}
                className="w-full bg-transparent text-sm text-slate-900 dark:text-white outline-none placeholder:text-slate-400"
              />
              <button
                type="button"
                onClick={() => setCmdOpen(false)}
                className="text-xs text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ESC
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto p-2 space-y-1">
              {cmdMatches.map((m, idx) => (
                <button
                  key={`${m.href}-${idx}`}
                  type="button"
                  onClick={() => {
                    router.push(m.href);
                    setCmdOpen(false);
                    setCmdQuery("");
                  }}
                  className="w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">{m.title}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-sm">{m.subtitle}</div>
                  </div>
                  <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-500">
                    {m.kind}
                  </span>
                </button>
              ))}
              {cmdMatches.length === 0 && (
                <div className="py-8 text-center text-xs text-slate-500">
                  {t("Aucun résultat pour « {q} ».", { q: cmdQuery })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Toasts */}
      <div className="fixed bottom-20 lg:bottom-5 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        {toasts.map((toast) => {
          const borderTone =
            toast.tone === "success"
              ? "border-l-emerald-500"
              : toast.tone === "error"
              ? "border-l-rose-500"
              : toast.tone === "warning"
              ? "border-l-amber-500"
              : "border-l-[#0891B2]";
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto surface-card rounded-xl border-l-4 ${borderTone} p-3.5 shadow-xl flex items-start justify-between gap-3`}
              role="status"
            >
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-slate-900 dark:text-white">{toast.title}</p>
                {toast.detail && <p className="text-xs text-slate-600 dark:text-slate-400">{toast.detail}</p>}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label={t("Fermer la notification")}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
