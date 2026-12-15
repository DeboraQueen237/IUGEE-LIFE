import { describe, expect, it } from "vitest";
import {
  generateServerPassword,
  hashOpaqueToken,
  hashPasswordServer,
  validatePasswordStrengthServer,
  verifyPasswordServer,
} from "./passwords";

describe("KEYCE LIFE server security helpers", () => {
  it("hashes passwords with random per-user scrypt salt and verifies accurately", () => {
    const h1 = hashPasswordServer("KeyceAdmin!2026");
    const h2 = hashPasswordServer("KeyceAdmin!2026");
    expect(h1).not.toEqual(h2);
    expect(h1.startsWith("scrypt$")).toBe(true);
    expect(verifyPasswordServer("KeyceAdmin!2026", h1)).toBe(true);
    expect(verifyPasswordServer("WrongPassword1", h1)).toBe(false);
  });

  it("generates strong 12-character temporary passwords", () => {
    const pwd = generateServerPassword(12);
    expect(pwd.length).toBe(12);
    expect(validatePasswordStrengthServer(pwd).valid).toBe(true);
  });

  it("rejects weak passwords and hashes opaque session tokens deterministically", () => {
    expect(validatePasswordStrengthServer("short").valid).toBe(false);
    expect(validatePasswordStrengthServer("alllowercase12").valid).toBe(false);
    const t1 = hashOpaqueToken("sample-session-token");
    const t2 = hashOpaqueToken("sample-session-token");
    expect(t1).toBe(t2);
    expect(t1.length).toBe(64);
  });
});
