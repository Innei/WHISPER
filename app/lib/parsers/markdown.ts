import type { QuestionKind } from "~/lib/types";

export function readBlockquote(lines: string[], startIndex: number) {
  const parts: string[] = [];
  let index = startIndex;

  while (index < lines.length && lines[index].trim().startsWith(">")) {
    parts.push(lines[index].trim().replace(/^>\s?/, ""));
    index += 1;
  }

  return {
    text: parts.join("\n").trim(),
    nextIndex: index,
  };
}

export function readSection(lines: string[], startIndex: number) {
  const parts: string[] = [];
  let index = startIndex;

  while (index < lines.length) {
    const line = lines[index];
    if (line.startsWith("### ") || line.startsWith("## ")) {
      break;
    }
    parts.push(line);
    index += 1;
  }

  return {
    text: parts.join("\n").trim(),
    nextIndex: index,
  };
}

export function toQuestionKind(label: string): QuestionKind {
  if (label === "情境题") {
    return "situation";
  }
  if (label === "意象题") {
    return "imagery";
  }
  return "completion";
}

export function stripEmphasis(text: string) {
  return text.trim().replace(/^\*+/, "").replace(/\*+$/, "").trim();
}

export function splitTableRow(line: string) {
  return line
    .split("|")
    .slice(1, -1)
    .map((cell) => cell.trim());
}
