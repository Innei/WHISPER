export const ROUTINGS = [
  "sunday",
  "latenight",
  "morning",
  "afterdinner",
] as const;

export const VISIBLE_CODES = [
  "LNMW",
  "LNMC",
  "LNQW",
  "LNQC",
  "LFMW",
  "LFMC",
  "LFQW",
  "LFQC",
  "SNMW",
  "SNMC",
  "SNQW",
  "SNQC",
  "SFMW",
  "SFMC",
  "SFQW",
  "SFQC",
] as const;

export const HIDDEN_CODES = [
  "LAMP",
  "LOAN",
  "SEAL",
  "FOLD",
  "KITE",
  "DRAF",
  "HUSK",
  "FRAM",
  "VENT",
  "EMBR",
  "MOSS",
  "LEAF",
  "MOTH",
  "CRAT",
  "RUST",
  "FOUR",
] as const;

export type Routing = (typeof ROUTINGS)[number];
export type VisibleCode = (typeof VISIBLE_CODES)[number];
export type HiddenCode = (typeof HIDDEN_CODES)[number];
export type TypeCode = VisibleCode | HiddenCode;

export type Dimension = "L" | "S" | "N" | "F" | "M" | "Q" | "W" | "C";
export type OptionKind = "score" | "skip" | "see" | "drift";
export type QuestionKind = "situation" | "imagery" | "completion";
export type Family = "light-near" | "light-far" | "shadow-near" | "shadow-far";

export interface Option {
  label: string;
  kind: OptionKind;
  scores: Partial<Record<Dimension, number>>;
  triggerBranchId?: string;
}

export interface QuestionVariant {
  prompt?: string;
  options?: Option[];
}

export interface Question {
  id: number;
  code: `Q${string}`;
  kind: QuestionKind;
  prompt: string;
  options: Option[];
  branchIds: string[];
  variants?: Partial<Record<Routing, QuestionVariant>>;
}

export interface Branch {
  id: string;
  parentId: number;
  trigger: number[];
  kind: QuestionKind;
  prompt: string;
  options: Option[];
  variants?: Partial<Record<Routing, QuestionVariant>>;
}

export type AnswerCell =
  | { kind: "score"; optionIndex: number }
  | { kind: "see"; optionIndex: number }
  | { kind: "skip" }
  | { kind: "drift" };

export interface RoutingOption {
  key: Routing;
  label: string;
}

export interface RawAnswers {
  version: 1;
  routing: Routing;
  trunk: Record<number, AnswerCell>;
  branches: Record<string, AnswerCell>;
}

export interface PersonalityBlocks {
  moment: string;
  avoid: string;
  book: string;
}

export interface PersonalityContent {
  code: TypeCode;
  name: string;
  excerpt: string;
  monologue: string;
  dimensionNote?: string;
  blocks: PersonalityBlocks;
  visibleOrigin: VisibleCode;
  family: Family;
}

export interface Result {
  code: TypeCode;
  isHidden: boolean;
  visibleOrigin: VisibleCode;
  dimensions: {
    lightShadow: number;
    nearFar: number;
    motionQuiet: number;
    warmCool: number;
  };
  skipCount: number;
  driftCount: number;
  branchesTriggered: string[];
  routing: Routing;
  ciphertext: string;
}

export interface AnswerBreakdown {
  stepId: string;
  prompt: string;
  answer: AnswerCell;
  chosenLabel: string;
  scores: Partial<Record<Dimension, number>>;
  rationale: string;
}

export interface DetailedResult extends Result {
  breakdown: AnswerBreakdown[];
}

export interface PriorRecord {
  ciphertext: string;
  savedAt: string;
}

export interface QuizRuntime {
  routing: Routing | null;
  trunkAnswers: Record<number, AnswerCell>;
  branchAnswers: Record<string, AnswerCell>;
  triggeredBranchIds: string[];
  cursor: number;
}

export interface QuizStep {
  id: string;
  ordinal: number;
  kind: "question" | "branch";
  question: Question | Branch;
}

export function isQuestionStep(
  step: QuizStep,
): step is QuizStep & { kind: "question"; question: Question } {
  return step.kind === "question";
}

export function isBranchStep(
  step: QuizStep,
): step is QuizStep & { kind: "branch"; question: Branch } {
  return step.kind === "branch";
}

export const HIDDEN_ORIGIN: Record<HiddenCode, VisibleCode> = {
  LAMP: "LNMW",
  LOAN: "LNMC",
  SEAL: "LNQW",
  FOLD: "LNQC",
  KITE: "LFMW",
  DRAF: "LFMC",
  HUSK: "LFQW",
  FRAM: "LFQC",
  VENT: "SNMW",
  EMBR: "SNMC",
  MOSS: "SNQW",
  LEAF: "SNQC",
  MOTH: "SFMW",
  CRAT: "SFMC",
  RUST: "SFQW",
  FOUR: "SFQC",
};

export const HIDDEN_BY_VISIBLE = Object.fromEntries(
  Object.entries(HIDDEN_ORIGIN).map(([hidden, visible]) => [visible, hidden]),
) as Record<VisibleCode, HiddenCode>;

export function isHiddenCode(code: TypeCode): code is HiddenCode {
  return (HIDDEN_CODES as readonly string[]).includes(code);
}

export function familyOfVisible(code: VisibleCode): Family {
  const signature = code.slice(0, 2);
  if (signature === "LN") {
    return "light-near";
  }
  if (signature === "LF") {
    return "light-far";
  }
  if (signature === "SN") {
    return "shadow-near";
  }
  return "shadow-far";
}

export function visibleOf(code: TypeCode): VisibleCode {
  return isHiddenCode(code) ? HIDDEN_ORIGIN[code] : code;
}
