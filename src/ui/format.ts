const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const CATEGORIES: Record<string, string> = {
  housing: "Housing",
  utilities: "Utilities",
  phone: "Phone",
  transport: "Transportation",
  insurance: "Insurance",
  food: "Groceries",
  subscriptions: "Subscriptions",
  fun: "Wants",
  health: "Health",
  fees: "Fees",
  "debt-payment": "Loan payment",
  interest: "Card interest",
  medical: "Medical",
  repair: "Repair",
  clothing: "Clothing",
  education: "Education",
  giving: "Giving",
  other: "Other",
};

export function monthName(month: number): string {
  return MONTHS[month - 1] ?? `Month ${month}`;
}

export function categoryLabel(id: string): string {
  return CATEGORIES[id] ?? id.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m`;
  return "Under 1 minute";
}

export function formatWhen(iso: string | null): string {
  if (!iso) return "In progress";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "In progress";
  return date.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

export function modeLabel(mode: string): string {
  if (mode === "guided") return "Guided";
  if (mode === "challenge") return "Challenge";
  return "Standard";
}

export function bpsPercent(bps: number): string {
  return `${(bps / 100).toFixed(2)}%`;
}
