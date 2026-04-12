import blocksSource from "../../../WHISPER-BLOCKS.md?raw";
import monologuesSource from "../../../WHISPER-MONOLOGUES.md?raw";

import {
  type PersonalityBlocks,
  type PersonalityContent,
  type TypeCode,
  familyOfVisible,
  visibleOf,
} from "~/lib/types";
import { readBlockquote, readSection } from "~/lib/parsers/markdown";

function parseMonologues() {
  const lines = monologuesSource.split(/\r?\n/);
  const results = new Map<TypeCode, Omit<PersonalityContent, "blocks" | "visibleOrigin" | "family">>();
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
    while (index < lines.length && lines[index].trim() === "") {
      index += 1;
    }

    const excerptResult = readBlockquote(lines, index);
    const excerpt = excerptResult.text;
    index = excerptResult.nextIndex;
    while (index < lines.length && lines[index].trim() === "") {
      index += 1;
    }

    const bodyResult = readSection(lines, index);
    results.set(code, {
      code,
      name,
      excerpt,
      monologue: bodyResult.text,
    });
    index = bodyResult.nextIndex;
  }

  return results;
}

function parseBlocks() {
  const lines = blocksSource.split(/\r?\n/);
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
      if (line.startsWith("### ") || line.startsWith("## ")) {
        break;
      }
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

const monologues = parseMonologues();
const blocks = parseBlocks();

export const personalityByCode = Object.fromEntries(
  Array.from(monologues.entries()).map(([code, monologue]) => {
    const merged: PersonalityContent = {
      ...monologue,
      blocks: blocks.get(code) ?? {
        moment: "",
        avoid: "",
        book: "",
      },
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
