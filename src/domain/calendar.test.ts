import { describe, expect, it } from "vitest";
import { biweeklyPaydates, daysInMonth, firstFridayUtc, semimonthlyPaydates } from "./calendar";

describe("pay calendar", () => {
  it("starts 2026 biweekly pay on Friday, January 2", () => {
    expect(new Date(Date.UTC(2026, 0, 1)).getUTCDay()).toBe(4);
    const first = firstFridayUtc(2026);
    expect(first.toISOString().slice(0, 10)).toBe("2026-01-02");
    expect(first.getUTCDay()).toBe(5);
  });

  it("creates 26 Friday paydays and two months with three checks", () => {
    const dates = biweeklyPaydates(2026);
    expect(dates).toHaveLength(26);
    const counts = new Map<number, number>();
    for (const date of dates) {
      const stamp = new Date(Date.UTC(2026, date.month - 1, date.day));
      expect(stamp.getUTCDay()).toBe(5);
      expect(stamp.getUTCFullYear()).toBe(2026);
      counts.set(date.month, (counts.get(date.month) ?? 0) + 1);
    }
    const triple = [...counts.values()].filter((count) => count === 3);
    expect(triple).toHaveLength(2);
    expect(counts.get(1)).toBe(3);
    expect(counts.get(7)).toBe(3);
    expect(Math.max(...counts.values())).toBeLessThanOrEqual(3);
  });

  it("pays semimonthly workers twice every month", () => {
    for (let month = 1; month <= 12; month += 1) {
      const dates = semimonthlyPaydates(month);
      expect(dates).toHaveLength(2);
      expect(dates[1]?.day).toBe(daysInMonth(month));
    }
  });
});
