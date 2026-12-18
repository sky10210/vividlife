/**
 * Classroom assumptions that are NOT the owner's verified workbook figures.
 *
 * PLACEHOLDER — pending Workbook v0.4 (Google Drive catalog).
 * Replace this module when the owner provides verified offers and assumptions.
 * Federal brackets and FICA rates live in src/domain/tax.ts and are cited there.
 * Everything in this file is either a fictional VividLife rule or a clearly
 * labeled stand-in.
 */

export const PLACEHOLDER_STATUS =
  "PLACEHOLDER — pending the owner's verified Workbook v0.4 job offers and classroom assumptions from the VividLessons Google Drive catalog.";

/** Fictional flat state withholding used on every pay stub. Not a claim that the student lives in any particular state. */
export const EXAMPLE_STATE_WITHHOLDING_BPS = 300;

export const STARTING_CHECKING_CENTS = 150_000;
export const STARTING_SAVINGS_CENTS = 20_000;

export const OVERDRAFT_FEE_CENTS = 3_400;
export const MAX_OVERDRAFT_FEES_PER_MONTH = 3;
export const RENT_LATE_FEE_CENTS = 4_000;
export const OTHER_LATE_FEE_CENTS = 1_500;
export const LOAN_LATE_FEE_CENTS = 2_500;

export const PHONE_BILL_CENTS = 4_800;
export const PHONE_NAME = "Lakeshore Mobile";

export const GROCERY_PLANS = {
  thrifty: { id: "thrifty", label: "Thrifty", cents: 22_000, detail: "Store brands, a list, and almost no takeout." },
  typical: { id: "typical", label: "Typical", cents: 32_000, detail: "A normal grocery run plus a few convenience meals." },
  flexible: { id: "flexible", label: "Flexible", cents: 48_000, detail: "Groceries plus regular takeout and snacks." },
} as const;

export type GroceryPlanId = keyof typeof GROCERY_PLANS;

export const SUBSCRIPTIONS = {
  stream: { id: "stream", label: "StreamBox", cents: 1_400, detail: "Video streaming. Easy to cancel in this simulation." },
  music: { id: "music", label: "Northline Audio", cents: 1_100, detail: "Music streaming. A want, not a bill you must pay." },
  gym: { id: "gym", label: "Lakeshore Rec Pass", cents: 2_800, detail: "Gym membership. The city parks are free." },
} as const;

export type SubscriptionId = keyof typeof SUBSCRIPTIONS;

export const CARD_LIMIT_CENTS = 80_000;
export const CARD_APR_BPS = 2_199;
export const CARD_PRODUCT_NAME = "VividBank Learning Card";

export const SAVINGS_ACCOUNT_NAME = "VividBank High-Yield Savings";
export const CHECKING_ACCOUNT_NAME = "VividBank Everyday Checking";

/** Used-car classroom loan. Not a dealer quote. */
export const CAR_PRICE_CENTS = 740_000;
export const CAR_DOWN_CENTS = 50_000;
export const CAR_APR_BPS = 949;
export const CAR_TERM_MONTHS = 36;
export const CAR_NAME = "2015 Cedar Hatch";
/** Remaining value × 985 / 1000 each month (1.5% decline). */
export const CAR_KEEP_BPS = 9_850;

export const OPTIONAL_PURCHASES = [
  { id: "headphones", name: "New headphones", cents: 7_400, detail: "A want. Your current pair still works." },
  { id: "sneakers", name: "Name-brand sneakers", cents: 9_600, detail: "A want. You already have shoes that fit." },
  { id: "concert", name: "Concert ticket", cents: 6_800, detail: "A night out. The memory is real. So is the cost." },
  { id: "jacket", name: "Winter jacket", cents: 8_800, detail: "Closer to a need if you do not own one. Still a choice." },
] as const;

export const PRODUCT = {
  sku: "VL-LIFE-001-INTERACTIVE",
  name: "VividLife: The Real World Simulator",
  subtitle: "Your Decisions. Your Money. Your Future.",
  brand: "VividLessons",
  tagline: "Learn. Apply. Succeed.",
  activity: "VividLife: The Real World Simulator",
} as const;
