import type { CheckpointQuestion } from "../data/checkpoints";
import { SUBSCRIPTIONS } from "../data/assumptions";
import { cardInterestCents } from "../domain/creditMath";
import { settleClaim } from "../domain/coverage";
import { amortizingPaymentCents } from "../domain/loan";
import { applyBps, divRound } from "../domain/money";
import { calculatePaycheck, employerMatchCents } from "../domain/payroll";
import { emergencyRunwayCents } from "../domain/savings";
import type { CurriculumUnit, StandardId } from "../data/standards";

export interface GlossaryTerm {
  term: string;
  eli5: string;
  realWorld: string | null;
}

export type LessonCalculator = "paycheck" | "card" | "emergency" | null;

export interface PathUnit {
  id: string;
  number: number;
  title: string;
  activity: string;
  goal: string;
  lesson: string[];
  exampleTitle: string;
  exampleSteps: string[];
  terms: GlossaryTerm[];
  practiceId: string;
  calculator: LessonCalculator;
  questionIds: string[];
}

export interface CategoryCheck {
  id: string;
  unitId: string;
  title: string;
  curriculumUnit: CurriculumUnit | null;
  standards: StandardId[];
  question: CheckpointQuestion;
}

const paycheck1200 = calculatePaycheck({
  grossCents: 120_000,
  periodsPerYear: 26,
  healthCents: 0,
  retirementBps: 0,
  ytdSsWagesCents: 0,
  ytdMedicareWagesCents: 0,
  stateRateBps: 300,
});

const groceryBump = 22_000 + applyBps(22_000, 1_000);
const budgetLeft = 40_000 - 10_000 - groceryBump;
const streamYear = SUBSCRIPTIONS.stream.cents * 12;
const carPayment = amortizingPaymentCents(800_000, 799, 48);
const emergencyGap = emergencyRunwayCents(50_000, 3, 20_000).gapCents;
const claimPay = settleClaim(120_000, { deductibleCents: 50_000, limitCents: 2_000_000 }).studentPaysCents;
const matchAdded = employerMatchCents(160_000, 6_400, 400, 5_000);
const wageGross = divRound(1_600 * 20, 1);

export const PATH_UNITS: PathUnit[] = [
  {
    id: "u01",
    number: 1,
    title: "Financial foundations",
    activity: "Make Your First Financial Decisions",
    goal: "Tell a need from a want, name the opportunity cost, and choose on purpose.",
    lesson: [
      "A need is something you must have to stay safe and keep a promise, like rent, food, and the bus to work. A want is something you would like. Both can be reasonable. The skill is knowing which one you are choosing.",
      "Opportunity cost is the next best thing you give up. If two items cost the same money, buying the want means going without the need. A habit is just a choice you repeat until it feels automatic.",
    ],
    exampleTitle: "One Friday, two uses for $45",
    exampleSteps: [
      "The groceries you planned cost $45. A headset also costs $45.",
      "You can buy one of them today. The other one waits.",
      "Choosing the headset means the opportunity cost is the groceries.",
      "Choosing the groceries means the opportunity cost is the headset.",
    ],
    terms: [
      {
        term: "Need",
        eli5: "A need is a thing you get in trouble without, like a place to sleep or food for the week.",
        realWorld: "Rent and the bus fare to a shift are needs. A new phone case usually is not.",
      },
      {
        term: "Want",
        eli5: "A want is something that is nice to have and still optional.",
        realWorld: "A streaming upgrade can be a want even when the ad makes it feel urgent.",
      },
      {
        term: "Opportunity cost",
        eli5: "It is the next best thing you do not get, because you used the money or the time on something else.",
        realWorld: "Saying yes to a $45 headset can mean saying no to this week's groceries.",
      },
    ],
    practiceId: "decisions",
    calculator: null,
    questionIds: ["u01-opportunity"],
  },
  {
    id: "u02",
    number: 2,
    title: "Careers and earning income",
    activity: "Choose Your Career",
    goal: "Read a wage, turn hours into gross pay, and compare offers without treating the placeholders as real jobs.",
    lesson: [
      "Gross pay is hours times the wage, before anyone takes taxes out. A higher hourly rate is not automatically the better offer. Hours, a commute, benefits, and training all change the deal.",
      "The three offers in VividLife are Example / Placeholder Offers. They are classroom stand-ins until Workbook v0.4. Use them to practice the comparison. Do not treat the wages as quotes from real employers.",
    ],
    exampleTitle: "Ten hours at $18",
    exampleSteps: [
      "Write the wage in cents so the coins do not get lost: $18 is 1,800 cents.",
      "Multiply by the hours: 1,800 × 10 = 18,000 cents.",
      "That is $180 of gross pay.",
      "Taxes still come out. $180 is not the amount that lands in the bank.",
    ],
    terms: [
      {
        term: "Gross pay",
        eli5: "Gross pay is the whole amount you earned before taxes and other deductions.",
        realWorld: "A job ad that says $18 an hour is talking about gross pay, not the deposit on payday.",
      },
      {
        term: "Wage",
        eli5: "A wage is the price of one hour of work.",
        realWorld: "Two offers can show different wages and still pay about the same if the hours are different.",
      },
      {
        term: "Benefit",
        eli5: "A benefit is pay that is not cash in the paycheck, like help with a health premium.",
        realWorld: "A slightly lower wage with health insurance can beat a higher wage that leaves the whole premium to you.",
      },
    ],
    practiceId: "wage",
    calculator: null,
    questionIds: ["u02-wage"],
  },
  {
    id: "u03",
    number: 3,
    title: "Paychecks and taxes",
    activity: "Your First Paycheck",
    goal: "Separate gross from net, and name the federal, state, and FICA lines on a stub.",
    lesson: [
      "Net pay is what is left after deductions. FICA is Social Security plus Medicare. On a regular check in this class, federal income tax is an estimate for a single filer in 2026, and state tax is a fictional flat 3%.",
      "A W-4 tells an employer how to withhold. A W-2 reports wages at the end of the year. A 1099 is a common form for contract work. None of those forms is filled in inside this simulation, and nothing here is tax advice.",
    ],
    exampleTitle: "A $1,600 check with no benefits",
    exampleSteps: [
      "Gross is $1,600.00.",
      "The classroom estimate takes out federal income tax, Social Security, Medicare, and 3% state withholding.",
      "Social Security is 6.2% and Medicare is 1.45% of the FICA wages on this check.",
      "Add those two FICA lines when a question asks for FICA. Net pay is whatever remains.",
    ],
    terms: [
      {
        term: "Net pay",
        eli5: "Net pay is the money that is left for you after taxes and deductions.",
        realWorld: "The number in the banking app on payday is net pay, not the hourly rate times the hours.",
      },
      {
        term: "FICA",
        eli5: "FICA is the Social Security tax plus the Medicare tax.",
        realWorld: "Those two lines are on almost every employee stub, even when the amounts look small next to the gross.",
      },
      {
        term: "Withholding",
        eli5: "Withholding is money the employer sets aside for taxes before paying you.",
        realWorld: "A refund means too much was withheld. It is your own money coming back, not a bonus.",
      },
    ],
    practiceId: "paycheck",
    calculator: "paycheck",
    questionIds: ["u03-fica"],
  },
  {
    id: "u04",
    number: 4,
    title: "Banking",
    activity: "Virtual Banking Lab",
    goal: "Use checking and savings on purpose, and know what an overdraft fee does.",
    lesson: [
      "Checking is the account bills leave from. Savings is where money waits. A debit card spends what is already yours. Direct deposit puts net pay in the account without a paper check.",
      "An overdraft happens when a payment is larger than the balance. In this classroom bank, overdraft protection can pull unassigned savings and then charge a $34 fee, up to three times in a month. With protection off, the debit is declined and the fee is not charged.",
    ],
    exampleTitle: "$20 in checking and a $35 debit",
    exampleSteps: [
      "The debit is $15 bigger than checking.",
      "With overdraft on, the payment still goes through and a $34 fee is added.",
      "Checking is then negative by the shortfall plus the fee.",
      "With overdraft off, the store is declined and the $20 stays put.",
    ],
    terms: [
      {
        term: "Overdraft",
        eli5: "An overdraft is spending money the checking account does not have.",
        realWorld: "A $4 coffee can turn into a $34 fee when the account is already empty.",
      },
      {
        term: "Direct deposit",
        eli5: "Direct deposit is your employer sending your pay straight into your account.",
        realWorld: "Payday shows up as a deposit even if you never hold a paper check.",
      },
      {
        term: "FDIC or NCUA",
        eli5: "These are insurance programs that protect deposits at covered banks and credit unions if the institution fails.",
        realWorld: "A debit card still needs a PIN you do not share. Deposit insurance does not replace money stolen because someone knows your login.",
      },
    ],
    practiceId: "bank",
    calculator: null,
    questionIds: ["u04-overdraft"],
  },
  {
    id: "u05",
    number: 5,
    title: "Budgeting and spending",
    activity: "Survive Your First Month",
    goal: "Build a plan for fixed bills, variable spending, inflation, and subscriptions.",
    lesson: [
      "A budget is a plan for money you have not spent yet. Fixed costs stay about the same, like rent. Variable costs move, like groceries and electricity. Inflation means the same cart can cost more than it did last month, so a plan has to be checked again.",
      "A subscription is a want that repeats. One month looks small. Twelve months is the real price. Canceling is a budget decision, not a punishment.",
    ],
    exampleTitle: "A 10% grocery bump",
    exampleSteps: [
      "Start with the grocery amount and the inflation percent.",
      "Ten percent of $220 is $22, so the cart becomes $242.",
      "Subtract the new groceries and the other bills from income.",
      "If the result is negative, cut a want before you skip a need.",
    ],
    terms: [
      {
        term: "Fixed cost",
        eli5: "A fixed cost is a bill that stays about the same each month.",
        realWorld: "Rent is fixed until the lease changes. Groceries are not.",
      },
      {
        term: "Inflation",
        eli5: "Inflation means prices in general go up, so the same money buys less.",
        realWorld: "The cereal you bought last month can ring up higher even when you put the same box in the cart.",
      },
      {
        term: "Subscription",
        eli5: "A subscription is a service that charges you again until you cancel it.",
        realWorld: "StreamBox at $14 looks like a snack. Across a year it is $168.",
      },
    ],
    practiceId: "budget",
    calculator: null,
    questionIds: ["u05-budget", "u05-subs"],
  },
  {
    id: "u06",
    number: 6,
    title: "Independent living and housing",
    activity: "Apartment Hunter",
    goal: "Read rent, a deposit, and a lease, and keep the deposit separate from monthly spending.",
    lesson: [
      "Rent is the monthly price of the place. A security deposit is extra cash you pay up front. If the lease says you get it back, it is still your asset, not an expense you repeat every month.",
      "Roommates split some bills and do not erase the lease. If your name is on the lease, the landlord can still look to you. Utilities, renter's insurance, and the commute belong in the housing decision too.",
    ],
    exampleTitle: "$700 rent and a $700 deposit",
    exampleSteps: [
      "Move-in day needs the deposit plus the first rent: $1,400.",
      "The next month, if nothing else changes, you owe the $700 rent.",
      "The deposit is not added again.",
      "You still plan for power, internet, and food. Those are not inside the rent.",
    ],
    terms: [
      {
        term: "Lease",
        eli5: "A lease is the written deal that says how long you stay and what you pay.",
        realWorld: "Breaking a lease early can cost a fee even when you have already moved the boxes out.",
      },
      {
        term: "Security deposit",
        eli5: "A security deposit is money the landlord holds in case of damage, and may have to return.",
        realWorld: "You cannot spend the deposit on groceries. It is sitting with the landlord, not in your checking account.",
      },
      {
        term: "Utility",
        eli5: "A utility is a service the home needs, like electricity, heat, or water.",
        realWorld: "An apartment listed as $700 can cost more once the power bill arrives.",
      },
    ],
    practiceId: "housing",
    calculator: null,
    questionIds: ["u06-deposit"],
  },
  {
    id: "u07",
    number: 7,
    title: "Credit and debt",
    activity: "Credit Card Decision Lab",
    goal: "See how APR, a minimum payment, and utilization change the cost of borrowing.",
    lesson: [
      "A credit card spends the issuer's money first. You pay it back later. The classroom card is the VividBank Learning Card: an $800 limit and 21.99% APR. Interest on an unpaid statement is that APR divided by 12.",
      "The minimum is the greater of $35 or 2% of the statement, and never more than the statement. Paying only the minimum keeps the balance around so interest can be charged again. The educational score in the year is not a FICO score or a VantageScore.",
    ],
    exampleTitle: "Interest on an unpaid statement",
    exampleSteps: [
      "Start with the statement that was not paid in full.",
      "Multiply by 21.99% and divide by 12. The engine rounds to the cent.",
      "The minimum is a separate number. It is not the interest.",
      "Use the card calculator with the checkpoint's statement. The practice box starts at a different amount on purpose.",
    ],
    terms: [
      {
        term: "APR",
        eli5: "APR is the yearly price of borrowing, written as a percent.",
        realWorld: "21.99% a year is why a balance you only chip at can cost more than the thing you bought.",
      },
      {
        term: "Minimum payment",
        eli5: "The minimum is the smallest amount the card will accept this month.",
        realWorld: "Paying the minimum keeps the account from a late fee and still leaves most of the balance to grow interest.",
      },
      {
        term: "Utilization",
        eli5: "Utilization is how full the card is: the balance divided by the limit.",
        realWorld: "A $400 balance on an $800 limit is about half full. That is a lot of one small limit.",
      },
    ],
    practiceId: "card",
    calculator: "card",
    questionIds: ["u07-interest"],
  },
  {
    id: "u08",
    number: 8,
    title: "Transportation and major purchases",
    activity: "Virtual Car Dealership",
    goal: "Add the payment, fuel, insurance, and upkeep instead of looking only at the sticker.",
    lesson: [
      "The price on the window is not the cost of getting to work. A loan payment, insurance, fuel, and repairs all belong in the total. A bus pass can be cheaper even when a car looks more convenient.",
      "An amortizing payment covers interest and principal so the loan ends at zero if you pay it every month. The practice calculator uses a different loan from the checkpoint. Enter the checkpoint numbers yourself.",
    ],
    exampleTitle: "A payment is only one piece",
    exampleSteps: [
      "Write the amount borrowed, the APR, and the number of months.",
      "The engine returns the monthly payment to the nearest cent.",
      "Add insurance and a fuel estimate beside it. Those are not inside the payment.",
      "A cheaper sticker with a long term can still cost more once you add the interest.",
    ],
    terms: [
      {
        term: "Down payment",
        eli5: "A down payment is cash you pay at the start so you borrow less.",
        realWorld: "Putting $500 down on a car means the loan is $500 smaller than the price.",
      },
      {
        term: "Amortization",
        eli5: "Amortization is the schedule that pays off a loan a little at a time.",
        realWorld: "Early payments are mostly interest. Later payments retire more of the amount you borrowed.",
      },
      {
        term: "Depreciation",
        eli5: "Depreciation means the car is worth less as it gets older, even if you have not sold it.",
        realWorld: "The classroom car loses value on the report. That drop is not cash leaving your checking account.",
      },
    ],
    practiceId: "loan",
    calculator: null,
    questionIds: ["u08-payment"],
  },
  {
    id: "u09",
    number: 9,
    title: "Saving and emergencies",
    activity: "Financial Emergency Challenge",
    goal: "Set an emergency target and tell it apart from a want you are saving toward.",
    lesson: [
      "An emergency fund is cash for a surprise you cannot put off, like a flat tire or a broken phone you need for work. A sinking fund is a planned pile for a known future cost. They can sit in one savings account with two names.",
      "This class uses a target of three months of essentials. That is a classroom goal, not a rule. The savings rate in the year is a fictional 4% APY. Interest is not the point of the first $500. Having the cash is the point.",
    ],
    exampleTitle: "Three months minus what you already saved",
    exampleSteps: [
      "Multiply monthly essentials by the number of months.",
      "Subtract what is already in the emergency bucket.",
      "The difference is the gap, and it cannot be negative.",
      "The practice box uses different numbers from the checkpoint.",
    ],
    terms: [
      {
        term: "Emergency fund",
        eli5: "An emergency fund is money you leave alone until something breaks or a paycheck does not come.",
        realWorld: "A tire on the way to a shift is the kind of bill this fund is for. A concert is not.",
      },
      {
        term: "APY",
        eli5: "APY is the yearly growth on savings after compounding.",
        realWorld: "A 4% classroom APY on a small balance adds only a little each month. The habit matters more than the interest at the start.",
      },
      {
        term: "Sinking fund",
        eli5: "A sinking fund is money you set aside on purpose for a cost you already know is coming.",
        realWorld: "Car registration every year is a sinking fund. A surprise tow is an emergency.",
      },
    ],
    practiceId: "emergency",
    calculator: "emergency",
    questionIds: ["u09-gap"],
  },
  {
    id: "u10",
    number: 10,
    title: "Insurance and risk",
    activity: "Insurance Claims Lab",
    goal: "Use premium, deductible, and limit to see who pays when something goes wrong.",
    lesson: [
      "A premium is the price of keeping the policy. A deductible is what you pay before the policy pays. A limit is the most the policy will pay. If you have no policy, you pay the whole loss.",
      "The quotes in VividLife are fictional VividCover plans. They are placeholders, not a real insurer. The claim math is still the classroom rule: deductible first, then the policy, up to the limit.",
    ],
    exampleTitle: "An $800 loss and a $500 deductible",
    exampleSteps: [
      "You pay the first $500.",
      "The policy pays the other $300, because $800 is under the limit.",
      "If the loss were $200, the policy would pay nothing. The loss is under the deductible.",
      "The checkpoint uses a different loss. Run it in the practice box.",
    ],
    terms: [
      {
        term: "Premium",
        eli5: "A premium is the bill you pay to keep insurance, even in a month when nothing bad happens.",
        realWorld: "Renters insurance in this class is a small monthly premium so a theft is not entirely yours.",
      },
      {
        term: "Deductible",
        eli5: "A deductible is the part of a loss you pay before insurance pays the rest.",
        realWorld: "A $500 deductible on a $600 repair means insurance is only helping with $100.",
      },
      {
        term: "Claim",
        eli5: "A claim is you asking the insurance company to pay for a covered loss.",
        realWorld: "A claim is not instant cash. The deductible still comes out of your money.",
      },
    ],
    practiceId: "insurance",
    calculator: null,
    questionIds: ["u10-deductible"],
  },
  {
    id: "u11",
    number: 11,
    title: "Investing and retirement",
    activity: "Build Your Investment Portfolio",
    goal: "Tell an employer match from a market return, and leave market performance out of the score.",
    lesson: [
      "Stocks, bonds, and funds can grow or fall. Diversification means not betting everything on one idea. Fees and a long horizon matter. None of that price movement is simulated here. The standards crosswalk marks market performance as not applicable.",
      "An employer match is different. It is extra pay your job adds when you contribute, up to a cap. In the year, a checkpoint asks you to keep that match separate from the stock market. This lesson is the same idea with the payroll math.",
    ],
    exampleTitle: "Half of what you put in, up to a cap",
    exampleSteps: [
      "The classroom example match is 50% of your contribution.",
      "It stops at 4% of gross pay. On a $1,600 check, 4% is $64.",
      "Contributing $64 gets a $32 match. Contributing more than $64 still gets $32.",
      "That $32 is the employer adding money. It is not a market gain.",
    ],
    terms: [
      {
        term: "Match",
        eli5: "A match is free extra money from an employer when you put some of your pay into a retirement plan.",
        realWorld: "Leaving a match unused is like skipping part of your pay. It is still not the same thing as a stock going up.",
      },
      {
        term: "Diversification",
        eli5: "Diversification means spreading money across different investments so one bad surprise is not the whole story.",
        realWorld: "One favorite company can be exciting and still be a single point of failure.",
      },
      {
        term: "Compound growth",
        eli5: "Compound growth means earnings can start earning too, if they stay invested.",
        realWorld: "It needs time. A match you receive this month is not compound growth yet.",
      },
    ],
    practiceId: "match",
    calculator: null,
    questionIds: ["u11-match"],
  },
  {
    id: "u12",
    number: 12,
    title: "Paying for education and training",
    activity: "Choose Your Education Pathway",
    goal: "Tell a grant from a loan, and compare a training cost with what you would have to repay.",
    lesson: [
      "A grant or scholarship does not have to be repaid if you meet its rules. A student loan does. An apprenticeship can pay you while you learn. The right path is the one whose cost and schedule you can actually carry.",
      "FAFSA is the form many schools use for federal aid. This simulation does not file it and does not invent an aid package. The calculator uses a labeled classroom loan so you can see a payment, not a quote from a lender.",
    ],
    exampleTitle: "A $4,000 program and a $1,500 grant",
    exampleSteps: [
      "Subtract the grant from the program cost.",
      "The rest is what a loan would have to cover.",
      "A grant has no monthly payment.",
      "The loan does. The practice box shows that payment for the classroom example.",
    ],
    terms: [
      {
        term: "Grant",
        eli5: "A grant is help with a school bill that you do not pay back, as long as you follow its rules.",
        realWorld: "A grant is not spending money for a trip. It is tied to the education cost.",
      },
      {
        term: "Student loan",
        eli5: "A student loan is borrowed money for school that you pay back with interest.",
        realWorld: "The payment can still be due after the program ends, which is why the monthly amount matters before you borrow.",
      },
      {
        term: "Apprenticeship",
        eli5: "An apprenticeship is paid training where you learn the job while you work.",
        realWorld: "It can be a path that does not start with a loan. The paycheck is still gross pay, and taxes still apply.",
      },
    ],
    practiceId: "education",
    calculator: null,
    questionIds: ["u12-grant"],
  },
  {
    id: "u13",
    number: 13,
    title: "Consumer protection and fintech",
    activity: "Scam Detective",
    goal: "Stop a payment request that uses pressure, secrecy, or gift cards, and know you can report fraud.",
    lesson: [
      "A scam tries to move your money before you have time to think. Pressure, a secret, and an odd payment method are the pattern. Gift cards and crypto show up because they are hard to reverse.",
      "A digital wallet is still your money. An advertisement is not a fact. If a message claims to be a boss, a bank, or a school, stop and contact that person through a number you already had. This class does not ask you to try a real scam.",
    ],
    exampleTitle: "A text that says it is your boss",
    exampleSteps: [
      "The message wants gift cards and tells you not to tell anyone.",
      "Those two details are the warning, even if the name looks familiar.",
      "You pay $0 and you check through a number you already trust.",
      "If you had paid, that cash would be gone. Refusing costs nothing.",
    ],
    terms: [
      {
        term: "Phishing",
        eli5: "Phishing is a fake message that tries to trick you into handing over money or a password.",
        realWorld: "A text about a package, a bank lock, or a boss in trouble is a common costume for that trick.",
      },
      {
        term: "Fraud",
        eli5: "Fraud is a lie used to take money or something else of value.",
        realWorld: "Paying with a gift card because a stranger said to is a loss you usually cannot pull back.",
      },
      {
        term: "Consumer protection",
        eli5: "Consumer protection is the set of rules and habits that let you refuse a bad deal and report a scam.",
        realWorld: "You can hang up, decline the payment, and tell a trusted adult or the card issuer. Speed is the scammer's tool, not yours.",
      },
    ],
    practiceId: "scam",
    calculator: null,
    questionIds: ["u13-scam"],
  },
];

export const CAPSTONE = {
  id: "capstone",
  number: 14,
  title: "Life After High School",
  activity: "VividLife: The Real World Simulator",
  goal: "Use the year's paycheck, bills, events, and checkpoints together, then leave with a financial health report and a certificate.",
  lesson: [
    "The capstone is the 12-month simulation. The category lessons were the pieces. The year is where they bump into each other: a paycheck, a rent bill, a surprise, and a choice in the same month.",
    "Your result is checkpoint mastery, the financial health report, and the completion certificate. It is not a ranking by how much fictional money is left.",
  ],
} as const;

export const CATEGORY_CHECKS: CategoryCheck[] = [
  {
    id: "u01-opportunity",
    unitId: "u01",
    title: "Opportunity cost",
    curriculumUnit: null,
    standards: ["spending"],
    question: {
      prompt: "Two things each cost $45: the groceries you planned, and a headset. You can buy only one today. What is the opportunity cost of the headset?",
      kind: "choice",
      options: [
        { id: "groceries", text: "The groceries you do not get", correct: true, why: "The opportunity cost is the next best thing you give up." },
        { id: "both", text: "Both items, because you thought about them", correct: false, why: "Thinking is free. The cost is the item you cannot also buy." },
        { id: "zero", text: "Nothing, because the prices match", correct: false, why: "Equal prices do not erase the thing you go without." },
        { id: "tax", text: "The sales tax on a different day", correct: false, why: "The choice in front of you is the groceries, not a tax from another trip." },
      ],
      whyRight: "Buying the headset means the groceries are the opportunity cost.",
      whyWrong: "Name the next best thing you do not get.",
    },
  },
  {
    id: "u02-wage",
    unitId: "u02",
    title: "Gross pay from hours",
    curriculumUnit: "career-income",
    standards: ["earning"],
    question: {
      prompt: "A placeholder offer pays $16 an hour. How much is the gross pay for 20 hours, before taxes?",
      kind: "numeric",
      unit: "cents",
      answer: wageGross,
      tolerance: 0,
      whyRight: "Gross pay here is $16 times 20 hours, which is $320. Taxes would still come out.",
      whyWrong: "Multiply the hourly wage by the hours. Do not subtract taxes yet.",
    },
  },
  {
    id: "u03-fica",
    unitId: "u03",
    title: "FICA on a smaller check",
    curriculumUnit: "paychecks-taxes",
    standards: ["earning"],
    question: {
      prompt: "Using the classroom paycheck engine, what is Social Security plus Medicare on a $1,200 gross check with no health premium and no retirement contribution?",
      kind: "numeric",
      unit: "cents",
      answer: paycheck1200.socialSecurityCents + paycheck1200.medicareCents + paycheck1200.additionalMedicareCents,
      tolerance: 0,
      whyRight: "FICA is the Social Security line plus the Medicare line. Federal and state income tax are separate.",
      whyWrong: "Open the paycheck calculator, enter $1,200, and add Social Security to Medicare. Leave income tax out of that sum.",
    },
  },
  {
    id: "u04-overdraft",
    unitId: "u04",
    title: "Overdraft off",
    curriculumUnit: "banking-fees",
    standards: ["spending"],
    question: {
      prompt: "Overdraft protection is off. Checking has $20 and you try to debit $35. What does this classroom bank do?",
      kind: "choice",
      options: [
        { id: "decline", text: "It declines the debit and does not charge the $34 fee", correct: true, why: "With overdraft off, the payment does not post." },
        { id: "fee", text: "It pays the store and adds the $34 fee", correct: false, why: "That is what happens when overdraft protection is on, not off." },
        { id: "savings", text: "It moves the emergency fund into the store's account", correct: false, why: "A declined debit does not spend the emergency bucket." },
        { id: "credit", text: "It charges the learning card instead", correct: false, why: "A debit is not a card purchase. The bank simply says no." },
      ],
      whyRight: "Overdraft off means a short debit is declined. The $20 stays, and there is no fee.",
      whyWrong: "Look at whether protection is on or off before you decide if the fee posts.",
    },
  },
  {
    id: "u05-budget",
    unitId: "u05",
    title: "Budgeting and inflation",
    curriculumUnit: "budgeting-inflation",
    standards: ["spending"],
    question: {
      prompt: "Income is $400. Other bills are $100. Groceries were $220, and 10% inflation is added the same way the budget calculator adds it. What is left?",
      kind: "numeric",
      unit: "cents",
      answer: budgetLeft,
      tolerance: 0,
      whyRight: "Ten percent of $220 is $22, so groceries are $242. $400 minus $100 minus $242 is $58.",
      whyWrong: "Add 10% to the groceries first, then subtract groceries and the other bills from income.",
    },
  },
  {
    id: "u05-subs",
    unitId: "u05",
    title: "A year of a subscription",
    curriculumUnit: "subscriptions",
    standards: ["spending"],
    question: {
      prompt: "StreamBox is $14 a month in this classroom. What does it cost if you keep it for 12 months?",
      kind: "numeric",
      unit: "cents",
      answer: streamYear,
      tolerance: 0,
      whyRight: "$14 times 12 months is $168. The monthly price hides the year.",
      whyWrong: "Multiply the monthly price by 12. One month is not the whole cost.",
    },
  },
  {
    id: "u06-deposit",
    unitId: "u06",
    title: "Deposit versus rent",
    curriculumUnit: "housing",
    standards: ["spending"],
    question: {
      prompt: "You pay $700 rent and a $700 security deposit that the lease says you can get back. Which statement is right?",
      kind: "choice",
      options: [
        { id: "once", text: "The deposit is due at move-in. Next month's housing bill is the rent, not rent plus deposit", correct: true, why: "A refundable deposit is not a second rent." },
        { id: "monthly", text: "The deposit is added to rent again every month", correct: false, why: "The deposit is a one-time payment." },
        { id: "spent", text: "The deposit is monthly spending, like groceries", correct: false, why: "If you can get it back, it stays an asset." },
        { id: "optional", text: "Rent is optional once the deposit is paid", correct: false, why: "The deposit does not replace the next month's rent." },
      ],
      whyRight: "Move-in needs both amounts once. After that, the repeating bill is the rent.",
      whyWrong: "Separate the one-time deposit from the rent that repeats.",
    },
  },
  {
    id: "u07-interest",
    unitId: "u07",
    title: "Interest on $600",
    curriculumUnit: "credit-debt",
    standards: ["credit"],
    question: {
      prompt: "The classroom card APR is 21.99%. What is the interest on a $600 unpaid prior statement? Use the card calculator.",
      kind: "numeric",
      unit: "cents",
      answer: cardInterestCents(60_000, 2199),
      tolerance: 0,
      whyRight: "Interest is the unpaid statement times 21.99% divided by 12, rounded to the cent. On $600 that is $11.00. The minimum is a different number.",
      whyWrong: "Enter $600 as the unpaid statement in the card calculator and read the interest, not the minimum.",
    },
  },
  {
    id: "u08-payment",
    unitId: "u08",
    title: "Transportation loan payment",
    curriculumUnit: "transportation",
    standards: ["spending", "credit"],
    question: {
      prompt: "You borrow $8,000 at 7.99% APR for 48 months. What is the monthly payment to the nearest cent? Fuel and insurance are not in this number.",
      kind: "numeric",
      unit: "cents",
      answer: carPayment,
      tolerance: 0,
      whyRight: "The amortizing payment on $8,000 at 7.99% for 48 months is the figure from the loan calculator. The cost of the car is still higher once you add fuel, insurance, and repairs.",
      whyWrong: "Use the loan calculator with $8,000, 7.99% APR, and 48 months. The practice box starts with a different loan.",
    },
  },
  {
    id: "u09-gap",
    unitId: "u09",
    title: "Emergency fund gap",
    curriculumUnit: "emergency-fund",
    standards: ["saving"],
    question: {
      prompt: "Essentials are $500 a month. The target is 3 months, and $200 is already saved. How much is still missing?",
      kind: "numeric",
      unit: "cents",
      answer: emergencyGap,
      tolerance: 0,
      whyRight: "The target is $1,500. Subtract the $200 already saved and $1,300 is still missing.",
      whyWrong: "Multiply essentials by 3, then subtract what is already saved.",
    },
  },
  {
    id: "u10-deductible",
    unitId: "u10",
    title: "What you pay on a claim",
    curriculumUnit: "insurance",
    standards: ["risk"],
    question: {
      prompt: "A covered loss is $1,200. The policy has a $500 deductible and a $20,000 limit. How much do you pay?",
      kind: "numeric",
      unit: "cents",
      answer: claimPay,
      tolerance: 0,
      whyRight: "You pay the $500 deductible. Insurance pays the other $700, which is under the limit.",
      whyWrong: "The deductible is the part you pay. Run $1,200 through the claim practice if you want the engine to split it.",
    },
  },
  {
    id: "u11-match",
    unitId: "u11",
    title: "Match is not a market return",
    curriculumUnit: "career-income",
    standards: ["investing", "earning"],
    question: {
      prompt: "Gross pay is $1,600. You contribute $64. The match is 50% of your contribution, up to 4% of gross. How much does the employer add?",
      kind: "numeric",
      unit: "cents",
      answer: matchAdded,
      tolerance: 0,
      whyRight: "Four percent of $1,600 is $64, so the whole contribution is eligible. Half of $64 is $32. That $32 is the employer adding money, not a change in a stock price.",
      whyWrong: "Cap the contribution at 4% of gross, then take 50%. Do not add a market return. Market performance is not part of this course.",
    },
  },
  {
    id: "u12-grant",
    unitId: "u12",
    title: "Grant versus loan",
    curriculumUnit: "career-income",
    standards: ["earning"],
    question: {
      prompt: "Which payment do you have to plan for after a $1,500 grant is applied to a training bill?",
      kind: "choice",
      options: [
        { id: "loan-only", text: "Only the part you borrowed. The grant is not a loan", correct: true, why: "A grant is not repaid. A loan is." },
        { id: "both", text: "A monthly payment on the grant and on the loan", correct: false, why: "The grant does not create a payment." },
        { id: "grant", text: "A monthly payment on the grant, because it was aid", correct: false, why: "Aid that does not have to be repaid has no payment." },
        { id: "none", text: "Nothing, because any help with school cancels every loan", correct: false, why: "A grant reduces what you might borrow. It does not erase a loan you still take." },
      ],
      whyRight: "Plan the loan payment. Do not plan a payment on the grant.",
      whyWrong: "Separate money you repay from money you do not.",
    },
  },
  {
    id: "u13-scam",
    unitId: "u13",
    title: "Consumer protection",
    curriculumUnit: "consumer-protection",
    standards: ["risk", "spending"],
    question: {
      prompt: "A text uses your boss's name, demands gift cards, and says not to tell anyone. What do you do?",
      kind: "choice",
      options: [
        { id: "stop", text: "Pay nothing, then check with your boss through a number you already had", correct: true, why: "Gift cards plus secrecy are the warning. Verify on a channel you trust." },
        { id: "cards", text: "Buy the gift cards so the shift is not angry", correct: false, why: "A real boss does not collect gift cards by text." },
        { id: "half", text: "Send half now and ask questions later", correct: false, why: "A partial payment is still a payment to a stranger." },
        { id: "crypto", text: "Ask if crypto is cheaper, then send that", correct: false, why: "Switching the payment method does not make the request real." },
      ],
      whyRight: "Stop. Pay $0. Confirm through a number or account you already trust.",
      whyWrong: "Pressure, secrecy, and gift cards are reasons to refuse, not reasons to hurry.",
    },
  },
];

export function unitById(id: string): PathUnit | undefined {
  return PATH_UNITS.find((unit) => unit.id === id);
}

export function checksForUnit(unitId: string): CategoryCheck[] {
  return CATEGORY_CHECKS.filter((item) => item.unitId === unitId);
}

export function categoryCheck(id: string): CategoryCheck | undefined {
  return CATEGORY_CHECKS.find((item) => item.id === id);
}

export const PACES = [
  { id: "mini", label: "15–20-minute mini-lesson", detail: "One idea, the practice, and the checkpoint." },
  { id: "lesson", label: "45-minute lesson", detail: "The lesson, the calculator, and the checkpoint." },
  { id: "block", label: "90-minute block", detail: "A category plus time to start the next one, or a deep pass on the capstone." },
  { id: "extended", label: "Extended simulation", detail: "The category path and the 12-month capstone across more than one sitting." },
] as const;
