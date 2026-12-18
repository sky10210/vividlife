export interface GlossaryEntry {
  id: string;
  term: string;
  definition: string;
}

export const GLOSSARY: readonly GlossaryEntry[] = [
  { id: "gross", term: "Gross pay", definition: "Pay before taxes and other deductions." },
  { id: "net", term: "Net pay", definition: "The amount that actually lands in checking. Gross minus deductions." },
  { id: "fica", term: "FICA", definition: "Social Security plus Medicare taxes withheld from employees." },
  { id: "pretax", term: "Pre-tax deduction", definition: "A deduction that lowers the wages your income tax is based on. In this simulation, health premiums and traditional retirement contributions work this way. Health also lowers FICA wages. Retirement does not." },
  { id: "apr", term: "APR", definition: "Annual percentage rate. The yearly interest rate before you divide it into months. A monthly rate here is APR ÷ 12." },
  { id: "utilization", term: "Utilization", definition: "Credit card balance divided by credit limit. This classroom model treats under 30% as a healthier band." },
  { id: "minimum", term: "Minimum payment", definition: "The smallest on-time payment that avoids a late mark. On this card it is the larger of $35 or 2% of the statement, and never more than the full balance." },
  { id: "grace", term: "Grace period", definition: "If you pay the full statement, new purchases are not charged interest in this model. If you pay less, interest is charged on the unpaid statement balance." },
  { id: "apy", term: "APY", definition: "Annual percentage yield. Savings interest including compounding. This simulation compounds monthly." },
  { id: "deductible", term: "Deductible", definition: "The amount you pay on a covered loss before insurance pays. A loss under the deductible pays you nothing from the policy." },
  { id: "premium", term: "Premium", definition: "The scheduled price of keeping an insurance policy, whether or not you file a claim." },
  { id: "overdraft", term: "Overdraft", definition: "The bank pays a debit even though checking does not have enough money. In this simulation the fee is $34, up to three times a month, and the balance may go negative." },
  { id: "deposit", term: "Security deposit", definition: "Cash the landlord holds. It leaves checking and becomes an asset you cannot spend. It is not rent." },
  { id: "networth", term: "Net worth", definition: "What you own minus what you owe. Checking, savings, retirement contributions, your deposit, and the car's classroom value, minus the card and the auto loan." },
  { id: "emergency", term: "Emergency fund", definition: "Savings you keep for surprises. A common classroom target is three months of essential bills. This simulation does not require a specific number." },
];

export function glossaryById(id: string): GlossaryEntry {
  const entry = GLOSSARY.find((item) => item.id === id);
  if (!entry) throw new Error(`missing glossary term ${id}`);
  return entry;
}
