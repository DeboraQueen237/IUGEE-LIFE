"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  Building2,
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
  Scale,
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
import { useIugeeLife } from "@/context/KeyceLifeContext";
import { useI18n } from "@/i18n/I18nContext";
import { UserAvatar } from "@/components/UserAvatar";
import { EmptyStateCard, PageHeader, StatCard, StatusBadge, roleBadgeTone } from "@/components/UiPrimitives";
import {
  canManageDisciplinary,
  canManageSchools,
  canManageUsers,
  formatDateFr,
  isGovernance,
  ROLE_LABELS,
} from "@/lib/rules";
import type {
  AuditLogEntry,
  DisciplinaryState,
  EmailDispatchReceipt,
  School,
  UserAccount,
  UserRole,
} from "@/types";

const ALL_ROLES: UserRole[] = [
  "student",
  "club_president",
  "press_editor",
  "whisper_moderator",
  "treasurer",
  "coordinator",
  "bde_president",
  "institution_admin",
  "professional",
  "super_admin",
];

export default function AdminPage() {
  const { t } = useI18n();
  const {
    dataMode,
    setDataMode,
    canUseDevMode,
    dbStatus,
    refreshFromServer,
    currentUser,
    users,
    schools,
    clubs,
    events,
    expenses,
    transactions,
    auditLogs,
    emailReceipts,
    disciplinaryCases,
    adminCreateSchool,
    adminUpdateSchool,
    adminDeleteSchool,
    adminCreateUser,
    adminUpdateUser,
    adminDeleteUser,
    adminResetUserPassword,
    openDisciplinaryCase,
    updateDisciplinaryCase,
    resetCurrentWorkspace,
    pushToast,
  } = useIugeeLife();

  const [tab, setTab] = useState<"users" | "schools" | "discipline" | "audit" | "workspace">("users");
  const [userQuery, setUserQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<UserRole | "all">("all");
  const [severityFilter, setSeverityFilter] = useState<AuditLogEntry["severity"] | "all">("all");
  const [auditQuery, setAuditQuery] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // User modals
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<EmailDispatchReceipt | null>(null);
  const [createUserForm, setCreateUserForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    role: "student" as UserRole,
    schoolId: "",
    programme: "",
    niveau: "L1",
    organization: "",
    managedClubIds: [] as string[],
    sendEmail: true,
  });
  const [editUserForm, setEditUserForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    role: "student" as UserRole,
    schoolId: "",
    programme: "",
    niveau: "",
    organization: "",
    managedClubIds: [] as string[],
    isActive: true,
  });

  // School modals
  const [showSchoolModal, setShowSchoolModal] = useState(false);
  const [editingSchool, setEditingSchool] = useState<School | null>(null);
  const [schoolForm, setSchoolForm] = useState({
    code: "",
    name: "",
    campus: "Yaoundé",
    description: "",
    directorName: "",
    studentCountEstimate: "200",
  });

  // Disciplinary case form
  const [showDiscForm, setShowDiscForm] = useState(false);
  const [discForm, setDiscForm] = useState({
    studentName: "",
    policyRef: "Charte IUGEE LIFE — Activité obligatoire",
    reason: "",
  });

  const hasAccess = isGovernance(currentUser.role);
  const allowUserCrud = canManageUsers(currentUser.role);
  const allowSchoolCrud = canManageSchools(currentUser.role);
  const allowDiscipline = canManageDisciplinary(currentUser.role);

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (q && !`${u.firstName} ${u.lastName} ${u.email} ${u.roleLabel} ${u.schoolName ?? ""} ${u.programme ?? ""}`.toLowerCase().includes(q)) {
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
      if (q && !`${l.action} ${l.actorName} ${l.summary} ${l.entityType} ${l.entityId}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [auditLogs, severityFilter, auditQuery]);

  if (!hasAccess) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow={t("Administration & Gouvernance")}
          title={t("Accès réservé à la gouvernance")}
          subtitle={t("La gestion des écoles, des comptes, des dossiers disciplinaires et de l'audit est réservée aux rôles habilités.")}
        />
        <div className="surface-card rounded-2xl p-6 max-w-xl flex items-start gap-3 text-xs text-slate-600 dark:text-slate-300 border-l-4 border-l-[#0F2744]">
          <Lock className="w-5 h-5 text-[#0F2744] dark:text-teal-400 shrink-0" />
          <p>{t("Votre rôle actuel ({role}) ne dispose pas des privilèges d'administration.", { role: t(currentUser.roleLabel) })}</p>
        </div>
      </div>
    );
  }

  const inputClass =
    "w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-xs outline-none focus:border-[#0D9488]";

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const school = schools.find((s) => s.id === createUserForm.schoolId);
    const res = await adminCreateUser({
      ...createUserForm,
      schoolName: school?.name || "",
    });
    setSubmitting(false);
    if (res.ok) {
      setShowCreateUser(false);
      setCreateUserForm({
        firstName: "",
        lastName: "",
        email: "",
        role: "student",
        schoolId: "",
        programme: "",
        niveau: "L1",
        organization: "",
        managedClubIds: [],
        sendEmail: true,
      });
      if (res.receipt) setActiveReceipt(res.receipt);
    }
  };

  const openEditUser = (u: UserAccount) => {
    setEditingUser(u);
    setEditUserForm({
      firstName: u.firstName,
      lastName: u.lastName,
      email: u.email,
      role: u.role,
      schoolId: u.schoolId || "",
      programme: u.programme || "",
      niveau: u.niveau || "",
      organization: u.organization || "",
      managedClubIds: u.managedClubIds ?? [],
      isActive: u.isActive,
    });
  };

  const handleEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setSubmitting(true);
    const school = schools.find((s) => s.id === editUserForm.schoolId);
    const res = await adminUpdateUser(editingUser.id, {
      ...editUserForm,
      schoolName: school?.name || editingUser.schoolName || "",
    });
    setSubmitting(false);
    if (res.ok) setEditingUser(null);
  };

  const handleSaveSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    if (editingSchool) {
      const res = await adminUpdateSchool(editingSchool.id, {
        name: schoolForm.name,
        campus: schoolForm.campus,
        description: schoolForm.description,
        directorName: schoolForm.directorName,
        studentCountEstimate: Number(schoolForm.studentCountEstimate) || 0,
      });
      if (res.ok) {
        setShowSchoolModal(false);
        setEditingSchool(null);
      }
    } else {
      const res = await adminCreateSchool({
        code: schoolForm.code,
        name: schoolForm.name,
        campus: schoolForm.campus,
        description: schoolForm.description,
        directorName: schoolForm.directorName,
        studentCountEstimate: Number(schoolForm.studentCountEstimate) || 0,
      });
      if (res.ok) {
        setShowSchoolModal(false);
        setSchoolForm({ code: "", name: "", campus: "Yaoundé", description: "", directorName: "", studentCountEstimate: "200" });
      }
    }
    setSubmitting(false);
  };

  const exportBackupJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      platform: "IUGEE LIFE",
      mode: dataMode,
      exportedBy: currentUser.email,
      stats: {
        schools: schools.length,
        users: users.length,
        clubs: clubs.length,
        events: events.length,
        expenses: expenses.length,
        transactions: transactions.length,
        auditLogs: auditLogs.length,
      },
      schools,
      users: users.map(({ passwordHash: _h, passwordSalt: _s, ...safe }) => safe),
      clubs,
      events,
      expenses,
      transactions,
      auditLogs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `iugee-life-backup-${dataMode}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ tone: "success", title: t("Sauvegarde JSON exportée"), detail: t("Sans aucun hash de mot de passe.") });
  };

  const exportAuditCsv = () => {
    const rows = [
      [t("Horodatage"), t("Catégorie"), t("Action"), t("Entité"), t("Acteur"), t("Rôle"), t("Résumé")],
      ...filteredLogs.map((l) => [l.timestamp, l.severity, l.action, `${l.entityType}#${l.entityId}`, l.actorName, l.actorRole, l.summary]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `iugee-life-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ tone: "success", title: t("Journal d'audit exporté en CSV") });
  };

  const severityStyle = (s: AuditLogEntry["severity"]) => {
    switch (s) {
      case "finance":
        return { border: "border-l-amber-500", dot: "bg-amber-500", badge: "amber" as const, label: t("Finances") };
      case "governance":
        return { border: "border-l-[#0D9488]", dot: "bg-[#0D9488]", badge: "teal" as const, label: t("Gouvernance") };
      case "security":
        return { border: "border-l-rose-500", dot: "bg-rose-500", badge: "rose" as const, label: t("Sécurité") };
      default:
        return { border: "border-l-sky-500", dot: "bg-sky-500", badge: "sky" as const, label: t("Activité") };
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Gouvernance Inter-Écoles & Sécurité")}
        title={t("Administration, Écoles & Audit")}
        subtitle={t("Gérez les écoles IUGEE, les comptes et leurs rôles (avec email automatique), les dossiers disciplinaires humains, le journal d'audit et la base PostgreSQL.")}
        actions={
          allowUserCrud && tab === "users" ? (
            <button
              type="button"
              onClick={() => setShowCreateUser(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t("Créer un utilisateur")}
            </button>
          ) : allowSchoolCrud && tab === "schools" ? (
            <button
              type="button"
              onClick={() => {
                setEditingSchool(null);
                setSchoolForm({ code: "", name: "", campus: "Yaoundé", description: "", directorName: "", studentCountEstimate: "200" });
                setShowSchoolModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2744] hover:bg-[#0D9488] text-white px-4 py-2 text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t("Ajouter une école")}
            </button>
          ) : undefined
        }
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "users", label: t("Utilisateurs ({n})", { n: users.length }), icon: Users },
          { key: "schools", label: t("Écoles IUGEE ({n})", { n: schools.length }), icon: Building2 },
          ...(allowDiscipline ? [{ key: "discipline", label: t("Dossiers disciplinaires ({n})", { n: disciplinaryCases.length }), icon: Scale }] : []),
          { key: "audit", label: t("Journal d'audit ({n})", { n: auditLogs.length }), icon: ShieldCheck },
          { key: "workspace", label: t("Base & Emails"), icon: Database },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key as typeof tab)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
                tab === item.key ? "bg-[#0F2744] text-white" : "surface-card hover:border-[#0D9488]"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB: USERS */}
      {tab === "users" && (
        <section className="surface-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={userQuery}
                onChange={(e) => setUserQuery(e.target.value)}
                placeholder={t("Rechercher par nom, email, école ou rôle...")}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-9 pr-3 py-2 text-xs outline-none focus:border-[#0D9488]"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as UserRole | "all")}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs outline-none focus:border-[#0D9488]"
            >
              <option value="all">{t("Tous les rôles")}</option>
              {ALL_ROLES.map((r) => (
                <option key={r} value={r}>
                  {t(ROLE_LABELS[r])}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[740px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-3">{t("Utilisateur")}</th>
                  <th className="py-2.5 pr-3">{t("École / Filière")}</th>
                  <th className="py-2.5 pr-3">{t("Rôle")}</th>
                  <th className="py-2.5 pr-3">{t("Statut")}</th>
                  <th className="py-2.5 text-right">{t("Actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2.5">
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
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 dark:text-white truncate">
                            {u.firstName} {u.lastName}
                          </p>
                          <p className="font-mono-code text-[11px] text-slate-500 truncate">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 pr-3 text-slate-600 dark:text-slate-300">
                      <p className="font-semibold truncate max-w-[200px]">{u.schoolName || "—"}</p>
                      <p className="text-[11px] text-slate-400 truncate max-w-[200px]">
                        {[u.programme, u.niveau].filter(Boolean).join(" • ") || u.organization || ""}
                      </p>
                    </td>
                    <td className="py-3 pr-3">
                      <StatusBadge tone={roleBadgeTone(u.role)}>{t(u.roleLabel)}</StatusBadge>
                    </td>
                    <td className="py-3 pr-3">
                      <StatusBadge tone={u.isActive ? "emerald" : "rose"}>
                        {u.isActive ? t("Actif") : t("Suspendu")}
                      </StatusBadge>
                    </td>
                    <td className="py-3 text-right">
                      {allowUserCrud ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditUser(u)}
                            title={t("Modifier")}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#0F2744] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await adminResetUserPassword(u.id);
                              if (res.receipt) setActiveReceipt(res.receipt);
                            }}
                            title={t("Réinitialiser le mot de passe et envoyer par email")}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#0D9488] cursor-pointer"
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
                                  schoolId: u.schoolId,
                                  schoolName: u.schoolName,
                                  programme: u.programme,
                                  niveau: u.niveau,
                                  organization: u.organization,
                                  managedClubIds: u.managedClubIds,
                                  isActive: !u.isActive,
                                })
                              }
                              title={u.isActive ? t("Suspendre") : t("Réactiver")}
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
                              title={t("Supprimer")}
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

      {/* TAB: SCHOOLS */}
      {tab === "schools" && (
        <section className="space-y-4">
          {schools.length === 0 ? (
            <EmptyStateCard
              icon={<Building2 className="w-6 h-6" />}
              title={t("Aucune école IUGEE enregistrée")}
              description={t("Ajoutez ici les écoles réelles du groupe IUGEE à Yaoundé (ex. KEYCE Informatique & IA, Management, Arts/Design, Santé...) pour cloisonner les utilisateurs et mesurer la diversité inter-écoles.")}
              action={
                allowSchoolCrud ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSchool(null);
                      setShowSchoolModal(true);
                    }}
                    className="rounded-xl bg-[#0D9488] hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    {t("Enregistrer la première école")}
                  </button>
                ) : undefined
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {schools.map((s) => (
                <div key={s.id} className="surface-card rounded-2xl p-5 space-y-3 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <StatusBadge tone="navy">{s.code}</StatusBadge>
                      <StatusBadge tone="teal">{s.campus}</StatusBadge>
                    </div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">{s.name}</h3>
                    <p className="text-xs text-slate-500 leading-relaxed">{s.description || t("Aucune description renseignée.")}</p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                    <span className="text-slate-500">
                      {t("~{n} étudiants", { n: s.studentCountEstimate })}
                    </span>
                    {allowSchoolCrud && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSchool(s);
                            setSchoolForm({
                              code: s.code,
                              name: s.name,
                              campus: s.campus,
                              description: s.description,
                              directorName: s.directorName,
                              studentCountEstimate: String(s.studentCountEstimate),
                            });
                            setShowSchoolModal(true);
                          }}
                          className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          title={t("Modifier")}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {(currentUser.role === "super_admin" || currentUser.role === "institution_admin") && (
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(t("Supprimer l'école {name} ?", { name: s.name }))) {
                                adminDeleteSchool(s.id);
                              }
                            }}
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                            title={t("Supprimer")}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB: DISCIPLINARY CASES (Institutional, human decision only) */}
      {tab === "discipline" && allowDiscipline && (
        <section className="space-y-4">
          <div className="surface-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-l-4 border-l-amber-500">
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <strong className="text-slate-900 dark:text-white">{t("Principe d'équité IUGEE LIFE :")}</strong>{" "}
              {t("aucune sanction automatique n'est générée depuis un scan QR. Tout dossier nécessite une vérification humaine, une règle explicite et une voie de recours.")}
            </p>
            <button
              type="button"
              onClick={() => setShowDiscForm((v) => !v)}
              className="shrink-0 rounded-xl bg-[#0F2744] hover:bg-[#0D9488] text-white px-4 py-2 text-xs font-bold cursor-pointer"
            >
              {t("Ouvrir un dossier")}
            </button>
          </div>

          {showDiscForm && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await openDisciplinaryCase(discForm);
                setDiscForm({ studentName: "", policyRef: "Charte IUGEE LIFE — Activité obligatoire", reason: "" });
                setShowDiscForm(false);
              }}
              className="surface-card rounded-2xl p-5 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input required placeholder={t("Nom de l'étudiant concerné")} value={discForm.studentName} onChange={(e) => setDiscForm({ ...discForm, studentName: e.target.value })} className={inputClass} />
                <input required placeholder={t("Référence de règle validée")} value={discForm.policyRef} onChange={(e) => setDiscForm({ ...discForm, policyRef: e.target.value })} className={inputClass} />
              </div>
              <textarea required rows={2} placeholder={t("Faits constatés et motif d'ouverture...")} value={discForm.reason} onChange={(e) => setDiscForm({ ...discForm, reason: e.target.value })} className={inputClass} />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowDiscForm(false)} className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-bold cursor-pointer">{t("Annuler")}</button>
                <button type="submit" className="rounded-xl bg-[#0D9488] text-white px-4 py-1.5 text-xs font-bold cursor-pointer">{t("Enregistrer")}</button>
              </div>
            </form>
          )}

          {disciplinaryCases.length === 0 ? (
            <EmptyStateCard
              icon={<Scale className="w-6 h-6" />}
              title={t("Aucun dossier disciplinaire ouvert")}
              description={t("Les dossiers ne sont ouverts que manuellement selon une règle validée et après vérification humaine.")}
            />
          ) : (
            <div className="space-y-3">
              {disciplinaryCases.map((d) => (
                <div key={d.id} className="surface-card rounded-2xl p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <code className="font-mono-code text-xs font-bold text-[#0F2744] dark:text-teal-300">{d.reference}</code>
                      <StatusBadge tone={d.state === "dismissed" || d.state === "closed" ? "emerald" : "amber"}>{d.state}</StatusBadge>
                    </div>
                    <span className="text-[11px] text-slate-400">{formatDateFr(d.createdAt, true)}</span>
                  </div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{d.studentName} — {d.policyRef}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{d.reason}</p>
                  {(currentUser.role === "super_admin" || currentUser.role === "institution_admin") && (
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      {(["under_review", "warning", "dismissed", "closed"] as DisciplinaryState[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => updateDisciplinaryCase(d.id, st, `Décision humaine : ${st}`)}
                          className="rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#0D9488] px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB: AUDIT LOG */}
      {tab === "audit" && (
        <div className="space-y-5">
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard label={t("Événements tracés")} value={severityCounts.all} hint={t("Journal append-only")} icon={<Activity className="w-5 h-5" />} accent="navy" />
            <StatCard label={t("Opérations financières")} value={severityCounts.finance} hint={t("Dépenses & contre-passations")} icon={<Wallet className="w-5 h-5" />} accent="amber" />
            <StatCard label={t("Gouvernance")} value={severityCounts.governance} hint={t("Clubs, écoles & modération")} icon={<ShieldCheck className="w-5 h-5" />} accent="teal" />
            <StatCard label={t("Sécurité")} value={severityCounts.security} hint={t("Accès, rôles & verrouillages")} icon={<ShieldAlert className="w-5 h-5" />} accent="violet" />
          </section>

          <section className="surface-card rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input value={auditQuery} onChange={(e) => setAuditQuery(e.target.value)} placeholder={t("Filtrer le journal d'audit...")} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-9 pr-3 py-2 text-xs outline-none focus:border-[#0D9488]" />
              </div>
              <button type="button" onClick={exportAuditCsv} className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2744] hover:bg-[#0D9488] text-white px-4 py-2 text-xs font-bold cursor-pointer">
                <FileSpreadsheet className="w-3.5 h-3.5" />
                {t("Export CSV")}
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {(["all", "finance", "governance", "security", "info"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setSeverityFilter(k)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    severityFilter === k ? "bg-[#0F2744] text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {k} ({severityCounts[k]})
                </button>
              ))}
            </div>

            <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
              {filteredLogs.map((log) => {
                const st = severityStyle(log.severity);
                return (
                  <div key={log.id} className={`rounded-2xl border border-slate-200 dark:border-slate-800 border-l-4 ${st.border} p-4 bg-white dark:bg-slate-900/50`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`h-2 w-2 rounded-full ${st.dot}`} />
                          <code className="font-mono-code text-xs font-bold text-[#0F2744] dark:text-teal-300">{log.action}</code>
                          <StatusBadge tone={st.badge}>{st.label}</StatusBadge>
                          <span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-mono-code text-slate-500">
                            {log.entityType} #{log.entityId}
                          </span>
                        </div>
                        <p className="text-xs text-slate-700 dark:text-slate-200">{log.summary}</p>
                      </div>
                      <div className="sm:text-right text-[11px] shrink-0">
                        <p className="font-bold text-slate-900 dark:text-white">{log.actorName}</p>
                        <p className="font-mono-code text-slate-500">{formatDateFr(log.timestamp, true)}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB: DATABASE & EMAIL OUTBOX */}
      {tab === "workspace" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="surface-card rounded-3xl p-6 space-y-5">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Database className="w-5 h-5 text-[#0D9488]" />
                  {t("Base PostgreSQL & Environnements")}
                </h2>
                <StatusBadge tone={dbStatus === "connected" ? "emerald" : "amber"}>
                  {dbStatus === "connected" ? t("PostgreSQL connecté") : t("Base non connectée")}
                </StatusBadge>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                {t("La base en ligne reste neutre et synchronisée en temps réel entre PC et téléphone. Aucune donnée fictive n'y est injectée.")}
              </p>
            </div>

            {canUseDevMode && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setDataMode("production")}
                  className={`rounded-2xl border p-4 text-left space-y-1.5 cursor-pointer ${
                    dataMode === "production"
                      ? "border-[#0F2744] bg-slate-50 dark:bg-slate-800/60 ring-2 ring-[#0F2744]/15"
                      : "border-slate-200 dark:border-slate-800"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold">{t("Base PostgreSQL réelle")}</span>
                    {dataMode === "production" && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                  </div>
                  <p className="text-[11px] text-slate-500">{t("Données officielles partagées sur tous les appareils.")}</p>
                </button>
                <button
                  type="button"
                  onClick={() => setDataMode("dev_test")}
                  className={`rounded-2xl border p-4 text-left space-y-1.5 cursor-pointer ${
                    dataMode === "dev_test"
                      ? "border-[#0D9488] bg-teal-50/60 dark:bg-teal-950/30 ring-2 ring-[#0D9488]/20"
                      : "border-slate-200 dark:border-slate-800"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold">{t("Mode Test Dev (local)")}</span>
                    {dataMode === "dev_test" && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                  </div>
                  <p className="text-[11px] text-slate-500">{t("Sandbox 20 clubs / 10 rôles / 4 écoles (zéro impact BD).")}</p>
                </button>
              </div>
            )}

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2">
              {dataMode === "production" && (
                <button type="button" onClick={() => { refreshFromServer(); pushToast({ tone: "info", title: t("Synchronisé depuis PostgreSQL") }); }} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-bold cursor-pointer">
                  <Database className="w-3.5 h-3.5 text-[#0D9488]" />
                  {t("Synchroniser")}
                </button>
              )}
              <button type="button" onClick={exportBackupJson} className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2744] hover:bg-[#0D9488] text-white px-4 py-2 text-xs font-bold cursor-pointer">
                <Download className="w-3.5 h-3.5" />
                {t("Export JSON")}
              </button>
              {canUseDevMode && (
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(t("Réinitialiser les données opérationnelles (les comptes et écoles sont conservés) ?"))) {
                      resetCurrentWorkspace();
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-amber-500 px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t("Réinitialiser")}
                </button>
              )}
            </div>
          </div>

          <div className="surface-card rounded-3xl p-6 space-y-4">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Mail className="w-5 h-5 text-[#0D9488]" />
              {t("Historique des emails envoyés ({n})", { n: emailReceipts.length })}
            </h2>
            {emailReceipts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-500">
                {t("Aucun email d'identifiants encore émis dans cet espace.")}
              </div>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto">
                {emailReceipts.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setActiveReceipt(r)}
                    className="w-full text-left rounded-xl border border-slate-200 dark:border-slate-800 p-3 hover:border-[#0D9488] flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{r.recipientName} ({r.to})</p>
                      <p className="text-[11px] text-slate-500 truncate">{r.subject}</p>
                    </div>
                    <StatusBadge tone={r.delivered ? "emerald" : "teal"}>
                      {r.delivered ? t("Envoyé ({mode})", { mode: r.deliveryMode }) : t("Aperçu")}
                    </StatusBadge>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* CREATE USER MODAL */}
      {showCreateUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setShowCreateUser(false)} />
          <form onSubmit={handleCreateUser} className="relative z-10 w-full max-w-lg rounded-3xl surface-card p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-extrabold">{t("Créer un compte utilisateur")}</h3>
                <p className="text-xs text-slate-500">{t("Un mot de passe sécurisé est généré et envoyé automatiquement par Gmail SMTP.")}</p>
              </div>
              <button type="button" onClick={() => setShowCreateUser(false)} className="p-1.5 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 block"><span className="text-xs font-bold">{t("Prénom")} *</span><input required value={createUserForm.firstName} onChange={(e) => setCreateUserForm({ ...createUserForm, firstName: e.target.value })} className={inputClass} /></label>
              <label className="space-y-1 block"><span className="text-xs font-bold">{t("Nom")} *</span><input required value={createUserForm.lastName} onChange={(e) => setCreateUserForm({ ...createUserForm, lastName: e.target.value })} className={inputClass} /></label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1 block"><span className="text-xs font-bold">{t("Email")} *</span><input type="email" required value={createUserForm.email} onChange={(e) => setCreateUserForm({ ...createUserForm, email: e.target.value })} className={inputClass} /></label>
              <label className="space-y-1 block">
                <span className="text-xs font-bold">{t("Rôle")} *</span>
                <select value={createUserForm.role} onChange={(e) => setCreateUserForm({ ...createUserForm, role: e.target.value as UserRole })} className={inputClass}>
                  {ALL_ROLES.filter((r) => r !== "super_admin" || currentUser.role === "super_admin").map((r) => (
                    <option key={r} value={r}>{t(ROLE_LABELS[r])}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1 block">
                <span className="text-xs font-bold">{t("École IUGEE")}</span>
                <select value={createUserForm.schoolId} onChange={(e) => setCreateUserForm({ ...createUserForm, schoolId: e.target.value })} className={inputClass}>
                  <option value="">{t("Inter-écoles / Non rattaché")}</option>
                  {schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </label>
              <label className="space-y-1 block"><span className="text-xs font-bold">{t("Filière / Service")}</span><input value={createUserForm.programme} onChange={(e) => setCreateUserForm({ ...createUserForm, programme: e.target.value })} className={inputClass} /></label>
            </div>
            <label className="flex items-center gap-2 rounded-xl bg-slate-50 dark:bg-slate-900 p-3 text-xs font-medium cursor-pointer">
              <input type="checkbox" checked={createUserForm.sendEmail} onChange={(e) => setCreateUserForm({ ...createUserForm, sendEmail: e.target.checked })} className="accent-[#0D9488]" />
              {t("Envoyer automatiquement les identifiants initiaux par email")}
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowCreateUser(false)} className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-bold cursor-pointer">{t("Annuler")}</button>
              <button type="submit" disabled={submitting} className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] text-white px-5 py-2 text-xs font-bold cursor-pointer">
                <Mail className="w-3.5 h-3.5" />
                {submitting ? t("Création...") : t("Créer & envoyer")}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* EDIT USER MODAL */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setEditingUser(null)} />
          <form onSubmit={handleEditUser} className="relative z-10 w-full max-w-lg rounded-3xl surface-card p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-lg font-extrabold">{t("Modifier le compte")}</h3>
              <button type="button" onClick={() => setEditingUser(null)} className="p-1.5 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input required value={editUserForm.firstName} onChange={(e) => setEditUserForm({ ...editUserForm, firstName: e.target.value })} className={inputClass} />
              <input required value={editUserForm.lastName} onChange={(e) => setEditUserForm({ ...editUserForm, lastName: e.target.value })} className={inputClass} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input type="email" required value={editUserForm.email} onChange={(e) => setEditUserForm({ ...editUserForm, email: e.target.value })} className={inputClass} />
              <select value={editUserForm.role} onChange={(e) => setEditUserForm({ ...editUserForm, role: e.target.value as UserRole })} className={inputClass}>
                {ALL_ROLES.filter((r) => r !== "super_admin" || currentUser.role === "super_admin").map((r) => (
                  <option key={r} value={r}>{t(ROLE_LABELS[r])}</option>
                ))}
              </select>
            </div>
            <select value={editUserForm.schoolId} onChange={(e) => setEditUserForm({ ...editUserForm, schoolId: e.target.value })} className={inputClass}>
              <option value="">{t("Inter-écoles / Non rattaché")}</option>
              {schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input type="checkbox" checked={editUserForm.isActive} onChange={(e) => setEditUserForm({ ...editUserForm, isActive: e.target.checked })} className="accent-[#0D9488]" />
              {t("Compte actif (autorisé à se connecter)")}
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingUser(null)} className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-bold cursor-pointer">{t("Annuler")}</button>
              <button type="submit" disabled={submitting} className="rounded-xl bg-[#0F2744] hover:bg-[#0D9488] text-white px-5 py-2 text-xs font-bold cursor-pointer">{t("Enregistrer")}</button>
            </div>
          </form>
        </div>
      )}

      {/* SCHOOL MODAL */}
      {showSchoolModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setShowSchoolModal(false)} />
          <form onSubmit={handleSaveSchool} className="relative z-10 w-full max-w-md rounded-3xl surface-card p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-lg font-extrabold">{editingSchool ? t("Modifier l'école") : t("Ajouter une école IUGEE")}</h3>
              <button type="button" onClick={() => setShowSchoolModal(false)} className="p-1.5 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <label className="space-y-1 block">
                <span className="text-xs font-bold">{t("Code")} *</span>
                <input required disabled={Boolean(editingSchool)} placeholder="KEYCE" value={schoolForm.code} onChange={(e) => setSchoolForm({ ...schoolForm, code: e.target.value })} className={inputClass} />
              </label>
              <label className="space-y-1 block col-span-2">
                <span className="text-xs font-bold">{t("Campus")}</span>
                <input value={schoolForm.campus} onChange={(e) => setSchoolForm({ ...schoolForm, campus: e.target.value })} className={inputClass} />
              </label>
            </div>
            <label className="space-y-1 block">
              <span className="text-xs font-bold">{t("Nom officiel")} *</span>
              <input required placeholder="KEYCE Informatique & IA" value={schoolForm.name} onChange={(e) => setSchoolForm({ ...schoolForm, name: e.target.value })} className={inputClass} />
            </label>
            <label className="space-y-1 block">
              <span className="text-xs font-bold">{t("Description")}</span>
              <textarea rows={2} value={schoolForm.description} onChange={(e) => setSchoolForm({ ...schoolForm, description: e.target.value })} className={inputClass} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 block">
                <span className="text-xs font-bold">{t("Référent / Direction")}</span>
                <input value={schoolForm.directorName} onChange={(e) => setSchoolForm({ ...schoolForm, directorName: e.target.value })} className={inputClass} />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-bold">{t("Effectif estimé")}</span>
                <input type="number" min={0} value={schoolForm.studentCountEstimate} onChange={(e) => setSchoolForm({ ...schoolForm, studentCountEstimate: e.target.value })} className={inputClass} />
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowSchoolModal(false)} className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-bold cursor-pointer">{t("Annuler")}</button>
              <button type="submit" disabled={submitting} className="rounded-xl bg-[#0D9488] text-white px-5 py-2 text-xs font-bold cursor-pointer">{t("Enregistrer")}</button>
            </div>
          </form>
        </div>
      )}

      {/* EMAIL RECEIPT MODAL */}
      {activeReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setActiveReceipt(null)} />
          <div className="relative z-10 w-full max-w-lg rounded-3xl surface-card p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <StatusBadge tone={activeReceipt.delivered ? "emerald" : "teal"}>
                  {activeReceipt.delivered ? t("Email envoyé via {mode}", { mode: activeReceipt.deliveryMode }) : t("Aperçu prêt")}
                </StatusBadge>
                <h3 className="text-base font-extrabold mt-2">{activeReceipt.subject}</h3>
              </div>
              <button type="button" onClick={() => setActiveReceipt(null)} className="p-1.5 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-900 p-4 space-y-1.5 text-xs">
              <div className="flex justify-between gap-2"><span className="text-slate-500">{t("Destinataire")}</span><span className="font-mono-code font-bold">{activeReceipt.to}</span></div>
              <div className="flex justify-between gap-2"><span className="text-slate-500">{t("Mot de passe initial")}</span><code className="rounded bg-teal-100 dark:bg-teal-500/20 px-2 py-0.5 font-mono-code font-bold text-[#0F766E] dark:text-teal-300">{activeReceipt.initialPassword}</code></div>
            </div>
            <pre className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3.5 text-[11px] whitespace-pre-wrap font-sans max-h-48 overflow-y-auto">{activeReceipt.body}</pre>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => { navigator.clipboard?.writeText(activeReceipt.body); pushToast({ tone: "success", title: t("Copié") }); }} className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] text-white px-4 py-2 text-xs font-bold cursor-pointer"><Copy className="w-3.5 h-3.5" />{t("Copier")}</button>
              <button type="button" onClick={() => setActiveReceipt(null)} className="rounded-xl bg-[#0F2744] text-white px-4 py-2 text-xs font-bold cursor-pointer">{t("Fermer")}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
