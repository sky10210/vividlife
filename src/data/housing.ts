import { PLACEHOLDER_STATUS } from "./assumptions";

/**
 * Fictional Lakeshore listings.
 * PLACEHOLDER — not workbook-verified rents.
 */

export interface HousingOption {
  id: string;
  name: string;
  kind: "studio" | "roommate" | "family";
  /** Hidden follow-on listings are not shown during setup. */
  offerAtSetup: boolean;
  rentCents: number;
  depositCents: number;
  utilitiesCents: number;
  utilitySwingCents: number;
  utilitiesIncluded: boolean;
  groceryOffsetCents: number;
  summary: string;
  facts: string[];
  terms: string[];
}

export const HOUSING_OPTIONS: readonly HousingOption[] = [
  {
    id: "oak-studio",
    name: "Oak & Third — studio",
    kind: "studio",
    offerAtSetup: true,
    rentCents: 132_000,
    depositCents: 132_000,
    utilitiesCents: 16_500,
    utilitySwingCents: 2_500,
    utilitiesIncluded: false,
    groceryOffsetCents: 0,
    summary: "Your own lease and your own kitchen. The highest housing cost of the three examples.",
    facts: [
      "Rent due on the 1st. A classroom late fee of $40 applies if you leave it unpaid.",
      "Security deposit equals one month of rent. It is still your money if you meet the lease, but you cannot spend it.",
      "You are the only name on the lease, so a roommate leaving is not your problem — and neither is their help with rent.",
    ],
    terms: [
      "12-month fictional lease. Rent can rise only if a life event says so.",
      "Utilities are in your name and vary a little each month.",
      "Renters insurance is optional and billed separately.",
    ],
  },
  {
    id: "maple-share",
    name: "Maple Court — shared two-bedroom",
    kind: "roommate",
    offerAtSetup: true,
    rentCents: 84_000,
    depositCents: 84_000,
    utilitiesCents: 10_500,
    utilitySwingCents: 1_800,
    utilitiesIncluded: false,
    groceryOffsetCents: 0,
    summary: "A lower share of the rent in exchange for sharing a kitchen, a lease, and the risk that a roommate leaves.",
    facts: [
      "Your share of rent is due on the 1st.",
      "Deposit is one month of your share.",
      "Utilities are split. Your share still moves up and down a little.",
    ],
    terms: [
      "Both names are on the fictional lease. If your roommate moves out, your cost can jump.",
      "A shared apartment is not automatically cheaper once you replace furniture or food that is not really shared.",
    ],
  },
  {
    id: "family-home",
    name: "Family home contribution",
    kind: "family",
    offerAtSetup: true,
    rentCents: 42_000,
    depositCents: 0,
    utilitiesCents: 0,
    utilitySwingCents: 0,
    utilitiesIncluded: true,
    groceryOffsetCents: 8_000,
    summary: "The lowest cash cost. You are not the leaseholder. Privacy and independence are the tradeoff, not a lower grade.",
    facts: [
      "Household contribution is due on the 1st. Utilities stay in the household's name.",
      "Some meals are included, so a thrifty grocery plan costs less here.",
      "No security deposit because you are not signing a lease.",
    ],
    terms: [
      "You can be asked to contribute more when the household has a tight month.",
      "Renters insurance is still worth understanding, but you are not the tenant on a lease.",
      "This path does not guarantee success. It frees cash that you can save or waste.",
    ],
  },
  {
    id: "maple-solo",
    name: "Maple Court — full lease after a roommate left",
    kind: "studio",
    offerAtSetup: false,
    rentCents: 168_000,
    depositCents: 84_000,
    utilitiesCents: 16_000,
    utilitySwingCents: 2_000,
    utilitiesIncluded: false,
    groceryOffsetCents: 0,
    summary: "The same apartment with the full rent in your name.",
    facts: ["This listing only appears after a roommate moves out."],
    terms: ["Your original deposit stays with the landlord."],
  },
];

export const HOUSING_NOTE = PLACEHOLDER_STATUS;

export const SETUP_HOUSING = HOUSING_OPTIONS.filter((item) => item.offerAtSetup);

export function getHousing(id: string): HousingOption {
  const housing = HOUSING_OPTIONS.find((item) => item.id === id);
  if (!housing) throw new Error(`unknown housing: ${id}`);
  return housing;
}
