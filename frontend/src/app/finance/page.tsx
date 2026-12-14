"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Lock,
  Plus,
  RotateCcw,
  ShieldAlert,
  Wallet,
  WifiOff,
} from "lucide-react";
import { useKeyceLife } from "@/context/KeyceLifeContext";
import { useI18n } from "@/i18n/I18nContext";
import { BudgetStackedBar } from "@/components/BrandSvgs";
import { PageHeader, StatusBadge, expenseStatusMeta } from "@/components/UiPrimitives";
import {
  canApproveExpense,
  canManageFinance,
  canReviewExpense,
  canViewClubFinance,
  formatDateFr,
  formatFcfa,
} from "@/lib/rules";

export default function FinancePage() {
  const { t } = useI18n();
  const {
    currentUser,
    isOnline,
    clubs,
    budgets,
    expenses,
    transactions,
    submitExpense,
    reviewExpense,
    decideExpense,
    payExpense,
    correctTransaction,
    pushToast,
  } = useKeyceLife();

  const [tab, setTab] = useState<"expenses" | "budgets" | "ledger">("expenses");
  const [showNewForm, setShowNewForm] = useState(false);
  const [commentByExp, setCommentByExp] = useState<Record<string, string>>({});
  const [receiptByExp, setReceiptByExp] = useState<Record<string, string>>({});
  const [correctionTxId, setCorrectionTxId] = useState<string | null>(null);
  const [correctionReason, setCorrectionReason] = useState("");

  const allowedClubs = useMemo(
    () => clubs.filter((c) => c.status === "active" && canViewClubFinance(currentUser, c.id)),
    [clubs, currentUser]
  );

  const [form, setForm] = useState({
    clubId: allowedClubs[0]?.id ?? "club-ai-lab",
    budgetLine: "Matériel & Atelier",
    activityName: "",
    purpose: "",
    amountFcfa: "35000",
    quoteReference: "",
  });

  const hasAccess = canManageFinance(currentUser.role);
  const visibleBudgets = useMemo(
    () => budgets.filter((b) => canViewClubFinance(currentUser, b.clubId)),
    [budgets, currentUser]
  );
  const visibleExpenses = useMemo(
    () => expenses.filter((e) => canViewClubFinance(currentUser, e.clubId)),
    [expenses, currentUser]
  );
  const visibleTransactions = useMemo(
    () => transactions.filter((tItem) => canViewClubFinance(currentUser, tItem.clubId)),
    [transactions, currentUser]
  );

  if (!hasAccess) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow={t("Confidentialité & Périmètre RBAC")}
          title={t("Finances & Traçabilité Budgétaire")}
          subtitle={t(
            "Les données financières des clubs sont accessibles uniquement aux trésoriers, présidents (pour leur club), à la coordinatrice, au BDE et au super administrateur."
          )}
        />
        <div className="surface-card rounded-3xl p-8 max-w-2xl space-y-4 border-l-4 border-l-[#172554]">
          <div className="flex items-center gap-3 text-[#172554] dark:text-cyan-300">
            <Lock className="w-6 h-6" />
            <h2 className="text-lg font-extrabold">
              {t("Accès restreint pour le rôle {role}", { role: t(currentUser.roleLabel) })}
            </h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {t(
              "Conformément aux règles de sécurité de la section 2 et de la section 12 du cahier des charges, un étudiant ou un intervenant externe ne peut pas consulter les finances privées des clubs. Basculez vers le rôle Trésorier de club, Coordinatrice ou BDE / Président depuis le menu en haut à droite pour tester le circuit complet de dépenses."
            )}
          </p>
        </div>
      </div>
    );
  }

  const selectedBudget = visibleBudgets.find((b) => b.clubId === form.clubId);
  const selectedRemaining = selectedBudget
    ? selectedBudget.approvedFcfa - selectedBudget.committedFcfa - selectedBudget.paidFcfa
    : 0;
  const formOverBudget = Number(form.amountFcfa) > selectedRemaining;

  const exportLedgerCsv = () => {
    const rows = [
      [t("Référence"), t("Club"), t("Type"), t("Montant FCFA"), t("Description"), t("Validé par"), t("Date")],
      ...visibleTransactions.map((tx) => [
        tx.reference,
        tx.clubName,
        tx.type,
        tx.amountFcfa,
        t(tx.description),
        tx.verifiedByName,
        tx.occurredAt,
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "grand-livre-keyce-life.csv";
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ tone: "success", title: t("Grand livre exporté en CSV") });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Traçabilité financière stricte • Zéro suppression silencieuse")}
        title={t("Finances, Budgets & Approbations")}
        subtitle={t(
          "Circuit complet : Demande → Examen Coordinatrice → Validation BDE (anti auto-approbation) → Paiement & justificatif → Clôture. Toute annulation passe par une écriture corrective auditée."
        )}
        actions={
          <div className="flex flex-wrap gap-2">
            {(["expenses", "budgets", "ledger"] as const).map((tabKey) => (
              <button
                key={tabKey}
                type="button"
                onClick={() => setTab(tabKey)}
                className={`rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
                  tab === tabKey ? "bg-[#172554] text-white" : "surface-card text-slate-700 dark:text-slate-200"
                }`}
              >
                {tabKey === "expenses"
                  ? t("Demandes ({n})", { n: visibleExpenses.length })
                  : tabKey === "budgets"
                  ? t("Budgets ({n})", { n: visibleBudgets.length })
                  : t("Grand Livre ({n})", { n: visibleTransactions.length })}
              </button>
            ))}
            <button
              type="button"
              disabled={!isOnline}
              onClick={() => setShowNewForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#6D28D9] disabled:opacity-40 hover:bg-violet-700 text-white px-4 py-2 text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t("Nouvelle demande")}
            </button>
          </div>
        }
      />

      {!isOnline && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-300 dark:border-rose-500/40 p-4 flex items-center gap-3 text-rose-800 dark:text-rose-200 text-xs font-semibold">
          <WifiOff className="w-5 h-5 shrink-0" />
          <span>
            {t(
              "Mode hors ligne détecté : conformément à la section 11 (Sécurité PWA), toute création, approbation, paiement ou écriture corrective financière est verrouillée jusqu'au retour de la connexion."
            )}
          </span>
        </div>
      )}

      {showNewForm && isOnline && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitExpense({
              clubId: form.clubId,
              budgetLine: form.budgetLine,
              activityName: form.activityName,
              purpose: form.purpose,
              amountFcfa: Number(form.amountFcfa),
              quoteReference: form.quoteReference,
            });
            setShowNewForm(false);
            setForm({ ...form, activityName: "", purpose: "", quoteReference: "" });
          }}
          className="surface-card rounded-2xl p-6 space-y-4 border-l-4 border-l-[#6D28D9]"
        >
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            {t("Soumettre une demande de dépense")}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="space-y-1 block">
              <span className="text-xs font-bold">{t("Club concerné")} *</span>
              <select
                id="exp-club"
                name="clubId"
                value={form.clubId}
                onChange={(e) => setForm({ ...form, clubId: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
              >
                {allowedClubs.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1 block">
              <span className="text-xs font-bold">{t("Ligne budgétaire")} *</span>
              <input
                id="exp-line"
                name="budgetLine"
                required
                value={form.budgetLine}
                onChange={(e) => setForm({ ...form, budgetLine: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-xs font-bold">{t("Montant exact (FCFA)")} *</span>
              <input
                id="exp-amount"
                name="amountFcfa"
                required
                type="number"
                min={100}
                value={form.amountFcfa}
                onChange={(e) => setForm({ ...form, amountFcfa: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-mono-code"
              />
            </label>
          </div>

          {selectedBudget && formOverBudget && (
            <div className="rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-300 dark:border-amber-500/40 p-3 flex items-center gap-2 text-xs text-amber-800 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                {t(
                  "Alerte dépassement budgétaire : solde disponible sur {club} = {amount}. La coordinatrice et le BDE seront alertés.",
                  { club: selectedBudget.clubName, amount: formatFcfa(selectedRemaining) }
                )}
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1 block">
              <span className="text-xs font-bold">{t("Activité rattachée")} *</span>
              <input
                id="exp-activity"
                name="activityName"
                required
                value={form.activityName}
                onChange={(e) => setForm({ ...form, activityName: e.target.value })}
                placeholder={t("Ex : Atelier Prototypage Arduino")}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-xs font-bold">{t("Référence devis (2 devis recommandés)")} *</span>
              <input
                id="exp-quote"
                name="quoteReference"
                required
                value={form.quoteReference}
                onChange={(e) => setForm({ ...form, quoteReference: e.target.value })}
                placeholder={t("Ex : DEVIS-2026-044")}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-mono-code"
              />
            </label>
          </div>
          <label className="space-y-1 block">
            <span className="text-xs font-bold">{t("Motif détaillé")} *</span>
            <textarea
              id="exp-purpose"
              name="purpose"
              required
              rows={2}
              value={form.purpose}
              onChange={(e) => setForm({ ...form, purpose: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-bold cursor-pointer"
            >
              {t("Annuler")}
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#0891B2] text-white px-4 py-2 text-xs font-bold cursor-pointer"
            >
              {t("Soumettre au circuit d'approbation")}
            </button>
          </div>
        </form>
      )}

      {tab === "expenses" && (
        <div className="space-y-4">
          {visibleExpenses.map((exp) => {
            const st = expenseStatusMeta(exp.status);
            const reviewCheck = canReviewExpense(currentUser, exp);
            const approveCheck = canApproveExpense(currentUser, exp);
            const isSelfInitiated = exp.requestedById === currentUser.id;
            const clubBudget = budgets.find((b) => b.clubId === exp.clubId);
            const overBudget =
              clubBudget &&
              exp.status !== "closed" &&
              exp.status !== "paid" &&
              exp.amountFcfa > clubBudget.approvedFcfa - clubBudget.committedFcfa - clubBudget.paidFcfa;

            return (
              <div key={exp.id} className="surface-card rounded-2xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge tone="navy">{exp.clubName}</StatusBadge>
                      <StatusBadge tone={st.tone}>{st.label}</StatusBadge>
                      {overBudget && <StatusBadge tone="rose">{t("Dépassement signalé")}</StatusBadge>}
                      {isSelfInitiated && (
                        <StatusBadge tone="amber">
                          <ShieldAlert className="w-3 h-3" /> {t("Initiée par vous (auto-approbation verrouillée)")}
                        </StatusBadge>
                      )}
                    </div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                      {t(exp.activityName)} —{" "}
                      <span className="font-mono-code text-[#6D28D9] dark:text-cyan-300">
                        {formatFcfa(exp.amountFcfa)}
                      </span>
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{t(exp.purpose)}</p>
                    <p className="text-[11px] text-slate-500">
                      {t("Ligne :")} <strong>{t(exp.budgetLine)}</strong> • {t("Initiateur :")}{" "}
                      <strong>{exp.requestedByName}</strong> • {t("Devis :")}{" "}
                      <span className="font-mono-code">{exp.quoteReference}</span> • {formatDateFr(exp.createdAt)}
                    </p>
                  </div>
                </div>

                {/* Traceability trail */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-2.5">
                    <span className="font-bold text-slate-500 block">{t("1. Avis Coordinatrice")}</span>
                    <span className="text-slate-800 dark:text-slate-200">
                      {exp.reviewedByName
                        ? `${exp.reviewedByName} : ${t(exp.coordinatorComment ?? "")}`
                        : t("En attente d'examen")}
                    </span>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-2.5">
                    <span className="font-bold text-slate-500 block">{t("2. Décision BDE")}</span>
                    <span className="text-slate-800 dark:text-slate-200">
                      {exp.approvedByName
                        ? `${exp.approvedByName} : ${t(exp.approvalComment ?? "")}`
                        : t("En attente de validation")}
                    </span>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-2.5">
                    <span className="font-bold text-slate-500 block">{t("3. Paiement & Justificatif")}</span>
                    <span className="font-mono-code text-slate-800 dark:text-slate-200">
                      {exp.receiptReference
                        ? t("Clôturée ({ref})", { ref: exp.receiptReference })
                        : exp.status === "paid"
                        ? t("Payée, justificatif attendu")
                        : t("Non décaissée")}
                    </span>
                  </div>
                </div>

                {/* Workflow Action Controls */}
                {exp.status !== "closed" && exp.status !== "rejected" && (
                  <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                    {(reviewCheck.allowed || approveCheck.allowed) && (
                      <input
                        id={`exp-comment-${exp.id}`}
                        name={`comment-${exp.id}`}
                        value={commentByExp[exp.id] ?? ""}
                        onChange={(e) => setCommentByExp({ ...commentByExp, [exp.id]: e.target.value })}
                        placeholder={t("Commentaire de contrôle ou de décision...")}
                        className="flex-1 min-w-[200px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
                      />
                    )}

                    {reviewCheck.allowed && (
                      <button
                        type="button"
                        disabled={!isOnline}
                        onClick={() => reviewExpense(exp.id, commentByExp[exp.id] ?? "")}
                        className="rounded-xl bg-[#0891B2] disabled:opacity-40 hover:bg-cyan-700 text-white px-3.5 py-2 text-xs font-bold cursor-pointer"
                      >
                        {t("Recommander au BDE")}
                      </button>
                    )}

                    {approveCheck.allowed && (
                      <>
                        <button
                          type="button"
                          disabled={!isOnline}
                          onClick={() => decideExpense(exp.id, "approve", commentByExp[exp.id] ?? "")}
                          className="rounded-xl bg-emerald-600 disabled:opacity-40 hover:bg-emerald-700 text-white px-3.5 py-2 text-xs font-bold cursor-pointer"
                        >
                          {t("Approuver la dépense")}
                        </button>
                        <button
                          type="button"
                          disabled={!isOnline}
                          onClick={() => decideExpense(exp.id, "reject", commentByExp[exp.id] ?? "")}
                          className="rounded-xl bg-rose-600 disabled:opacity-40 hover:bg-rose-700 text-white px-3.5 py-2 text-xs font-bold cursor-pointer"
                        >
                          {t("Rejeter")}
                        </button>
                      </>
                    )}

                    {isSelfInitiated &&
                      (currentUser.role === "bde_president" || currentUser.role === "coordinator") &&
                      (exp.status === "submitted" || exp.status === "coordinator_recommended") && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
                          <Lock className="w-3.5 h-3.5" />
                          {t("Ségrégation des tâches : vous ne pouvez pas approuver une dépense que vous avez initiée.")}
                        </span>
                      )}

                    {exp.status === "approved" &&
                      (currentUser.role === "bde_president" || currentUser.role === "super_admin") && (
                        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                          <input
                            id={`exp-receipt-${exp.id}`}
                            name={`receipt-${exp.id}`}
                            value={receiptByExp[exp.id] ?? ""}
                            onChange={(e) => setReceiptByExp({ ...receiptByExp, [exp.id]: e.target.value })}
                            placeholder={t("Réf. facture / justificatif (ex: FACT-2026-102)")}
                            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-mono-code"
                          />
                          <button
                            type="button"
                            disabled={!isOnline}
                            onClick={() => payExpense(exp.id, receiptByExp[exp.id] ?? "")}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#172554] disabled:opacity-40 hover:bg-[#6D28D9] text-white px-3.5 py-2 text-xs font-bold cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {t("Enregistrer paiement & clôturer")}
                          </button>
                        </div>
                      )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === "budgets" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {visibleBudgets.map((b) => {
            const remaining = b.approvedFcfa - b.committedFcfa - b.paidFcfa;
            return (
              <div key={b.id} className="surface-card rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">{b.clubName}</h3>
                    <p className="text-xs text-slate-500">{t("Exercice {period}", { period: b.period })}</p>
                  </div>
                  <Wallet className="w-5 h-5 text-[#6D28D9]" />
                </div>
                <BudgetStackedBar approved={b.approvedFcfa} committed={b.committedFcfa} paid={b.paidFcfa} />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-2.5">
                    <span className="text-[10px] uppercase text-slate-400 block">{t("Approuvé")}</span>
                    <span className="font-mono-code font-bold">{formatFcfa(b.approvedFcfa)}</span>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-2.5">
                    <span className="text-[10px] uppercase text-slate-400 block">{t("Engagé")}</span>
                    <span className="font-mono-code font-bold text-amber-600">{formatFcfa(b.committedFcfa)}</span>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-2.5">
                    <span className="text-[10px] uppercase text-slate-400 block">{t("Payé")}</span>
                    <span className="font-mono-code font-bold text-emerald-600">{formatFcfa(b.paidFcfa)}</span>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-2.5">
                    <span className="text-[10px] uppercase text-slate-400 block">{t("Solde")}</span>
                    <span className={`font-mono-code font-bold ${remaining < 0 ? "text-rose-600" : "text-[#0891B2]"}`}>
                      {formatFcfa(remaining)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === "ledger" && (
        <div className="surface-card rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                {t("Grand Livre des Opérations Immuables")}
              </h2>
              <p className="text-xs text-slate-500">
                {t("Aucune écriture validée ne peut être effacée. Toute correction génère une écriture inverse traçable.")}
              </p>
            </div>
            <button
              type="button"
              onClick={exportLedgerCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#0891B2] px-3.5 py-2 text-xs font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {t("Exporter CSV")}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase text-[11px]">
                  <th className="py-2.5 pr-3">{t("Référence")}</th>
                  <th className="py-2.5 pr-3">{t("Club")}</th>
                  <th className="py-2.5 pr-3">{t("Description")}</th>
                  <th className="py-2.5 pr-3">{t("Montant")}</th>
                  <th className="py-2.5 pr-3">{t("Validé par")}</th>
                  <th className="py-2.5">{t("Action comptable")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {visibleTransactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-3 pr-3 font-mono-code font-bold text-[#172554] dark:text-cyan-300">
                      {tx.reference}
                    </td>
                    <td className="py-3 pr-3 font-semibold">{tx.clubName}</td>
                    <td className="py-3 pr-3 text-slate-600 dark:text-slate-300 max-w-sm">
                      {t(tx.description)}
                      <span className="block text-[10px] text-slate-400">{formatDateFr(tx.occurredAt, true)}</span>
                    </td>
                    <td
                      className={`py-3 pr-3 font-mono-code font-bold ${
                        tx.amountFcfa >= 0 ? "text-emerald-600" : "text-rose-600"
                      }`}
                    >
                      {tx.amountFcfa >= 0 ? "+" : ""}
                      {formatFcfa(tx.amountFcfa)}
                    </td>
                    <td className="py-3 pr-3 text-slate-500">{tx.verifiedByName}</td>
                    <td className="py-3">
                      {tx.type !== "correction" &&
                      (currentUser.role === "bde_president" || currentUser.role === "super_admin") ? (
                        correctionTxId === tx.id ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              id={`corr-reason-${tx.id}`}
                              name="correctionReason"
                              value={correctionReason}
                              onChange={(e) => setCorrectionReason(e.target.value)}
                              placeholder={t("Motif obligatoire...")}
                              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2 py-1 text-[11px]"
                            />
                            <button
                              type="button"
                              disabled={!isOnline}
                              onClick={() => {
                                correctTransaction(tx.id, correctionReason);
                                setCorrectionTxId(null);
                                setCorrectionReason("");
                              }}
                              className="rounded-lg bg-amber-600 text-white px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                            >
                              {t("Contre-passer")}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!isOnline}
                            onClick={() => setCorrectionTxId(tx.id)}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer disabled:opacity-40"
                          >
                            <RotateCcw className="w-3 h-3" /> {t("Écriture corrective")}
                          </button>
                        )
                      ) : (
                        <StatusBadge tone="slate">{t("Immuable")}</StatusBadge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
