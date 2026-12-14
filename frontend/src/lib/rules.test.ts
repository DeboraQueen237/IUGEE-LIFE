import { describe, expect, it } from "vitest";
import { setActiveLang, translate } from "@/i18n/core";
import {
  evaluatePasswordStrength,
  generateSecurePassword,
  hashPasswordSalted,
  verifyPasswordSalted,
} from "@/lib/security";
import {
  canApproveClub,
  canApproveExpense,
  canReviewClub,
  canReviewExpense,
  canViewClubFinance,
  computeClubHealthScore,
  generateOpaqueQrToken,
  scoreClubMatch,
} from "@/lib/rules";
import { DEMO_USERS, INITIAL_CLUBS, INITIAL_EXPENSES } from "@/lib/seedData";

describe("KEYCE LIFE — Règles métier & Sécurité", () => {
  const coordinator = DEMO_USERS.find((u) => u.role === "coordinator")!;
  const bde = DEMO_USERS.find((u) => u.role === "bde_president")!;
  const student = DEMO_USERS.find((u) => u.role === "student")!;
  const treasurer = DEMO_USERS.find((u) => u.role === "club_treasurer")!;

  it("calcule le Club Health Score pondéré sur 4 critères objectifs", () => {
    expect(
      computeClubHealthScore({ activities: 100, attendance: 100, deliverables: 100, finance: 100 })
    ).toBe(100);
    expect(
      computeClubHealthScore({ activities: 80, attendance: 60, deliverables: 80, finance: 100 })
    ).toBe(79);
  });

  it("génère un jeton QR opaque sans aucune donnée personnelle (zéro PII)", () => {
    const t1 = generateOpaqueQrToken("ATT");
    const t2 = generateOpaqueQrToken("ATT");
    expect(t1).toMatch(/^KL-ATT-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    expect(t1).not.toBe(t2);
    expect(t1).not.toContain("@");
  });

  it("bloque strictement l'auto-approbation d'une dépense (ségrégation des tâches)", () => {
    const bdeOwnExpense = INITIAL_EXPENSES.find((e) => e.requestedById === bde.id)!;
    const selfCheck = canApproveExpense(bde, bdeOwnExpense);
    expect(selfCheck.allowed).toBe(false);
    expect(selfCheck.reason).toContain("Auto-approbation bloquée");

    const treasurerExpense = INITIAL_EXPENSES.find((e) => e.id === "exp-1")!;
    expect(canApproveExpense(bde, treasurerExpense).allowed).toBe(true);
    expect(canApproveExpense(student, treasurerExpense).allowed).toBe(false);
    expect(canReviewExpense(coordinator, INITIAL_EXPENSES.find((e) => e.id === "exp-2")!).allowed).toBe(true);
  });

  it("isole la visibilité financière des clubs selon le rôle RBAC", () => {
    expect(canViewClubFinance(student, "club-ai-lab")).toBe(false);
    expect(canViewClubFinance(treasurer, "club-ai-lab")).toBe(true);
    expect(canViewClubFinance(treasurer, "club-talent-lab")).toBe(false);
    expect(canViewClubFinance(coordinator, "club-talent-lab")).toBe(true);
    expect(canReviewClub(coordinator.role)).toBe(true);
    expect(canApproveClub(coordinator.role)).toBe(false);
    expect(canApproveClub(bde.role)).toBe(true);
  });

  it("recommande des clubs pertinents via Club Discovery sans profilage sensible", () => {
    const aiLab = INITIAL_CLUBS.find((c) => c.id === "club-ai-lab")!;
    const match = scoreClubMatch(aiLab, {
      dimensions: ["tech"],
      goal: "build",
      style: "hands_on",
      beginnerFriendly: true,
    });
    expect(match.score).toBeGreaterThanOrEqual(80);
    expect(match.reasons.length).toBeGreaterThan(0);
  });

  it("bascule correctement l'interface et les règles métier entre FR et EN", () => {
    setActiveLang("fr");
    expect(translate("Tableau de bord")).toBe("Tableau de bord");
    expect(translate("Bonjour {name}, bienvenue sur KEYCE LIFE", { name: "Débora" })).toBe(
      "Bonjour Débora, bienvenue sur KEYCE LIFE"
    );

    setActiveLang("en");
    expect(translate("Tableau de bord")).toBe("Dashboard");
    expect(translate("Bonjour {name}, bienvenue sur KEYCE LIFE", { name: "Débora" })).toBe(
      "Hello Débora, welcome to KEYCE LIFE"
    );
    expect(canApproveExpense(bde, INITIAL_EXPENSES.find((e) => e.requestedById === bde.id)!).reason).toContain(
      "Self-approval blocked"
    );

    setActiveLang("fr");
  });

  it("hache et vérifie les mots de passe avec sel SHA-256 et valide leur robustesse", async () => {
    const generated = generateSecurePassword(12);
    expect(generated.length).toBeGreaterThanOrEqual(12);
    expect(evaluatePasswordStrength(generated).valid).toBe(true);
    expect(evaluatePasswordStrength("abc").valid).toBe(false);

    const { hash, salt } = await hashPasswordSalted(generated);
    expect(hash).not.toBe(generated);
    expect(await verifyPasswordSalted(generated, hash, salt)).toBe(true);
    expect(await verifyPasswordSalted("WrongPassword1!", hash, salt)).toBe(false);
  });
});
