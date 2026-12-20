"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Compass,
  Database,
  FileSearch,
  Handshake,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Newspaper,
  QrCode,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  UserCircle,
  Users,
  Wallet,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { useIugeeLife } from "@/context/KeyceLifeContext";
import { IugeeLogoMark } from "@/components/BrandSvgs";
import { PwaInstallBanner } from "@/components/PwaInstallBanner";
import { UserAvatar } from "@/components/UserAvatar";
import { canManageFinance, canModeratePress, isGovernance } from "@/lib/rules";
import { useI18n } from "@/i18n/I18nContext";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  group: "core" | "campus" | "account";
  badge?: number;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { t, lang } = useI18n();
  const {
    dataMode,
    setDataMode,
    canUseDevMode,
    currentUser,
    users,
    switchUser,
    logout,
    clubs,
    expenses,
    articles,
    justifications,
    notifications,
    markAllNotificationsRead,
    darkMode,
    toggleDarkMode,
    isOnline,
    simulatedOffline,
    setSimulatedOffline,
    toasts,
    dismissToast,
  } = useIugeeLife();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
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
        setAccountMenuOpen(false);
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
    (a) => a.moderationStatus === "pending_moderation" || a.moderationStatus === "escalated"
  ).length;
  const pendingJustifCount = justifications.filter(
    (j) => j.reviewStatus === "submitted" || j.reviewStatus === "under_appeal"
  ).length;
  const unreadNotifs = notifications.filter((n) => !n.read).length;

  const navItems: NavItem[] = useMemo(() => {
    const base: NavItem[] = [
      { href: "/", label: t("Tableau de bord"), shortLabel: t("Accueil"), icon: LayoutDashboard, group: "core" },
      {
        href: "/clubs",
        label: t("Clubs & Adhésions"),
        shortLabel: t("Clubs"),
        icon: Users,
        group: "core",
        badge: isGovernance(currentUser.role) ? pendingClubsCount : undefined,
      },
      {
        href: "/events",
        label: t("Calendrier & QR"),
        shortLabel: t("Agenda"),
        icon: Calendar,
        group: "core",
        badge: isGovernance(currentUser.role) ? pendingJustifCount : undefined,
      },
      { href: "/discovery", label: t("Découverte & Enquête"), shortLabel: t("Découvrir"), icon: Compass, group: "core" },
      {
        href: "/press",
        label: t("IUGEE PRESS & Whispers"),
        shortLabel: t("Presse"),
        icon: Newspaper,
        group: "core",
        badge: canModeratePress(currentUser.role) ? pendingPressCount : undefined,
      },
      { href: "/expo", label: t("IUGEE CLUB EXPO"), shortLabel: t("Expo"), icon: Building2, group: "campus" },
      { href: "/talent-lab", label: t("Talent Lab & Impact"), shortLabel: t("Talents"), icon: Sparkles, group: "campus" },
      { href: "/opportunities", label: t("Opportunity Board"), shortLabel: t("Offres"), icon: Briefcase, group: "campus" },
      { href: "/partners", label: t("Partenaires & Sponsors"), shortLabel: t("Sponsors"), icon: Handshake, group: "campus" },
      { href: "/passport", label: t("Talent Passport & Pass"), shortLabel: t("Pass"), icon: QrCode, group: "account" },
      { href: "/profile", label: t("Profil & Confidentialité"), shortLabel: t("Profil"), icon: UserCircle, group: "account" },
    ];

    if (canManageFinance(currentUser.role)) {
      base.splice(5, 0, {
        href: "/finance",
        label: t("Finances & Matériel"),
        shortLabel: t("Finances"),
        icon: Wallet,
        group: "campus",
        badge: pendingExpensesCount,
      });
    }

    if (isGovernance(currentUser.role) || currentUser.role === "treasurer") {
      base.push({
        href: "/reports",
        label: t("Rapports & Indicateurs"),
        shortLabel: t("Rapports"),
        icon: BarChart3,
        group: "campus",
      });
    }

    if (isGovernance(currentUser.role)) {
      base.push({
        href: "/admin",
        label: t("Administration & Écoles"),
        shortLabel: t("Admin"),
        icon: ShieldCheck,
        group: "account",
      });
    }

    return base;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    currentUser.role,
    pendingClubsCount,
    pendingExpensesCount,
    pendingPressCount,
    pendingJustifCount,
    lang,
  ]);

  const mobileTabs = useMemo(() => {
    return [
      navItems[0],
      navItems[1],
      navItems.find((i) => i.href === "/events")!,
      navItems.find((i) => i.href === "/profile")!,
      isGovernance(currentUser.role)
        ? navItems.find((i) => i.href === "/admin")!
        : navItems.find((i) => i.href === "/passport")!,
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

  const handleLogout = async () => {
    setAccountMenuOpen(false);
    await logout();
    router.replace("/auth");
  };

  return (
    <div className="min-h-screen flex bg-[var(--surface-canvas)] text-[var(--text-primary)]">
      {/* Desktop Sidebar — Deep Executive IUGEE Navy */}
      <aside className="hidden lg:flex lg:w-68 lg:flex-col lg:fixed lg:inset-y-0 bg-[#0F2744] text-slate-100 border-r border-slate-900/20 z-30">
        <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
          <Link href="/" className="flex items-center gap-3 min-w-0">
            <IugeeLogoMark className="w-9 h-9 shrink-0" />
            <div className="min-w-0">
              <div className="font-display font-extrabold text-base tracking-tight text-white leading-tight">
                IUGEE LIFE
              </div>
              <div className="text-[10px] font-semibold text-teal-300 uppercase tracking-[0.14em] truncate">
                {dataMode === "production" ? t("Inter-Écoles Yaoundé") : t("Mode Test Dev")}
              </div>
            </div>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label={t("Navigation principale")}>
          {(["core", "campus", "account"] as const).map((group) => {
            const items = navItems.filter((i) => i.group === group);
            if (items.length === 0) return null;
            const titles = {
              core: t("Vie Associative"),
              campus: t("Pilotage & Campus"),
              account: t("Compte & Gouvernance"),
            };
            return (
              <div key={group} className="space-y-0.5">
                <p className="px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 mb-1.5">
                  {titles[group]}
                </p>
                {items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`group flex items-center justify-between rounded-xl px-3 py-2 text-[13px] font-medium transition-colors ${
                        active
                          ? "bg-teal-500/18 text-white font-semibold border border-teal-400/25"
                          : "text-slate-300 hover:bg-white/8 hover:text-white border border-transparent"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            active ? "text-teal-300" : "text-slate-400 group-hover:text-teal-200"
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.badge !== undefined && item.badge > 0 && (
                        <span className="ml-2 rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950 font-mono-code">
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

        <div className="p-3.5 border-t border-white/10 space-y-2 bg-[#0b1e35]/80">
          <div className="flex items-center justify-between text-[11px] px-1">
            <span className="text-slate-300 flex items-center gap-1.5">
              {isOnline ? (
                <Wifi className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 text-amber-400" />
              )}
              {isOnline ? t("En ligne") : t("Hors ligne")}
            </span>
            <button
              type="button"
              onClick={() => setSimulatedOffline(!simulatedOffline)}
              className="text-[11px] font-medium text-teal-300 hover:text-white cursor-pointer"
            >
              {simulatedOffline ? t("Rétablir") : t("Tester offline")}
            </button>
          </div>
          {canUseDevMode && dataMode === "dev_test" && (
            <button
              type="button"
              onClick={() => setDataMode("production")}
              className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-amber-400/15 border border-amber-400/30 text-amber-200 hover:bg-amber-400/25 py-1.5 text-[11px] font-semibold cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              {t("Quitter le Mode Test Dev")}
            </button>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col lg:pl-68 min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 dark:bg-[#0b1526]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 px-3.5 sm:px-6 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-xl p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label={t("Ouvrir le menu")}
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link href="/" className="lg:hidden flex items-center gap-2 shrink-0">
              <IugeeLogoMark className="w-8 h-8 shrink-0" />
              <span className="hidden sm:inline font-display font-extrabold text-base text-[#0F2744] dark:text-white whitespace-nowrap">
                IUGEE LIFE
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="hidden sm:flex items-center gap-2.5 w-56 md:w-72 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/70 px-3 py-2 text-xs text-slate-500 dark:text-slate-400 hover:border-[#0D9488]/60 transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <span className="flex-1 text-left truncate">{t("Rechercher un club, module...")}</span>
              <kbd className="rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 text-[10px] font-mono-code text-slate-400">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {!isOnline && (
              <span className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 px-2.5 py-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                <WifiOff className="w-3 h-3" />
                {t("Hors ligne")}
              </span>
            )}

            <LanguageSwitcher />

            <button
              type="button"
              onClick={toggleDarkMode}
              className="rounded-xl p-2 text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label={t("Basculer thème clair ou sombre")}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Notifications popover — fully responsive */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setAccountMenuOpen(false);
                }}
                className="relative rounded-xl p-2 text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label={t("Notifications")}
              >
                <Bell className="w-4 h-4" />
                {unreadNotifs > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#0D9488]" />
                )}
              </button>
              {notifOpen && (
                <div className="fixed inset-x-3 top-18 sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96 rounded-2xl surface-card p-4 shadow-2xl z-40">
                  <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{t("Notifications")}</span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-xs font-semibold text-[#0D9488] hover:underline cursor-pointer"
                    >
                      {t("Tout marquer lu")}
                    </button>
                  </div>
                  <div className="mt-2 max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {notifications.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-500">{t("Aucune notification.")}</p>
                    ) : (
                      notifications.map((n) => (
                        <Link
                          key={n.id}
                          href={n.targetRoute}
                          onClick={() => setNotifOpen(false)}
                          className="block py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 px-2 rounded-lg transition-colors"
                        >
                          <div className="flex items-start gap-2">
                            {!n.read && <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#0D9488] shrink-0" />}
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-slate-900 dark:text-white break-words">{t(n.title)}</p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 break-words">{t(n.message)}</p>
                            </div>
                          </div>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile & Account Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setAccountMenuOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 sm:px-2 py-1.5 hover:border-[#0D9488]/60 transition-colors cursor-pointer"
              >
                <UserAvatar
                  firstName={currentUser.firstName}
                  lastName={currentUser.lastName}
                  initials={currentUser.avatarInitials}
                  avatarUrl={currentUser.avatarUrl}
                  avatarIsPublic={currentUser.avatarIsPublic}
                  isOwnProfile
                  accentColor={currentUser.accentColor}
                  size="xs"
                  rounded="lg"
                />
                <span className="hidden sm:block text-left leading-tight">
                  <span className="block text-xs font-bold text-slate-900 dark:text-white max-w-[130px] truncate">
                    {currentUser.firstName} {currentUser.lastName}
                  </span>
                  <span className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 max-w-[130px] truncate">
                    {t(currentUser.roleLabel)}
                  </span>
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
              </button>

              {accountMenuOpen && (
                <div className="fixed inset-x-3 top-18 sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-76 rounded-2xl surface-card p-2.5 shadow-2xl z-40 space-y-1.5">
                  <div className="px-2.5 py-2 border-b border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {currentUser.firstName} {currentUser.lastName}
                    </p>
                    <p className="text-[11px] font-mono-code text-slate-500 truncate">{currentUser.email}</p>
                    {currentUser.schoolName && (
                      <p className="text-[10px] font-semibold text-[#0D9488] mt-0.5 truncate">
                        {currentUser.schoolName}
                      </p>
                    )}
                  </div>

                  <Link
                    href="/profile"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <UserCircle className="w-4 h-4 text-[#0D9488]" />
                    {t("Profil & Photo publique")}
                  </Link>
                  <Link
                    href="/profile"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <KeyRound className="w-4 h-4 text-[#D97706]" />
                    {t("Mot de passe & Confidentialité")}
                  </Link>

                  {canUseDevMode && dataMode === "dev_test" && (
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                      <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {t("Sandbox Dev — Simuler un rôle")}
                      </p>
                      <div className="space-y-0.5 max-h-52 overflow-y-auto">
                        {users.map((u) => (
                          <button
                            key={u.id}
                            type="button"
                            onClick={() => {
                              switchUser(u.id);
                              setAccountMenuOpen(false);
                            }}
                            className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs cursor-pointer ${
                              u.id === currentUser.id
                                ? "bg-slate-100 dark:bg-slate-800 font-bold"
                                : "hover:bg-slate-50 dark:hover:bg-slate-800/60"
                            }`}
                          >
                            <span className="truncate">
                              {u.firstName} {u.lastName}
                            </span>
                            {u.id === currentUser.id ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            ) : (
                              <span className="text-[10px] text-slate-400 truncate max-w-[115px]">
                                {t(u.roleLabel)}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      {t("Se déconnecter")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Subtle status banners */}
        {!isOnline && (
          <div className="bg-amber-600 text-white px-4 py-2 text-xs font-medium flex items-center justify-center gap-2 no-print">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>{t("Mode hors ligne — les écritures financières et validations critiques sont temporairement verrouillées.")}</span>
          </div>
        )}
        {dataMode === "dev_test" && (
          <div className="bg-[#0F2744] text-amber-200 px-4 py-1.5 text-[11px] font-semibold flex items-center justify-center gap-2 no-print">
            <Database className="w-3.5 h-3.5 shrink-0" />
            <span>{t("Mode Test Développeur actif (sandbox locale — zéro impact sur la base PostgreSQL publique).")}</span>
          </div>
        )}
        {currentUser.mustChangePassword && !pathname?.startsWith("/profile") && (
          <div className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800 px-4 py-2 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2 no-print">
            <span>{t("Vous utilisez un mot de passe initial. Personnalisez-le dès maintenant pour sécuriser votre compte.")}</span>
            <Link
              href="/profile"
              className="rounded-lg bg-amber-600 hover:bg-amber-700 text-white px-3 py-1 text-[11px] font-bold"
            >
              {t("Changer mon mot de passe")}
            </Link>
          </div>
        )}

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 min-w-0">
          <PwaInstallBanner />
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label={t("Navigation mobile")}
        className="lg:hidden fixed bottom-0 inset-x-0 z-20 bg-white/95 dark:bg-[#0b1526]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 px-1 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] no-print"
      >
        {mobileTabs.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl text-[10px] font-semibold transition-colors ${
                active ? "text-[#0D9488] dark:text-teal-400" : "text-slate-500 dark:text-slate-400"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="truncate max-w-full px-1">{item.shortLabel}</span>
            </Link>
          );
        })}
      </nav>

      {/* Mobile Slide-out Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-76 max-w-[85vw] bg-[#0F2744] text-white h-full overflow-y-auto p-5 flex flex-col z-10 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <IugeeLogoMark className="w-8 h-8" />
                <div>
                  <div className="font-display font-extrabold text-sm">IUGEE LIFE</div>
                  <div className="text-[10px] text-teal-300 uppercase tracking-widest">{t("Inter-Écoles")}</div>
                </div>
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
                      active ? "bg-teal-500/20 text-white font-semibold" : "text-slate-200 hover:bg-white/10"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4 text-teal-300" />
                      {item.label}
                    </span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs font-bold text-slate-950">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
            <div className="pt-4 border-t border-white/10 space-y-2.5">
              <div className="flex justify-center">
                <LanguageSwitcher tone="dark" />
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-white/20 py-2 text-xs font-semibold cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                {t("Se déconnecter")}
              </button>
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
              <FileSearch className="w-4 h-4 text-[#0D9488]" />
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

      {/* Toasts — Fully responsive on mobile and desktop */}
      <div
        aria-live="polite"
        className="fixed bottom-20 lg:bottom-5 inset-x-3 sm:inset-x-auto sm:right-5 z-50 flex flex-col gap-2 sm:w-full sm:max-w-sm pointer-events-none"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto surface-card rounded-xl border-l-4 p-3.5 shadow-xl flex items-start justify-between gap-3 ${
              toast.tone === "success"
                ? "border-l-emerald-500"
                : toast.tone === "error"
                ? "border-l-rose-500"
                : toast.tone === "warning"
                ? "border-l-amber-500"
                : "border-l-[#0D9488]"
            }`}
            role="status"
          >
            <div className="space-y-0.5 min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-white break-words">{toast.title}</p>
              {toast.detail && (
                <p className="text-xs text-slate-600 dark:text-slate-400 break-words leading-relaxed">
                  {toast.detail}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-slate-400 hover:text-slate-600 shrink-0 p-0.5 cursor-pointer"
              aria-label={t("Fermer la notification")}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
