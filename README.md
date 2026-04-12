# WHISPER

WHISPER is a React Router v7 single-page personality reading experience. Product copy lives in the `WHISPER-*.md` source documents at the repository root; application code lives under `app/`.

## Stack

| Item     | Value                                                         |
| -------- | ------------------------------------------------------------- |
| Router   | React Router v7 (`ssr: false`)                                |
| Bundler  | Vite 8                                                        |
| Styling  | vanilla-extract                                               |
| State    | Zustand                                                       |
| Motion   | Motion                                                        |
| Fonts    | `@fontsource/noto-serif-sc`, `@fontsource/cormorant-garamond` |
| Language | TypeScript                                                    |

## Commands

```bash
pnpm install
pnpm dev
pnpm build
pnpm typecheck
pnpm start
```

## Fonts

The project treats the published npm packages themselves as the final font source. No custom subset build step remains:

| Package                          | Usage                                          |
| -------------------------------- | ---------------------------------------------- |
| `@fontsource/noto-serif-sc`      | Chinese prose family (`400`, `500`)            |
| `@fontsource/cormorant-garamond` | Mark family for four-letter type codes (`400`) |

The font CSS is imported once from [app/root.tsx](/Users/innei/git/innei-repo/SWIPER/app/root.tsx:1). Vite then bundles the referenced `woff` / `woff2` assets directly from `node_modules` during `pnpm build`.

## Deployment

For Vercel, keep the build command as `pnpm build`. No external font URL, no font generation step, and no extra build-time environment variable is required.

## Source of Truth

| Document                 | Responsibility                                                        |
| ------------------------ | --------------------------------------------------------------------- |
| `WHISPER.md`             | Product brief and tone                                                |
| `WHISPER-DESIGN.md`      | Visual contract                                                       |
| `WHISPER-DEV.md`         | Engineering specification                                             |
| `WHISPER-QUESTIONS.md`   | Routing question, trunk questions, branch questions, routing variants |
| `WHISPER-MONOLOGUES.md`  | Personality monologues                                                |
| `WHISPER-BLOCKS.md`      | Personality block copy                                                |
| `WHISPER-TRANSITIONS.md` | Quiz transition copy                                                  |
