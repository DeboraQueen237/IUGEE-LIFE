"use client";

import React, { useMemo, useState } from "react";
import {
  Box,
  Download,
  Lock,
  Plus,
  RotateCcw,
  Trash2,
  Wallet,
  WifiOff,
} from "lucide-react";
import { useIugeeLife } from "@/context/KeyceLifeContext";
import { useI18n } from "@/i18n/I18nContext";
import { BudgetStackedBar } from "@/components/BrandSvgs";
import { EmptyStateCard, PageHeader, StatusBadge, expenseStatusMeta } from "@/components/UiPrimitives";
import {
  canApproveExpense,
  canManageFinance,
  canReviewExpense,
  canViewClubFinance,
  formatDateFr,
  formatFcfa,
  INDICATIVE_QUARTERLY_BUDGET,
  INDICATIVE_STARTUP_BUDGET,
  INDICATIVE_STUDENT_CONTRIBUTION_FCFA,
  isGovernance,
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
    equipment,
    createBudget,
    deleteBudget,
    submitExpense,
    reviewExpense,
    decideExpense,
    payExpense,
    recordRevenueTransaction,
    correctTransaction,
    addEquipment,
    updateEquipment,
    deleteEquipment,
    pushToast,
  } = useIugeeLife();

  const [tab, setTab] = useState<"expenses" | "budgets" | "ledger" | "equipment" | "reference">("expenses");
  const [expForm, setExpForm] = useState({ clubId: clubs[0]?.id ?? "central", budgetLine: "Matériel & Atelier", vendor: "", activityName: "", purpose: "", amountFcfa: "25000", quoteReference: "" });
  const [budForm, setBudForm] = useState({ clubId: clubs[0]?.id ?? "central", period: "2026-2027 T1", approvedFcfa: "250000" });
  const [revForm, setRevForm] = useState({ clubId: clubs[0]?.id ?? "central", type: "institution_grant" as const, amountFcfa: "100000", description: "", paymentMethod: "Virement interne", receiptRef: "" });
  const [eqForm, setEqForm] = useState({ name: "", category: "audio" as const, custodianName: "", clubName: "Pool commun IUGEE", storageLocation: "", purchaseDate: new Date().toISOString().slice(0, 10), valueFcfa: "50000", condition: "good" as const, lendingStatus: "available" as const });

  const hasAccess = canManageFinance(currentUser.role);
  const canEditCentral = isGovernance(currentUser.role) || currentUser.role === "treasurer";

  const visibleBudgets = useMemo(() => budgets.filter((b) => canViewClubFinance(currentUser, b.clubId) || b.clubId === "central"), [budgets, currentUser]);
  const visibleExpenses = useMemo(() => expenses.filter((e) => canViewClubFinance(currentUser, e.clubId) || e.clubId === "central"), [expenses, currentUser]);
  const visibleTx = useMemo(() => transactions.filter((x) => canViewClubFinance(currentUser, x.clubId) || x.clubId === "central"), [transactions, currentUser]);

  if (!hasAccess) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow={t("Confidentialité RBAC")} title={t("Finances & Inventaire")} subtitle={t("Accès réservé à la trésorerie, gouvernance et responsables habilités.")} />
        <div className="surface-card rounded-3xl p-6 max-w-xl flex items-start gap-3 text-xs border-l-4 border-l-[#0F2744]">
          <Lock className="w-5 h-5 text-[#0F2744] shrink-0" />
          <p>{t("Votre rôle actuel ({role}) ne permet pas de consulter les finances.", { role: t(currentUser.roleLabel) })}</p>
        </div>
      </div>
    );
  }

  const inputClass = "w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs outline-none focus:border-[#0D9488]";

  const exportCsv = () => {
    const rows = [
      [t("Référence"), t("Club"), t("Type"), t("Montant FCFA"), t("Description"), t("Validé par"), t("Date")],
      ...visibleTx.map((tx) => [tx.reference, tx.clubName, tx.type, tx.amountFcfa, tx.description, tx.verifiedByName, tx.occurredAt]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `iugee-life-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ tone: "success", title: t("Grand livre exporté CSV") });
  };

  const startupTotal = INDICATIVE_STARTUP_BUDGET.reduce((s, x) => s + x.amountFcfa, 0);
  const quarterlyTotal = INDICATIVE_QUARTERLY_BUDGET.reduce((s, x) => s + x.amountFcfa, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Transparence & Ségrégation des Tâches")}
        title={t("Finances, Budgets & Équipements")}
        subtitle={t("Demandes, devis, approbations séparées, recettes, grand livre immuable (contre-passations) et inventaire du matériel mutualisé.")}
        actions={
          <div className="flex flex-wrap gap-2">
            {[
              { key: "expenses", label: t("Dépenses ({n})", { n: visibleExpenses.length }) },
              { key: "budgets", label: t("Budgets ({n})", { n: visibleBudgets.length }) },
              { key: "ledger", label: t("Grand Livre ({n})", { n: visibleTx.length }) },
              { key: "equipment", label: t("Matériel ({n})", { n: equipment.length }) },
              { key: "reference", label: t("Budget indicatif") },
            ].map((tb) => (
              <button key={tb.key} type="button" onClick={() => setTab(tb.key as typeof tab)} className={`rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer ${tab === tb.key ? "bg-[#0F2744] text-white" : "surface-card"}`}>
                {tb.label}
              </button>
            ))}
          </div>
        }
      />

      {!isOnline && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 p-4 flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-200">
          <WifiOff className="w-4 h-4 shrink-0" /> {t("Mode hors ligne — les écritures financières sont verrouillées.")}
        </div>
      )}

      {tab === "expenses" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={(e) => { e.preventDefault(); submitExpense({ ...expForm, amountFcfa: Number(expForm.amountFcfa) || 0 }); setExpForm({ ...expForm, activityName: "", purpose: "", quoteReference: "", vendor: "" }); }} className="lg:col-span-4 surface-card rounded-3xl p-5 space-y-3 h-fit">
            <h2 className="text-sm font-extrabold">{t("Nouvelle demande de dépense")}</h2>
            <select value={expForm.clubId} onChange={(e) => setExpForm({ ...expForm, clubId: e.target.value })} className={inputClass}>
              <option value="central">{t("Enveloppe commune IUGEE")}</option>
              {clubs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input required placeholder={t("Activité concernée")} value={expForm.activityName} onChange={(e) => setExpForm({ ...expForm, activityName: e.target.value })} className={inputClass} />
            <input placeholder={t("Fournisseur / prestataire")} value={expForm.vendor} onChange={(e) => setExpForm({ ...expForm, vendor: e.target.value })} className={inputClass} />
            <textarea required rows={2} placeholder={t("Objectif & justification")} value={expForm.purpose} onChange={(e) => setExpForm({ ...expForm, purpose: e.target.value })} className={inputClass} />
            <div className="grid grid-cols-2 gap-2">
              <input type="number" min={1} required value={expForm.amountFcfa} onChange={(e) => setExpForm({ ...expForm, amountFcfa: e.target.value })} className={inputClass} />
              <input required placeholder={t("Réf. devis")} value={expForm.quoteReference} onChange={(e) => setExpForm({ ...expForm, quoteReference: e.target.value })} className={inputClass} />
            </div>
            <button type="submit" disabled={!isOnline} className="w-full rounded-xl bg-[#0D9488] disabled:opacity-40 text-white py-2 text-xs font-bold cursor-pointer">{t("Soumettre")}</button>
          </form>

          <div className="lg:col-span-8 space-y-3">
            {visibleExpenses.length === 0 ? (
              <EmptyStateCard icon={<Wallet className="w-6 h-6" />} title={t("Aucune demande de dépense")} description={t("Soumettez votre première demande avec devis pour enclencher la validation séparée.")} />
            ) : (
              visibleExpenses.map((exp) => {
                const sm = expenseStatusMeta(exp.status);
                const rev = canReviewExpense(currentUser, exp);
                const app = canApproveExpense(currentUser, exp);
                return (
                  <div key={exp.id} className="surface-card rounded-2xl p-5 space-y-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-extrabold">{exp.activityName}</p>
                        <p className="text-[11px] text-slate-500">{exp.clubName} • {t("Demandé par")} {exp.requestedByName} • {exp.quoteReference}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono-code text-sm font-extrabold">{formatFcfa(exp.amountFcfa)}</p>
                        <StatusBadge tone={sm.tone}>{sm.label}</StatusBadge>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{exp.purpose}</p>
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      {rev.allowed && (
                        <button type="button" onClick={() => reviewExpense(exp.id, "Devis vérifié et conforme.")} className="rounded-lg bg-teal-600 text-white px-3 py-1 text-[11px] font-bold cursor-pointer">{t("Recommander")}</button>
                      )}
                      {app.allowed ? (
                        <>
                          <button type="button" onClick={() => decideExpense(exp.id, "approve", "Approuvée selon enveloppe.")} className="rounded-lg bg-emerald-600 text-white px-3 py-1 text-[11px] font-bold cursor-pointer">{t("Approuver")}</button>
                          <button type="button" onClick={() => decideExpense(exp.id, "reject", "Rejetée.")} className="rounded-lg bg-rose-600 text-white px-3 py-1 text-[11px] font-bold cursor-pointer">{t("Rejeter")}</button>
                        </>
                      ) : exp.requestedById === currentUser.id && ["submitted", "coordinator_recommended"].includes(exp.status) ? (
                        <StatusBadge tone="amber">{t("Auto-approbation bloquée")}</StatusBadge>
                      ) : null}
                      {canEditCentral && exp.status === "approved" && (
                        <button type="button" disabled={!isOnline} onClick={() => { const r = window.prompt(t("Référence facture / reçu :")); if (r) payExpense(exp.id, r); }} className="rounded-lg bg-[#0F2744] text-white px-3 py-1 text-[11px] font-bold cursor-pointer">{t("Payer & clôturer")}</button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {tab === "budgets" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {canEditCentral && (
            <form onSubmit={(e) => { e.preventDefault(); createBudget(budForm.clubId, budForm.period, Number(budForm.approvedFcfa) || 0); }} className="lg:col-span-4 surface-card rounded-3xl p-5 space-y-3 h-fit">
              <h2 className="text-sm font-extrabold">{t("Créer une enveloppe budgétaire")}</h2>
              <select value={budForm.clubId} onChange={(e) => setBudForm({ ...budForm, clubId: e.target.value })} className={inputClass}>
                <option value="central">{t("Enveloppe commune IUGEE")}</option>
                {clubs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <input value={budForm.period} onChange={(e) => setBudForm({ ...budForm, period: e.target.value })} className={inputClass} />
              <input type="number" min={0} value={budForm.approvedFcfa} onChange={(e) => setBudForm({ ...budForm, approvedFcfa: e.target.value })} className={inputClass} />
              <button type="submit" disabled={!isOnline} className="w-full rounded-xl bg-[#0D9488] text-white py-2 text-xs font-bold cursor-pointer">{t("Enregistrer")}</button>
            </form>
          )}
          <div className={canEditCentral ? "lg:col-span-8 space-y-3" : "lg:col-span-12 space-y-3"}>
            {visibleBudgets.length === 0 ? (
              <EmptyStateCard icon={<Wallet className="w-6 h-6" />} title={t("Aucun budget réel créé")} description={t("Créez vos enveloppes réelles ou consultez l'onglet Budget indicatif (référence stratégique).")} />
            ) : (
              visibleBudgets.map((b) => (
                <div key={b.id} className="surface-card rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-extrabold">{b.clubName}</h3>
                      <p className="text-[11px] text-slate-500">{b.period}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-code text-sm font-extrabold">{formatFcfa(b.approvedFcfa)}</span>
                      {canEditCentral && <button type="button" onClick={() => deleteBudget(b.id)} className="text-rose-500 p-1 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>}
                    </div>
                  </div>
                  <BudgetStackedBar approved={b.approvedFcfa} committed={b.committedFcfa} paid={b.paidFcfa} />
                  <div className="flex flex-wrap gap-4 text-xs text-slate-500">
                    <span>{t("Engagé :")} {formatFcfa(b.committedFcfa)}</span>
                    <span>{t("Payé :")} {formatFcfa(b.paidFcfa)}</span>
                    <span>{t("Disponible :")} {formatFcfa(Math.max(0, b.approvedFcfa - b.committedFcfa - b.paidFcfa))}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === "ledger" && (
        <div className="space-y-4">
          {canEditCentral && (
            <form onSubmit={(e) => { e.preventDefault(); recordRevenueTransaction({ ...revForm, amountFcfa: Number(revForm.amountFcfa) || 0 }); setRevForm({ ...revForm, description: "", receiptRef: "" }); }} className="surface-card rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-5 gap-2">
              <select value={revForm.type} onChange={(e) => setRevForm({ ...revForm, type: e.target.value as typeof revForm.type })} className={inputClass}>
                <option value="institution_grant">{t("Dotation institutionnelle")}</option>
                <option value="fee">{t("Cotisations")}</option>
                <option value="sponsorship">{t("Sponsoring")}</option>
                <option value="income">{t("Recette événement")}</option>
              </select>
              <input type="number" min={1} required value={revForm.amountFcfa} onChange={(e) => setRevForm({ ...revForm, amountFcfa: e.target.value })} placeholder="FCFA" className={inputClass} />
              <input required placeholder={t("Libellé recette...")} value={revForm.description} onChange={(e) => setRevForm({ ...revForm, description: e.target.value })} className={`${inputClass} sm:col-span-2`} />
              <button type="submit" disabled={!isOnline} className="rounded-xl bg-[#0D9488] text-white text-xs font-bold cursor-pointer">{t("Ajouter recette")}</button>
            </form>
          )}
          <div className="surface-card rounded-3xl p-5 space-y-3">
            <div className="flex justify-between items-center">
              <h2 className="text-sm font-extrabold">{t("Grand livre immuable (aucune suppression silencieuse)")}</h2>
              <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1 rounded-xl bg-[#0F2744] text-white px-3 py-1.5 text-xs font-bold cursor-pointer"><Download className="w-3.5 h-3.5" /> CSV</button>
            </div>
            {visibleTx.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">{t("Aucune écriture enregistrée.")}</p>
            ) : (
              <div className="space-y-2">
                {visibleTx.map((tx) => (
                  <div key={tx.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <code className="font-mono-code font-bold text-[#0F2744] dark:text-teal-300 mr-2">{tx.reference}</code>
                      <span className="font-semibold">{tx.description}</span>
                      <p className="text-[11px] text-slate-400">{tx.clubName} • {tx.verifiedByName} • {formatDateFr(tx.occurredAt, true)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`font-mono-code font-extrabold ${tx.type === "expense" || tx.amountFcfa < 0 ? "text-rose-600" : "text-emerald-600"}`}>
                        {tx.type === "expense" ? "-" : ""}{formatFcfa(tx.amountFcfa)}
                      </span>
                      {canEditCentral && tx.type !== "correction" && (
                        <button type="button" onClick={() => { const r = window.prompt(t("Motif obligatoire de contre-passation :")); if (r) correctTransaction(tx.id, r); }} className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold cursor-pointer"><RotateCcw className="w-3 h-3" /> {t("Corriger")}</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "equipment" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {canEditCentral && (
            <form onSubmit={(e) => { e.preventDefault(); addEquipment({ ...eqForm, valueFcfa: Number(eqForm.valueFcfa) || 0 }); setEqForm({ ...eqForm, name: "", custodianName: "", storageLocation: "" }); }} className="lg:col-span-4 surface-card rounded-3xl p-5 space-y-3 h-fit">
              <h2 className="text-sm font-extrabold">{t("Ajouter un équipement mutualisé")}</h2>
              <input required placeholder={t("Nom du matériel")} value={eqForm.name} onChange={(e) => setEqForm({ ...eqForm, name: e.target.value })} className={inputClass} />
              <select value={eqForm.category} onChange={(e) => setEqForm({ ...eqForm, category: e.target.value as typeof eqForm.category })} className={inputClass}>
                <option value="audio">{t("Audio / Sonorisation")}</option>
                <option value="creative">{t("Kit créatif / Arts")}</option>
                <option value="sport_games">{t("Jeux / Sport")}</option>
                <option value="tech_lab">{t("Lab Innovation / Digital")}</option>
                <option value="logistics">{t("Logistique")}</option>
              </select>
              <input required placeholder={t("Responsable / dépositaire")} value={eqForm.custodianName} onChange={(e) => setEqForm({ ...eqForm, custodianName: e.target.value })} className={inputClass} />
              <input placeholder={t("Lieu de stockage")} value={eqForm.storageLocation} onChange={(e) => setEqForm({ ...eqForm, storageLocation: e.target.value })} className={inputClass} />
              <input type="number" min={0} value={eqForm.valueFcfa} onChange={(e) => setEqForm({ ...eqForm, valueFcfa: e.target.value })} className={inputClass} />
              <button type="submit" className="w-full inline-flex items-center justify-center gap-1 rounded-xl bg-[#0D9488] text-white py-2 text-xs font-bold cursor-pointer"><Plus className="w-3.5 h-3.5" /> {t("Ajouter")}</button>
            </form>
          )}
          <div className={canEditCentral ? "lg:col-span-8 space-y-3" : "lg:col-span-12 space-y-3"}>
            {equipment.length === 0 ? (
              <EmptyStateCard icon={<Box className="w-6 h-6" />} title={t("Inventaire vide")} description={t("Suivez ici tout le matériel commun (sono, kits créatifs, ballons, jeux, capteurs) et ses prêts.")} />
            ) : (
              equipment.map((eq) => (
                <div key={eq.id} className="surface-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-extrabold text-sm">{eq.name}</p>
                    <p className="text-slate-500">{eq.custodianName} • {eq.storageLocation} • {formatFcfa(eq.valueFcfa)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select value={eq.lendingStatus} onChange={(e) => updateEquipment(eq.id, { lendingStatus: e.target.value as typeof eq.lendingStatus })} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-1 text-[11px]">
                      <option value="available">{t("Disponible")}</option>
                      <option value="loaned">{t("Prêté")}</option>
                      <option value="maintenance">{t("Maintenance")}</option>
                    </select>
                    {canEditCentral && <button type="button" onClick={() => deleteEquipment(eq.id)} className="text-rose-500 p-1 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === "reference" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="surface-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold">{t("Démarrage pilote (indicatif)")}</h2>
              <StatusBadge tone="amber">{t("Référence — hors compta")}</StatusBadge>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {INDICATIVE_STARTUP_BUDGET.map((item) => (
                <div key={item.line} className="py-2 flex justify-between gap-3">
                  <span className="text-slate-600 dark:text-slate-300">{item.line}</span>
                  <span className="font-mono-code font-bold shrink-0">{formatFcfa(item.amountFcfa)}</span>
                </div>
              ))}
              <div className="pt-3 flex justify-between font-extrabold text-sm">
                <span>{t("TOTAL PRÉVISIONNEL")}</span>
                <span className="font-mono-code text-[#0D9488]">{formatFcfa(startupTotal)}</span>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="surface-card rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold">{t("Fonctionnement trimestriel (indicatif)")}</h2>
                <StatusBadge tone="teal">{t("À ajuster selon devis")}</StatusBadge>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {INDICATIVE_QUARTERLY_BUDGET.map((item) => (
                  <div key={item.line} className="py-2 flex justify-between gap-3">
                    <span className="text-slate-600 dark:text-slate-300">{item.line}</span>
                    <span className="font-mono-code font-bold shrink-0">{formatFcfa(item.amountFcfa)}</span>
                  </div>
                ))}
                <div className="pt-3 flex justify-between font-extrabold text-sm">
                  <span>{t("TOTAL TRIMESTRIEL")}</span>
                  <span className="font-mono-code text-[#0F2744] dark:text-teal-300">{formatFcfa(quarterlyTotal)}</span>
                </div>
              </div>
            </div>
            <div className="surface-card rounded-2xl p-4 text-xs text-slate-600 dark:text-slate-300 border-l-4 border-l-amber-500">
              {t("Contribution étudiante étudiée : {amt} / étudiant (à valider par l'administration avant toute annonce).", { amt: formatFcfa(INDICATIVE_STUDENT_CONTRIBUTION_FCFA) })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
