import source from "../../../WHISPER-QUESTIONS.md?raw";

import {
  type Branch,
  type Dimension,
  type Option,
  type Question,
  type QuestionVariant,
  type Routing,
  type RoutingOption,
} from "~/lib/types";
import { readBlockquote, toQuestionKind } from "~/lib/parsers/markdown";

const lines = source.split(/\r?\n/);
const appendixStartIndex = lines.findIndex((line) => line.startsWith("## 附录：routing 变体"));
const trunkLines = appendixStartIndex >= 0 ? lines.slice(0, appendixStartIndex) : lines;
const appendixLines = appendixStartIndex >= 0 ? lines.slice(appendixStartIndex) : [];

const dimensionPattern = /\+([LSNFMQWC])/g;
const optionPattern =
  /^([0-9]+|x|d)\.\s(.+?)(?:\s{2,}`([^`]+)`(?:\s{2,}`([^`]+)`)?\s*)?$/;
const branchHeadingPattern =
  /^↳ \*\*(B\d{2}[a-z]) · ([^*]+)\*\*\s+\*触发：选项 (\d+)\*/;
const questionHeadingPattern = /^### Q(\d{2}) · (.+)$/;
const appendixQuestionHeadingPattern =
  /^### ((?:Q\d{2})|(?:B\d{2}[a-z])) · (.+?)(?:\s+`\[[^`]+\]`)?$/;
const routingPattern = /^([0-9]+)\.\s(.+?)\s+`→ routing: ([a-z]+)`$/;
const routingHeaderPattern = /^\*\*\[(sunday|latenight|morning|afterdinner)\]\*\*$/;
const variantOptionPattern = /^([0-9]+|x|d)\.\s(.+?)(?:\s+\*\(原：.+\)\*)?\s*$/;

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

  for (const line of trunkLines) {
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

  while (index < trunkLines.length) {
    const heading = trunkLines[index].match(questionHeadingPattern);
    if (!heading) {
      index += 1;
      continue;
    }

    const id = Number(heading[1]);
    const kind = toQuestionKind(heading[2].trim());
    index += 1;

    while (index < trunkLines.length && trunkLines[index].trim() === "") {
      index += 1;
    }

    const promptResult = readBlockquote(trunkLines, index);
    const prompt = promptResult.text;
    index = promptResult.nextIndex;

    const options: Option[] = [];
    const branchIds: string[] = [];

    while (index < trunkLines.length) {
      const line = trunkLines[index].trim();

      if (
        line.startsWith("### Q") ||
        line.startsWith("## ") ||
        line === "---"
      ) {
        break;
      }

      const branchHeading = trunkLines[index].match(branchHeadingPattern);
      if (branchHeading) {
        const branchId = branchHeading[1];
        const branchKind = toQuestionKind(branchHeading[2].trim());
        const trigger = [Number(branchHeading[3]) - 1];
        branchIds.push(branchId);
        index += 1;

        while (index < trunkLines.length && trunkLines[index].trim() === "") {
          index += 1;
        }

        const branchPrompt = readBlockquote(trunkLines, index);
        index = branchPrompt.nextIndex;
        const branchOptions: Option[] = [];

        while (index < trunkLines.length) {
          const branchLine = trunkLines[index].trim();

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

function optionIndexFromVariantToken(
  options: readonly Option[],
  token: string,
) {
  if (token === "x") {
    return options.findIndex((option) => option.kind === "skip");
  }

  if (token === "d") {
    return options.findIndex((option) => option.kind === "drift");
  }

  const numeric = Number(token);
  if (!Number.isInteger(numeric)) {
    return -1;
  }

  return numeric - 1;
}

function applyOptionOverrides(
  options: readonly Option[],
  overrides: Map<number, string>,
) {
  return options.map((option, index) => {
    const label = overrides.get(index);
    return label ? { ...option, label } : option;
  });
}

function parseVariantBlock(
  blockLines: string[],
  baseOptions: readonly Option[],
): QuestionVariant | null {
  let index = 0;
  while (index < blockLines.length && blockLines[index].trim() === "") {
    index += 1;
  }

  let prompt: string | undefined;
  if (blockLines[index]?.trim().startsWith(">")) {
    const promptResult = readBlockquote(blockLines, index);
    prompt = promptResult.text || undefined;
    index = promptResult.nextIndex;
  }

  const overrides = new Map<number, string>();
  for (; index < blockLines.length; index += 1) {
    const line = blockLines[index].trim();
    const optionMatch = line.match(variantOptionPattern);
    if (!optionMatch) {
      continue;
    }

    const optionIndex = optionIndexFromVariantToken(baseOptions, optionMatch[1]);
    if (optionIndex < 0 || optionIndex >= baseOptions.length) {
      throw new Error(`Unknown variant option ${optionMatch[1]} in WHISPER-QUESTIONS appendix.`);
    }

    overrides.set(optionIndex, optionMatch[2].trim());
  }

  if (!prompt && overrides.size === 0) {
    return null;
  }

  return {
    prompt,
    options: overrides.size > 0 ? applyOptionOverrides(baseOptions, overrides) : undefined,
  };
}

function parseRoutingVariants(questions: Question[], branches: Branch[]) {
  if (appendixLines.length === 0) {
    return;
  }

  const targets = new Map<string, Question | Branch>([
    ...questions.map((question) => [question.code, question] as const),
    ...branches.map((branch) => [branch.id, branch] as const),
  ]);

  let index = 0;
  while (index < appendixLines.length) {
    const heading = appendixLines[index].match(appendixQuestionHeadingPattern);
    if (!heading) {
      index += 1;
      continue;
    }

    const targetId = heading[1];
    const target = targets.get(targetId);
    if (!target) {
      throw new Error(`Appendix variant references unknown question ${targetId}.`);
    }

    index += 1;
    const sectionStart = index;
    while (
      index < appendixLines.length &&
      !appendixLines[index].startsWith("### ") &&
      !appendixLines[index].startsWith("## ")
    ) {
      index += 1;
    }

    const sectionLines = appendixLines.slice(sectionStart, index);
    const variants: Partial<Record<Routing, QuestionVariant>> = {};

    let sectionIndex = 0;
    while (sectionIndex < sectionLines.length) {
      const routingHeader = sectionLines[sectionIndex].trim().match(routingHeaderPattern);
      if (!routingHeader) {
        sectionIndex += 1;
        continue;
      }

      const routing = routingHeader[1] as Routing;
      sectionIndex += 1;
      const blockStart = sectionIndex;

      while (
        sectionIndex < sectionLines.length &&
        !sectionLines[sectionIndex].trim().match(routingHeaderPattern)
      ) {
        sectionIndex += 1;
      }

      const variant = parseVariantBlock(
        sectionLines.slice(blockStart, sectionIndex),
        target.options,
      );
      if (variant) {
        variants[routing] = variant;
      }
    }

    if (Object.keys(variants).length > 0) {
      target.variants = variants;
    }
  }
}

export const routingOptions = parseRoutingOptions();

const parsed = parseAllQuestions();
parseRoutingVariants(parsed.questions, parsed.branches);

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

export function resolveQuestionContent(
  item: Question | Branch,
  routing: Routing | null,
) {
  const variant = routing ? item.variants?.[routing] : undefined;

  return {
    prompt: variant?.prompt ?? item.prompt,
    options: variant?.options ?? item.options,
  };
}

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
