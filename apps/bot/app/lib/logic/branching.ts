import { branchSlotIds, branchesById, questions } from "virtual:whisper/data";
import type {
  AnswerCell,
  Option,
  Question,
  QuizRuntime,
  QuizStep,
  RawAnswers,
} from "~/lib/types";

function selectedOptionIndex(cell: AnswerCell | undefined) {
  return cell?.kind === "score" || cell?.kind === "see" ? cell.optionIndex : null;
}

export function answerCellFromOption(option: Option, optionIndex: number): AnswerCell {
  if (option.kind === "skip") {
    return { kind: "skip" };
  }
  if (option.kind === "drift") {
    return { kind: "drift" };
  }
  if (option.kind === "see") {
    return { kind: "see", optionIndex };
  }
  return { kind: "score", optionIndex };
}

export function getTriggeredBranchIds(
  trunkAnswers: Record<number, AnswerCell>,
  trunkQuestions: readonly Question[] = questions,
) {
  const result: string[] = [];

  for (const question of trunkQuestions) {
    const optionIndex = selectedOptionIndex(trunkAnswers[question.id]);
    if (optionIndex == null) {
      continue;
    }

    const option = question.options[optionIndex];
    if (option?.triggerBranchId) {
      result.push(option.triggerBranchId);
    }
  }

  return result;
}

export function buildQuizFlow(runtime: Pick<QuizRuntime, "trunkAnswers">): QuizStep[] {
  const triggered = new Set(getTriggeredBranchIds(runtime.trunkAnswers));
  const flow: QuizStep[] = [];

  for (const question of questions) {
    flow.push({
      id: question.code,
      ordinal: flow.length + 1,
      kind: "question",
      question,
    });

    for (const branchId of question.branchIds) {
      if (!triggered.has(branchId)) {
        continue;
      }

      flow.push({
        id: branchId,
        ordinal: flow.length + 1,
        kind: "branch",
        question: branchesById[branchId],
      });
    }
  }

  return flow;
}

export function buildVisibleQuizFlow(
  runtime: Pick<QuizRuntime, "trunkAnswers" | "branchAnswers">,
): QuizStep[] {
  const triggered = new Set(getTriggeredBranchIds(runtime.trunkAnswers));
  const flow: QuizStep[] = [];

  for (const question of questions) {
    flow.push({
      id: question.code,
      ordinal: flow.length + 1,
      kind: "question",
      question,
    });

    if (!runtime.trunkAnswers[question.id]) {
      return flow;
    }

    for (const branchId of question.branchIds) {
      if (!triggered.has(branchId)) {
        continue;
      }

      flow.push({
        id: branchId,
        ordinal: flow.length + 1,
        kind: "branch",
        question: branchesById[branchId],
      });

      if (!runtime.branchAnswers[branchId]) {
        return flow;
      }
    }
  }

  return flow;
}

export function pruneBranchAnswers(
  trunkAnswers: Record<number, AnswerCell>,
  branchAnswers: Record<string, AnswerCell>,
) {
  const triggered = new Set(getTriggeredBranchIds(trunkAnswers));

  return Object.fromEntries(
    Object.entries(branchAnswers).filter(([branchId]) => triggered.has(branchId)),
  ) as Record<string, AnswerCell>;
}

export function isQuizComplete(runtime: QuizRuntime) {
  return questions.every((question) => runtime.trunkAnswers[question.id]);
}

export function buildRawAnswers(runtime: QuizRuntime): RawAnswers {
  if (!runtime.routing) {
    throw new Error("Routing must be selected before encoding.");
  }

  if (!isQuizComplete(runtime)) {
    throw new Error("All trunk questions must be answered before encoding.");
  }

  const branches: Record<string, AnswerCell> = {};
  const triggered = new Set(runtime.triggeredBranchIds);
  for (const branchId of branchSlotIds) {
    if (!triggered.has(branchId)) {
      continue;
    }
    const answer = runtime.branchAnswers[branchId];
    if (answer) {
      branches[branchId] = answer;
    }
  }

  return {
    version: 1,
    routing: runtime.routing,
    trunk: runtime.trunkAnswers,
    branches,
  };
}
