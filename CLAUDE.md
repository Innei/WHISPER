# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Design Documents

Read these before making any product or visual decisions:

- **`WHISPER.md`** — product brief: what the test is, tone, type system, all question/result copy
- **`WHISPER-DESIGN.md`** — visual design contract: color (paper/ink, day/night face), typography, spacing, motion rules
- **`WHISPER-DEV.md`** — engineering spec: data structures, encoding algorithm, frozen constants, implementation checklist
- **`WHISPER-BLOCKS.md`** — personality block copy (moment/avoid/book per type)
- **`WHISPER-MONOLOGUES.md`** — monologue text for each personality type
- **`WHISPER-QUESTIONS.md`** — all trunk questions and branch questions
- **`WHISPER-SCORING-RATIONALE.md`** — per-option scoring rationale: why each option maps to its dimensions
- **`WHISPER-TRANSITIONS.md`** — transition text between quiz sections

When documents disagree: `WHISPER.md` is intent, `WHISPER-DEV.md` is implementation, `WHISPER-DESIGN.md` is visual contract.

**Code ↔ 文档同步：** 修改代码后，必须将变更同步到对应的设计文档。例如：改了题目/选项/赋分 → 更新 `WHISPER-QUESTIONS.md` 和 `WHISPER-SCORING-RATIONALE.md`；改了人格文案 → 更新 `WHISPER-MONOLOGUES.md` / `WHISPER-BLOCKS.md`；改了评分逻辑或编码常量 → 更新 `WHISPER-DEV.md`；改了色值/字体/动效 → 更新 `WHISPER-DESIGN.md`；改了类型体系或产品语调 → 更新 `WHISPER.md`。反之亦然：修改设计文档后，相关代码也须同步。

## Commands

```bash
pnpm dev          # dev server at localhost:5173
pnpm build        # production build; also bundles font assets from npm deps
pnpm typecheck    # react-router typegen && tsc
pnpm start        # serve production build
```

No test runner or linter is configured.
Fonts are loaded from `@fontsource/noto-serif-sc` and `@fontsource/cormorant-garamond` in `app/root.tsx`; there is no separate `build:fonts` pipeline.

## Tech Stack

- **React Router v7** (SPA mode, `ssr: false`) with file-based routing
- **Vite 8** as bundler
- **vanilla-extract** for CSS-in-TS (all `.css.ts` files)
- **Zustand** for client state
- **Motion** (formerly Framer Motion) for animations
- **TypeScript** strict mode, path alias `~/` → `app/`

## Architecture

### Routes

Defined in `app/routes.ts`. Four routes, all prerendered as static HTML:

| Route | File | Purpose |
|---|---|---|
| `/` | `_index.tsx` | Landing + routing selection (time-of-day) |
| `/quiz` | `quiz.tsx` | Question flow |
| `/result-shell` | `result-shell.tsx` | Empty shell for client-side result rendering |
| `/result/:hash` | `result.$hash.tsx` | Result page, hash is encoded answer ciphertext |

### Data Flow

1. User picks a **routing** (sunday/latenight/morning/afterdinner) → stored in `useQuizStore`
2. Answers trunk questions (20) + conditionally triggered branch questions → scores accumulate per dimension
3. On completion, answers are **encoded** via `lib/logic/codec.ts` (permutation cipher + charmap + FNV-1a checksum) into a 54-char URL-safe ciphertext
4. Navigate to `/result/{ciphertext}` → `decode()` reconstructs answers → `deriveResult()` computes personality code

### Type System

Four dimensions (L/S, N/F, M/Q, W/C) → 16 visible codes (e.g., `LNMW`). If `skipCount >= 3`, maps to one of 16 hidden codes (e.g., `LAMP`). Total: 32 personality types. Mappings are frozen constants in `lib/types.ts`.

### Key Modules

- `lib/types.ts` — all type definitions, code constants, dimension/family helpers
- `lib/logic/scoring.ts` — score accumulation, result derivation
- `lib/logic/codec.ts` — answer encoding/decoding (permutation + charmap cipher)
- `lib/logic/branching.ts` — conditional branch trigger logic
- `lib/data/questions.ts` — trunk questions and branch definitions
- `lib/data/personalities.ts` — personality content by type code
- `lib/data/transitions.ts` — transition text data
- `stores/useQuizStore.ts` — quiz runtime state (answers, cursor, triggered branches)
- `stores/usePriorStore.ts` — localStorage persistence for prior results
- `styles/tokens.css.ts` — design tokens (paper/ink palette, day/night face, typography, spacing)

### Design System Constraints

The visual system uses a **paper-and-ink** metaphor. Key rules from `WHISPER-DESIGN.md`:

- Palette is 7 tokens only: 2 paper stops + 5 ink stops. No semantic colors (no red/green/blue).
- Night face (dark mode) follows `prefers-color-scheme` automatically — no user toggle.
- Paper is never `#FFFFFF`; ink is never `#000000`.
- Motion: only opacity fades allowed. Nothing slides, grows, or bounces.
- Two font families only: `--font-prose` (serif, for Chinese body text) and `--font-mark` (Garamond, for English type codes).
