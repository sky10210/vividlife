import { describe, expect, it } from "vitest";
import { settleClaim } from "./coverage";

describe("insurance claims", () => {
  it("pays nothing from insurance without a policy", () => {
    expect(settleClaim(40_000, null)).toEqual({ lossCents: 40_000, insurancePaysCents: 0, studentPaysCents: 40_000 });
  });

  it("stops at the deductible when the loss is smaller", () => {
    expect(settleClaim(40_000, { deductibleCents: 50_000, limitCents: 2_000_000 })).toEqual({
      lossCents: 40_000,
      insurancePaysCents: 0,
      studentPaysCents: 40_000,
    });
  });

  it("pays the loss above the deductible, up to the limit", () => {
    expect(settleClaim(110_000, { deductibleCents: 50_000, limitCents: 2_000_000 })).toEqual({
      lossCents: 110_000,
      insurancePaysCents: 60_000,
      studentPaysCents: 50_000,
    });
    expect(settleClaim(3_000_000, { deductibleCents: 50_000, limitCents: 2_000_000 }).insurancePaysCents).toBe(2_000_000);
  });
});
