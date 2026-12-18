import { CAR_APR_BPS, CAR_DOWN_CENTS, CAR_NAME, CAR_PRICE_CENTS, CAR_TERM_MONTHS, PLACEHOLDER_STATUS } from "./assumptions";

export interface TransportOption {
  id: string;
  name: string;
  kind: "transit" | "bike" | "car";
  monthlyCents: number;
  monthlyLabel: string;
  summary: string;
  facts: string[];
}

export const TRANSPORT_OPTIONS: readonly TransportOption[] = [
  {
    id: "city-transit",
    name: "Lakeshore transit pass",
    kind: "transit",
    monthlyCents: 7_800,
    monthlyLabel: "Monthly pass",
    summary: "A bus pass. No fuel, no insurance, and no repair bills. You depend on the routes.",
    facts: [
      "The pass is a bill you pay each month.",
      "A strike or a detour can add a one-time rideshare cost. It will not create a car repair.",
      "Evening routes are thinner. Read the job's location note before you choose.",
    ],
  },
  {
    id: "bike-walk",
    name: "Bike and walking",
    kind: "bike",
    monthlyCents: 1_500,
    monthlyLabel: "Upkeep set aside",
    summary: "The cheapest option. You set aside a little for tires and lights, and bad weather is yours to handle.",
    facts: [
      "No car means no car insurance and no vehicle repairs.",
      "Some events may offer a one-time rideshare.",
      "This is a strong choice if your job and home are close. The simulation does not measure miles.",
    ],
  },
  {
    id: "used-car",
    name: CAR_NAME,
    kind: "car",
    monthlyCents: 12_500,
    monthlyLabel: "Fuel estimate",
    summary: "Freedom and a monthly loan, plus fuel and insurance. Repairs find people who own cars.",
    facts: [
      `Price ${formatNote(CAR_PRICE_CENTS)}. Down payment ${formatNote(CAR_DOWN_CENTS)}. The rest is a ${CAR_TERM_MONTHS}-month loan at ${(CAR_APR_BPS / 100).toFixed(2)}% APR.`,
      "Fuel is a monthly bill. Insurance is required and chosen on the next step.",
      "The car's value declines each month in this model. That decline is not cash leaving your checking account.",
    ],
  },
];

function formatNote(cents: number): string {
  return `$${(cents / 100).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

export const TRANSPORT_NOTE = PLACEHOLDER_STATUS;

export function getTransport(id: string): TransportOption {
  const transport = TRANSPORT_OPTIONS.find((item) => item.id === id);
  if (!transport) throw new Error(`unknown transport: ${id}`);
  return transport;
}
