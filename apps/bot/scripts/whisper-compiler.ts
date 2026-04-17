import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";

import type {
  Branch,
  Dimension,
  Family,
  HiddenCode,
  Option,
  OptionKind,
  PersonalityBlocks,
  PersonalityContent,
  Question,
  QuestionKind,
  QuestionVariant,
  Routing,
  RoutingOption,
  TypeCode,
  VisibleCode,
} from "../app/lib/types";
import {
  HIDDEN_ORIGIN,
  familyOfVisible,
  visibleOf,
} from "../app/lib/types";

// ── Markdown helpers ────────────────────────────────────────────────

function readBlockquote(lines: string[], startIndex: number) {
  const parts: string[] = [];
  let index = startIndex;

  while (index < lines.length && lines[index].trim().startsWith(">")) {
    parts.push(lines[index].trim().replace(/^>\s?/, ""));
    index += 1;
  }

  return { text: parts.join("\n").trim(), nextIndex: index };
}

function readSection(lines: string[], startIndex: number) {
  const parts: string[] = [];
  let index = startIndex;

  while (index < lines.length) {
    const line = lines[index];
    if (line.startsWith("### ") || line.startsWith("## ") || line.trim() === "---") {
      break;
    }
    parts.push(line);
    index += 1;
  }

  return { text: parts.join("\n").trim(), nextIndex: index };
}

function toQuestionKind(label: string): QuestionKind {
  if (label.startsWith("情境题")) return "situation";
  if (label.startsWith("意象题")) return "imagery";
  return "completion";
}

function stripEmphasis(text: string) {
  return text.trim().replace(/^\*+/, "").replace(/\*+$/, "").trim();
}

function splitTableRow(line: string) {
  return line
    .split("|")
    .slice(1, -1)
    .map((cell) => cell.trim());
}

// ── Questions parser ────────────────────────────────────────────────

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
  if (!match) return null;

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

function parseRoutingOptions(trunkLines: string[]) {
  const results: RoutingOption[] = [];
  let inRouting = false;

  for (const line of trunkLines) {
    if (line.startsWith("## 前置题")) {
      inRouting = true;
      continue;
    }
    if (inRouting && line.startsWith("## 主线题")) break;
    if (!inRouting) continue;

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

function parseAllQuestions(trunkLines: string[]) {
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

    while (index < trunkLines.length && trunkLines[index].trim() === "") index += 1;

    const promptResult = readBlockquote(trunkLines, index);
    const prompt = promptResult.text;
    index = promptResult.nextIndex;

    const options: Option[] = [];
    const branchIds: string[] = [];

    while (index < trunkLines.length) {
      const line = trunkLines[index].trim();
      if (line.startsWith("### Q") || line.startsWith("## ") || line === "---") break;

      const branchHeading = trunkLines[index].match(branchHeadingPattern);
      if (branchHeading) {
        const branchId = branchHeading[1];
        const branchKind = toQuestionKind(branchHeading[2].trim());
        const trigger = [Number(branchHeading[3]) - 1];
        branchIds.push(branchId);
        index += 1;

        while (index < trunkLines.length && trunkLines[index].trim() === "") index += 1;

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
          )
            break;

          const option = parseOption(branchLine);
          if (option) branchOptions.push(option);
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
      if (option) options.push(option);
      index += 1;
    }

    questions.push({ id, code: `Q${heading[1]}`, kind, prompt, options, branchIds });
  }

  return { questions, branches };
}

function optionIndexFromVariantToken(options: readonly Option[], token: string) {
  if (token === "x") return options.findIndex((o) => o.kind === "skip");
  if (token === "d") return options.findIndex((o) => o.kind === "drift");
  const numeric = Number(token);
  return Number.isInteger(numeric) ? numeric - 1 : -1;
}

function applyOptionOverrides(options: readonly Option[], overrides: Map<number, string>) {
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
  while (index < blockLines.length && blockLines[index].trim() === "") index += 1;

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
    if (!optionMatch) continue;

    const optionIndex = optionIndexFromVariantToken(baseOptions, optionMatch[1]);
    if (optionIndex < 0 || optionIndex >= baseOptions.length) {
      throw new Error(`Unknown variant option ${optionMatch[1]} in WHISPER-QUESTIONS appendix.`);
    }
    overrides.set(optionIndex, optionMatch[2].trim());
  }

  if (!prompt && overrides.size === 0) return null;

  return {
    prompt,
    options: overrides.size > 0 ? applyOptionOverrides(baseOptions, overrides) : undefined,
  };
}

function parseRoutingVariants(
  appendixLines: string[],
  questions: Question[],
  branches: Branch[],
) {
  if (appendixLines.length === 0) return;

  const targets = new Map<string, Question | Branch>([
    ...questions.map((q) => [q.code, q] as const),
    ...branches.map((b) => [b.id, b] as const),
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
    )
      index += 1;

    const sectionLines = appendixLines.slice(sectionStart, index);
    const variants: Partial<Record<Routing, QuestionVariant>> = {};

    let sectionIndex = 0;
    while (sectionIndex < sectionLines.length) {
      const rh = sectionLines[sectionIndex].trim().match(routingHeaderPattern);
      if (!rh) {
        sectionIndex += 1;
        continue;
      }

      const routing = rh[1] as Routing;
      sectionIndex += 1;
      const blockStart = sectionIndex;

      while (
        sectionIndex < sectionLines.length &&
        !sectionLines[sectionIndex].trim().match(routingHeaderPattern)
      )
        sectionIndex += 1;

      const variant = parseVariantBlock(
        sectionLines.slice(blockStart, sectionIndex),
        target.options,
      );
      if (variant) variants[routing] = variant;
    }

    if (Object.keys(variants).length > 0) {
      target.variants = variants;
    }
  }
}

// ── Personalities parser ────────────────────────────────────────────

function parseMonologues(source: string) {
  const lines = source.split(/\r?\n/);
  const results = new Map<TypeCode, { code: TypeCode; name: string; excerpt: string; monologue: string }>();
  let index = 0;

  while (index < lines.length) {
    const heading = lines[index].match(/^### ([A-Z]{4}) · (.+)$/);
    if (!heading) {
      index += 1;
      continue;
    }

    const code = heading[1] as TypeCode;
    const name = heading[2].trim();
    index += 1;
    while (index < lines.length && lines[index].trim() === "") index += 1;

    const excerptResult = readBlockquote(lines, index);
    index = excerptResult.nextIndex;
    while (index < lines.length && lines[index].trim() === "") index += 1;

    const bodyResult = readSection(lines, index);
    results.set(code, { code, name, excerpt: excerptResult.text, monologue: bodyResult.text });
    index = bodyResult.nextIndex;
  }

  return results;
}

function parseBlocks(source: string) {
  const lines = source.split(/\r?\n/);
  const results = new Map<TypeCode, PersonalityBlocks>();
  let index = 0;

  while (index < lines.length) {
    const heading = lines[index].match(/^### ([A-Z]{4}) · (.+)$/);
    if (!heading) {
      index += 1;
      continue;
    }

    const code = heading[1] as TypeCode;
    index += 1;

    const sectionLines: string[] = [];
    while (index < lines.length) {
      const line = lines[index];
      if (line.startsWith("### ") || line.startsWith("## ")) break;
      sectionLines.push(line);
      index += 1;
    }

    const section = sectionLines.join("\n");
    const moment = section.match(/\*\*此刻\*\* · (.+)/)?.[1]?.trim();
    const avoid = section.match(/\*\*回避\*\* · (.+)/)?.[1]?.trim();
    const book = section.match(/\*\*如果是一本书\*\* · (.+)/)?.[1]?.trim();

    if (moment && avoid && book) {
      results.set(code, { moment, avoid, book });
    }
  }

  return results;
}

// ── Transitions parser ──────────────────────────────────────────────

function parseTransitions(source: string) {
  const exact: Partial<Record<`${TypeCode}->${TypeCode}`, string>> = {};

  for (const line of source.split(/\r?\n/)) {
    if (!line.startsWith("|")) continue;

    const cells = splitTableRow(line);
    if (cells.length < 2) continue;

    const match = cells[0].match(/^([A-Z]{4})\s*→\s*([A-Z]{4})$/);
    if (!match) continue;

    exact[`${match[1]}->${match[2]}` as `${TypeCode}->${TypeCode}`] = stripEmphasis(cells[1]);
  }

  return exact;
}

// ── Rationale parser ───────────────────────────────────────────────

function parseRationale(source: string) {
  const rationale = new Map<string, Map<number, string>>();
  const lines = source.split(/\r?\n/);
  let currentSection = "";
  let inTable = false;

  for (const line of lines) {
    const sectionMatch = line.match(/^## (Q\d{2}|B\d{2}[a-z])\b/);
    const subsectionMatch = line.match(/^### (B\d{2}[a-z])\b/);

    if (sectionMatch) {
      currentSection = sectionMatch[1];
      inTable = false;
      continue;
    }
    if (subsectionMatch) {
      currentSection = subsectionMatch[1];
      inTable = false;
      continue;
    }

    if (line.startsWith("| # |") || line.startsWith("|---|")) {
      inTable = true;
      continue;
    }

    if (!inTable || !line.startsWith("|") || !currentSection) continue;

    const cells = splitTableRow(line);
    if (cells.length < 4) continue;

    const optionIndex = Number(cells[0]) - 1;
    if (!Number.isInteger(optionIndex) || optionIndex < 0) continue;

    const reason = cells[3].trim();
    if (!reason) continue;

    if (!rationale.has(currentSection)) {
      rationale.set(currentSection, new Map());
    }
    rationale.get(currentSection)!.set(optionIndex, reason);
  }

  const result: Record<string, Record<number, string>> = {};
  for (const [section, options] of rationale) {
    result[section] = Object.fromEntries(options);
  }
  return result;
}

// ── Public API ──────────────────────────────────────────────────────

export interface CompiledWhisperData {
  questions: Question[];
  questionsById: Record<number, Question>;
  branches: Branch[];
  branchesById: Record<string, Branch>;
  branchSlotIds: string[];
  routingOptions: RoutingOption[];
  personalityByCode: Record<TypeCode, PersonalityContent>;
  exactTransitionLines: Partial<Record<`${TypeCode}->${TypeCode}`, string>>;
  rationaleByStep: Record<string, Record<number, string>>;
}

const MAX_BRANCH_SLOT_COUNT = 35;

export function compile(rootDir: string): CompiledWhisperData {
  const questionsSource = readFileSync(resolve(rootDir, "WHISPER-QUESTIONS.md"), "utf-8");
  const monologuesSource = readFileSync(resolve(rootDir, "WHISPER-MONOLOGUES.md"), "utf-8");
  const blocksSource = readFileSync(resolve(rootDir, "WHISPER-BLOCKS.md"), "utf-8");
  const transitionsSource = readFileSync(resolve(rootDir, "WHISPER-TRANSITIONS.md"), "utf-8");
  const rationaleSource = readFileSync(resolve(rootDir, "WHISPER-SCORING-RATIONALE.md"), "utf-8");

  // ── Questions ──
  const lines = questionsSource.split(/\r?\n/);
  const appendixStartIndex = lines.findIndex((l) => l.startsWith("## 附录：routing 变体"));
  const trunkLines = appendixStartIndex >= 0 ? lines.slice(0, appendixStartIndex) : lines;
  const appendixLines = appendixStartIndex >= 0 ? lines.slice(appendixStartIndex) : [];

  const routingOptions = parseRoutingOptions(trunkLines);
  const parsed = parseAllQuestions(trunkLines);
  parseRoutingVariants(appendixLines, parsed.questions, parsed.branches);

  if (parsed.questions.length !== 20) {
    throw new Error(`Expected 20 trunk questions, received ${parsed.questions.length}.`);
  }
  if (parsed.branches.length > MAX_BRANCH_SLOT_COUNT) {
    throw new Error(
      `Expected at most ${MAX_BRANCH_SLOT_COUNT} branches, received ${parsed.branches.length}.`,
    );
  }

  const reservedBranchSlots = Array.from(
    { length: MAX_BRANCH_SLOT_COUNT - parsed.branches.length },
    (_, index) => `__reserved_${parsed.branches.length + index + 1}`,
  );

  const branchSlotIds = [
    ...[...parsed.branches].map((b) => b.id).sort((a, b) => a.localeCompare(b)),
    ...reservedBranchSlots,
  ];

  if (branchSlotIds.length !== MAX_BRANCH_SLOT_COUNT) {
    throw new Error(
      `Expected exactly ${MAX_BRANCH_SLOT_COUNT} branch slots, received ${branchSlotIds.length}.`,
    );
  }

  const questionsById = Object.fromEntries(
    parsed.questions.map((q) => [q.id, q]),
  ) as Record<number, Question>;

  const branchesById = Object.fromEntries(
    parsed.branches.map((b) => [b.id, b]),
  ) as Record<string, Branch>;

  // ── Personalities ──
  const monologues = parseMonologues(monologuesSource);
  const blocks = parseBlocks(blocksSource);

  const personalityByCode = Object.fromEntries(
    Array.from(monologues.entries()).map(([code, monologue]) => {
      const merged: PersonalityContent = {
        ...monologue,
        blocks: blocks.get(code) ?? { moment: "", avoid: "", book: "" },
        visibleOrigin: visibleOf(code),
        family: familyOfVisible(visibleOf(code)),
      };
      return [code, merged];
    }),
  ) as Record<TypeCode, PersonalityContent>;

  if (Object.keys(personalityByCode).length !== 32) {
    throw new Error(
      `Expected 32 personality entries, received ${Object.keys(personalityByCode).length}.`,
    );
  }

  // ── Transitions ──
  const exactTransitionLines = parseTransitions(transitionsSource);

  // ── Result ──
  const data: CompiledWhisperData = {
    questions: parsed.questions,
    questionsById,
    branches: parsed.branches,
    branchesById,
    branchSlotIds,
    routingOptions,
    personalityByCode,
    exactTransitionLines,
    rationaleByStep: parseRationale(rationaleSource),
  };

  // ── Cache to disk ──
  const cacheDir = resolve(rootDir, ".whisper-cache");
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(resolve(cacheDir, "questions.json"), JSON.stringify({ questions: data.questions, branches: data.branches, branchSlotIds: data.branchSlotIds, routingOptions: data.routingOptions }, null, 2));
  writeFileSync(resolve(cacheDir, "personalities.json"), JSON.stringify(data.personalityByCode, null, 2));
  writeFileSync(resolve(cacheDir, "transitions.json"), JSON.stringify(data.exactTransitionLines, null, 2));

  return data;
}

// ── CLI entry ───────────────────────────────────────────────────────

if (process.argv[1] && resolve(process.argv[1]) === resolve(__filename)) {
  try {
    const data = compile(resolve(__dirname, ".."));
    console.log(
      `Compiled: ${data.questions.length} questions, ${data.branches.length} branches, ${Object.keys(data.personalityByCode).length} personalities, ${Object.keys(data.exactTransitionLines).length} transitions`,
    );
    console.log(`Cache written to .whisper-cache/`);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}
