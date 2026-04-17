import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import type { Plugin } from "vite";
import { compile, type CompiledWhisperData } from "../scripts/whisper-compiler";

const VIRTUAL_ID = "virtual:whisper/data";
const RESOLVED_ID = `\0${VIRTUAL_ID}`;

function findRepoRoot(start: string): string {
  let dir = start;
  for (let i = 0; i < 6; i++) {
    if (existsSync(resolve(dir, "WHISPER.md"))) return dir;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return start;
}

function serializeToModule(data: CompiledWhisperData): string {
  const lines: string[] = [];

  lines.push(`export const questions = ${JSON.stringify(data.questions)};`);
  lines.push(`export const questionsById = ${JSON.stringify(data.questionsById)};`);
  lines.push(`export const branches = ${JSON.stringify(data.branches)};`);
  lines.push(`export const branchesById = ${JSON.stringify(data.branchesById)};`);
  lines.push(`export const branchSlotIds = ${JSON.stringify(data.branchSlotIds)};`);
  lines.push(`export const routingOptions = ${JSON.stringify(data.routingOptions)};`);
  lines.push(`export const personalityByCode = ${JSON.stringify(data.personalityByCode)};`);
  lines.push(`export const exactTransitionLines = ${JSON.stringify(data.exactTransitionLines)};`);
  lines.push(`export const rationaleByStep = ${JSON.stringify(data.rationaleByStep)};`);

  lines.push(`
export function resolveQuestionContent(item, routing) {
  const variant = routing ? item.variants?.[routing] : undefined;
  return {
    prompt: variant?.prompt ?? item.prompt,
    options: variant?.options ?? item.options,
  };
}
`);

  return lines.join("\n");
}

export default function whisperPlugin(): Plugin {
  let repoRoot: string;

  return {
    name: "whisper-data",
    configResolved(config) {
      repoRoot = findRepoRoot(config.root);
    },
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_ID;
    },
    load(id) {
      if (id !== RESOLVED_ID) return;
      const data = compile(repoRoot);
      return serializeToModule(data);
    },
    handleHotUpdate({ file, server }) {
      if (/WHISPER-.+\.md$/.test(file)) {
        const mod = server.moduleGraph.getModuleById(RESOLVED_ID);
        if (mod) {
          server.moduleGraph.invalidateModule(mod);
          return [];
        }
      }
    },
  };
}
