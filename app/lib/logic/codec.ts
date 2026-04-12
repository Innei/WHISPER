import { branchSlotIds, branchesById, questionsById } from "~/lib/data/questions";
import {
  buildQuizFlow,
  getTriggeredBranchIds,
  pruneBranchAnswers,
} from "~/lib/logic/branching";
import type { AnswerCell, QuizRuntime, RawAnswers, Result, Routing } from "~/lib/types";
import {
  deserializeAnswerCell,
  deriveResult,
  validateSerializedAnswer,
} from "~/lib/logic/scoring";
import { isQuestionStep } from "~/lib/types";

export const TRUNK_COUNT = 20;
export const BRANCH_SLOT_COUNT = 30;
export const PLAINTEXT_LENGTH = 52;
export const CIPHERTEXT_LENGTH = 54;

const ROUTING_TO_TOKEN: Record<Routing, string> = {
  sunday: "0",
  latenight: "1",
  morning: "2",
  afterdinner: "3",
};

const TOKEN_TO_ROUTING = Object.fromEntries(
  Object.entries(ROUTING_TO_TOKEN).map(([key, value]) => [value, key]),
) as Record<string, Routing>;

export const PERM_V1 = [
  25, 47, 12, 23, 36, 31, 53, 2, 27, 44, 30, 1, 18, 50, 10, 42, 4, 15, 45, 6,
  38, 22, 49, 43, 40, 33, 46, 37, 26, 16, 52, 51, 39, 7, 3, 35, 28, 41, 17, 5,
  8, 21, 32, 24, 19, 34, 20, 9, 0, 29, 13, 48, 11, 14,
] as const;

export const CHARMAP_V1 = {
  "0": "k",
  "1": "3",
  "2": "q",
  "3": "Z",
  "4": "m",
  "5": "7",
  "6": "W",
  "7": "a",
  "8": "x",
  "9": "n",
  x: "R",
  s: "2",
  d: "F",
  "-": "o",
} as const;

export const UNCHARMAP_V1 = Object.fromEntries(
  Object.entries(CHARMAP_V1).map(([key, value]) => [value, key]),
) as Readonly<Record<string, string>>;

function serializeAnswer(answer: AnswerCell | undefined) {
  if (!answer) {
    return "-";
  }
  if (answer.kind === "skip") {
    return "x";
  }
  if (answer.kind === "drift") {
    return "d";
  }
  if (answer.kind === "see") {
    return "s";
  }
  return String(answer.optionIndex);
}

function buildPlaintext(rawAnswers: RawAnswers) {
  const trunkTokens = Array.from({ length: TRUNK_COUNT }, (_, offset) =>
    serializeAnswer(rawAnswers.trunk[offset + 1]),
  );
  const branchTokens = branchSlotIds.map((branchId) =>
    serializeAnswer(rawAnswers.branches[branchId]),
  );

  return `1${ROUTING_TO_TOKEN[rawAnswers.routing]}${trunkTokens.join("")}${branchTokens.join("")}`;
}

function applyPermutation(input: string) {
  return PERM_V1.map((index) => input[index]).join("");
}

function reversePermutation(input: string) {
  const output = Array.from({ length: input.length }, () => "");
  PERM_V1.forEach((sourceIndex, targetIndex) => {
    output[sourceIndex] = input[targetIndex];
  });
  return output.join("");
}

function applyCharmap(input: string) {
  return input
    .split("")
    .map((char) => CHARMAP_V1[char as keyof typeof CHARMAP_V1])
    .join("");
}

function reverseCharmap(input: string) {
  return input
    .split("")
    .map((char) => UNCHARMAP_V1[char])
    .join("");
}

function checksumFor(plaintext: string) {
  return (fnv1a32(plaintext) % (36 * 36))
    .toString(36)
    .padStart(2, "0");
}

export function fnv1a32(input: string) {
  let hash = 0x811c9dc5;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function encode(rawAnswers: RawAnswers) {
  const plaintext = buildPlaintext(rawAnswers);
  if (plaintext.length !== PLAINTEXT_LENGTH) {
    throw new Error(`Unexpected plaintext length ${plaintext.length}.`);
  }
  const augmented = `${plaintext}${checksumFor(plaintext)}`;
  return applyCharmap(applyPermutation(augmented));
}

function decodeRawAnswers(ciphertext: string, allowIncompleteTrunk: boolean) {
  if (ciphertext.length !== CIPHERTEXT_LENGTH) {
    return null;
  }

  if (!ciphertext.split("").every((char) => char in UNCHARMAP_V1)) {
    return null;
  }

  const restored = reversePermutation(reverseCharmap(ciphertext));
  const plaintext = restored.slice(0, PLAINTEXT_LENGTH);
  const checksum = restored.slice(PLAINTEXT_LENGTH);

  if (checksumFor(plaintext) !== checksum) {
    return null;
  }

  const version = plaintext[0];
  const routingToken = plaintext[1];
  const routing = TOKEN_TO_ROUTING[routingToken];

  if (version !== "1" || !routing) {
    return null;
  }

  const trunkTokens = plaintext.slice(2, 22).split("");
  const branchTokens = plaintext.slice(22).split("");

  const rawAnswers: RawAnswers = {
    version: 1,
    routing,
    trunk: {},
    branches: {},
  };

  for (let offset = 0; offset < trunkTokens.length; offset += 1) {
    const question = questionsById[offset + 1];
    const token = trunkTokens[offset];
    if (!validateSerializedAnswer(question, token, allowIncompleteTrunk)) {
      return null;
    }
    const answer = deserializeAnswerCell(question, token);
    if (answer) {
      rawAnswers.trunk[offset + 1] = answer;
      continue;
    }
    if (!allowIncompleteTrunk) {
      return null;
    }
  }

  for (let offset = 0; offset < branchTokens.length; offset += 1) {
    const branchId = branchSlotIds[offset];
    const branch = branchesById[branchId];
    const token = branchTokens[offset];
    if (!branch) {
      if (token !== "-") {
        return null;
      }
      continue;
    }
    if (!validateSerializedAnswer(branch, token, true)) {
      return null;
    }
    const answer = deserializeAnswerCell(branch, token);
    if (answer) {
      rawAnswers.branches[branchId] = answer;
    }
  }

  return rawAnswers;
}

function currentCursorFor(
  trunkAnswers: Record<number, AnswerCell>,
  branchAnswers: Record<string, AnswerCell>,
) {
  const flow = buildQuizFlow({ trunkAnswers });
  const activeIndex = flow.findIndex((step) =>
    isQuestionStep(step) ? !trunkAnswers[step.question.id] : !branchAnswers[step.question.id],
  );

  return activeIndex >= 0 ? activeIndex : flow.length;
}

export function encodeQuizState(
  runtime: Pick<QuizRuntime, "routing" | "trunkAnswers" | "branchAnswers">,
) {
  if (!runtime.routing) {
    throw new Error("Routing must be selected before encoding quiz state.");
  }

  return encode({
    version: 1,
    routing: runtime.routing,
    trunk: runtime.trunkAnswers,
    branches: pruneBranchAnswers(runtime.trunkAnswers, runtime.branchAnswers),
  });
}

export function decodeQuizState(ciphertext: string): QuizRuntime | null {
  const rawAnswers = decodeRawAnswers(ciphertext, true);
  if (!rawAnswers) {
    return null;
  }

  const triggeredBranchIds = getTriggeredBranchIds(rawAnswers.trunk);
  const branchAnswers = pruneBranchAnswers(rawAnswers.trunk, rawAnswers.branches);

  return {
    routing: rawAnswers.routing,
    trunkAnswers: rawAnswers.trunk,
    branchAnswers,
    triggeredBranchIds,
    cursor: currentCursorFor(rawAnswers.trunk, branchAnswers),
  };
}

export function decode(ciphertext: string): Result | { retired: true } {
  const rawAnswers = decodeRawAnswers(ciphertext, false);
  if (!rawAnswers) {
    return { retired: true };
  }

  try {
    return deriveResult(rawAnswers, ciphertext);
  } catch {
    return { retired: true };
  }
}
