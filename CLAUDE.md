# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repo Layout (monorepo)

```
apps/
  bot/         — WHISPER quiz site (React Router 7 SPA). Paper-and-ink design.
  web-ui/      — Console / admin UI (Vite + React). Vercel-inspired design.
  server/      — Hono BFF. Proxies + reshapes data for web-ui.
  telemetry/   — Cloudflare Worker ingest + raw stats endpoints (D1-backed).
```

Source of truth for product copy and design rules still lives at repo root as `WHISPER-*.md` docs.

## Design Documents

Read these before making any product or visual decisions for the **bot** app:

- **`WHISPER.md`** — product brief: what the test is, tone, type system, all question/result copy
- **`WHISPER-DESIGN.md`** — visual design contract: color (paper/ink, day/night face), typography, spacing, motion rules
- **`WHISPER-DEV.md`** — engineering spec: data structures, encoding algorithm, frozen constants, implementation checklist
- **`WHISPER-BLOCKS.md`** — personality block copy (moment/avoid/book per type)
- **`WHISPER-MONOLOGUES.md`** — monologue text for each personality type
- **`WHISPER-QUESTIONS.md`** — all trunk questions and branch questions
- **`WHISPER-SCORING-RATIONALE.md`** — per-option scoring rationale: why each option maps to its dimensions
- **`WHISPER-TRANSITIONS.md`** — transition text between quiz sections

When documents disagree: `WHISPER.md` is intent, `WHISPER-DEV.md` is implementation, `WHISPER-DESIGN.md` is visual contract.

**Code ↔ 文档同步：** 修改代码后，必须将变更同步到对应的设计文档。例如：改了题目/选项/赋分 → 更新 `WHISPER-QUESTIONS.md` 和 `WHISPER-SCORING-RATIONALE.md`；改了人格文案 → 更新 `WHISPER-MONOLOGUES.md` / `WHISPER-BLOCKS.md`；改了评分逻辑或编码常量 → 更新 `WHISPER-DEV.md`；改了色值/字体/动效 → 更新 `WHISPER-DESIGN.md`（bot 的设计契约）；改了类型体系或产品语调 → 更新 `WHISPER.md`。反之亦然：修改设计文档后，相关代码也须同步。

`apps/web-ui` follows a separate visual contract — a Vercel-inspired console (Geist, shadow-as-border, achromatic + workflow accents). It is a tool UI, not a surface of the product, and does **not** obey the paper-and-ink rules.

## Commands

All commands are run from the repo root. `pnpm` with workspaces is required.

```bash
pnpm install           # install all workspaces

pnpm dev               # run bot + web-ui + server in parallel
pnpm dev:bot           # WHISPER quiz on :5173
pnpm dev:web           # console UI on :5174 (proxies /api → :8787)
pnpm dev:server        # Hono BFF on :8787

pnpm build             # build all apps
pnpm build:bot         # static build for Vercel (apps/bot/build)
pnpm build:web         # SPA build (apps/web-ui/dist)
pnpm build:server      # tsc → apps/server/dist

pnpm typecheck         # typecheck every app
```

Per-app commands also work via filter: `pnpm --filter @whisper/bot typecheck`.

No test runner or linter is configured.

## Apps

### apps/bot — WHISPER quiz

- **React Router v7** (SPA, `ssr: false`) with file-based routing in `app/routes.ts`
- **Vite 8** bundler, plugin `plugins/vite-plugin-whisper.ts` compiles WHISPER-*.md markdown into the `virtual:whisper/data` module at build time
- **vanilla-extract** for CSS-in-TS (all `.css.ts` files)
- **Zustand** for client state (`stores/`)
- **Motion** for fades only (no slide/scale/bounce)
- **TypeScript** strict, path alias `~/` → `apps/bot/app/`
- Fonts: `@fontsource/noto-serif-sc`, `@fontsource/cormorant-garamond` loaded in `app/root.tsx`

Routes (all prerendered as static HTML):

| Route | File | Purpose |
|---|---|---|
| `/` | `_index.tsx` | Landing + routing selection (time-of-day) |
| `/quiz` | `quiz.tsx` | Question flow |
| `/result-shell` | `result-shell.tsx` | Empty shell for client-side result rendering |
| `/result/:hash` | `result.$hash.tsx` | Result page, hash is encoded answer ciphertext |

Key modules (paths relative to `apps/bot/app/`):

- `lib/types.ts` — all type definitions, code constants, dimension/family helpers
- `lib/logic/scoring.ts` — score accumulation, result derivation
- `lib/logic/codec.ts` — answer encoding/decoding (permutation + charmap cipher)
- `lib/logic/branching.ts` — conditional branch trigger logic
- `lib/data/*` — static content compiled from root `WHISPER-*.md`
- `stores/useQuizStore.ts` — quiz runtime state (answers, cursor, triggered branches)
- `stores/usePriorStore.ts` — localStorage persistence for prior results
- `styles/tokens.css.ts` — design tokens (paper/ink palette, day/night face, typography, spacing)

### apps/web-ui — Console

- **Vite 8** + **React 19**
- **React Router 7** via `createBrowserRouter` route objects (`src/router.tsx`)
- **Tailwind CSS v4** (`@tailwindcss/vite`) with Vercel-inspired tokens in `src/styles.css`
- **@tanstack/react-query** for all server state; `QueryClientProvider` lives in `src/main.tsx`
- **Zustand** + **Jotai** split:
  - Jotai (`src/state/filters.ts`) for cross-cutting UI atoms like the time-range picker
  - Zustand (`src/state/ui.ts`) for chunkier store-like state (sidebar, etc.)
- **Motion** for fades on route mount
- **lucide-react** for icons
- Path alias `~/` → `apps/web-ui/src/`
- Dev server proxies `/api` → `VITE_API_URL` (default `http://localhost:8787`)

Pages:

| Route | Page | Purpose |
|---|---|---|
| `/` | `Overview` | KPIs, daily chart, funnel, top types & routings |
| `/events` | `Events` | Latest 100 events with filter chips |
| `/types` | `Types` | Visible/hidden personality distributions + catalog |
| `/routings` | `Routings` | Time-of-day entry breakdown |
| `/settings` | `Settings` | Read-only environment wiring |

### apps/server — Hono BFF

- **Hono** on **@hono/node-server**
- TypeScript + tsx for dev
- Env (see `.env.example`): `PORT`, `TELEMETRY_BASE_URL`, `CORS_ORIGIN`
- Pulls raw data from the telemetry worker and reshapes for web-ui

Endpoints (all under `/api`):

- `GET /stats/overview?days=` — unique sessions, funnel counts, completion rate
- `GET /stats/daily?days=` — daily total events series
- `GET /stats/types?days=` — personality code distribution, annotated with name + face
- `GET /stats/routings?days=` — time-of-day entry counts
- `GET /stats/distribution?days=` — raw event totals
- `GET /events?limit=&event=` — recent events (properties parsed from JSON)
- `GET /personalities?face=` — static catalog of 32 codes (visible/hidden)
- `GET /health`

### apps/telemetry — Cloudflare Worker ingest

Unchanged from the pre-monorepo layout. Writes `events` rows to D1 and exposes raw `/api/stats` and `/api/events`. Deployed to `telemetry.afilmory.art`.

## Type System (bot)

Four dimensions (L/S, N/F, M/Q, W/C) → 16 visible codes (e.g., `LNMW`). If `skipCount >= 3`, maps to one of 16 hidden codes (e.g., `LAMP`). Total: 32 personality types. Mappings are frozen constants in `apps/bot/app/lib/types.ts`.

## Design System Constraints

### apps/bot — paper-and-ink

Key rules from `WHISPER-DESIGN.md`:

- Palette is 7 tokens only: 2 paper stops + 5 ink stops. No semantic colors (no red/green/blue).
- Night face (dark mode) follows `prefers-color-scheme` automatically — no user toggle.
- Paper is never `#FFFFFF`; ink is never `#000000`.
- Motion: only opacity fades allowed. Nothing slides, grows, or bounces.
- Two font families only: `--font-prose` (serif, for Chinese body text) and `--font-mark` (Garamond, for English type codes).

### apps/web-ui — Vercel console

- Geist Sans (with Inter fallback) and Geist Mono, OpenType `liga` on globally.
- Three weights: 400 / 500 / 600. Never 700 on body.
- Headline letter-spacing is negative: `-2.4px` at 48px, `-1.28px` at 32px, `-0.96px` at 24px, normal at 14px.
- Shadow-as-border (`0 0 0 1px rgba(0,0,0,0.08)`) replaces CSS `border`. Cards use the multi-layer card shadow stack.
- Palette is achromatic (`#171717` ink on `#ffffff` paper) plus the three workflow accents — Develop `#0a72ef`, Preview `#de1d8d`, Ship `#ff5b4f` — used only in funnel/pipeline context.
- Pills (9999px radius) are for badges and segmented controls only, not primary actions.
