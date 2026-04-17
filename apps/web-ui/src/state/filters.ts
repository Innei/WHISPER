import { atom } from "jotai";

export type RangeDays = 1 | 7 | 30 | 90;

export const rangeAtom = atom<RangeDays>(7);

export const rangeLabel: Record<RangeDays, string> = {
  1: "Today",
  7: "7d",
  30: "30d",
  90: "90d",
};
