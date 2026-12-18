/**
 * Insurance payouts for classroom claims.
 * The student pays the deductible first. The policy then pays the rest, up
 * to its limit. If there is no policy, the student pays the full loss.
 * A loss at or under the deductible pays $0 from insurance.
 */

export interface CoverageTerms {
  deductibleCents: number;
  limitCents: number;
}

export interface ClaimResult {
  lossCents: number;
  insurancePaysCents: number;
  studentPaysCents: number;
}

export function settleClaim(lossCents: number, coverage: CoverageTerms | null): ClaimResult {
  const loss = Math.max(0, lossCents);
  if (!coverage) {
    return { lossCents: loss, insurancePaysCents: 0, studentPaysCents: loss };
  }
  if (loss <= coverage.deductibleCents) {
    return { lossCents: loss, insurancePaysCents: 0, studentPaysCents: loss };
  }
  const insurancePaysCents = Math.min(coverage.limitCents, loss - coverage.deductibleCents);
  return {
    lossCents: loss,
    insurancePaysCents,
    studentPaysCents: loss - insurancePaysCents,
  };
}
