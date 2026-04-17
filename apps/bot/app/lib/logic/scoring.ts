import { branchesById, branchSlotIds, personalityByCode, questions, questionsById, rationaleByStep, resolveQuestionContent } from "virtual:whisper/data";
import type {
  AnswerBreakdown,
  AnswerCell,
  Branch,
  DetailedResult,
  Question,
  RawAnswers,
  Result,
  TypeCode,
  VisibleCode,
} from "~/lib/types";
import { HIDDEN_BY_VISIBLE } from "~/lib/types";

type Totals = {
  L: number;
  S: number;
  N: number;
  F: number;
  M: number;
  Q: number;
  W: number;
  C: number;
};

const EMPTY_TOTALS: Totals = {
  L: 0,
  S: 0,
  N: 0,
  F: 0,
  M: 0,
  Q: 0,
  W: 0,
  C: 0,
};

function cloneTotals(): Totals {
  return { ...EMPTY_TOTALS };
}

function addScores(
  totals: Totals,
  item: Question | Branch,
  answer: AnswerCell | undefined,
  strict = false,
) {
  if (!answer) {
    return { skip: 0, drift: 0, valid: !strict };
  }

  if (answer.kind === "skip") {
    return { skip: 1, drift: 0, valid: true };
  }
  if (answer.kind === "drift") {
    return { skip: 0, drift: 1, valid: true };
  }

  const option = item.options[answer.optionIndex];
  if (!option) {
    return { skip: 0, drift: 0, valid: false };
  }
  if (answer.kind === "score" && option.kind !== "score") {
    return { skip: 0, drift: 0, valid: false };
  }
  if (answer.kind === "see" && option.kind !== "see") {
    return { skip: 0, drift: 0, valid: false };
  }

  for (const [dimension, value] of Object.entries(option.scores)) {
    totals[dimension as keyof Totals] += value ?? 0;
  }

  return { skip: 0, drift: 0, valid: true };
}

export function deriveVisibleCodeFromTotals(totals: Totals): VisibleCode {
  const light = totals.L - totals.S > 0 ? "L" : "S";
  const near = totals.N - totals.F > 0 ? "N" : "F";
  const motion = totals.M - totals.Q > 0 ? "M" : "Q";
  const warm = totals.W - totals.C > 0 ? "W" : "C";
  return `${light}${near}${motion}${warm}` as VisibleCode;
}

export function getPersonality(code: TypeCode) {
  return personalityByCode[code];
}

export function deriveResult(rawAnswers: RawAnswers, ciphertext: string): Result {
  const totals = cloneTotals();
  let skipCount = 0;
  let driftCount = 0;

  for (const question of questions) {
    const outcome = addScores(totals, question, rawAnswers.trunk[question.id], true);
    if (!outcome.valid) {
      throw new Error(`Invalid trunk answer for question ${question.code}.`);
    }
    skipCount += outcome.skip;
    driftCount += outcome.drift;
  }

  const branchesTriggered: string[] = [];
  for (const branchId of branchSlotIds) {
    const answer = rawAnswers.branches[branchId];
    if (!answer) {
      continue;
    }
    const branch = branchesById[branchId];
    if (!branch) {
      throw new Error(`Unexpected answer stored in reserved branch slot ${branchId}.`);
    }
    const outcome = addScores(totals, branch, answer, true);
    if (!outcome.valid) {
      throw new Error(`Invalid branch answer for branch ${branchId}.`);
    }
    skipCount += outcome.skip;
    driftCount += outcome.drift;
    branchesTriggered.push(branchId);
  }

  const visibleOrigin = deriveVisibleCodeFromTotals(totals);
  const isHidden = skipCount >= 3;
  const code = (isHidden ? HIDDEN_BY_VISIBLE[visibleOrigin] : visibleOrigin) as TypeCode;

  return {
    code,
    isHidden,
    visibleOrigin,
    dimensions: {
      lightShadow: totals.L - totals.S,
      nearFar: totals.N - totals.F,
      motionQuiet: totals.M - totals.Q,
      warmCool: totals.W - totals.C,
    },
    skipCount,
    driftCount,
    branchesTriggered,
    routing: rawAnswers.routing,
    ciphertext,
  };
}

export function answerIndexForSpecial(
  item: Question | Branch,
  special: "see" | "skip" | "drift",
) {
  return item.options.findIndex((option) => option.kind === special);
}

export function deriveDetailedResult(rawAnswers: RawAnswers, ciphertext: string): DetailedResult {
  const result = deriveResult(rawAnswers, ciphertext);
  const breakdown: AnswerBreakdown[] = [];

  for (const question of questions) {
    const answer = rawAnswers.trunk[question.id];
    if (!answer) continue;

    const { prompt, options } = resolveQuestionContent(question, rawAnswers.routing);
    const stepId = question.code;
    const chosenLabel = labelFor(answer, options);
    const scores = scoresFor(answer, options);
    const rationale = rationaleByStep[stepId]?.[answer.kind === "score" || answer.kind === "see" ? answer.optionIndex : -1] ?? "";

    breakdown.push({ stepId, prompt, answer, chosenLabel, scores, rationale });
  }

  for (const branchId of branchSlotIds) {
    const answer = rawAnswers.branches[branchId];
    if (!answer) continue;
    const branch = branchesById[branchId];
    if (!branch) continue;

    const { prompt, options } = resolveQuestionContent(branch, rawAnswers.routing);
    const stepId = branchId;
    const chosenLabel = labelFor(answer, options);
    const scores = scoresFor(answer, options);
    const rationale = rationaleByStep[stepId]?.[answer.kind === "score" || answer.kind === "see" ? answer.optionIndex : -1] ?? "";

    breakdown.push({ stepId, prompt, answer, chosenLabel, scores, rationale });
  }

  return { ...result, breakdown };
}

function labelFor(answer: AnswerCell, options: { label: string; kind: string }[]) {
  if (answer.kind === "skip") return options.find((o) => o.kind === "skip")!.label;
  if (answer.kind === "drift") return options.find((o) => o.kind === "drift")!.label;
  return options[answer.optionIndex]!.label;
}

function scoresFor(answer: AnswerCell, options: { scores: Partial<Record<string, number>> }[]): Partial<Record<import("~/lib/types").Dimension, number>> {
  if (answer.kind === "skip" || answer.kind === "drift") return {};
  return (options[answer.optionIndex]?.scores ?? {}) as Partial<Record<import("~/lib/types").Dimension, number>>;
}

export function validateSerializedAnswer(
  item: Question | Branch,
  token: string,
  allowBlank: boolean,
) {
  if (token === "-") {
    return allowBlank;
  }

  if (token === "x") {
    return answerIndexForSpecial(item, "skip") >= 0;
  }
  if (token === "s") {
    return answerIndexForSpecial(item, "see") >= 0;
  }
  if (token === "d") {
    return answerIndexForSpecial(item, "drift") >= 0;
  }

  const numeric = Number(token);
  if (!Number.isInteger(numeric)) {
    return false;
  }
  return item.options[numeric]?.kind === "score";
}

export function deserializeAnswerCell(
  item: Question | Branch,
  token: string,
): AnswerCell | null {
  if (token === "-") {
    return null;
  }
  if (token === "x") {
    return { kind: "skip" };
  }
  if (token === "d") {
    return { kind: "drift" };
  }
  if (token === "s") {
    const optionIndex = answerIndexForSpecial(item, "see");
    return optionIndex >= 0 ? { kind: "see", optionIndex } : null;
  }

  const optionIndex = Number(token);
  if (!Number.isInteger(optionIndex)) {
    return null;
  }

  return { kind: "score", optionIndex };
}
