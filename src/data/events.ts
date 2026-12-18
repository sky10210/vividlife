/**
 * Original VividLife life events.
 * Not copied from any commercial game, bank, or the owner's unpublished workbook.
 * Standards tags are applied when the library is exported.
 */

import { MORE_EVENTS } from "./eventsMore";
import { annotateEvent, type CurriculumUnit, type StandardId } from "./standards";

export type EventTone = "positive" | "negative" | "neutral";

export type Effect =
  | { type: "spend"; cents: number; category: string; description: string; from: "checking" | "credit" }
  | { type: "income"; cents: number; description: string }
  | { type: "wage"; hourlyDeltaCents: number }
  | { type: "rent"; deltaCents: number }
  | { type: "inflation"; addBps: number }
  | { type: "limit"; deltaCents: number }
  | { type: "hours"; nextMonthBps: number }
  | { type: "claim"; peril: "renters" | "collision" | "health"; lossCents: number; description: string; from: "checking" | "credit" }
  | { type: "queueBill"; cents: number; category: string; description: string }
  | { type: "queueIncome"; cents: number; description: string }
  | { type: "setAside"; bps: number; ofCents: number; description: string }
  | { type: "overtime"; hours: number }
  | { type: "setHousing"; housingId: string }
  | { type: "returnDeposit" }
  | { type: "carValue"; deltaCents: number }
  | { type: "streamPrice"; cents: number };

export interface EventOption {
  id: string;
  label: string;
  detail: string;
  /** Used by the scripted test policy. Not shown as "the right answer." */
  tag: "prudent" | "balanced" | "costly";
  /** Hidden when the student has no learning card. */
  requiresCard?: boolean;
  effects: Effect[];
  result: string;
}

export interface LifeEvent {
  id: string;
  title: string;
  tone: EventTone;
  tier: "onboarding" | "standard";
  why: string;
  lesson: string;
  requires?: {
    car?: boolean;
    noCar?: boolean;
    roommate?: boolean;
    family?: boolean;
    leaseholder?: boolean;
    card?: boolean;
    health?: boolean;
    job?: string[];
    monthMin?: number;
    monthMax?: number;
    overtime?: boolean;
  };
  options: EventOption[];
  unit: CurriculumUnit;
  standards: StandardId[];
}

export type EventDraft = Omit<LifeEvent, "unit" | "standards">;

export interface LifeContext {
  month: number;
  housingKind: "studio" | "roommate" | "family";
  housingId: string;
  hasCar: boolean;
  hasCard: boolean;
  health: boolean;
  jobId: string;
  overtime: boolean;
}

export function eventApplies(event: LifeEvent, ctx: LifeContext): boolean {
  const need = event.requires;
  if (!need) return true;
  if (need.car && !ctx.hasCar) return false;
  if (need.noCar && ctx.hasCar) return false;
  if (need.roommate && ctx.housingKind !== "roommate") return false;
  if (need.family && ctx.housingKind !== "family") return false;
  if (need.leaseholder && ctx.housingKind === "family") return false;
  if (need.card && !ctx.hasCard) return false;
  if (need.health && !ctx.health) return false;
  if (need.overtime && !ctx.overtime) return false;
  if (need.job && !need.job.includes(ctx.jobId)) return false;
  if (need.monthMin && ctx.month < need.monthMin) return false;
  if (need.monthMax && ctx.month > need.monthMax) return false;
  return true;
}

const RAW_EVENTS: EventDraft[] = [
  {
    id: "starter-kit",
    title: "Move-in week supply run",
    tone: "neutral",
    tier: "onboarding",
    why: "Everyone needs a few things in the first week, whether or not they signed a lease.",
    lesson: "A small planned purchase is different from an emergency. Naming it keeps it from landing on a card by accident.",
    options: [
      {
        id: "thrift",
        label: "Buy a $28 thrift kit",
        detail: "Lamp, hangers, and a pan from a secondhand shop. Pay from checking.",
        tag: "prudent",
        effects: [{ type: "spend", cents: 2_800, category: "household", description: "Move-in thrift kit", from: "checking" }],
        result: "You spent $28 from checking. The apartment is usable. Nothing went on a card.",
      },
      {
        id: "new",
        label: "Buy a $95 new set",
        detail: "Matching new basics. Pay from checking.",
        tag: "balanced",
        effects: [{ type: "spend", cents: 9_500, category: "household", description: "Move-in household set", from: "checking" }],
        result: "You spent $95 from checking. Convenient, and it used cash you might have wanted for bills.",
      },
      {
        id: "card",
        label: "Put a $95 set on the card",
        detail: "Same new set, charged to the learning card.",
        tag: "costly",
        requiresCard: true,
        effects: [{ type: "spend", cents: 9_500, category: "household", description: "Move-in household set", from: "credit" }],
        result: "The $95 became a card charge. It is not due until the statement. Interest stays off if you pay that statement in full.",
      },
    ],
  },
  {
    id: "packed-lunch",
    title: "First Friday with coworkers",
    tone: "neutral",
    tier: "onboarding",
    why: "The first month includes social spending, not just rent.",
    lesson: "Saying yes has a price. Saying no has a tradeoff too. Either choice can be reasonable if you meant to make it.",
    options: [
      {
        id: "pack",
        label: "Bring food from home",
        detail: "Cost is already inside your grocery plan.",
        tag: "prudent",
        effects: [],
        result: "No extra charge. You still went. The grocery plan you already chose covers this.",
      },
      {
        id: "join",
        label: "Join and pay $18",
        detail: "One restaurant lunch from checking.",
        tag: "balanced",
        effects: [{ type: "spend", cents: 1_800, category: "food", description: "Coworker lunch", from: "checking" }],
        result: "Checking is lower by $18. One lunch will not decide your year. A habit of them might.",
      },
    ],
  },
  {
    id: "phone-screen",
    title: "Cracked phone screen",
    tone: "negative",
    tier: "standard",
    why: "Phones break whether or not you own a car. Renters insurance in this model does not cover accidental screen damage.",
    lesson: "A repair now is often cheaper than replacing the phone. A want (the newest model) can hide inside a need (a working phone).",
    options: [
      {
        id: "repair",
        label: "Repair it for $120",
        detail: "Pay the repair shop from checking.",
        tag: "prudent",
        effects: [{ type: "spend", cents: 12_000, category: "household", description: "Phone screen repair", from: "checking" }],
        result: "You paid $120 from checking. The phone works. No new monthly payment.",
      },
      {
        id: "budget",
        label: "Buy a $90 refurbished phone",
        detail: "Your number moves over. Pay from checking.",
        tag: "balanced",
        effects: [{ type: "spend", cents: 9_000, category: "household", description: "Refurbished phone", from: "checking" }],
        result: "You paid $90 from checking. The old phone is done. The bill for service does not change.",
      },
      {
        id: "flagship",
        label: "Finance a $480 upgrade on the card",
        detail: "A new phone you do not need in order to have a working one.",
        tag: "costly",
        requiresCard: true,
        effects: [{ type: "spend", cents: 48_000, category: "household", description: "New phone charged to card", from: "credit" }],
        result: "The card balance rose by $480. The minimum payment will not make this cheap. Paying the statement in full avoids interest.",
      },
    ],
  },
  {
    id: "scam-text",
    title: "Text: “Your refund is ready”",
    tone: "negative",
    tier: "standard",
    why: "Anyone with a phone can get this text. It does not depend on your job or your car.",
    lesson: "Banks and the IRS do not ask you to tap a surprise link to get a refund. The number on your statement is the one to use.",
    options: [
      {
        id: "ignore",
        label: "Delete it and do nothing",
        detail: "No money moves.",
        tag: "prudent",
        effects: [],
        result: "You deleted the text. Nothing left your accounts. That was the whole defense.",
      },
      {
        id: "call-bank",
        label: "Call the number on your statement",
        detail: "Five minutes, no fee in this simulation.",
        tag: "balanced",
        effects: [],
        result: "VividBank confirms it did not send the text. You lose no money. Real banks work the same way: use the number you already have.",
      },
      {
        id: "tap",
        label: "Tap the link and “confirm”",
        detail: "A $65 payment leaves checking.",
        tag: "costly",
        effects: [{ type: "spend", cents: 6_500, category: "fees", description: "Unauthorized payment from a fake refund link", from: "checking" }],
        result: "Checking dropped by $65. In this simulation the payment stands. Reporting it quickly is the recovery you skipped.",
      },
    ],
  },
  {
    id: "hours-cut",
    title: "Next month’s hours are cut 20%",
    tone: "negative",
    tier: "standard",
    why: "Hourly work can shrink without a performance story. It can happen in any of the three example jobs.",
    lesson: "A lower check is easier to survive when rent and the card are not already at the ceiling. Cutting wants beats hoping the hours come back.",
    options: [
      {
        id: "plan",
        label: "Accept it and tighten next month",
        detail: "Hours fall to 80% next month only. No fee.",
        tag: "prudent",
        effects: [{ type: "hours", nextMonthBps: 8_000 }],
        result: "Next month’s gross pay is 80% of a normal check. The cut lasts one month. Bills do not shrink on their own.",
      },
      {
        id: "card-bridge",
        label: "Plan to float $150 of groceries on the card",
        detail: "A charge now, before the smaller check arrives.",
        tag: "costly",
        requiresCard: true,
        effects: [
          { type: "hours", nextMonthBps: 8_000 },
          { type: "spend", cents: 15_000, category: "food", description: "Groceries floated before a short paycheck", from: "credit" },
        ],
        result: "Hours still drop next month, and the card is $150 higher today. The card did not replace the lost pay. It delayed it, with interest if you do not pay the statement.",
      },
    ],
  },
  {
    id: "promotion",
    title: "A $0.75 raise, starting next check",
    tone: "positive",
    tier: "standard",
    why: "Raises show up in some seeded years and not others. Your starting offer did not promise one.",
    lesson: "A raise increases gross, tax, and take-home. Lifestyle costs do not have to rise with it.",
    options: [
      {
        id: "keep",
        label: "Accept and keep your current spending",
        detail: "Hourly pay rises by $0.75 starting with the next paycheck.",
        tag: "prudent",
        effects: [{ type: "wage", hourlyDeltaCents: 75 }],
        result: "Your hourly rate is $0.75 higher on future checks. This month’s deposit already happened and does not change.",
      },
      {
        id: "celebrate",
        label: "Accept and spend $70 celebrating",
        detail: "The raise still happens. Checking pays for a dinner.",
        tag: "balanced",
        effects: [
          { type: "wage", hourlyDeltaCents: 75 },
          { type: "spend", cents: 7_000, category: "fun", description: "Raise celebration dinner", from: "checking" },
        ],
        result: "The raise starts next check. Tonight cost $70 from checking. One dinner is fine if the rest of the raise is not already spent.",
      },
    ],
  },
  {
    id: "saturday-ot",
    title: "Saturday overtime is offered",
    tone: "positive",
    tier: "standard",
    requires: { overtime: true },
    why: "Only the warehouse example offers overtime. The clinic and parks roles do not.",
    lesson: "Overtime gross is not overtime net. This simulation withholds FICA, state tax, retirement, and federal tax at your current effective rate.",
    options: [
      {
        id: "work",
        label: "Work 6 hours at 1.5×",
        detail: "An extra deposit posts now.",
        tag: "prudent",
        effects: [{ type: "overtime", hours: 6 }],
        result: "The extra deposit is in checking. Look at the stub: the net is smaller than 1.5 × your wage × 6 because deductions still apply.",
      },
      {
        id: "rest",
        label: "Decline and keep the day",
        detail: "No extra pay.",
        tag: "balanced",
        effects: [],
        result: "No extra deposit. Rest is allowed. The bills do not get smaller because you rested.",
      },
    ],
  },
  {
    id: "rent-bump",
    title: "Notice: rent rises $45 next month",
    tone: "negative",
    tier: "standard",
    requires: { leaseholder: true, monthMin: 3 },
    why: "You have a lease in your name, so a rent notice can reach you. Family-home contributions use a different event.",
    lesson: "A permanent bill needs a permanent place in the budget. A one-time cut does not cover a higher rent forever.",
    options: [
      {
        id: "accept",
        label: "Accept the $45 increase",
        detail: "Rent is $45 higher starting next month.",
        tag: "prudent",
        effects: [{ type: "rent", deltaCents: 4_500 }],
        result: "Next month’s rent includes the extra $45. Your deposit does not change.",
      },
      {
        id: "fight-fee",
        label: "Pay a $60 rush application to shop listings",
        detail: "You still owe the increase. The fee is the cost of looking.",
        tag: "costly",
        effects: [
          { type: "rent", deltaCents: 4_500 },
          { type: "spend", cents: 6_000, category: "housing", description: "Rush rental application fee", from: "checking" },
        ],
        result: "You paid $60 and the rent still rises. In this simulation the search does not find a cheaper unit in time. Fees without a result are still fees.",
      },
    ],
  },
  {
    id: "roommate-out",
    title: "Your roommate is moving out",
    tone: "negative",
    tier: "standard",
    requires: { roommate: true, monthMin: 3 },
    why: "This only happens on the shared Maple Court lease.",
    lesson: "A roommate’s share is not guaranteed income. The recovery options are real: cover it, replace them, or change housing.",
    options: [
      {
        id: "replace",
        label: "Spend $40 to find a new roommate",
        detail: "You cover one month of the empty share, then a new roommate starts.",
        tag: "prudent",
        effects: [
          { type: "spend", cents: 4_000, category: "housing", description: "Roommate search costs", from: "checking" },
          { type: "queueBill", cents: 84_000, category: "housing", description: "One month covering the empty bedroom", },
        ],
        result: "You paid $40 now. Next month includes one extra $840 housing bill for the empty room. After that, your share returns to normal in this simulation.",
      },
      {
        id: "cover",
        label: "Take the full lease",
        detail: "Rent becomes $1,680 and utilities rise. The deposit you already paid stays.",
        tag: "costly",
        effects: [{ type: "setHousing", housingId: "maple-solo" }],
        result: "The full rent is now yours. Privacy went up. So did the bill. Check whether the new rent still fits the paycheck.",
      },
      {
        id: "home",
        label: "Move back to a family contribution",
        detail: "The landlord returns your deposit. Next month’s housing cost becomes the family contribution.",
        tag: "balanced",
        effects: [{ type: "returnDeposit" }, { type: "setHousing", housingId: "family-home" }],
        result: "The deposit returned to checking. It is spendable again. Next month you pay the family contribution instead of Maple Court rent. Independence changed. The grade does not score that.",
      },
    ],
  },
  {
    id: "family-tight",
    title: "The household asks for an extra $100",
    tone: "neutral",
    tier: "standard",
    requires: { family: true },
    why: "You chose the family-home path, so a household squeeze can include you.",
    lesson: "Lower rent is not the same as zero obligation. A one-time contribution is different from a new permanent bill.",
    options: [
      {
        id: "pay",
        label: "Contribute $100 from checking",
        detail: "One time.",
        tag: "prudent",
        effects: [{ type: "spend", cents: 10_000, category: "housing", description: "Extra household contribution", from: "checking" }],
        result: "Checking is lower by $100. Next month’s regular contribution does not change.",
      },
      {
        id: "partial",
        label: "Contribute $40 and explain the rest",
        detail: "A smaller one-time payment.",
        tag: "balanced",
        effects: [{ type: "spend", cents: 4_000, category: "housing", description: "Partial household contribution", from: "checking" }],
        result: "You paid $40. In this simulation the household accepts it. A real conversation may not. The model is not a family.",
      },
    ],
  },
  {
    id: "urgent-care",
    title: "Urgent care after a weekend injury",
    tone: "negative",
    tier: "standard",
    why: "A medical bill can happen on every path. Your health enrollment changes the part you pay.",
    lesson: "The premium you pay in healthy months is what buys a copay in this model. Declining coverage keeps the premium and leaves the full bill.",
    options: [
      {
        id: "pay-check",
        label: "Pay your share from checking",
        detail: "Enrolled: $45 copay. Not enrolled: the full $220 visit.",
        tag: "prudent",
        effects: [{ type: "claim", peril: "health", lossCents: 22_000, description: "Urgent care visit", from: "checking" }],
        result: "Your share left checking. If you were enrolled, the plan absorbed the rest in this classroom model. Premiums can still change at real insurers. They do not change here.",
      },
      {
        id: "pay-card",
        label: "Put your share on the card",
        detail: "Same bill, charged instead of paid from checking.",
        tag: "costly",
        requiresCard: true,
        effects: [{ type: "claim", peril: "health", lossCents: 22_000, description: "Urgent care visit", from: "credit" }],
        result: "Your share is now card debt. The medical story is over. The interest story starts if the statement is not paid in full.",
      },
    ],
  },
  {
    id: "transit-detour",
    title: "Your usual route is down for a week",
    tone: "neutral",
    tier: "standard",
    requires: { noCar: true },
    why: "You do not have a car, so a route outage affects you. Students with cars do not get this event.",
    lesson: "Transportation has failure modes even when you do not own a vehicle. They are usually smaller than a repair, and they are still real.",
    options: [
      {
        id: "wait",
        label: "Leave earlier and wait",
        detail: "No added cost.",
        tag: "prudent",
        effects: [],
        result: "No money moved. You absorbed the outage with time.",
      },
      {
        id: "ride",
        label: "Pay $32 for rideshares",
        detail: "From checking, this week only.",
        tag: "balanced",
        effects: [{ type: "spend", cents: 3_200, category: "transport", description: "Rideshares during a route outage", from: "checking" }],
        result: "Checking paid $32. The monthly pass is unchanged.",
      },
    ],
  },
  {
    id: "car-battery",
    title: "The car needs a battery",
    tone: "negative",
    tier: "standard",
    requires: { car: true },
    why: "You own the Cedar Hatch, so a repair can reach you. No car, no battery bill.",
    lesson: "Liability insurance does not pay for a worn-out battery. Maintenance is not a collision claim.",
    options: [
      {
        id: "shop",
        label: "Pay $165 at a shop",
        detail: "From checking.",
        tag: "prudent",
        effects: [{ type: "spend", cents: 16_500, category: "transport", description: "Replacement battery", from: "checking" }],
        result: "You paid $165 from checking. The car starts. Insurance was not involved, because this was not a covered crash.",
      },
      {
        id: "card",
        label: "Put the $165 on the card",
        detail: "Same battery, financed for a month or more.",
        tag: "costly",
        requiresCard: true,
        effects: [{ type: "spend", cents: 16_500, category: "transport", description: "Replacement battery on card", from: "credit" }],
        result: "The card balance rose by $165. Compare that with paying cash: the battery costs more if interest sticks to it.",
      },
    ],
  },
  {
    id: "car-tires",
    title: "Two tires fail inspection",
    tone: "negative",
    tier: "standard",
    requires: { car: true, monthMin: 4 },
    why: "Another car-only repair, later in the year, so it is not the same bill as a battery.",
    lesson: "A payment plan can be a recovery tool. It can also be a debt. Read which one you are signing.",
    options: [
      {
        id: "cash",
        label: "Pay $240 from checking",
        detail: "Two basic tires.",
        tag: "prudent",
        effects: [{ type: "spend", cents: 24_000, category: "transport", description: "Two replacement tires", from: "checking" }],
        result: "You paid $240 once. No new monthly bill.",
      },
      {
        id: "split",
        label: "Pay $130 now and $130 next month",
        detail: "The shop’s two-part bill. $20 more than paying once.",
        tag: "balanced",
        effects: [
          { type: "spend", cents: 13_000, category: "transport", description: "Tire payment 1 of 2", from: "checking" },
          { type: "queueBill", cents: 13_000, category: "transport", description: "Tire payment 2 of 2" },
        ],
        result: "You paid $130 now and owe $130 next month. The extra $20 is the price of spreading the bill. That can be worth it if checking would otherwise overdraft.",
      },
    ],
  },
  {
    id: "fender",
    title: "A low-speed parking-lot dent",
    tone: "negative",
    tier: "standard",
    requires: { car: true, monthMin: 2 },
    why: "You have a car, so a collision event can apply. The payout follows the auto policy you actually chose.",
    lesson: "Liability-only insurance does not repair your car. Full coverage pays after the deductible, up to the classroom limit.",
    options: [
      {
        id: "claim",
        label: "Handle a $1,100 repair under your policy",
        detail: "You pay whatever your coverage does not. The rest is the insurer’s share in this model.",
        tag: "prudent",
        effects: [{ type: "claim", peril: "collision", lossCents: 110_000, description: "Parking-lot dent repair", from: "checking" }],
        result: "Your out-of-pocket amount follows the policy on the Insurance page. If you chose liability only, you pay the full $1,100. If you chose collision, you pay the deductible and the policy pays the rest, up to its limit.",
      },
      {
        id: "ignore",
        label: "Skip the repair",
        detail: "No bill. The car’s classroom value drops an extra $300.",
        tag: "costly",
        effects: [{ type: "carValue", deltaCents: -30_000 }],
        result: "No cash left today. The car’s classroom value dropped an extra $300 on top of the ordinary monthly decline. That loss is on your net worth, not a checking transaction.",
      },
    ],
  },
  {
    id: "theft",
    title: "A bag is stolen from your place",
    tone: "negative",
    tier: "standard",
    requires: { leaseholder: true },
    why: "You live in a rented place, so a belongings loss can be a renters claim. The family-home path does not use this event.",
    lesson: "Insurance pays after the deductible and only up to the limit. A $400 loss with a $500 deductible pays $0.",
    options: [
      {
        id: "replace-check",
        label: "Replace $400 of belongings",
        detail: "Your policy pays first if it covers anything. You pay the rest from checking.",
        tag: "prudent",
        effects: [{ type: "claim", peril: "renters", lossCents: 40_000, description: "Stolen bag and contents", from: "checking" }],
        result: "The Insurance page matches this result. No policy, or a loss under the deductible, means you paid the whole $400.",
      },
      {
        id: "replace-card",
        label: "Replace them on the card",
        detail: "Same claim math. Your share goes on the card.",
        tag: "costly",
        requiresCard: true,
        effects: [{ type: "claim", peril: "renters", lossCents: 40_000, description: "Stolen bag and contents", from: "credit" }],
        result: "Your share is on the card. The insurer’s share, if any, never passed through your accounts.",
      },
    ],
  },
  {
    id: "side-gig",
    title: "A neighbor offers a Saturday job",
    tone: "positive",
    tier: "standard",
    why: "Extra earned income is not limited to one career path.",
    lesson: "This pay has no withholding. It is not free of tax in real life. Setting cash aside is a classroom estimate, not a tax filing.",
    options: [
      {
        id: "set-aside",
        label: "Earn $140 and set aside 25%",
        detail: "The full $140 hits checking, then 25% moves to savings.",
        tag: "prudent",
        effects: [
          { type: "income", cents: 14_000, description: "Saturday side job — no taxes withheld" },
          { type: "setAside", bps: 2_500, ofCents: 14_000, description: "Set aside for the side-job tax estimate" },
        ],
        result: "Checking received $140 with no tax withheld. $35 moved to savings labeled as a tax set-aside. That 25% is a classroom estimate, not a bill from a tax agency and not a promise of what you would owe.",
      },
      {
        id: "spend",
        label: "Earn $140 and keep it all in checking",
        detail: "Nothing is set aside.",
        tag: "costly",
        effects: [{ type: "income", cents: 14_000, description: "Saturday side job — no taxes withheld" }],
        result: "Checking is up $140. No tax was withheld. In real life a side job can still create a tax bill later. This simulation will not file one for you.",
      },
    ],
  },
  {
    id: "limit-up",
    title: "VividBank offers a $200 limit increase",
    tone: "neutral",
    tier: "standard",
    requires: { card: true, monthMin: 4 },
    why: "You opened the learning card, so an issuer-style offer can appear. Accepting does not require a new application in this model.",
    lesson: "A higher limit lowers utilization only if the balance stays put. It is also more room to borrow.",
    options: [
      {
        id: "accept",
        label: "Accept the higher limit",
        detail: "Limit rises by $200. No fee and no hard inquiry in this model.",
        tag: "balanced",
        effects: [{ type: "limit", deltaCents: 20_000 }],
        result: "Your limit is $200 higher. Utilization percent dropped if you carried a balance. The dollars you owe did not.",
      },
      {
        id: "decline",
        label: "Keep the current limit",
        detail: "No change.",
        tag: "prudent",
        effects: [],
        result: "The limit stays where it is. You cannot accidentally grow into room you do not have.",
      },
    ],
  },
  {
    id: "bank-error",
    title: "Checking shows an extra $40",
    tone: "neutral",
    tier: "standard",
    why: "Reconciling a statement matters on every path.",
    lesson: "Money that is not yours can be reversed. Spending it creates a second problem.",
    options: [
      {
        id: "report",
        label: "Report the error before you spend it",
        detail: "The bank reverses it immediately. No fee.",
        tag: "prudent",
        effects: [],
        result: "You flagged the $40. It never became spendable. The statement and the ledger match.",
      },
      {
        id: "spend",
        label: "Spend the $40",
        detail: "It posts now and is reversed next month, plus a $15 research fee.",
        tag: "costly",
        effects: [
          { type: "income", cents: 4_000, description: "Bank error credit — not your money" },
          { type: "spend", cents: 4_000, category: "fun", description: "Spent a bank error credit", from: "checking" },
          { type: "queueBill", cents: 4_000, category: "fees", description: "Reversal of bank error credit" },
          { type: "queueBill", cents: 1_500, category: "fees", description: "Account research fee" },
        ],
        result: "You spent $40 that was not yours. Next month checking owes the $40 back plus a $15 fee. The “free” money cost $15 and a mess.",
      },
    ],
  },
  {
    id: "inflation-food",
    title: "Grocery prices step up",
    tone: "negative",
    tier: "standard",
    requires: { monthMin: 5 },
    why: "Prices can rise for every household in the same seeded year.",
    lesson: "Inflation shows up as the same cart costing more. Your plan amounts rise 6% for the rest of the year in this model.",
    options: [
      {
        id: "adjust",
        label: "Keep your plan and accept the 6% step-up",
        detail: "Future grocery choices cost 6% more.",
        tag: "prudent",
        effects: [{ type: "inflation", addBps: 600 }],
        result: "Grocery plans are 6% higher for the remaining months. A thrifty plan is still the thrifty plan. It just costs more.",
      },
      {
        id: "ignore",
        label: "Ignore it and put the difference on the card later",
        detail: "The prices still rise. You also add a $25 convenience charge now.",
        tag: "costly",
        requiresCard: true,
        effects: [
          { type: "inflation", addBps: 600 },
          { type: "spend", cents: 2_500, category: "food", description: "Convenience grocery markup", from: "credit" },
        ],
        result: "Prices still rose, and the card took a $25 markup. Ignoring a higher bill does not freeze the old price.",
      },
    ],
  },
  {
    id: "lost-card",
    title: "You cannot find your debit card",
    tone: "neutral",
    tier: "standard",
    why: "A debit card is part of checking, on every path.",
    lesson: "Reporting a lost card quickly is cheaper than discovering a charge. Speed is the product.",
    options: [
      {
        id: "freeze",
        label: "Freeze the card now",
        detail: "No fraudulent charge in this simulation. Replacement fee $0.",
        tag: "prudent",
        effects: [],
        result: "The card is frozen. No money moved. A replacement is free in this classroom bank. Real banks differ. The habit does not.",
      },
      {
        id: "wait",
        label: "Wait until morning",
        detail: "A $55 charge posts overnight.",
        tag: "costly",
        effects: [{ type: "spend", cents: 5_500, category: "fees", description: "Charge after a lost debit card", from: "checking" }],
        result: "Waiting cost $55. The charge is final in this simulation. Freezing first would have blocked it.",
      },
    ],
  },
  {
    id: "training",
    title: "A short certificate course is open",
    tone: "positive",
    tier: "standard",
    requires: { monthMin: 2, monthMax: 9 },
    why: "Training is an opportunity, not an emergency. Any example job can see the listing.",
    lesson: "A cost today can be an investment in pay later. This model reimburses half next month if you pay. It does not guarantee a raise.",
    options: [
      {
        id: "take",
        label: "Pay $160 tuition from checking",
        detail: "Half is reimbursed next month. No raise is added.",
        tag: "balanced",
        effects: [
          { type: "spend", cents: 16_000, category: "education", description: "Short certificate course", from: "checking" },
          { type: "queueIncome", cents: 8_000, description: "Employer reimbursement — half of course tuition" },
        ],
        result: "You paid $160. Next month checking receives an $80 reimbursement. Your wage does not change. The course is practice with delayed payback, not a promise.",
      },
      {
        id: "skip",
        label: "Skip it this year",
        detail: "No cost.",
        tag: "prudent",
        effects: [],
        result: "You kept the $160. You also skipped the reimbursement. Neither choice is graded as wealth.",
      },
    ],
  },
  {
    id: "wellness",
    title: "Health plan wellness credit",
    tone: "positive",
    tier: "standard",
    requires: { health: true, monthMin: 3 },
    why: "You enrolled in a health plan, so a wellness credit can apply. Students who declined coverage do not get this.",
    lesson: "A premium can come with small benefits. Taking the credit is cash. Skipping the extra form keeps the information you would have typed. The credit is smaller than a real medical bill.",
    options: [
      {
        id: "take",
        label: "Complete the quiz and take $40",
        detail: "Deposited to checking.",
        tag: "prudent",
        effects: [{ type: "income", cents: 4_000, description: "Health plan wellness credit" }],
        result: "$40 landed in checking. It does not repay a year of premiums. It is a benefit of being enrolled.",
      },
      {
        id: "skip",
        label: "Skip the quiz",
        detail: "No credit. You also skip an extra form.",
        tag: "balanced",
        effects: [],
        result: "You left the $40 unclaimed and skipped a form that was not required to keep coverage. Either choice can fit.",
      },
    ],
  },
  {
    id: "sub-hike",
    title: "StreamBox raises its price",
    tone: "neutral",
    tier: "standard",
    requires: { monthMin: 4 },
    why: "Subscriptions are optional spending you can still cancel.",
    lesson: "A higher price is a new decision, not a law. Canceling is allowed in this simulation.",
    options: [
      {
        id: "cancel",
        label: "Cancel StreamBox",
        detail: "The price hike does not apply because the service turns off.",
        tag: "prudent",
        effects: [{ type: "streamPrice", cents: 0 }],
        result: "StreamBox is off for the rest of the simulation. The higher price never bills you.",
      },
      {
        id: "keep",
        label: "Keep it at the new $17",
        detail: "The plan price for StreamBox becomes $17 for the rest of the year if you leave it on.",
        tag: "balanced",
        effects: [{ type: "streamPrice", cents: 1_700 }],
        result: "StreamBox now costs $17 when it is on. Turn it on or off in this month’s spending plan.",
      },
    ],
  },
  {
    id: "holiday-trip",
    title: "Friends are splitting a trip",
    tone: "neutral",
    tier: "standard",
    requires: { monthMin: 10 },
    why: "Late-year wants show up after the habits of the year are visible.",
    lesson: "A trip can be the right use of savings you actually have. It is a weak use of a credit card you cannot pay off this month.",
    options: [
      {
        id: "stay",
        label: "Stay home",
        detail: "No cost.",
        tag: "prudent",
        effects: [],
        result: "No money moved. The emergency fund, if you built one, is still there.",
      },
      {
        id: "cash",
        label: "Pay $180 from checking",
        detail: "Your share of the trip.",
        tag: "balanced",
        effects: [{ type: "spend", cents: 18_000, category: "fun", description: "Share of a trip", from: "checking" }],
        result: "Checking paid $180. If that dips into bill money, the next screen will show it.",
      },
      {
        id: "card",
        label: "Put $180 on the card",
        detail: "Travel now, statement later.",
        tag: "costly",
        requiresCard: true,
        effects: [{ type: "spend", cents: 18_000, category: "fun", description: "Share of a trip on card", from: "credit" }],
        result: "The card balance rose by $180. A trip financed past the due date costs interest on top of the ticket.",
      },
    ],
  },
  {
    id: "dental",
    title: "A dental cleaning is due",
    tone: "neutral",
    tier: "standard",
    requires: { monthMin: 2 },
    why: "Prevention is a bill you can postpone, with a different risk than a cracked phone.",
    lesson: "Skipping prevention can be rational for one month and expensive later. This model charges a smaller visit now or a larger one if you wait.",
    options: [
      {
        id: "go",
        label: "Pay $80 and go",
        detail: "From checking. Health enrollment does not change this classroom price.",
        tag: "prudent",
        effects: [{ type: "spend", cents: 8_000, category: "health", description: "Dental cleaning", from: "checking" }],
        result: "You paid $80. There is no follow-up bill in this simulation.",
      },
      {
        id: "wait",
        label: "Wait, and pay $140 next month",
        detail: "A larger visit is scheduled.",
        tag: "costly",
        effects: [{ type: "queueBill", cents: 14_000, category: "health", description: "Delayed dental visit" }],
        result: "Nothing is due today. Next month includes a $140 dental bill. Waiting cost $60 in this model.",
      },
    ],
  },
  {
    id: "utility-spike",
    title: "A heat wave hits the electric bill",
    tone: "negative",
    tier: "standard",
    requires: { leaseholder: true },
    why: "You pay your own utilities. The family-home path includes utilities in the contribution.",
    lesson: "A one-month spike is not the same as a rent increase. Your emergency fund is the tool built for this shape of bill.",
    options: [
      {
        id: "pay",
        label: "Pay the extra $70 from checking",
        detail: "Added to this month only.",
        tag: "prudent",
        effects: [{ type: "spend", cents: 7_000, category: "utilities", description: "Electric spike", from: "checking" }],
        result: "You paid $70 once. Next month’s utility estimate returns to normal unless another event says otherwise.",
      },
      {
        id: "card",
        label: "Put the $70 on the card",
        detail: "The spike becomes revolving debt if you do not pay the statement.",
        tag: "costly",
        requiresCard: true,
        effects: [{ type: "spend", cents: 7_000, category: "utilities", description: "Electric spike on card", from: "credit" }],
        result: "The card is $70 higher. A one-month utility spike is a poor long-term resident of a credit card.",
      },
    ],
  },
];

export const LIFE_EVENTS: LifeEvent[] = [...RAW_EVENTS, ...MORE_EVENTS].map((event) => annotateEvent(event));

export function getEvent(id: string): LifeEvent {
  const event = LIFE_EVENTS.find((item) => item.id === id);
  if (!event) throw new Error(`unknown event ${id}`);
  return event;
}
