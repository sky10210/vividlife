import { PRODUCT } from "../data/assumptions";
import { formatClock, formatStamp, measureNote } from "../learn/timing";
import { pathScore } from "../learn/progress";
import { mastery } from "../sim/selectors";
import type { GameState } from "../sim/types";

export const LMS_INSTRUCTIONS =
  "Save this PDF, then upload it to your class assignment or drop box. In Google Classroom, open the assignment and choose Add or create, then File. In Canvas, Schoology, or Blackboard, open the assignment and use Submit or Upload file. Turn in this PDF. A screenshot is optional.";

export interface CertificateFacts {
  learner: string;
  firstName: string;
  lastName: string;
  classBlock: string;
  activity: string;
  sku: string;
  completionDate: string;
  startedAt: string;
  endedAt: string;
  startedDisplay: string;
  endedDisplay: string;
  activeTime: string;
  assessmentScore: string;
  achievement: string;
  mode: string;
  certificateId: string;
  filename: string;
  measureNote: string;
  instructions: string;
  brand: string;
  tagline: string;
  site: string;
  footer: string;
}

export function certificateFacts(state: GameState): CertificateFacts {
  const year = mastery(state);
  const path = pathScore(state);
  const useYear = state.phase === "complete" && year.max > 0;
  const earned = useYear ? year.earned : path.earned;
  const max = useYear ? year.max : path.max;
  const percent = useYear ? year.percent : path.percent;
  const achievement = useYear ? (state.achievement ?? "Foundation") : (state.achievement ?? "Foundation");
  const id = state.certificateId ?? "Not issued yet";
  const ended = state.study?.endedAt ?? state.finishedAt;
  return {
    learner: `${state.profile.firstName} ${state.profile.lastName}`.trim(),
    firstName: state.profile.firstName,
    lastName: state.profile.lastName,
    classBlock: state.profile.classBlock,
    activity: PRODUCT.activity,
    sku: PRODUCT.sku,
    completionDate: formatStamp(ended),
    startedAt: state.study?.startedAt ?? state.startedAt,
    endedAt: ended ?? "",
    startedDisplay: formatStamp(state.study?.startedAt ?? state.startedAt),
    endedDisplay: formatStamp(ended),
    activeTime: formatClock(state.study?.activeMs ?? state.elapsedMs),
    assessmentScore: `${earned} / ${max} (${percent}%)`,
    achievement,
    mode: modeName(state.profile.mode),
    certificateId: id,
    filename: certificateFilename(state.profile.firstName, state.profile.lastName, id),
    measureNote: measureNote(state.study?.measured),
    instructions: LMS_INSTRUCTIONS,
    brand: "vividlessons",
    tagline: "LEARN. APPLY. SUCCEED.",
    site: "VividLessons.com",
    footer: "© 2026 Vivid Lessons. All rights reserved. | VividLessons.com. This certificate is not a diploma, a credit score, or financial advice.",
  };
}

export function certificateFilename(firstName: string, lastName: string, id: string): string {
  return `VividLife-Certificate-${filePart(firstName)}-${filePart(lastName)}-${id}.pdf`;
}

export function reportFilename(firstName: string, lastName: string): string {
  return `VividLife-Financial-Health-Report-${filePart(firstName)}-${filePart(lastName)}.pdf`;
}

function filePart(value: string): string {
  const cleaned = value.trim().replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return cleaned || "Learner";
}

function modeName(mode: string): string {
  if (mode === "guided") return "Guided";
  if (mode === "challenge") return "Challenge";
  return "Standard";
}
