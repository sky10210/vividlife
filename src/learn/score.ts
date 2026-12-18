import type { CheckpointQuestion } from "../data/checkpoints";
import { formatMoney } from "../domain/money";

/** Same rule as a month checkpoint: the correct choice, or an integer within tolerance. */
export function gradeQuestion(question: CheckpointQuestion, value: string): boolean {
  if (question.kind === "choice") return Boolean(question.options?.find((option) => option.id === value)?.correct);
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || question.answer === undefined) return false;
  return Math.abs(parsed - question.answer) <= (question.tolerance ?? 0);
}

export function missFeedback(question: CheckpointQuestion, value: string): string {
  if (question.kind === "choice") {
    return question.options?.find((option) => option.id === value)?.why ?? question.whyWrong;
  }
  return question.whyWrong;
}

export function revealAnswer(question: CheckpointQuestion): string {
  if (question.kind === "choice") {
    const right = question.options?.find((option) => option.correct);
    return right ? `Answer: ${right.text} ${question.whyRight}` : question.whyRight;
  }
  if (question.unit === "cents" && question.answer !== undefined) return `Answer: ${formatMoney(question.answer)}. ${question.whyRight}`;
  return `Answer: ${question.answer}. ${question.whyRight}`;
}
