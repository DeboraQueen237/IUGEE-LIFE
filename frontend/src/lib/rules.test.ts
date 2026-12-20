import { describe, expect, it } from "vitest";
import { setActiveLang, translate } from "@/i18n/core";
import {
  evaluatePasswordStrength,
  generateSecurePassword,
  hashPasswordSalted,
  verifyPasswordSalted,
} from "@/lib/security";
import {
  buildEventIcs,
  canApproveClub,
  canApproveExpense,
  canManageDisciplinary,
  canManageSchools,
  canModerateWhispers,
  canReviewClub,
  canReviewExpense,
  canViewClubFinance,
  computeClubHealthScore,
  generateOpaqueQrToken,
  normalizeRole,
  scoreClubMatch,
} from "@/lib/rules";
import { DEMO_USERS, INITIAL_CLUBS, INITIAL_EXPENSES } from "@/lib/seedData";

describe("IUGEE LIFE — Règles métier, RBAC 10 rôles & Sécurité", () => {
  const superAdmin = DEMO_USERS.find((u) => u.role === "super_admin")!;
  const coordinator = DEMO_USERS.find((u) => u.role === "coordinator")!;
  const bde = DEMO_USERS.find((u) => u.role === "bde_president")!;
  const student = DEMO_USERS.find((u) => u.role === "student")!;
  const treasurer = DEMO_USERS.find((u) => u.role === "treasurer")!;
  const clubPresident = DEMO_USERS.find((u) => u.role === "club_president")!;
  const whisperMod = DEMO_USERS.find((u) => u.role === "whisper_moderator")!;

  it("normalise les anciens rôles vers la matrice IUGEE LIFE (10 rôles)", () => {
    expect(normalizeRole("club_treasurer")).toBe("treasurer");
    expect(normalizeRole("whisper_moderator")).toBe("whisper_moderator");
    expect(normalizeRole("press_editor")).toBe("press_editor");
    expect(normalizeRole("institution_admin")).toBe("institution_admin");
    expect(normalizeRole("unknown_role")).toBe("student");
  });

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
    expect(t1).toMatch(/^IL-ATT-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    expect(t1).not.toBe(t2);
    expect(t1).not.toContain("@");
  });

  it("génère un fichier agenda RFC 5545 (.ics) valide", () => {
    const ics = buildEventIcs({
      id: "evt-test",
      title: "Journée Découverte",
      description: "Ateliers inter-écoles IUGEE",
      venue: "Campus Yaoundé",
      startsAt: "2026-12-26T09:30:00Z",
      endsAt: "2026-12-26T16:30:00Z",
      clubName: "IUGEE GAME & FUN",
    });
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("PRODID:-//IUGEE LIFE//Inter-School Campus Life//FR");
    expect(ics).toContain("UID:evt-test@iugee-life.app");
    expect(ics).toContain("END:VEVENT");
  });

  it("bloque strictement l'auto-approbation d'une dépense (ségrégation des tâches)", () => {
    const bdeOwnExpense = INITIAL_EXPENSES.find((e) => e.requestedById === bde.id)!;
    const selfCheck = canApproveExpense(bde, bdeOwnExpense);
    expect(selfCheck.allowed).toBe(false);
    expect(selfCheck.reason).toContain("Auto-approbation bloquée");

    const presExpense = INITIAL_EXPENSES.find((e) => e.id === "exp-1")!;
    expect(canApproveExpense(bde, presExpense).allowed).toBe(true);
    expect(canApproveExpense(treasurer, presExpense).allowed).toBe(true);
    expect(canApproveExpense(student, presExpense).allowed).toBe(false);
    expect(canReviewExpense(coordinator, bdeOwnExpense).allowed).toBe(true);
  });

  it("isole la visibilité financière, les écoles, la discipline et la modération WHISPERS selon le RBAC", () => {
    expect(canViewClubFinance(student, "club-innovation")).toBe(false);
    expect(canViewClubFinance(clubPresident, "club-innovation")).toBe(true);
    expect(canViewClubFinance(clubPresident, "club-talent")).toBe(false);
    expect(canViewClubFinance(treasurer, "club-talent")).toBe(true);
    expect(canViewClubFinance(coordinator, "club-talent")).toBe(true);
    expect(canReviewClub(coordinator.role)).toBe(true);
    expect(canApproveClub(coordinator.role)).toBe(false);
    expect(canApproveClub(bde.role)).toBe(true);
    expect(canManageSchools(superAdmin.role)).toBe(true);
    expect(canManageSchools(student.role)).toBe(false);
    expect(canManageDisciplinary(clubPresident.role)).toBe(false);
    expect(canManageDisciplinary(coordinator.role)).toBe(true);
    expect(canModerateWhispers(whisperMod.role)).toBe(true);
    expect(canModerateWhispers(clubPresident.role)).toBe(false);
  });

  it("recommande des clubs pertinents via Club Discovery sur les 4 piliers équilibrés", () => {
    const innovationLab = INITIAL_CLUBS.find((c) => c.id === "club-innovation")!;
    const match = scoreClubMatch(innovationLab, {
      dimensions: ["academic"],
      goal: "build",
      style: "hands_on",
      beginnerFriendly: true,
    });
    expect(match.score).toBeGreaterThanOrEqual(80);
    expect(match.reasons.length).toBeGreaterThan(0);

    const gameClub = INITIAL_CLUBS.find((c) => c.id === "club-game")!;
    const relaxMatch = scoreClubMatch(gameClub, {
      dimensions: ["leisure"],
      goal: "relax",
      style: "drop_in",
      beginnerFriendly: true,
    });
    expect(relaxMatch.score).toBeGreaterThanOrEqual(80);
  });

  it("bascule correctement l'interface et les règles métier entre FR et EN", () => {
    setActiveLang("fr");
    expect(translate("Tableau de bord")).toBe("Tableau de bord");
    expect(translate("Bonjour {name}, bienvenue sur IUGEE LIFE", { name: "Débora" })).toBe(
      "Bonjour Débora, bienvenue sur IUGEE LIFE"
    );

    setActiveLang("en");
    expect(translate("Tableau de bord")).toBe("Dashboard");
    expect(translate("Bonjour {name}, bienvenue sur IUGEE LIFE", { name: "Débora" })).toBe(
      "Hello Débora, welcome to IUGEE LIFE"
    );
    expect(translate("Loisirs & Lien Social")).toBe("Leisure & Social Connection");
    expect(translate("Créativité & Talents")).toBe("Creativity & Talents");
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
