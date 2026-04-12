import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { PriorRecord } from "~/lib/types";

interface PriorState {
  prior: PriorRecord | null;
  savePrior: (ciphertext: string) => void;
  clearPrior: () => void;
}

export const usePriorStore = create<PriorState>()(
  persist(
    (set) => ({
      prior: null,
      savePrior: (ciphertext) =>
        set({
          prior: {
            ciphertext,
            savedAt: new Date().toISOString(),
          },
        }),
      clearPrior: () => set({ prior: null }),
    }),
    {
      name: "whisper-prior-result",
      version: 1,
      partialize: (state) => ({ prior: state.prior }),
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
