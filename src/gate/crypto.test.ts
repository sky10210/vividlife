import { describe, expect, it } from "vitest";
import { GATE_PASSWORD } from "../../scripts/gate-secret";
import { acceptsPassword, decryptBytes, encryptBytes, normalizeGatePassword, VERIFIER_TEXT } from "./crypto";
import { verifier } from "./verifier";

function letterCases(word: string): string[] {
  const total = 1 << word.length;
  const cases: string[] = [];
  for (let mask = 0; mask < total; mask += 1) {
    cases.push([...word].map((letter, index) => ((mask & (1 << index)) === 0 ? letter.toLowerCase() : letter.toUpperCase())).join(""));
  }
  return cases;
}

describe("classroom password", () => {
  it("trims surrounding space and ignores letter case", () => {
    expect(normalizeGatePassword(`  ${GATE_PASSWORD.toLowerCase()} \n`)).toBe(GATE_PASSWORD.toLowerCase());
    expect(normalizeGatePassword(`\t${GATE_PASSWORD}  `)).toBe(GATE_PASSWORD.toLowerCase());
  });

  it("accepts every letter-case variant and surrounding space, and rejects other passwords", async () => {
    const cases = letterCases(GATE_PASSWORD);
    expect(cases).toHaveLength(32);
    expect(new Set(cases).size).toBe(32);
    for (const entry of cases) {
      expect(await acceptsPassword(entry, verifier)).toBe(true);
      expect(await acceptsPassword(`  ${entry}\t`, verifier)).toBe(true);
    }
    const wrong = ["", "   ", `${GATE_PASSWORD}!`, GATE_PASSWORD.slice(0, -1), `${GATE_PASSWORD.slice(0, 2)} ${GATE_PASSWORD.slice(2)}`, "classroom"];
    for (const entry of wrong) expect(await acceptsPassword(entry, verifier)).toBe(false);
  });

  it("round-trips a sealed payload only with the classroom password", async () => {
    const marker = "Tell a need from a want, name the opportunity cost";
    const box = await encryptBytes(GATE_PASSWORD, new TextEncoder().encode(marker));
    expect(box.data.includes(marker)).toBe(false);
    expect(new TextDecoder().decode(await decryptBytes(GATE_PASSWORD.toLowerCase(), box))).toBe(marker);
    await expect(decryptBytes("nope", box)).rejects.toThrow();
    expect(VERIFIER_TEXT).not.toBe(GATE_PASSWORD);
  });
});
