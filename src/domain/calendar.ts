/** Reference year for payday counts only. The story is "your first year," mapped onto 2026 so biweekly math is real and repeatable. */

export const SIMULATION_YEAR = 2026;

export function firstFridayUtc(year: number): Date {
  const date = new Date(Date.UTC(year, 0, 1));
  while (date.getUTCDay() !== 5) {
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return date;
}

export interface PayDate {
  periodIndex: number;
  month: number;
  day: number;
}

/** 26 biweekly paydays starting on the first Friday of the simulation year. */
export function biweeklyPaydates(year = SIMULATION_YEAR): PayDate[] {
  const cursor = firstFridayUtc(year);
  const dates: PayDate[] = [];
  for (let i = 0; i < 26; i += 1) {
    dates.push({
      periodIndex: i + 1,
      month: cursor.getUTCMonth() + 1,
      day: cursor.getUTCDate(),
    });
    cursor.setUTCDate(cursor.getUTCDate() + 14);
  }
  return dates;
}

export function biweeklyPaydatesInMonth(month: number, year = SIMULATION_YEAR): PayDate[] {
  return biweeklyPaydates(year).filter((date) => date.month === month);
}

/** Semimonthly: the 15th and the last calendar day. Always two checks. */
export function semimonthlyPaydates(month: number, year = SIMULATION_YEAR): PayDate[] {
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const firstIndex = (month - 1) * 2 + 1;
  return [
    { periodIndex: firstIndex, month, day: 15 },
    { periodIndex: firstIndex + 1, month, day: lastDay },
  ];
}

export function daysInMonth(month: number, year = SIMULATION_YEAR): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}
