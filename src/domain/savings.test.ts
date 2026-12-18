import { describe, expect, it } from "vitest";
import { allocateShares, monthlySavingsInterestCents } from "./savings";

describe("savings interest", () => {
  it("posts a few dollars a month on $1,000 at 4% APY", () => {
    const interest = monthlySavingsInterestCents(100_000);
    expect(interest).toBeGreaterThan(300);
    expect(interest).toBeLessThan(360);
  });

  it("compounds close to 4 percent over 12 rounded months", () => {
    let balance = 100_000;
    for (let month = 0; month < 12; month += 1) {
      balance += monthlySavingsInterestCents(balance);
    }
    expect(Math.abs(balance - 104_000)).toBeLessThan(50);
  });

  it("splits interest across buckets without losing a cent", () => {
    const shares = allocateShares(100, [
      { id: "emergency", balanceCents: 250 },
      { id: "future", balanceCents: 750 },
    ], "emergency");
    expect(Object.values(shares).reduce((sum, value) => sum + value, 0)).toBe(100);
  });
});
