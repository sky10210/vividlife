import { SUBSCRIPTIONS } from "../data/assumptions";
import { cardInterestCents, minimumPaymentCents } from "../domain/creditMath";
import { settleClaim } from "../domain/coverage";
import { amortizingPaymentCents } from "../domain/loan";
import { applyBps, divRound, formatMoney, parseMoneyToCents } from "../domain/money";
import { calculatePaycheck, employerMatchCents } from "../domain/payroll";
import { emergencyRunwayCents } from "../domain/savings";

export interface PracticeField {
  id: string;
  label: string;
  defaultValue: string;
  kind: "money" | "number";
}

export interface PracticeSpec {
  id: string;
  title: string;
  intro: string;
  fields: PracticeField[];
}

export interface PracticeLine {
  label: string;
  value: string;
}

export interface PracticeResult {
  title: string;
  lines: PracticeLine[];
  note: string;
}

const PAYCHECK_BASE = {
  periodsPerYear: 26 as const,
  healthCents: 0,
  retirementBps: 0,
  ytdSsWagesCents: 0,
  ytdMedicareWagesCents: 0,
  stateRateBps: 300,
};

export const PRACTICE_SPECS: PracticeSpec[] = [
  {
    id: "decisions",
    title: "Needs, wants, and what you give up",
    intro: "Enter two prices. The engine subtracts them in cents so you can see the money the other choice would have used.",
    fields: [
      { id: "need", label: "Price of the need", defaultValue: "45", kind: "money" },
      { id: "want", label: "Price of the want", defaultValue: "45", kind: "money" },
    ],
  },
  {
    id: "wage",
    title: "Hours times wage",
    intro: "Regular pay here is the hourly wage times the hours. No overtime and no tax yet.",
    fields: [
      { id: "wage", label: "Hourly wage", defaultValue: "18", kind: "money" },
      { id: "hours", label: "Hours", defaultValue: "10", kind: "number" },
    ],
  },
  {
    id: "paycheck",
    title: "Classroom paycheck",
    intro: "This uses the same paycheck engine as the year. Taxes are a 2026 classroom estimate, and state tax is a fictional flat 3%.",
    fields: [{ id: "gross", label: "Gross pay this check", defaultValue: "1600", kind: "money" }],
  },
  {
    id: "bank",
    title: "Overdraft fee on a short debit",
    intro: "If a debit is larger than the money set aside and overdraft is on, this classroom bank posts the debit and adds the fee.",
    fields: [
      { id: "balance", label: "Checking balance", defaultValue: "20", kind: "money" },
      { id: "debit", label: "Debit", defaultValue: "35", kind: "money" },
    ],
  },
  {
    id: "budget",
    title: "Budget after an inflation bump",
    intro: "Groceries are increased by the percent you enter, then subtracted with the other bills. Percents use the same basis-point rounding as the year.",
    fields: [
      { id: "income", label: "Income", defaultValue: "2000", kind: "money" },
      { id: "bills", label: "Other bills", defaultValue: "900", kind: "money" },
      { id: "groceries", label: "Groceries before the bump", defaultValue: "220", kind: "money" },
      { id: "inflation", label: "Grocery inflation percent", defaultValue: "0", kind: "number" },
    ],
  },
  {
    id: "housing",
    title: "Rent plus a one-time deposit",
    intro: "The deposit is cash you may get back. It is not an extra rent payment. Both amounts are subtracted from cash in cents.",
    fields: [
      { id: "rent", label: "Monthly rent", defaultValue: "700", kind: "money" },
      { id: "deposit", label: "Security deposit", defaultValue: "700", kind: "money" },
    ],
  },
  {
    id: "card",
    title: "Card interest and minimum",
    intro: "Interest is the unpaid prior statement times 21.99% divided by 12. The minimum is the greater of $35 or 2%, and never more than the statement.",
    fields: [{ id: "statement", label: "Unpaid statement", defaultValue: "400", kind: "money" }],
  },
  {
    id: "loan",
    title: "Monthly car payment",
    intro: "The payment is the standard amortizing payment, rounded to the cent. This example is not the checkpoint loan.",
    fields: [
      { id: "principal", label: "Amount borrowed", defaultValue: "5000", kind: "money" },
      { id: "apr", label: "APR percent", defaultValue: "6", kind: "number" },
      { id: "months", label: "Months", defaultValue: "36", kind: "number" },
    ],
  },
  {
    id: "emergency",
    title: "Emergency fund gap",
    intro: "Target is essentials times the number of months. The gap is what is still missing.",
    fields: [
      { id: "essentials", label: "Monthly essentials", defaultValue: "400", kind: "money" },
      { id: "months", label: "Months to cover", defaultValue: "3", kind: "number" },
      { id: "saved", label: "Already saved", defaultValue: "100", kind: "money" },
    ],
  },
  {
    id: "insurance",
    title: "Who pays a claim",
    intro: "You pay the deductible first. The policy pays the rest, up to its limit. A $500 deductible and a $20,000 limit are the classroom renters example.",
    fields: [{ id: "loss", label: "Loss", defaultValue: "800", kind: "money" }],
  },
  {
    id: "match",
    title: "Employer match",
    intro: "The match is a percent of what you put in, up to a cap. It is not a stock-market return. Market performance is not scored in the year.",
    fields: [{ id: "contribution", label: "Your contribution this check", defaultValue: "40", kind: "money" }],
  },
  {
    id: "education",
    title: "A loan payment is not a grant",
    intro: "This classroom loan is $4,000 at 5% for 120 months. A grant would not add a payment. The payment is the amortizing formula, not a real aid offer.",
    fields: [{ id: "grant", label: "Grant that does not have to be repaid", defaultValue: "1500", kind: "money" }],
  },
  {
    id: "scam",
    title: "What a gift-card request would cost",
    intro: "Paying the request moves that money out. Refusing keeps it. The cents below are the whole lesson.",
    fields: [{ id: "asked", label: "Amount the message asks for", defaultValue: "200", kind: "money" }],
  },
];

export function practiceSpec(id: string): PracticeSpec {
  const spec = PRACTICE_SPECS.find((item) => item.id === id);
  if (!spec) throw new Error(`Unknown practice ${id}`);
  return spec;
}

export function runPractice(id: string, values: Record<string, string>): { ok: true; result: PracticeResult } | { ok: false; message: string } {
  const spec = practiceSpec(id);
  const readMoney = (field: string): number | null => parseMoneyToCents(values[field] ?? "");
  const readNumber = (field: string): number | null => {
    const parsed = Number(values[field] ?? "");
    if (!Number.isFinite(parsed)) return null;
    return parsed;
  };
  try {
    if (id === "decisions") {
      const need = readMoney("need");
      const want = readMoney("want");
      if (need === null || want === null) return { ok: false, message: "Enter both prices in dollars." };
      return ok(spec.title, [
        ["Need", formatMoney(need)],
        ["Want", formatMoney(want)],
        ["Same dollars either way", formatMoney(Math.min(need, want))],
        ["Extra the higher price uses", formatMoney(Math.abs(need - want))],
      ], "The opportunity cost is the next best thing you do not buy. If the prices match, choosing the want means going without the need.");
    }
    if (id === "wage") {
      const wage = readMoney("wage");
      const hours = readNumber("hours");
      if (wage === null || hours === null || hours < 0) return { ok: false, message: "Enter a wage and a number of hours." };
      const gross = divRound(wage * Math.round(hours * 100), 100);
      return ok(spec.title, [
        ["Hours", String(hours)],
        ["Gross pay before tax", formatMoney(gross)],
      ], "This is not take-home pay. Taxes and deductions come out before the money reaches the bank.");
    }
    if (id === "paycheck") {
      const gross = readMoney("gross");
      if (gross === null) return { ok: false, message: "Enter gross pay in dollars." };
      const lines = calculatePaycheck({ ...PAYCHECK_BASE, grossCents: gross });
      const fica = lines.socialSecurityCents + lines.medicareCents + lines.additionalMedicareCents;
      return ok(spec.title, [
        ["Gross", formatMoney(lines.grossCents)],
        ["Federal income tax", formatMoney(lines.federalCents)],
        ["Social Security", formatMoney(lines.socialSecurityCents)],
        ["Medicare", formatMoney(lines.medicareCents)],
        ["FICA (Social Security + Medicare)", formatMoney(fica)],
        ["State withholding, fictional 3%", formatMoney(lines.stateCents)],
        ["Net pay", formatMoney(lines.netCents)],
      ], "Educational estimate only. It is not a tax filing and not IRS Publication 15-T.");
    }
    if (id === "bank") {
      const balance = readMoney("balance");
      const debit = readMoney("debit");
      if (balance === null || debit === null) return { ok: false, message: "Enter the balance and the debit." };
      const shortfall = Math.max(0, debit - balance);
      const fee = shortfall > 0 ? 3_400 : 0;
      return ok(spec.title, [
        ["Shortfall", formatMoney(shortfall)],
        ["Classroom overdraft fee", formatMoney(fee)],
        ["Checking after the debit and fee", formatMoney(balance - debit - fee)],
      ], "The $34 fee is a fictional classroom fee. With overdraft off, this bank would decline the debit instead.");
    }
    if (id === "budget") {
      const income = readMoney("income");
      const bills = readMoney("bills");
      const groceries = readMoney("groceries");
      const inflation = readNumber("inflation");
      if (income === null || bills === null || groceries === null || inflation === null) {
        return { ok: false, message: "Enter income, bills, groceries, and an inflation percent." };
      }
      const bumped = groceries + applyBps(groceries, Math.round(inflation * 100));
      const left = income - bills - bumped;
      return ok(spec.title, [
        ["Groceries after inflation", formatMoney(bumped)],
        ["Left after bills and groceries", formatMoney(left)],
      ], left < 0 ? "The plan is short. A want is the first place to cut, not rent or food." : "What is left can go to savings or a want. It is not extra rent.");
    }
    if (id === "housing") {
      const rent = readMoney("rent");
      const deposit = readMoney("deposit");
      if (rent === null || deposit === null) return { ok: false, message: "Enter rent and the deposit." };
      return ok(spec.title, [
        ["Due at move-in (deposit + first rent)", formatMoney(rent + deposit)],
        ["Due next month if nothing else changes", formatMoney(rent)],
      ], "The deposit is still your asset if the lease says you can get it back. It is not monthly spending.");
    }
    if (id === "card") {
      const statement = readMoney("statement");
      if (statement === null) return { ok: false, message: "Enter the unpaid statement." };
      const interest = cardInterestCents(statement, 2199);
      return ok(spec.title, [
        ["Interest this month", formatMoney(interest)],
        ["Minimum payment", formatMoney(minimumPaymentCents(statement))],
      ], "Paying only the minimum leaves most of the balance to charge interest again. The APR is the classroom card, 21.99%.");
    }
    if (id === "loan") {
      const principal = readMoney("principal");
      const apr = readNumber("apr");
      const months = readNumber("months");
      if (principal === null || apr === null || months === null || months <= 0) {
        return { ok: false, message: "Enter a loan amount, an APR, and a term in months." };
      }
      const payment = amortizingPaymentCents(principal, Math.round(apr * 100), Math.round(months));
      return ok(spec.title, [
        ["Monthly payment", formatMoney(payment)],
        ["Payments in the term", formatMoney(payment * Math.round(months))],
      ], "The total of the payments is more than the amount borrowed when the APR is above zero. Fuel, insurance, and repairs are extra.");
    }
    if (id === "emergency") {
      const essentials = readMoney("essentials");
      const months = readNumber("months");
      const saved = readMoney("saved");
      if (essentials === null || months === null || saved === null) return { ok: false, message: "Enter essentials, months, and savings." };
      const runway = emergencyRunwayCents(essentials, months, saved);
      return ok(spec.title, [
        ["Target", formatMoney(runway.targetCents)],
        ["Still to save", formatMoney(runway.gapCents)],
      ], "Three months of essentials is a classroom target, not a law. A fund you can reach in a day is what makes a flat tire a bill instead of a crisis.");
    }
    if (id === "insurance") {
      const loss = readMoney("loss");
      if (loss === null) return { ok: false, message: "Enter the loss." };
      const claim = settleClaim(loss, { deductibleCents: 50_000, limitCents: 2_000_000 });
      return ok(spec.title, [
        ["You pay", formatMoney(claim.studentPaysCents)],
        ["Insurance pays", formatMoney(claim.insurancePaysCents)],
      ], "A deductible is the part you pay before the policy pays. No policy means you pay the whole loss.");
    }
    if (id === "match") {
      const contribution = readMoney("contribution");
      if (contribution === null) return { ok: false, message: "Enter your contribution." };
      const match = employerMatchCents(160_000, contribution, 400, 5_000);
      return ok(spec.title, [
        ["Employer adds", formatMoney(match)],
        ["Your contribution plus the match", formatMoney(contribution + match)],
      ], "This example match is 50% of what you contribute, up to 4% of a $1,600 gross check. It is not a market gain. Market performance is not scored in VividLife.");
    }
    if (id === "education") {
      const grant = readMoney("grant");
      if (grant === null) return { ok: false, message: "Enter the grant." };
      const borrowed = Math.max(0, 400_000 - grant);
      const payment = amortizingPaymentCents(borrowed, 500, 120);
      return ok(spec.title, [
        ["Classroom program cost", formatMoney(400_000)],
        ["Left to borrow after the grant", formatMoney(borrowed)],
        ["Monthly payment on that loan", formatMoney(payment)],
      ], "A grant does not have to be repaid. A loan does. This is a classroom example, not a FAFSA result or a real school bill.");
    }
    if (id === "scam") {
      const asked = readMoney("asked");
      if (asked === null) return { ok: false, message: "Enter the amount the message asks for." };
      return ok(spec.title, [
        ["If you pay", formatMoney(asked)],
        ["If you stop and check a real contact", formatMoney(0)],
      ], "Gift cards, crypto, and secrecy are signs to stop. A real boss, bank, or school will not demand payment by gift card.");
    }
    if (id === "subscription") {
      const monthly = SUBSCRIPTIONS.stream.cents;
      return ok("A year of StreamBox", [
        ["Each month", formatMoney(monthly)],
        ["Twelve months", formatMoney(monthly * 12)],
      ], "A subscription is small on one bill and large when you multiply by the months you keep it.");
    }
  } catch {
    return { ok: false, message: "Those numbers could not be calculated. Use dollars like 25 or 25.50, and a positive loan term." };
  }
  return { ok: false, message: "That calculator is not in this lesson." };
}

function ok(title: string, rows: [string, string][], note: string): { ok: true; result: PracticeResult } {
  return { ok: true, result: { title, lines: rows.map(([label, value]) => ({ label, value })), note } };
}
