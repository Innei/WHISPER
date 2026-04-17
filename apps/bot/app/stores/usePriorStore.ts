import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { PriorRecord } from "~/lib/types";

const MAX_HISTORY = 20;

interface PriorState {
  /** Ordered newest-first */
  history: PriorRecord[];
  savePrior: (ciphertext: string) => void;
  clearPrior: () => void;
}

export const usePriorStore = create<PriorState>()(
  persist(
    (set) => ({
      history: [],
      savePrior: (ciphertext) =>
        set((state) => {
          const filtered = state.history.filter(
            (r) => r.ciphertext !== ciphertext,
          );
          return {
            history: [
              { ciphertext, savedAt: new Date().toISOString() },
              ...filtered,
            ].slice(0, MAX_HISTORY),
          };
        }),
      clearPrior: () => set({ history: [] }),
    }),
    {
      name: "whisper-prior-result",
      version: 2,
      partialize: (state) => ({ history: state.history }),
      storage: createJSONStorage(() => localStorage),
      migrate: (persisted, version) => {
        if (version === 1) {
          const old = persisted as { prior?: PriorRecord | null };
          return {
            history: old.prior ? [old.prior] : [],
          };
        }
        return persisted as { history: PriorRecord[] };
      },
    },
  ),
);
