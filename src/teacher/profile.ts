import type { PaceId } from "../sim/types";

export const TEACHER_PROFILE_KEY = "vividlife.teacher";

export interface TeacherProfile {
  name: string;
  school: string;
  classBlock: string;
  seed: string;
  pace: PaceId;
}

const PACES: PaceId[] = ["mini", "lesson", "block", "extended"];

export function emptyTeacherProfile(): TeacherProfile {
  return { name: "", school: "", classBlock: "", seed: "", pace: "lesson" };
}

export function readTeacherProfile(): TeacherProfile | null {
  try {
    const raw = localStorage.getItem(TEACHER_PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TeacherProfile>;
    const name = clean(parsed.name, 80);
    if (!name) return null;
    const pace = PACES.includes(parsed.pace as PaceId) ? (parsed.pace as PaceId) : "lesson";
    return {
      name,
      school: clean(parsed.school, 80),
      classBlock: clean(parsed.classBlock, 40),
      seed: clean(parsed.seed, 64),
      pace,
    };
  } catch {
    return null;
  }
}

export function writeTeacherProfile(profile: TeacherProfile): TeacherProfile {
  const saved: TeacherProfile = {
    name: clean(profile.name, 80),
    school: clean(profile.school, 80),
    classBlock: clean(profile.classBlock, 40),
    seed: clean(profile.seed, 64),
    pace: PACES.includes(profile.pace) ? profile.pace : "lesson",
  };
  if (!saved.name) throw new Error("Enter the teacher name to remember this browser.");
  localStorage.setItem(TEACHER_PROFILE_KEY, JSON.stringify(saved));
  return saved;
}

export function clearTeacherProfile(): void {
  localStorage.removeItem(TEACHER_PROFILE_KEY);
}

function clean(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}
