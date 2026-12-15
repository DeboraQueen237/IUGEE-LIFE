"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  CheckCircle2,
  Copy,
  Database,
  Download,
  FileSpreadsheet,
  KeyRound,
  Lock,
  Mail,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useKeyceLife } from "@/context/KeyceLifeContext";
import { useI18n } from "@/i18n/I18nContext";
import { UserAvatar } from "@/components/UserAvatar";
import { PageHeader, StatCard, StatusBadge, roleBadgeTone } from "@/components/UiPrimitives";
import { formatDateFr, isGovernance } from "@/lib/rules";
import type { AuditLogEntry, EmailDispatchReceipt, UserAccount, UserRole } from "@/types";

export default function AdminAuditPage() {
  const { t } = useI18n();
  const {
    dataMode,
    setDataMode,
    canUseDevMode,
    dbStatus,
    refreshFromServer,
    currentUser,
    users,
    clubs,
    events,
    expenses,
    transactions,
    auditLogs,
    emailReceipts,
    adminCreateUser,
    adminUpdateUser,
    adminDeleteUser,
    adminResetUserPassword,
    resetCurrentWorkspace,
    pushToast,
  } = useKeyceLife();

  const [tab, setTab] = useState<"users" | "audit" | "workspace">("users");
  const [userQuery, setUserQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<UserRole | "all">("all");
  const [severityFilter, setSeverityFilter] = useState<AuditLogEntry["severity"] | "all">("all");
  const [auditQuery, setAuditQuery] = useState("");

  // Create / Edit User modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<EmailDispatchReceipt | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [createForm, setCreateForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    role: "student" as UserRole,
    programme: "Licence Informatique & IA",
    niveau: "L1",
    organization: "",
    sendEmail: true,
  });

  const [editForm, setEditForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    role: "student" as UserRole,
    programme: "",
    niveau: "",
    organization: "",
    isActive: true,
  });

  const hasAccess = isGovernance(currentUser.role);
  const canManageUsers = currentUser.role === "super_admin" || currentUser.role === "bde_president";

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (q && !`${u.firstName} ${u.lastName} ${u.email} ${u.roleLabel} ${u.programme ?? ""}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [users, userQuery, roleFilter]);

  const severityCounts = useMemo(
    () => ({
      all: auditLogs.length,
      finance: auditLogs.filter((l) => l.severity === "finance").length,
      governance: auditLogs.filter((l) => l.severity === "governance").length,
      security: auditLogs.filter((l) => l.severity === "security").length,
      info: auditLogs.filter((l) => l.severity === "info").length,
    }),
    [auditLogs]
  );

  const filteredLogs = useMemo(() => {
    const q = auditQuery.trim().toLowerCase();
    return auditLogs.filter((l) => {
      if (severityFilter !== "all" && l.severity !== severityFilter) return false;
      if (q && !`${l.action} ${l.actorName} ${l.summary} ${t(l.summary)} ${l.entityType} ${l.entityId}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [auditLogs, severityFilter, auditQuery, t]);

  if (!hasAccess) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow={t("Administration & Journal d'Audit")}
          title={t("Accès réservé à la gouvernance")}
          subtitle={t(
            "La gestion des comptes et le journal d'audit immuable sont réservés à la coordinatrice, au BDE et au super administrateur."
          )}
        />
        <div className="surface-card rounded-2xl p-6 max-w-xl flex items-start gap-3 text-xs text-slate-600 dark:text-slate-300 border-l-4 border-l-[#172554]">
          <Lock className="w-5 h-5 text-[#172554] dark:text-cyan-400 shrink-0" />
          <p>
            {t("Votre rôle actuel ({role}) ne dispose pas des privilèges d'administration.", {
              role: t(currentUser.roleLabel),
            })}
          </p>
        </div>
      </div>
    );
  }

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await adminCreateUser(createForm);
    setSubmitting(false);
    if (res.ok) {
      setShowCreateModal(false);
      setCreateForm({
        firstName: "",
        lastName: "",
        email: "",
        role: "student",
        programme: "Licence Informatique & IA",
        niveau: "L1",
        organization: "",
        sendEmail: true,
      });
      if (res.receipt) setActiveReceipt(res.receipt);
    }
  };

  const openEditModal = (u: UserAccount) => {
    setEditingUser(u);
    setEditForm({
      firstName: u.firstName,
      lastName: u.lastName,
      email: u.email,
      role: u.role,
      programme: u.programme || "",
      niveau: u.niveau || "",
      organization: u.organization || "",
      isActive: u.isActive,
    });
  };

  const handleEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setSubmitting(true);
    const res = await adminUpdateUser(editingUser.id, editForm);
    setSubmitting(false);
    if (res.ok) setEditingUser(null);
  };

  const exportBackupJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      mode: dataMode,
      exportedBy: currentUser.email,
      stats: { users: users.length, clubs: clubs.length, events: events.length, expenses: expenses.length, transactions: transactions.length, auditLogs: auditLogs.length },
      users: users.map(({ passwordHash: _h, passwordSalt: _s, ...safe }) => safe),
      clubs,
      expenses,
      transactions,
      auditLogs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `keyce-life-backup-${dataMode}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ tone: "success", title: t("Sauvegarde JSON exportée"), detail: t("Sans aucun hash de mot de passe.") });
  };

  const exportAuditCsv = () => {
    const rows = [
      [t("Horodatage"), t("Catégorie"), t("Action"), t("Entité"), t("Acteur"), t("Rôle"), t("Résumé")],
      ...filteredLogs.map((l) => [l.timestamp, l.severity, l.action, `${l.entityType}#${l.entityId}`, l.actorName, l.actorRole, t(l.summary)]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `keyce-life-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ tone: "success", title: t("Journal d'audit exporté en CSV") });
  };

  const severityStyle = (s: AuditLogEntry["severity"]) => {
    switch (s) {
      case "finance":
        return { border: "border-l-amber-500", dot: "bg-amber-500", badge: "amber" as const, label: t("Finances") };
      case "governance":
        return { border: "border-l-[#6D28D9]", dot: "bg-[#6D28D9]", badge: "violet" as const, label: t("Gouvernance") };
      case "security":
        return { border: "border-l-rose-500", dot: "bg-rose-500", badge: "rose" as const, label: t("Sécurité") };
      default:
        return { border: "border-l-[#0891B2]", dot: "bg-[#0891B2]", badge: "cyan" as const, label: t("Activité") };
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-xs outline-none focus:border-[#6D28D9]";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Gouvernance, Utilisateurs & Traçabilité")}
        title={t("Administration & Journal d'Audit")}
        subtitle={t(
          "Créez et gérez les comptes utilisateurs avec envoi automatique des identifiants initiaux par email, contrôlez le journal d'audit immuable et pilotez la base de production."
        )}
        actions={
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-900 p-1 gap-1">
            {(
              [
                { key: "users", label: t("Utilisateurs ({n})", { n: users.length }), icon: Users },
                { key: "audit", label: t("Journal d'audit ({n})", { n: auditLogs.length }), icon: ShieldCheck },
                { key: "workspace", label: t("Base & Emails"), icon: Database },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                    tab === item.key
                      ? "bg-white dark:bg-slate-800 text-[#172554] dark:text-white shadow-xs"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>
        }
      />

      {/* TAB 1: FULL USER MANAGEMENT */}
      {tab === "users" && (
        <section className="surface-card rounded-3xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                {t("Gestion complète des utilisateurs ({n})", { n: filteredUsers.length })}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {t("La création d'un compte génère un mot de passe initial robuste et déclenche l'envoi par email.")}
              </p>
            </div>
            {canManageUsers && (
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#6D28D9] hover:bg-violet-700 text-white px-4 py-2.5 text-xs font-bold shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {t("Nouvel utilisateur")}
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="admin-user-search"
                name="userSearch"
                value={userQuery}
                onChange={(e) => setUserQuery(e.target.value)}
                placeholder={t("Rechercher par nom, email ou filière...")}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-9 pr-3 py-2 text-xs outline-none focus:border-[#0891B2]"
              />
            </div>
            <select
              aria-label={t("Filtrer par rôle")}
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold"
            >
              <option value="all">{t("Tous les rôles")}</option>
              <option value="super_admin">{t("Super Administrateur")}</option>
              <option value="bde_president">{t("BDE / Président")}</option>
              <option value="coordinator">{t("Coordinatrice")}</option>
              <option value="club_president">{t("Président de club")}</option>
              <option value="club_treasurer">{t("Trésorier de club")}</option>
              <option value="student">{t("Étudiant")}</option>
              <option value="professional">{t("Professionnel / Mentor")}</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase text-[11px]">
                  <th className="py-2.5 pr-3">{t("Utilisateur")}</th>
                  <th className="py-2.5 pr-3">{t("Rôle")}</th>
                  <th className="py-2.5 pr-3">{t("Statut & Sécurité")}</th>
                  <th className="py-2.5 text-right">{t("Actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40">
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-3">
                        <UserAvatar
                          firstName={u.firstName}
                          lastName={u.lastName}
                          initials={u.avatarInitials}
                          avatarUrl={u.avatarUrl}
                          avatarIsPublic={u.avatarIsPublic}
                          isOwnProfile={u.id === currentUser.id}
                          accentColor={u.accentColor}
                          size="sm"
                        />
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white">
                            {u.firstName} {u.lastName}
                          </div>
                          <div className="font-mono-code text-[11px] text-slate-500">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 pr-3">
                      <StatusBadge tone={roleBadgeTone(u.role)}>{t(u.roleLabel)}</StatusBadge>
                    </td>
                    <td className="py-3 pr-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge tone={u.isActive ? "emerald" : "rose"}>
                          {u.isActive ? t("Actif") : t("Suspendu")}
                        </StatusBadge>
                        {u.mustChangePassword && (
                          <StatusBadge tone="amber">{t("Mot de passe initial")}</StatusBadge>
                        )}
                      </div>
                    </td>
                    <td className="py-3 text-right">
                      {canManageUsers ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(u)}
                            title={t("Modifier l'utilisateur")}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#172554] dark:hover:text-white cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await adminResetUserPassword(u.id);
                              if (res.receipt) setActiveReceipt(res.receipt);
                            }}
                            title={t("Réinitialiser et renvoyer le mot de passe par email")}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#6D28D9] cursor-pointer"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>
                          {u.id !== currentUser.id && (
                            <button
                              type="button"
                              onClick={() =>
                                adminUpdateUser(u.id, {
                                  firstName: u.firstName,
                                  lastName: u.lastName,
                                  email: u.email,
                                  role: u.role,
                                  programme: u.programme,
                                  niveau: u.niveau,
                                  organization: u.organization,
                                  isActive: !u.isActive,
                                })
                              }
                              title={u.isActive ? t("Suspendre le compte") : t("Réactiver le compte")}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-amber-600 cursor-pointer"
                            >
                              {u.isActive ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                            </button>
                          )}
                          {currentUser.role === "super_admin" && u.id !== currentUser.id && (
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(t("Supprimer définitivement le compte {email} ?", { email: u.email }))) {
                                  adminDeleteUser(u.id);
                                }
                              }}
                              title={t("Supprimer le compte")}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400">{t("Lecture seule")}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 2: IMMUTABLE AUDIT LOG */}
      {tab === "audit" && (
        <div className="space-y-6">
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard label={t("Événements tracés")} value={severityCounts.all} hint={t("Journal append-only immuable")} icon={<Activity className="w-5 h-5" />} accent="navy" />
            <StatCard label={t("Opérations financières")} value={severityCounts.finance} hint={t("Dépenses, paiements & contre-passations")} icon={<Wallet className="w-5 h-5" />} accent="amber" />
            <StatCard label={t("Décisions gouvernance")} value={severityCounts.governance} hint={t("Clubs, partenaires & KEYCE PRESS")} icon={<ShieldCheck className="w-5 h-5" />} accent="violet" />
            <StatCard label={t("Alertes sécurité & rôles")} value={severityCounts.security} hint={t("Comptes, RBAC & connexions")} icon={<ShieldAlert className="w-5 h-5" />} accent="cyan" />
          </section>

          <section className="surface-card rounded-3xl p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#0891B2]" />
                  {t("Journal d'Audit Immuable ({n} événements)", { n: filteredLogs.length })}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t("Chaque action critique est horodatée, attribuée à son acteur et protégée contre toute suppression.")}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="audit-search"
                    name="auditSearch"
                    value={auditQuery}
                    onChange={(e) => setAuditQuery(e.target.value)}
                    placeholder={t("Filtrer...")}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-9 pr-3 py-2 text-xs outline-none focus:border-[#0891B2]"
                  />
                </div>
                <button type="button" onClick={exportAuditCsv} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#0891B2] px-3 py-2 text-xs font-bold cursor-pointer">
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#0891B2]" />
                  CSV
                </button>
                <button type="button" onClick={exportBackupJson} className="inline-flex items-center gap-1.5 rounded-xl bg-[#172554] hover:bg-[#6D28D9] text-white px-3.5 py-2 text-xs font-bold cursor-pointer">
                  <Download className="w-3.5 h-3.5" />
                  JSON
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  { key: "all", label: t("Toutes ({n})", { n: severityCounts.all }) },
                  { key: "finance", label: t("Finances ({n})", { n: severityCounts.finance }) },
                  { key: "governance", label: t("Gouvernance ({n})", { n: severityCounts.governance }) },
                  { key: "security", label: t("Sécurité ({n})", { n: severityCounts.security }) },
                  { key: "info", label: t("Activité ({n})", { n: severityCounts.info }) },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setSeverityFilter(pill.key)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    severityFilter === pill.key
                      ? "bg-[#172554] text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
              {filteredLogs.map((log) => {
                const st = severityStyle(log.severity);
                const actorUser = users.find((u) => u.id === log.actorId);
                return (
                  <div
                    key={log.id}
                    className={`rounded-2xl border border-slate-200 dark:border-slate-800 border-l-4 ${st.border} p-4 bg-white dark:bg-slate-900/50`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <UserAvatar
                          firstName={actorUser?.firstName || log.actorName}
                          lastName={actorUser?.lastName || ""}
                          initials={actorUser?.avatarInitials}
                          avatarUrl={actorUser?.avatarUrl}
                          avatarIsPublic={actorUser?.avatarIsPublic}
                          accentColor={actorUser?.accentColor ?? "#172554"}
                          size="sm"
                        />
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`h-2 w-2 rounded-full ${st.dot}`} />
                            <code className="font-mono-code text-xs font-bold text-[#172554] dark:text-cyan-300">
                              {log.action}
                            </code>
                            <StatusBadge tone={st.badge}>{st.label}</StatusBadge>
                            <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-mono-code text-slate-500">
                              {log.entityType} #{log.entityId}
                            </span>
                          </div>
                          <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                            {t(log.summary)}
                          </p>
                        </div>
                      </div>
                      <div className="sm:text-right text-[11px] shrink-0 pl-11 sm:pl-0">
                        <div className="font-bold text-slate-900 dark:text-white">{log.actorName}</div>
                        <div className="font-mono-code text-slate-500">{formatDateFr(log.timestamp, true)}</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: PRODUCTION NEUTRAL BASE VS DEV TEST SANDBOX & SENT EMAILS */}
      {tab === "workspace" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="surface-card rounded-3xl p-6 space-y-5">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Database className="w-5 h-5 text-[#6D28D9]" />
                  {t("Base de données PostgreSQL & Environnement")}
                </h2>
                <StatusBadge tone={dbStatus === "connected" ? "emerald" : "amber"}>
                  {dbStatus === "connected" ? t("PostgreSQL connecté") : t("Base non connectée")}
                </StatusBadge>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                {t(
                  "Toutes les données de production (comptes, mots de passe, clubs, événements, finances, audit) sont stockées dans PostgreSQL et partagées en temps réel sur tous les appareils."
                )}
              </p>
            </div>

            {canUseDevMode && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setDataMode("production")}
                  className={`rounded-2xl border p-4 text-left space-y-1.5 transition cursor-pointer ${
                    dataMode === "production"
                      ? "border-[#172554] bg-indigo-50/60 dark:bg-indigo-950/30 ring-2 ring-[#172554]/20"
                      : "border-slate-200 dark:border-slate-800 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                      {t("Base PostgreSQL Production")}
                    </span>
                    {dataMode === "production" && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    {t("Données réelles KEYCE synchronisées sur tous les appareils (PC & mobile).")}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setDataMode("dev_test")}
                  className={`rounded-2xl border p-4 text-left space-y-1.5 transition cursor-pointer ${
                    dataMode === "dev_test"
                      ? "border-[#6D28D9] bg-violet-50/60 dark:bg-violet-950/30 ring-2 ring-[#6D28D9]/20"
                      : "border-slate-200 dark:border-slate-800 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                      {t("Mode Test Développeur (local)")}
                    </span>
                    {dataMode === "dev_test" && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    {t("Réservé au Super Administrateur : sandbox locale uniquement, sans aucun impact sur la base publique.")}
                  </p>
                </button>
              </div>
            )}

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2">
              {dataMode === "production" && (
                <button
                  type="button"
                  onClick={() => {
                    refreshFromServer();
                    pushToast({ tone: "info", title: t("Base synchronisée depuis PostgreSQL") });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#0891B2] px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  <Database className="w-3.5 h-3.5 text-[#0891B2]" />
                  {t("Synchroniser PostgreSQL")}
                </button>
              )}
              <button
                type="button"
                onClick={exportBackupJson}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#172554] hover:bg-[#6D28D9] text-white px-4 py-2 text-xs font-bold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                {t("Exporter la base actuelle (JSON)")}
              </button>
              {canUseDevMode && (
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(t("Réinitialiser les données clubs/événements de l'espace actif (les comptes utilisateurs sont conservés) ?"))) {
                      resetCurrentWorkspace();
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-amber-500 px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {dataMode === "production" ? t("Réinitialiser les données campus") : t("Réinitialiser le mode test")}
                </button>
              )}
            </div>
          </div>

          {/* Sent Credential Emails Log */}
          <div className="surface-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Mail className="w-5 h-5 text-[#0891B2]" />
                  {t("Emails d'identifiants envoyés ({n})", { n: emailReceipts.length })}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t("Configurez RESEND_API_KEY ou SMTP_HOST / SMTP_USER / SMTP_PASS sur Vercel pour l'envoi automatique vers les boîtes email.")}
                </p>
              </div>
            </div>

            {emailReceipts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-500">
                {t("Aucun email d'identifiants encore émis dans cet espace. Créez un utilisateur pour voir le reçu d'envoi.")}
              </div>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto">
                {emailReceipts.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setActiveReceipt(r)}
                    className="w-full text-left rounded-xl border border-slate-200 dark:border-slate-800 p-3 hover:border-[#0891B2] transition cursor-pointer flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {r.recipientName} ({r.to})
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">{r.subject}</p>
                    </div>
                    <StatusBadge tone={r.delivered ? "emerald" : "cyan"}>
                      {r.delivered ? t("Envoyé") : t("Aperçu prêt")}
                    </StatusBadge>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* CREATE USER MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setShowCreateModal(false)} />
          <form onSubmit={handleCreateUser} className="relative z-10 w-full max-w-lg rounded-3xl surface-card p-6 sm:p-7 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {t("Créer un compte utilisateur")}
                </h3>
                <p className="text-xs text-slate-500">
                  {t("Un mot de passe initial sécurisé sera généré et envoyé par email.")}
                </p>
              </div>
              <button type="button" onClick={() => setShowCreateModal(false)} aria-label={t("Fermer")} className="p-1.5 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 block">
                <span className="text-xs font-bold">{t("Prénom")} *</span>
                <input required value={createForm.firstName} onChange={(e) => setCreateForm({ ...createForm, firstName: e.target.value })} className={inputClass} />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-bold">{t("Nom")} *</span>
                <input required value={createForm.lastName} onChange={(e) => setCreateForm({ ...createForm, lastName: e.target.value })} className={inputClass} />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1 block">
                <span className="text-xs font-bold">{t("Email institutionnel")} *</span>
                <input type="email" required value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} placeholder="prenom.nom@keyce.cm" className={inputClass} />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-bold">{t("Rôle attribué")} *</span>
                <select value={createForm.role} onChange={(e) => setCreateForm({ ...createForm, role: e.target.value as UserRole })} className={inputClass}>
                  <option value="student">{t("Étudiant")}</option>
                  <option value="club_president">{t("Président de club")}</option>
                  <option value="club_treasurer">{t("Trésorier de club")}</option>
                  <option value="coordinator">{t("Coordinatrice")}</option>
                  <option value="bde_president">{t("BDE / Président")}</option>
                  <option value="professional">{t("Professionnel / Mentor")}</option>
                  {currentUser.role === "super_admin" && (
                    <option value="super_admin">{t("Super Administrateur")}</option>
                  )}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 block">
                <span className="text-xs font-bold">{t("Filière / Service")}</span>
                <input value={createForm.programme} onChange={(e) => setCreateForm({ ...createForm, programme: e.target.value })} className={inputClass} />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-bold">{t("Niveau")}</span>
                <select value={createForm.niveau} onChange={(e) => setCreateForm({ ...createForm, niveau: e.target.value })} className={inputClass}>
                  {["L1", "L2", "L3", "M1", "M2", "Staff", "Externe"].map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              </label>
            </div>

            <label className="flex items-center gap-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 p-3 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={createForm.sendEmail}
                onChange={(e) => setCreateForm({ ...createForm, sendEmail: e.target.checked })}
                className="accent-[#6D28D9]"
              />
              {t("Envoyer automatiquement l'identifiant et le mot de passe initial par email")}
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowCreateModal(false)} className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-bold cursor-pointer">
                {t("Annuler")}
              </button>
              <button type="submit" disabled={submitting} className="inline-flex items-center gap-1.5 rounded-xl bg-[#6D28D9] hover:bg-violet-700 text-white px-5 py-2 text-xs font-bold cursor-pointer">
                <Mail className="w-3.5 h-3.5" />
                {submitting ? t("Création...") : t("Créer & envoyer par email")}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* EDIT USER MODAL */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setEditingUser(null)} />
          <form onSubmit={handleEditUser} className="relative z-10 w-full max-w-lg rounded-3xl surface-card p-6 sm:p-7 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                {t("Modifier le compte utilisateur")}
              </h3>
              <button type="button" onClick={() => setEditingUser(null)} aria-label={t("Fermer")} className="p-1.5 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 block">
                <span className="text-xs font-bold">{t("Prénom")} *</span>
                <input required value={editForm.firstName} onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })} className={inputClass} />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-bold">{t("Nom")} *</span>
                <input required value={editForm.lastName} onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })} className={inputClass} />
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1 block">
                <span className="text-xs font-bold">{t("Email")} *</span>
                <input type="email" required value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} className={inputClass} />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-bold">{t("Rôle")} *</span>
                <select value={editForm.role} onChange={(e) => setEditForm({ ...editForm, role: e.target.value as UserRole })} className={inputClass}>
                  <option value="student">{t("Étudiant")}</option>
                  <option value="club_president">{t("Président de club")}</option>
                  <option value="club_treasurer">{t("Trésorier de club")}</option>
                  <option value="coordinator">{t("Coordinatrice")}</option>
                  <option value="bde_president">{t("BDE / Président")}</option>
                  <option value="professional">{t("Professionnel / Mentor")}</option>
                  {currentUser.role === "super_admin" && (
                    <option value="super_admin">{t("Super Administrateur")}</option>
                  )}
                </select>
              </label>
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input type="checkbox" checked={editForm.isActive} onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })} className="accent-[#6D28D9]" />
              {t("Compte actif (autorisé à se connecter)")}
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingUser(null)} className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-bold cursor-pointer">
                {t("Annuler")}
              </button>
              <button type="submit" className="rounded-xl bg-[#172554] hover:bg-[#6D28D9] text-white px-5 py-2 text-xs font-bold cursor-pointer">
                {t("Enregistrer les modifications")}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CREDENTIALS EMAIL RECEIPT MODAL */}
      {activeReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setActiveReceipt(null)} />
          <div className="relative z-10 w-full max-w-lg rounded-3xl surface-card p-6 sm:p-7 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <StatusBadge tone={activeReceipt.delivered ? "emerald" : "cyan"}>
                  {activeReceipt.delivered
                    ? t("Email envoyé via {mode}", { mode: activeReceipt.deliveryMode })
                    : t("Email prêt (mode aperçu — configurez RESEND_API_KEY pour envoi auto)")}
                </StatusBadge>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-2">
                  {activeReceipt.subject}
                </h3>
              </div>
              <button type="button" onClick={() => setActiveReceipt(null)} aria-label={t("Fermer")} className="p-1.5 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-slate-50 dark:bg-slate-900 p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">{t("Destinataire")}</span>
                <span className="font-mono-code font-bold">{activeReceipt.to}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{t("Mot de passe initial")}</span>
                <code className="rounded bg-violet-100 dark:bg-violet-500/20 px-2 py-0.5 font-mono-code font-bold text-[#6D28D9] dark:text-violet-300">
                  {activeReceipt.initialPassword}
                </code>
              </div>
            </div>

            <pre className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3.5 text-[11px] text-slate-700 dark:text-slate-300 whitespace-pre-wrap font-sans leading-relaxed max-h-48 overflow-y-auto">
              {activeReceipt.body}
            </pre>

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(activeReceipt.body);
                  pushToast({ tone: "success", title: t("Contenu de l'email copié") });
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0891B2] hover:bg-cyan-700 text-white px-4 py-2 text-xs font-bold cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                {t("Copier le message complet")}
              </button>
              <button
                type="button"
                onClick={() => setActiveReceipt(null)}
                className="rounded-xl bg-[#172554] text-white px-4 py-2 text-xs font-bold cursor-pointer"
              >
                {t("Fermer")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
