import { create } from "zustand";

import { getTriggeredBranchIds, pruneBranchAnswers } from "~/lib/logic/branching";
import type { AnswerCell, QuizRuntime, Routing } from "~/lib/types";

interface QuizState extends QuizRuntime {
  setRouting: (routing: Routing) => void;
  answerTrunk: (questionId: number, cell: AnswerCell) => void;
  answerBranch: (branchId: string, cell: AnswerCell) => void;
  advance: () => void;
  retreat: () => void;
  reset: () => void;
}

const initialState: QuizRuntime = {
  routing: null,
  trunkAnswers: {},
  branchAnswers: {},
  triggeredBranchIds: [],
  cursor: 0,
};

export const useQuizStore = create<QuizState>()((set, get) => ({
  ...initialState,
  setRouting: (routing) =>
    set({
      ...initialState,
      routing,
    }),
  answerTrunk: (questionId, cell) =>
    set((state) => {
      const trunkAnswers = {
        ...state.trunkAnswers,
        [questionId]: cell,
      };
      const triggeredBranchIds = getTriggeredBranchIds(trunkAnswers);
      return {
        trunkAnswers,
        triggeredBranchIds,
        branchAnswers: pruneBranchAnswers(trunkAnswers, state.branchAnswers),
      };
    }),
  answerBranch: (branchId, cell) =>
    set((state) => ({
      branchAnswers: {
        ...state.branchAnswers,
        [branchId]: cell,
      },
    })),
  advance: () =>
    set((state) => ({
      cursor: state.cursor + 1,
    })),
  retreat: () =>
    set((state) => ({
      cursor: Math.max(0, state.cursor - 1),
    })),
  reset: () => set(initialState),
}));
