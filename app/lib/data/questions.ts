import source from "../../../WHISPER-QUESTIONS.md?raw";

import {
  type Branch,
  type Dimension,
  type Option,
  type Question,
  type RoutingOption,
} from "~/lib/types";
import { readBlockquote, toQuestionKind } from "~/lib/parsers/markdown";

const lines = source.split(/\r?\n/);

const dimensionPattern = /\+([LSNFMQWC])/g;
const optionPattern =
  /^([0-9]+|x|d)\.\s(.+?)(?:\s{2,}`([^`]+)`(?:\s{2,}`([^`]+)`)?\s*)?$/;
const branchHeadingPattern =
  /^↳ \*\*(B\d{2}[a-z]) · ([^*]+)\*\*\s+\*触发：选项 (\d+)\*/;
const questionHeadingPattern = /^### Q(\d{2}) · (.+)$/;
const routingPattern = /^([0-9]+)\.\s(.+?)\s+`→ routing: ([a-z]+)`$/;

function parseScores(spec: string) {
  const scores: Partial<Record<Dimension, number>> = {};
  for (const match of spec.matchAll(dimensionPattern)) {
    const dimension = match[1] as Dimension;
    scores[dimension] = (scores[dimension] ?? 0) + 1;
  }
  return scores;
}

function parseOption(line: string): Option | null {
  const match = line.match(optionPattern);
  if (!match) {
    return null;
  }

  const [, indexToken, label, firstSpec = "", secondSpec = ""] = match;
  const specs = [firstSpec, secondSpec].filter(Boolean);
  const triggerBranchId = specs
    .find((spec) => spec.startsWith("→"))
    ?.replace("→", "")
    .trim();

  const normalized = firstSpec.trim();
  const scores =
    normalized === "x" || normalized === "d"
      ? {}
      : parseScores(normalized.replace(/^s\s*\/\s*/, ""));

  if (indexToken === "x" || normalized === "x") {
    return { label: label.trim(), kind: "skip", scores };
  }

  if (indexToken === "d" || normalized === "d") {
    return { label: label.trim(), kind: "drift", scores };
  }

  if (normalized.startsWith("s")) {
    return { label: label.trim(), kind: "see", scores, triggerBranchId };
  }

  return { label: label.trim(), kind: "score", scores, triggerBranchId };
}

function parseRoutingOptions() {
  const results: RoutingOption[] = [];
  let inRouting = false;

  for (const line of lines) {
    if (line.startsWith("## 前置题")) {
      inRouting = true;
      continue;
    }
    if (inRouting && line.startsWith("## 主线题")) {
      break;
    }

    if (!inRouting) {
      continue;
    }

    const match = line.match(routingPattern);
    if (match) {
      results.push({
        key: match[3] as RoutingOption["key"],
        label: match[2].trim(),
      });
    }
  }

  return results;
}

function parseAllQuestions() {
  const questions: Question[] = [];
  const branches: Branch[] = [];
  let index = 0;

  while (index < lines.length) {
    const heading = lines[index].match(questionHeadingPattern);
    if (!heading) {
      index += 1;
      continue;
    }

    const id = Number(heading[1]);
    const kind = toQuestionKind(heading[2].trim());
    index += 1;

    while (index < lines.length && lines[index].trim() === "") {
      index += 1;
    }

    const promptResult = readBlockquote(lines, index);
    const prompt = promptResult.text;
    index = promptResult.nextIndex;

    const options: Option[] = [];
    const branchIds: string[] = [];

    while (index < lines.length) {
      const line = lines[index].trim();

      if (
        line.startsWith("### Q") ||
        line.startsWith("## ") ||
        line === "---"
      ) {
        break;
      }

      const branchHeading = lines[index].match(branchHeadingPattern);
      if (branchHeading) {
        const branchId = branchHeading[1];
        const branchKind = toQuestionKind(branchHeading[2].trim());
        const trigger = [Number(branchHeading[3]) - 1];
        branchIds.push(branchId);
        index += 1;

        while (index < lines.length && lines[index].trim() === "") {
          index += 1;
        }

        const branchPrompt = readBlockquote(lines, index);
        index = branchPrompt.nextIndex;
        const branchOptions: Option[] = [];

        while (index < lines.length) {
          const branchLine = lines[index].trim();

          if (
            branchLine.startsWith("↳ **B") ||
            branchLine.startsWith("### Q") ||
            branchLine.startsWith("## ") ||
            branchLine === "---"
          ) {
            break;
          }

          const option = parseOption(branchLine);
          if (option) {
            branchOptions.push(option);
          }
          index += 1;
        }

        branches.push({
          id: branchId,
          parentId: id,
          trigger,
          kind: branchKind,
          prompt: branchPrompt.text,
          options: branchOptions,
        });
        continue;
      }

      const option = parseOption(line);
      if (option) {
        options.push(option);
      }
      index += 1;
    }

    questions.push({
      id,
      code: `Q${heading[1]}`,
      kind,
      prompt,
      options,
      branchIds,
    });
  }

  return { questions, branches };
}

export const routingOptions = parseRoutingOptions();

const parsed = parseAllQuestions();

if (parsed.questions.length !== 20) {
  throw new Error(`Expected 20 trunk questions, received ${parsed.questions.length}.`);
}

if (parsed.branches.length > 30) {
  throw new Error(`Expected at most 30 branches, received ${parsed.branches.length}.`);
}

export const questions = parsed.questions;
export const branches = parsed.branches;

export const questionsById = Object.fromEntries(
  questions.map((question) => [question.id, question]),
) as Record<number, Question>;

export const branchesById = Object.fromEntries(
  branches.map((branch) => [branch.id, branch]),
) as Record<string, Branch>;

const reservedBranchSlots = [
  "__reserved_27",
  "__reserved_28",
  "__reserved_29",
  "__reserved_30",
] as const;

export const branchSlotIds = [
  ...[...branches]
  .map((branch) => branch.id)
  .sort((left, right) => left.localeCompare(right)),
  ...reservedBranchSlots,
];
