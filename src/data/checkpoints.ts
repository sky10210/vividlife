/**
 * Formative checkpoints. Two attempts: full credit, then half credit.
 * Option order is shuffled per seed. The longest option is not always correct.
 * These questions are original classroom items, not copied from MRDHQ modules.
 * Standards tags are applied when the list is exported.
 */

import { annotateCheckpoint, type CurriculumUnit, type StandardId } from "./standards";

export type CheckpointKind = "choice" | "numeric";

export interface ChoiceOption {
  id: string;
  text: string;
  correct: boolean;
  why: string;
}

export interface CheckpointQuestion {
  prompt: string;
  kind: CheckpointKind;
  options?: ChoiceOption[];
  /** Whole-number answer. Money answers are in cents. */
  answer?: number;
  unit?: "cents" | "percent" | "count";
  tolerance?: number;
  whyRight: string;
  whyWrong: string;
}

export interface CheckpointDef {
  id: string;
  month: number;
  when: "always" | "biweekly" | "semimonthly" | "card" | "no-card";
  title: string;
  lesson: string;
  exampleTitle: string;
  exampleSteps: string[];
  hint: string;
  calculator: "paycheck" | "card" | "emergency" | null;
  main: CheckpointQuestion;
  challenge?: CheckpointQuestion;
  unit: CurriculumUnit;
  standards: StandardId[];
}

export type CheckpointDraft = Omit<CheckpointDef, "unit" | "standards">;

const RAW_CHECKPOINTS: CheckpointDraft[] = [
  {
    id: "fica-1000",
    month: 1,
    when: "always",
    title: "Read a paycheck: FICA",
    lesson:
      "Gross pay is not the deposit. FICA is the employee share of Social Security (6.2%) plus Medicare (1.45%). Together that is 7.65% of FICA wages in this simulation.",
    exampleTitle: "Worked example",
    exampleSteps: [
      "Start with $100 of FICA wages.",
      "Social Security: $100 × 0.062 = $6.20.",
      "Medicare: $100 × 0.0145 = $1.45.",
      "FICA = $6.20 + $1.45 = $7.65.",
    ],
    hint: "Multiply the wages by 0.0765, or add 6.2% and 1.45%. The paycheck calculator can do the arithmetic.",
    calculator: "paycheck",
    main: {
      kind: "numeric",
      unit: "cents",
      prompt: "FICA wages on a check are $1,000. How much is Social Security plus Medicare? Enter dollars and cents.",
      answer: 7_650,
      tolerance: 0,
      whyRight: "$1,000 × 0.0765 = $76.50. That is $62.00 of Social Security and $14.50 of Medicare.",
      whyWrong: "Add both rates. 6.2% of $1,000 is $62.00. 1.45% of $1,000 is $14.50. The sum is $76.50, not either piece alone.",
    },
    challenge: {
      kind: "numeric",
      unit: "cents",
      prompt: "Challenge: FICA wages are $250. What is Social Security only (6.2%), not Medicare?",
      answer: 1_550,
      tolerance: 0,
      whyRight: "$250 × 0.062 = $15.50.",
      whyWrong: "This question is Social Security only. $250 × 0.062 = $15.50. Including Medicare would make it $19.13.",
    },
  },
  {
    id: "utilization-200",
    month: 2,
    when: "card",
    title: "Credit utilization",
    lesson:
      "Utilization is the balance divided by the limit. It is a percent of the credit line in use, not a dollar fee. This classroom model treats under 30% as a healthier band. It is not a FICO rule you can quote as law.",
    exampleTitle: "Worked example",
    exampleSteps: [
      "Balance $80. Limit $800.",
      "$80 ÷ $800 = 0.10.",
      "0.10 × 100 = 10% utilization.",
    ],
    hint: "Divide the balance by the limit, then multiply by 100. $200 ÷ $800 = 0.25.",
    calculator: "card",
    main: {
      kind: "numeric",
      unit: "percent",
      prompt: "The learning card balance is $200 and the limit is $800. What is the utilization percent?",
      answer: 25,
      tolerance: 0,
      whyRight: "$200 ÷ $800 = 25%. A $200 balance is one quarter of an $800 limit.",
      whyWrong: "Use balance ÷ limit. 200 ÷ 800 = 0.25, which is 25%, not 200 and not 4.",
    },
  },
  {
    id: "overdraft-meaning",
    month: 2,
    when: "no-card",
    title: "Overdraft or decline",
    lesson:
      "If checking cannot cover a debit, two different things can happen. With overdraft on, VividBank pays it, may charge $34, and the balance can go negative. With overdraft off, the debit is declined and no fee is charged.",
    exampleTitle: "Worked example",
    exampleSteps: [
      "Checking has $20. A $50 bill arrives.",
      "Overdraft off: the $50 bill does not post. Balance stays $20. The bill is unpaid.",
      "Overdraft on and no savings to cover it: the $50 posts, a $34 fee can post, and checking is negative.",
    ],
    hint: "A decline refuses the payment. An overdraft allows it and can add a fee.",
    calculator: null,
    main: {
      kind: "choice",
      prompt: "Checking has $20 and overdraft is off. You try to pay a $50 bill. What happens in VividLife?",
      whyRight: "Overdraft is off, so the bank refuses the debit. The $50 does not post and the $34 fee does not post.",
      whyWrong: "Look at the setting. Overdraft off means a decline, not a fee and not a negative balance.",
      options: [
        {
          id: "decline",
          text: "The payment is declined. Checking stays at $20 and no overdraft fee is charged.",
          correct: true,
          why: "A decline blocks the debit before it posts.",
        },
        {
          id: "fee-only",
          text: "The bank charges $34 and refuses the $50, leaving you with a negative balance anyway.",
          correct: false,
          why: "This model does not charge an overdraft fee on a declined item.",
        },
        {
          id: "paid-free",
          text: "The bank covers the $50 for free because the bill is a need.",
          correct: false,
          why: "Needs are not free. With overdraft off, the bill stays unpaid.",
        },
        {
          id: "savings-auto",
          text: "Savings is always emptied first, even when overdraft protection was never turned on.",
          correct: false,
          why: "Savings protection only runs when you turned overdraft protection on at setup.",
        },
      ],
    },
  },
  {
    id: "emergency-3",
    month: 3,
    when: "always",
    title: "Emergency fund target",
    lesson:
      "An emergency fund is cash for a surprise, not for a planned subscription. A common classroom target is three months of essential costs. The target is a product of your bills, not a single national number.",
    exampleTitle: "Worked example",
    exampleSteps: [
      "Essential costs are $400 a month.",
      "A 3-month target is $400 × 3.",
      "$400 × 3 = $1,200.",
    ],
    hint: "Multiply one month of essentials by the number of months you want covered.",
    calculator: "emergency",
    main: {
      kind: "numeric",
      unit: "cents",
      prompt: "Essential costs are $500 a month. What is a 3-month emergency fund in dollars?",
      answer: 150_000,
      tolerance: 0,
      whyRight: "$500 × 3 = $1,500.",
      whyWrong: "Three months means multiply, not divide. $500 × 3 = $1,500.",
    },
    challenge: {
      kind: "numeric",
      unit: "count",
      prompt: "Challenge: you have $1,000 saved and essentials are $400 a month. How many full months does that cover?",
      answer: 2,
      tolerance: 0,
      whyRight: "$1,000 ÷ $400 = 2.5, so two full months are covered.",
      whyWrong: "Divide savings by one month of essentials and keep only the whole months. 1000 ÷ 400 = 2 full months.",
    },
  },
  {
    id: "rent-percent",
    month: 4,
    when: "always",
    title: "Rent as a share of gross pay",
    lesson:
      "A guardrail is a check, not a law. One classroom check is whether rent is at or below 30% of gross pay. Gross is before deductions, so the take-home test is stricter.",
    exampleTitle: "Worked example",
    exampleSteps: [
      "Rent $600. Gross pay $2,000.",
      "$600 ÷ $2,000 = 0.30.",
      "0.30 × 100 = 30% of gross.",
    ],
    hint: "Part ÷ whole × 100. Rent is the part. Gross pay is the whole.",
    calculator: null,
    main: {
      kind: "numeric",
      unit: "percent",
      prompt: "Rent is $600 and monthly gross pay is $2,400. What percent of gross is rent?",
      answer: 25,
      tolerance: 0,
      whyRight: "$600 ÷ $2,400 = 0.25 = 25%.",
      whyWrong: "Divide rent by gross pay. 600 ÷ 2400 = 0.25, which is 25%.",
    },
  },
  {
    id: "card-interest-12",
    month: 6,
    when: "always",
    title: "One month of card interest",
    lesson:
      "When a statement is not paid in full, this simulation charges interest = unpaid statement × APR ÷ 12. A worked example many classes use: $600 at 12% APR is $6 for the month.",
    exampleTitle: "Worked example",
    exampleSteps: [
      "Unpaid statement: $600.",
      "APR: 12%, so the monthly rate is 0.12 ÷ 12 = 0.01.",
      "Interest = $600 × 0.01 = $6.00.",
    ],
    hint: "Multiply the unpaid balance by the APR, then divide by 12. $500 × 0.12 ÷ 12.",
    calculator: "card",
    main: {
      kind: "numeric",
      unit: "cents",
      prompt: "An unpaid statement is $500. The APR is 12%. Using interest = balance × APR ÷ 12, what is one month of interest?",
      answer: 500,
      tolerance: 0,
      whyRight: "$500 × 0.12 = $60. $60 ÷ 12 = $5.00.",
      whyWrong: "Do not use the whole 12% as this month’s bill. $500 × 0.12 = $60 for a year of this rate. One month is $60 ÷ 12 = $5.",
    },
    challenge: {
      kind: "choice",
      prompt: "Challenge: you pay the statement in full by the due date. What does this simulation charge in interest on new purchases from that cycle?",
      whyRight: "Paying the statement in full keeps the grace period in this model. New purchases are not charged that month’s interest.",
      whyWrong: "The grace period is the point of paying in full. Interest here is on the unpaid prior statement, not on purchases you already covered.",
      options: [
        {
          id: "none",
          text: "No interest on those new purchases.",
          correct: true,
          why: "The prior statement was paid in full, so the grace period holds.",
        },
        {
          id: "full-apr",
          text: "The entire APR, charged once on the day you paid.",
          correct: false,
          why: "APR is a yearly rate, not a fee for paying.",
        },
        {
          id: "minimum-interest",
          text: "Interest equal to the minimum payment, even though you paid everything.",
          correct: false,
          why: "The minimum is a floor for staying current. It is not an interest charge after a payoff.",
        },
      ],
    },
  },
  {
    id: "biweekly-count",
    month: 7,
    when: "biweekly",
    title: "Why some months pay more",
    lesson:
      "Biweekly pay is every other week, 26 checks a year. Most months have two. Two months in this calendar have three. The extra check is not a raise. Semimonthly pay is twice a month, 24 checks, with no third-check month.",
    exampleTitle: "Worked example",
    exampleSteps: [
      "52 weeks ÷ 2 = 26 biweekly checks.",
      "12 months × 2 = 24, so two of the checks spill into months that already have two.",
      "Those two months feel bigger. The year’s gross did not change.",
    ],
    hint: "Every other week for a year is 26, not 24 and not 12.",
    calculator: "paycheck",
    main: {
      kind: "choice",
      prompt: "You are paid every other week. How many paychecks do you receive in a full year in this simulation?",
      whyRight: "Every other week is 26 checks. Two months will contain a third check.",
      whyWrong: "24 is semimonthly (twice a month). 12 is monthly. 52 is weekly. Every other week is 26.",
      options: [
        { id: "n26", text: "26", correct: true, why: "52 weeks, paid every other week." },
        { id: "n24", text: "24, because every month has exactly two", correct: false, why: "That is semimonthly pay, not biweekly." },
        { id: "n12", text: "12, one per month", correct: false, why: "Biweekly is more often than once a month." },
        { id: "n52", text: "52, because there are 52 weeks", correct: false, why: "You are not paid every week. You are paid every other week." },
      ],
    },
  },
  {
    id: "semimonthly-count",
    month: 7,
    when: "semimonthly",
    title: "Semimonthly pay",
    lesson:
      "Semimonthly pay arrives twice a month, on the 15th and the last day, for 24 checks a year. There is no three-paycheck month. Each check is 1/24 of the year’s regular gross, plus a few cents of rounding on the last check.",
    exampleTitle: "Worked example",
    exampleSteps: [
      "Twice a month × 12 months = 24 checks.",
      "A biweekly worker gets 26 checks instead.",
      "The yearly gross can match an hourly wage × 2,080 hours either way. The monthly rhythm does not.",
    ],
    hint: "Count two checks per month for twelve months.",
    calculator: null,
    main: {
      kind: "choice",
      prompt: "You are paid semimonthly. How many regular paychecks do you receive in a full year?",
      whyRight: "Two checks a month for 12 months is 24.",
      whyWrong: "26 is biweekly. Semimonthly is twice a month: 24.",
      options: [
        { id: "n24", text: "24", correct: true, why: "2 × 12 = 24." },
        { id: "n26", text: "26, the same as every other week", correct: false, why: "Every other week is a different schedule." },
        { id: "n12", text: "12", correct: false, why: "You are paid twice each month, not once." },
        { id: "n6", text: "6, because half the months are unpaid", correct: false, why: "Semimonthly still pays every month." },
      ],
    },
  },
  {
    id: "deductible",
    month: 9,
    when: "always",
    title: "Deductible",
    lesson:
      "A deductible is the part of a covered loss you pay before insurance pays. If the loss is smaller than the deductible, insurance pays nothing. Premiums are separate: you pay them even in months with no claim.",
    exampleTitle: "Worked example",
    exampleSteps: [
      "Covered loss: $700.",
      "Deductible: $500.",
      "You pay $500. Insurance pays $200, if that is within the limit.",
    ],
    hint: "You pay the deductible, not the whole loss, when the loss is larger than the deductible and the policy covers the event.",
    calculator: null,
    main: {
      kind: "numeric",
      unit: "cents",
      prompt: "A covered loss is $700. The deductible is $500 and the limit covers the rest. How much do you pay?",
      answer: 50_000,
      tolerance: 0,
      whyRight: "You pay the $500 deductible. Insurance pays the other $200.",
      whyWrong: "You do not pay the full $700 when coverage applies, and you do not pay $0. The deductible is your share: $500.",
    },
  },
  {
    id: "apy-meaning",
    month: 11,
    when: "always",
    title: "Savings interest stays small",
    lesson:
      "APY includes compounding. At 4% APY, about $1,000 earns a few dollars a month in this model, not a new lifestyle. Buckets do not change the rate. They only label the same balance.",
    exampleTitle: "Worked example",
    exampleSteps: [
      "A 4% APY compounded monthly is a bit under 0.33% each month.",
      "$1,000 × that monthly rate is about $3.27.",
      "The interest is real. It will not replace a paycheck.",
    ],
    hint: "Interest is growth on money you already saved. It is not a second job.",
    calculator: "emergency",
    main: {
      kind: "choice",
      prompt: "You keep $1,200 in savings all month. The classroom APY is 4%, compounded monthly. Which statement fits this model?",
      whyRight: "Interest posts on the whole balance, buckets included, and a month of it is small next to rent.",
      whyWrong: "A 4% APY is not 4% per month, and moving money between buckets does not turn the rate off or double it.",
      options: [
        {
          id: "small",
          text: "You earn about one month of 4% compounded, a few dollars, on the whole balance.",
          correct: true,
          why: "Monthly compounding of 4% APY is a fraction of a percent each month.",
        },
        {
          id: "four-a-month",
          text: "You earn 4% of the balance this month, about $48, because APY means the monthly rate.",
          correct: false,
          why: "APY is a year, not a month. Dividing the year into months makes the monthly rate much smaller.",
        },
        {
          id: "buckets-off",
          text: "Interest is $0 if the money sits in the emergency bucket instead of unassigned savings.",
          correct: false,
          why: "Buckets are labels. The account earns interest on the total.",
        },
        {
          id: "guaranteed-double",
          text: "The balance is guaranteed to double before the 12 months end.",
          correct: false,
          why: "Nothing in this simulation guarantees a doubled balance. Four percent a year is not a doubling.",
        },
      ],
    },
  },
  {
    id: "employer-match",
    month: 8,
    when: "always",
    title: "What a retirement match is",
    lesson:
      "An employer match is extra pay deposited because you contributed. It is not a stock-market return. This simulation does not add market gains or losses to that balance.",
    exampleTitle: "A match is not a market result",
    exampleSteps: [
      "Suppose you contribute $40 from a check.",
      "The employer adds $20 because the match rule is 50% of that contribution.",
      "The retirement line rises by $60: your $40 plus the $20 match.",
      "Nothing in this model then multiplies that $60 by a market return.",
    ],
    hint: "Look for who deposits the money. A match comes from the employer, not from a share price.",
    calculator: null,
    main: {
      prompt: "Which statement matches this simulation?",
      kind: "choice",
      whyRight: "The match is employer money tied to your contribution. The retirement balance here is contributions plus match only.",
      whyWrong: "A match is not a stock return, and this model does not apply market performance.",
      options: [
        {
          id: "employer-money",
          text: "A match is extra money the employer deposits because you contributed. This year does not add market gains or losses.",
          correct: true,
          why: "The retirement account records contributions and match. The Investing screen marks market performance as not applicable.",
        },
        {
          id: "stock-return",
          text: "A 50% match means the retirement balance grew 50% this month because of the stock market, and that growth appears on the Investing screen.",
          correct: false,
          why: "The percent describes the employer’s rule, not a market return. Market performance is not applied.",
        },
        {
          id: "replaces-emergency",
          text: "A match replaces an emergency fund, because retirement money is the account you spend when a surprise bill arrives.",
          correct: false,
          why: "Retirement deposits are not a spending account here. An emergency bucket is the money set aside for surprises.",
        },
        {
          id: "score-gate",
          text: "The match is paid only when the educational score is above 700.",
          correct: false,
          why: "The educational score does not control pay or a match.",
        },
      ],
    },
  },
];

export const CHECKPOINTS: CheckpointDef[] = RAW_CHECKPOINTS.map((checkpoint) => annotateCheckpoint(checkpoint));

export function checkpointsFor(month: number, when: CheckpointDef["when"]): CheckpointDef[] {
  return CHECKPOINTS.filter((item) => item.month === month && item.when === when);
}
