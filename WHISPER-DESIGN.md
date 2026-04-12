# WHISPER-DESIGN — Visual Design System

> This document is the **visual design rationale** for WHISPER. It sits alongside [`WHISPER.md`](./WHISPER.md) (the product brief) and [`WHISPER-DEV.md`](./WHISPER-DEV.md) (the engineering spec).
>
> **Boundaries.** `WHISPER.md` answers *what the test is saying*. `WHISPER-DEV.md` answers *how the test is built*. This document answers *what the test looks like, and why it refuses to look like anything else*. When the three documents disagree, `WHISPER.md` is the intent, `WHISPER-DEV.md` is the implementation-in-progress, and this document is the visual contract.
>
> Chapter numbers here are independent. Cross-document references use `设计文档 §X.Y` for `WHISPER.md`, `开发文档 §X.Y` for `WHISPER-DEV.md`, and `DESIGN §X.Y` for this file.
>
> **Language note.** This document is written in English on purpose. It is short, declarative, and meant to be quoted verbatim into code comments and PR reviews. The Chinese product brief carries tone; this file carries rules.

---

## 1. The one thesis

WHISPER's design system is not a kit for making pages look good. It is a set of constraints whose only job is to make it **physically difficult to build something that betrays the product's voice**.

Every rule in this document should be read through one filter: *does this constraint remove a bad option, or does it add a good one?* WHISPER only keeps the first kind. If a token exists, it will eventually be used. So the goal is to keep the vocabulary small enough that there is no wrong turn to take.

Two metaphors hold the whole system together:

- **Paper and ink.** The surface is paper, not a screen. The foreground is ink, not a font. Everything that cannot be explained with "it's a mark on paper" should not be in the system.
- **The mark is already dry.** Nothing grows in, fades up, or slides across. When the page loads, the mark is already there. Motion is reserved for one thing only (see §7).

If a future contributor reads only this section and nothing else, they will still make fewer wrong choices than if they read a standard design-system handbook.

---

## 2. Color

### 2.1 The palette has two axes, not three

The color space is not RGB, not HSL, not HSB. It is **ink-on-paper**: how much paper shows through, how much ink covers it. There are five ink stops and two paper stops. Seven values. That is the entire palette.

There is no primary color. There is no accent. There is no semantic red for errors, green for success, or blue for links. Those concepts are inherited from product design and they do not belong here.

### 2.2 Day face — paper and ink

```
--paper         #F5F2EC   page background; warm off-white, never #FFFFFF
--paper-raised  #FAF8F3   slight lift for result cards and input wells
--ink-100       #1A1714   the darkest mark; reserved for type names and key glyphs
--ink-80        #3A342C   body text; monologues, prompts, options
--ink-60        #6E665A   secondary text; meta, timestamps, progress
--ink-40        #A59C8E   decorative marks only; never carries information
--ink-20        #D5CEC0   hairlines, inactive option rails, dashed ink-lines
```

Two things matter about these values and neither is negotiable:

**Paper is not white.** `#F5F2EC` is a warm off-white that reads as rice paper under normal lighting. A true white surface tells the eye *this is a screen*. WHISPER's first impression needs to tell the eye *this is a page*.

**Ink is not black.** `#1A1714` has a small warm bias that keeps it on the "ink" side of the ink/toner divide. Pure `#000000` at small type sizes looks printed, not written.

### 2.3 Night face — the page at night

The night face is not a dark mode. It is the same paper, observed at night, with moonlight in place of ink. The token shape is mirror-symmetric so that no code path is conditional on which face is active.

```
--paper         #14120E   the page at night; warm near-black, never #000000
--paper-raised  #1C1915
--ink-100       #E8E2D4   moonlight; warm off-white, mirror of day paper
--ink-80        #C9C2B2
--ink-60        #8E8776
--ink-40        #5E584D
--ink-20        #2E2B24
```

The night face uses the same seven slots with the same meanings. `ink` still means *the mark*; on the night face the mark is simply made of moon rather than graphite. Referring to this as "dark mode" in code comments or commit messages is discouraged — it frames the feature as a product switch, which is not what it is. Call it the **night face**. The day/night vocabulary pairs with the paper/ink metaphor and keeps the mental model intact.

### 2.4 What is not in the palette

These tokens **do not exist and must not be added**:

```
--color-primary, --color-accent, --color-brand
--color-success, --color-error, --color-warning, --color-info
--color-link, --color-link-visited
--color-focus (focus styling is handled by ink contrast, see §8.2)
```

Error states are written with words, not color. A failed submission says one honest sentence in `--ink-80` and ends with a period. A link is `--ink-100` with an underline, never blue. A required field is marked by a hairline left rail of `--ink-40`, not a red asterisk. If a future feature seems to need a new color, the answer is almost always to restate the feature in words.

### 2.5 Face switching

Face switching **follows the system** (`prefers-color-scheme`) and is not exposed to the user. There is no toggle in any settings panel, no menu item, no keyboard shortcut. This decision is deliberate and has three consequences worth naming:

- The product does not own a "settings" screen at all. Settings screens belong to applications; WHISPER is not an application.
- The bootstrap script (开发文档 §1.4.3 / §1.5.4) does not need to read `localStorage` before first paint. `@media (prefers-color-scheme: dark)` is resolved by the browser during the first style computation, which eliminates the flash-of-wrong-theme problem without any inline JS.
- A user who wants to switch faces switches it at the OS level, which is exactly the right place for a decision about light.

---

## 3. Typography

### 3.1 Two families, no more

```
--font-prose   "Noto Serif SC", "Source Han Serif SC",
               "Songti SC", ui-serif, serif
--font-mark    "Cormorant Garamond", "EB Garamond",
               "Noto Serif SC", ui-serif, serif
```

**`--font-prose`** is used for every Chinese character on the site: monologues, prompts, options, meta, footer. It is a serif. It must be a serif. Sans-serif Chinese (PingFang, Noto Sans SC, Inter) carries an application's voice; WHISPER needs a book's voice. Noto Serif SC is preferred over the system Songti SC because its punctuation rhythm — particularly its centered old-style full-width period `。` — pairs with the "period is heavier than comma" language rule in 设计文档 §7.1.1.

**`--font-mark`** is used only for the four-letter type codes (`LAMP`, `MOTH`, `RUST`, `DUSK`, ...) and a small number of English technical terms (`localStorage`). Cormorant Garamond is a classical serif with visible stroke contrast — its job is to make the code look like a word on a book's spine, not a label in a UI. Per 设计文档 §2 the user's experience of reading `MOTH` should be "this is a name I have been given," not "this is a product tag."

System sans-serif families are **not fallbacks** for either token. If both the hosted webfont and the fall-through serif fail, the page falls to `ui-serif` and finally to `serif`, and that is as far as the chain goes.

### 3.2 Scale — six sizes, no half-steps

```
--text-xs    12px   meta, footer, rare
--text-sm    14px   secondary prompts, option sub-copy
--text-base  16px   question prompts, option body
--text-lg    18px   monologue body — the main stage
--text-2xl   24px   type name on the result page, small context
--text-3xl   36px   the single largest element on any page, used at most once
```

The scale stops at 36px. There is no 48, no 64, no hero display. WHISPER never shouts.

There is also no `--text-xl` (a 20–22px step between `base` and `2xl`). Its absence is deliberate: the gap between 18 and 24 forces prose and headers to stay in distinct registers. If a future layout feels like it needs a "slightly bigger than body" size, it almost always wants `--text-lg` with a different color instead.

### 3.3 Line height and weight

```
--lh-tight    1.35    type names only (--text-2xl and --text-3xl)
--lh-normal   1.70    prompts, options, UI copy
--lh-prose    1.85    monologue body — this is the breath of the page

--fw-regular  400     body copy, default everywhere
--fw-medium   500     only permitted above --text-2xl; body text is never medium
```

The prose line height of **1.85** is the single most load-bearing numeric decision in this document. It is visibly wider than the 1.5–1.6 that most webfonts recommend for CJK body copy. That extra 0.2–0.3 of vertical air is where the product's silence actually lives. If a reviewer complains that the result page feels "too loose," this is the line they will want to tighten, and it is the line that must not be tightened.

### 3.4 Font loading — self-hosted via npm packages

The prose and mark families are self-hosted through published npm packages. WHISPER treats `@fontsource/noto-serif-sc` and `@fontsource/cormorant-garamond` as the final font source, rather than generating project-local subsets at build time.

The flow is:

1. `app/root.tsx` imports the package CSS for `Noto Serif SC` weights `400` and `500`, plus `Cormorant Garamond` weight `400`.
2. Those package CSS files declare `@font-face` blocks with `unicode-range`, allowing the browser to fetch only the shards actually needed for the current page.
3. `tokens.css.ts` references the package family names directly; no local `globalFontFace` declarations or manual preload tags are required.

This keeps deployment mechanically simple. There is no separate font build step, no generated binary assets in Git, and no extra font-source configuration in Vercel.

`font-display` follows the upstream package default (`swap`).

---

## 4. Space

### 4.1 Eight stops, two intentional gaps

```
--space-1    4px    rare — used only inside the ink-line SVG
--space-2    8px    tight pairings (title + subtitle)
--space-3    16px   default intra-block spacing
--space-4    24px   between paragraphs
--space-6    40px   between questions, between blocks
--space-8    64px   between large regions on the result page
--space-12   96px   the breathing room above and below a monologue
--space-16   128px  top and bottom of the result page
```

`--space-5` (32 px) and `--space-10` (80 px) are deliberately absent. Two fewer stops means two fewer hesitations at review time. If neither 24 nor 40 feels right for a given spacing decision, the answer is almost always that the two elements in question belong to different regions and the correct value is 64, not 32.

### 4.2 The result page has a canonical vertical rhythm

```
--space-16   top breathing room
PORTRAIT     square editorial illustration, centered, max-width 360px
--space-6
TYPE NAME (--text-3xl)
--space-4
SUBHEAD     (--text-sm, --ink-60)
--space-12
MONOLOGUE BODY (--text-lg, --lh-prose, --ink-80)
--space-8
INK LINES (§6.4 of the product brief)
--space-12
BLOCK CARDS (three small prose regions)
--space-16
REINCARNATION NOTE (--text-sm, --ink-60, italic)
--space-16   bottom breathing room
```

The double `--space-12` around the monologue is what turns the result page from a content card into a pause. If a future layout change tries to collapse either of those into `--space-6` "for density," it should be rejected on the grounds that density is not a virtue this product recognizes.

---

## 5. Quiz scroll flow

### 5.0 Overview

The quiz is a single long page. All questions that have been unlocked live in the DOM simultaneously and scroll as one continuous column. There is no pagination, no card flip, no route change between questions.

### 5.1 Viewport follow

When a question is answered and the next question enters, the page automatically scrolls to bring the new question into view. The scroll target is still computed explicitly rather than by geometric centering, but the movement itself is driven by a spring scroller (`motion`'s `animateValue`) rather than the browser's built-in smooth-scroll. The new question's top edge lands at roughly **22% of the viewport height** from the top, clamped to a band equivalent to `--space-12` through a slightly larger offset on tall screens. This places the prompt slightly above the geometric center so that the full question block reads as visually centered once its options are taken into account.

The scroll fires after the new question's entrance spring (`springs.enter`) has started — not after it settles. The two motions overlap: content is rising into position while the viewport is moving toward it. This prevents the visual of content arriving behind the scroll.

The user may scroll freely at any time. If a user scrolls back up to review a previous question, no lock or redirect is applied. The auto-scroll only fires once per new question arrival, and any wheel/touch scroll input aborts the in-flight spring immediately.

The quiz page also carries a **top and bottom paper veil**: two fixed shallow overlays built from stacked backdrop-blur bands with progressively stronger masks, plus a paper-tinted gradient to hide edge artifacts. Their job is not decoration but stagecraft. As question blocks approach the viewport edge, they appear to recede into the paper rather than being hard-clipped by the browser frame.

### 5.2 Answered questions remain fully visible

There is no collapse or truncation of answered questions. A user scrolling back up sees the full question prompt and all options, with the selected option's rail at `--ink-100`. This allows reviewing and changing answers without any extra interaction. The page grows longer with each answered question; that is expected and correct.

### 5.3 Spacing between questions

Questions are separated by `--space-6` (40px) of vertical whitespace only. No hairline, no ornament, no rule. The whitespace is the separator. Each question block consists of the prompt followed by its option list, internally spaced at `--space-4` between prompt and options and `--space-3` between individual options.

### 5.4 Active question visual state

At any point there is exactly one active question: the lowest question in the DOM that has not yet been answered. The active question renders at full opacity with `--ink-80` body text — this is the default rendering, no special treatment required.

Every other question currently in the DOM — both the answered ones above and the unlocked but not-yet-current ones below — renders at `opacity: 0.4`. The reduction to `0.4` is intentional and should not be raised — at `0.5` or above the visual separation between present and non-present weakens to the point of being noise rather than signal. The dimmed questions remain fully readable; the effect is a gentle recession, not a grayout.

The active/non-active opacity change is instantaneous (no transition), consistent with the snap rule in §7.1.

---

## 6. Entry page and prologue question

### 6.1 Page top — minimal title entry

The first screen is not a landing page. It carries no hero image, no illustration, no tagline cluster, no call-to-action button. The top of the page holds two elements only:

```
晚风集          48px, --font-prose, --ink-100, --lh-tight
二十四种独处     --text-sm, --font-prose, --ink-60, --lh-normal
```

`晚风集` uses a one-off size of **48px** — the only place in the product where the type scale is exceeded. This is intentional: at 36px the title reads as a heading; at 48px it reads as the name of a book on its cover. The size is not added to the token scale; it is a hardcoded exception local to this one element.

These two lines are separated by `--space-2` and sit above the prologue question at a distance of `--space-8`. They scroll away with the page and do not persist as a header.

There is no WHISPER logotype, no version number, no language switcher, no navigation of any kind on this screen.

### 6.2 First-paint entrance — choreographed sequence

The entry page has the only choreographed motion sequence in the product. Everything else in WHISPER either snaps or uses `springs.enter`; the entry page is the one place where time is deliberately staged.

```
0ms      Whole page fades in: opacity 0→1, y 8px→0, 420ms ease-out
420ms    「晚风集」and 「二十四种独处」have settled
500ms    Title rule begins extending from center outward (550ms, ease-in-out)
1020ms   Epigraph fades in: opacity 0→1, 280ms ease-out
1050ms   Title rule settled
1220ms   Prologue question enters via springs.enter
```

**Title rule.** A single horizontal hairline, `1px`, `--ink-40`, total width `112px`, centered below「晚风集」and above「二十四种独处」with `--space-2` clearance on each side. It extends via `scaleX: 0 → 1` with `transform-origin: center` — both halves grow outward simultaneously from the midpoint. At 112px total it stops well short of the column edges; it reads as a mark, not a separator.

The rule exists only on the entry page. It does not reappear on the quiz page or result page. Once the user scrolls past the title block it is gone.

The 80ms gap between page settle (420ms) and rule start (500ms) is intentional — the title needs to be perceptibly still before the line begins, but the overall sequence should not idle. The epigraph begins just before the rule fully settles; this slight overlap keeps the opening brisk while preserving the sense that the line is a consequence of the title's weight rather than an unrelated effect.

The sequence fires once on load and never repeats. There is no replay, no re-trigger on route change.

### 6.3 Prologue question — epigraph + prompt

Before the prologue question prompt, there is a single short epigraph: one or two lines, `--text-sm --ink-60 --lh-prose`, italic, separated from the question prompt by `--space-6`.

The epigraph's job is to set the user's internal register before they answer a single question. It does not introduce the test, explain how scoring works, or offer reassurance. It says one true thing — the kind of thing that is only said quietly, to someone who is already paying attention. The exact wording is a copy decision deferred to the writing phase. The tonal range is open: it can be a statement, a question, or an observation. The one constraint is that it must not explain itself.

Examples of the register (not final copy):

> *有些状态你没跟任何人说过。*
> *你最近有没有一种感觉，说不清楚，但一直在。*
> *今晚你一个人的时候，你在想什么。*

The question prompt itself uses `--text-base`, same as all main-line questions. The option list is structured identically to main-line options (left rail, `--space-3` between rows).

The routing decision made by the prologue question (`sunday / latenight / morning / afterdinner`) is never shown to the user. The option labels are situation descriptions in plain prose; the routing label is an implementation detail that lives only in code.

The question prompt itself uses `--text-base`, same as all main-line questions. The option list is structured identically to main-line options (left rail, `--space-3` between rows).

The routing decision made by the prologue question (`sunday / latenight / morning / afterdinner`) is never shown to the user. The option labels are situation descriptions in plain prose; the routing label is an implementation detail that lives only in code.

### 6.3 Transition to first main-line question

When the prologue question is answered, the first main-line question enters using `springs.enter` — the same entrance as every subsequent question. There is no special weight or ceremony for this transition. The test beginning is communicated by the arrival of the first numbered question, not by a visual flourish.

---

## 7. Result page

### 7.1 Element order

The result page renders all elements into the DOM at once on route entry. There is no scroll-triggered loading. The entry sequence is controlled entirely by staggered `springs.enter` (§10.2). Document order is:

```
PORTRAIT + TYPE NAME + CODE
                         enters first as one block
HOOK LINE                 +80ms
MONOLOGUE — paragraph 1   +160ms
MONOLOGUE — paragraph 2   +240ms
MONOLOGUE — paragraph 3   +320ms   (if present)
MONOLOGUE — paragraph 4   +400ms   (if present)
BLOCK CARDS               +480ms   (all three enter together, not staggered individually)
INK LINES                 +560ms
CONDITIONAL BLOCKS        +640ms   (if present — drift note / hidden-face note / reincarnation line)
```

The stagger base is **80ms per step**. If the monologue has only two paragraphs the total span is shorter; the ink lines and conditional blocks simply shift earlier. The total stagger span from first to last element is always under 700ms.

### 7.2 Monologue paragraphs enter individually

The monologue is split at paragraph boundaries before the stagger is applied. Each paragraph is an independent Motion-animated node with its own `springs.enter` entrance. This means the reader experiences the monologue arriving in pieces — the first line settles before the second begins — which reinforces the reading mode WHISPER wants: slow, personal, not scanned.

The split happens at render time from the prose string. Paragraphs are separated by a blank line in the source copy. If the copy editor writes the monologue as a single paragraph it will enter as a single block; the design assumes 2–4 paragraphs for a typical monologue.

### 7.3 Ink lines — no animation

The ink lines (`InkLines` component, §12) enter at their stagger slot with `springs.enter` on the container — `opacity` and `y` — but the strokes themselves do not animate. They do not draw from left to right, do not fade in individually, do not grow. When the container settles, the four lines are already fully drawn. This is stated explicitly in 设计文档 §6.4 and repeated here as a hard rule: **the strokes are static**.

### 7.4 Conditional blocks

Conditional blocks (drift note, hidden-face note, reincarnation line) enter at the same stagger slot regardless of which combination is present. If none are present, the stagger simply ends at the ink lines. If all three are present, they enter as a group at `+640ms` — they are not staggered relative to each other.

The reincarnation line is preceded by a dashed hairline (§9.3) and `--space-12` of air above it. This breathing room is part of its DOM structure, not added by the stagger; it is present from the moment the element is in the DOM, before the spring fires.

---

## 8. Share card

### 8.1 Generation — client-side canvas, no server

The share card is generated entirely in the browser using the Canvas API. There is no server-side rendering, no `@vercel/og`, no CDN-hosted image. This is consistent with WHISPER's privacy principle (设计文档 §6.5.1): the server knows nothing. The card is produced at share time, held in memory as a data URL, and presented to the user via a modal.

The user flow is: tap share → modal opens → canvas renders → user sees the card with a download button and a "copy link" button. The modal is `PageFrame`-styled (same paper color, same padding) and contains only the card image and the two actions. There is no animation on the modal itself — it appears instantaneously, consistent with the snap rule (§10.1).

### 8.2 Card elements and layout

Canvas size: **810 × 1080px** (3:4 portrait, optimized for WeChat Moments, Xiaohongshu, and Instagram). Background: `--paper` (`#F5F2EC` day / `#14120E` night — read from the active face at generation time).

Element layout from top, all horizontally centered:

```
[top margin: 80px]
PORTRAIT           square, ~200×200px, loaded from the same webp as the result page
[gap: 40px]
TYPE CODE          Cormorant Garamond, 72px, --ink-100, letter-spacing 0.1em
TYPE NAME          Noto Serif SC, 36px, --ink-80
[gap: 32px]
HOOK LINE          Noto Serif SC, 28px, --ink-60, italic, max-width 560px, centered
[gap: 48px]
INK LINES          redrawn on canvas, centered, track width 280px, with dimension labels
                   Labels: 18px Noto Serif SC, --ink-40, positioned at track ends
                   Order: 光/影, 近/远, 动/静, 温/冷
[gap: 48px]
QR CODE            160×160px, --ink-100 on --paper, no border
COLOPHON           Noto Serif SC, 22px, --ink-60, "晚风集" centered below QR
[bottom margin: 80px]
```

Font rendering on canvas uses the same loaded webfont faces (already in memory from the page). No additional font requests are made at card generation time.

### 8.3 Ink lines on canvas

The four ink lines are redrawn natively on canvas — not screenshotted from the SVG. The geometry follows §8.4 (same formula, same track width scaled to 280px for the 810-wide canvas). Line weight is scaled proportionally: `--line-weight-hi` maps to `4px` and `--line-weight-lo` to `1.5px` at this canvas size. Lines are centered horizontally within their track. All four tracks are stacked vertically with `24px` between them, same center-aligned arrangement as the result page.

Each ink line now carries dimension labels at both ends of the track: the left label is the positive pole (光 / 近 / 动 / 温) and the right label is the negative pole (影 / 远 / 静 / 冷). Labels are `18px` Noto Serif SC in `--ink-40`. This applies **only to the share card** — the result page ink lines remain unlabelled per §6.4.

### 8.4 QR code

Generated client-side using a QR library (e.g. `qrcode` npm package). The encoded URL is the share link for the current result (`/result?c=<ciphertext>`). QR module color: `--ink-100`. Background: `--paper`. No border, no quiet zone padding beyond what the QR spec requires. Size on canvas: **160×160px**.

### 8.5 What is not on the card

The monologue is not on the card. The three block cards are not on the card. The user's answer pattern is not on the card. The card is a door, not a room — its only job is to make someone want to open the link. The portrait image **is** on the card — it is the visual anchor that makes the card recognizable as a thumbnail.

---

## 9. Ink line geometry

### 9.1 Formula

Each of the four lines occupies a fixed horizontal track. The stroke length within that track is:

```
stroke_length = (score_normalized × 0.6 + 0.2) × track_width
```

`score_normalized` is a value in `[0, 1]` derived from the dimension score (see 开发文档 for the exact mapping). The formula guarantees that a minimum score still shows a visible stub (`0.2 × track_width`) and a maximum score never fills the whole track (`0.8 × track_width`). This keeps every line legible without ever looking like a progress bar at either extreme.

### 9.2 Track width and sizing

On the result page the track width is `--space-16` (128px). On the share card canvas the track width is 320px (scaled proportionally to the larger canvas). No other sizes exist.

### 9.3 Alignment

All four lines are **center-aligned within their track** — each stroke is centered on the track's midpoint. The tracks themselves are stacked vertically with `--space-3` (16px) between them on the result page and 24px on the share card canvas. The four-line group as a whole is horizontally centered within the prose column.

Left-alignment is not used. Center-alignment was chosen because WHISPER's lines are not rankings or comparisons — they are four independent readings, and centering treats them as such. Left-alignment would imply a shared baseline of "zero" which reintroduces the scale logic the design deliberately avoids.

### 9.4 Line weight

Two weights, used to distinguish the dominant pole from the secondary:

```
--line-weight-hi   2px   the stroke itself
--line-weight-lo   1px   the remainder of the track (shown as a faint ghost)
```

The ghost track (full track width at `--line-weight-lo` in `--ink-20`) is always drawn first, then the stroke on top. This gives spatial context without introducing numbers or labels. The ghost is visible but recessive; at `--ink-20` it barely reads as a mark.

---

## 10. Share modal

### 10.1 Trigger and structure

The share modal is opened by a single share action on the result page — a plain text link (`分享`, `--text-sm --ink-60`) placed below the conditional blocks, separated by `--space-8`. There is no icon, no button chrome.

The modal consists of two layers: a backdrop and a content panel. On desktop (≥640px) the panel is centered in the viewport. On mobile (<640px) the panel slides up from the bottom as a bottom sheet with a drag handle and `12px` top border-radius.

**Backdrop:** `--ink-20` at `0.6` opacity, covering the full viewport. Tapping the backdrop closes the modal. Enters with `opacity 0→0.6, 200ms ease-out`; exits with the reverse.

**Content panel (desktop):** centered, `--paper` background, `--page-padding-x` horizontal padding, `--space-8` vertical padding. Enters with `opacity 0→1, 200ms ease-out`; exits with the reverse. Max-width `420px`.

**Content panel (mobile):** anchored to viewport bottom, full width, `--paper` background, same padding. A `36×4px` drag handle (`--ink-20`, `2px` border-radius) at top center. Enters with `translateY(100%)→0, 280ms ease-out`; exits with the reverse.

Contains the card preview image (generated canvas, displayed as `<img>`), a download button, a copy-link button, and a close glyph (`×`) in the top-right corner at `--text-sm --ink-60`. Both the backdrop tap and the `×` close the modal.

The `×` is the only close affordance with a visible label. Its hit target is `44×44pt` via padding. There is no "close" text label alongside it — the `×` is sufficient and adding a label would make it read as a button, which it is not.

**Loading state:** While the canvas is generating, the card preview area shows a pulsing placeholder (portrait-sized block + two text-width blocks, all `--ink-20`, `opacity` pulsing between 0.4 and 0.8 over 1.8s ease-in-out infinite). The action buttons are present but visually muted (`opacity: 0.35`) and non-interactive until generation completes.

### 10.2 Actions

**Download:** saves the canvas as a PNG to the user's device via an `<a download>` trigger. Label: `保存图片`, `--text-sm --ink-80`. No confirmation, no toast, no feedback animation — the browser's native save behavior is the feedback.

**Copy link:** copies the share URL (`/result?c=<ciphertext>`) to the clipboard. Label changes from `复制链接` to `已复制` for 1500ms then reverts. This is the only place in the product where a label changes state — the revert is instantaneous (snap), not animated.

Both actions are plain text, **center-aligned, laid out horizontally** with `--space-6` gap between them. Neither has button chrome.

### 10.3 Modal animation

The modal entrance and exit use minimal, non-decorative transitions — opacity fades for backdrop and desktop panel, a bottom-edge slide for mobile. Durations are 200–280ms with `ease-out`. These are functional transitions that orient the user, not decorative motion. The animations are suppressed entirely under `prefers-reduced-motion: reduce`.

---

## 11. Error states

### 11.1 One rule

When something fails, the space where content would have appeared shows one honest sentence in `--text-sm --ink-60`, ending with a period. The sentence replaces the content in-place — no modal, no toast, no navigation away from the current page.

Examples:

```
字体加载失败，请刷新页面。          (font load timeout)
无法生成分享图片。                   (canvas generation failure)
上次的结果读取失败，已跳过连线。      (localStorage read error)
```

The sentence is written in the same voice as the product — flat, without apology, without exclamation. It does not say "出错了！" or "网络异常，请检查连接后重试"。

### 11.2 Silent degradation where possible

If a non-critical element fails to load or render, it is omitted without notice. Specific cases:

- **Font load timeout (>3s):** the page renders in the serif fallback chain. No notice is shown. The layout is designed to be tolerant of fallback metrics (§15.4).
- **localStorage unavailable:** the reincarnation note is silently omitted. The result page renders without it. No notice.
- **QR code generation failure:** the QR slot in the share card is left blank (white square). The download and copy-link actions still work. No notice.

The threshold for showing a sentence is: *would the user notice something is missing without being told?* If yes, say one sentence. If no, say nothing.

---

## 12. Components — only the ones that exist

**`PageFrame`** — single-column container, supplies `--page-padding-x`, constrains content to `--measure-prose`, applies first-paint opacity fade.

**`ProseBlock`** — a paragraph of body prose. Accepts plain text only; no nested components, no inline styles. Applies `--text-lg --lh-prose --ink-80 --font-prose`.

**`Question`** — renders a prompt (`--text-base --ink-80`) and a list of `Option`s, separated by `--space-4`. Accepts an `isActive` boolean that keeps the current question at full opacity while every other unlocked question recedes to `opacity: 0.4` (§5.4).

**`Option`** — a row with left rail, per §11.1. Its entire API is `{ label, selected, onSelect, disabled? }`. There is no icon slot, no helper-text slot, no badge slot.

**`InkLines`** — the four-line visualization from 设计文档 §6.4. Pure static SVG; no hover, no click, no tooltip. Dimensions follow `--line-weight-hi`, `--line-weight-lo` from the tokens layer. Stroke is `currentColor`.

**`TypeMark`** — the four-letter type code. Uses `--font-mark --text-3xl --ink-100 --lh-tight`.

**`ReincarnationNote`** — the single line of copy connecting the previous result to the current one. `--text-sm --ink-60`, italic, preceded by a dashed hairline and `--space-12` of air.

**`ShareModal`** — the share card modal (§10). API: `{ ciphertext, typeName, typeCode, hookLine, dimensionScores, portraitUrl, isOpen, onClose }`. Internally manages canvas generation, download, and copy-link state. The modal backdrop and content panel are both part of this component; nothing outside it knows about the modal's open/closed state except the result page that owns `isOpen`.

**`QRCode`** — client-side QR code generator, used exclusively inside `ShareModal`. API: `{ url, size, foreground, background }`. Renders to an offscreen canvas and exposes the image data to the parent. No visible output of its own — it is a data primitive, not a UI primitive.

The following components **do not exist** and proposals to add them should be treated as proposals to change the product, not the design system:

```
Button · Card · Dialog · Toast · Snackbar · Tooltip
Alert · Banner · Badge · Chip · Tag · Pill · Avatar
Tabs · Accordion · Stepper · ProgressBar · Skeleton
Sidebar · Drawer · Popover · Dropdown · Select · Autocomplete
```

---

## 13. Layout

### 5.1 One column, narrow measure

```
--measure-prose    36em      ≈ 576px, maximum width for monologue and prompts
--measure-tight    28em      ≈ 448px, maximum width for option lists
--page-padding-x   clamp(20px, 6vw, 56px)
--page-max         680px     outermost page width
```

WHISPER is a single-column product. There is no sidebar, no sticky header, no two-column result page, no side navigation, no footer nav cluster. Content flows top to bottom on one axis. The browser viewport acts as the desk and the column is a sheet of paper on that desk.

**The prose measure is 36em (~24 Chinese characters per line), not the 60–75ch usually recommended for English body copy.** `ch` is calibrated to English prose; at 60ch, Chinese prose reads like a newspaper column — the eye scans instead of reading. 36em lands each line at the length of a spoken breath, which is the reading mode WHISPER needs.

### 5.2 No chrome

The page has no top navigation bar. The page has no persistent "home" button in a corner. The page has no progress bar. The quiz page may show a plain-text line `第 7 题 / 共 20 题` at the top in `--text-xs --ink-60`, left-aligned, with no border, no fill, no separator — this is the only progress affordance permitted, and only because its absence produces worse anxiety than its presence. Everything else (the dev tools menu, the theme toggle, the help button) does not exist.

---

## 14. Edges and elevation

### 6.1 Radius — 0 or 2

```
--radius-none    0
--radius-nib     2px
```

Two values. `0` is the default. `2px` exists because it is the physical-world radius of a pen nib lifting off paper, and it can be used on option rails and input wells where a sharp corner would read as a cut. Nothing in the product uses a radius larger than 2 px. Any component that "wants" `rounded-lg` has been misread — it does not want rounding, it wants `--space-4` of surrounding whitespace.

### 6.2 Shadow — does not exist

There is no `--shadow-sm`, no `--shadow-md`, no `--shadow-lg`. Elevation is communicated by **paper vs. paper-raised color difference alone**. A "raised" card is simply a `--paper-raised` rectangle on a `--paper` background, separated by its own breathing room. A drop shadow is a three-dimensional metaphor that does not belong in an ink-on-paper world.

### 6.3 Border — hairlines only

```
--hairline          1px solid currentColor    (paired with --ink-20 at use site)
--hairline-dashed   1px dashed currentColor
```

Borders are used sparingly, almost exclusively as 1 px rails on the left edge of interactive rows (options, form fields) or as horizontal dividers between result-page regions. A 2 px or 3 px border anywhere in the product is a bug. Dashed hairlines are reserved for the ink-line visualization in 设计文档 §6.4 and for one specific case on the result page: the separator before the reincarnation note, which is dashed because the transition it marks is "you, last time → you, this time," and a dashed line physically suggests the gap between two visits.

---

## 15. Motion

### 7.1 The two-tier rule

WHISPER draws a hard line between two kinds of motion:

**Tier 1 — content entrance.** When a new piece of content arrives in the DOM for the first time — a question, a result paragraph, a block card — it may animate using `transform` and `opacity` together, driven by a physics spring via Motion (`motion/react`). This is the only context where `transform` is permitted.

**Tier 2 — interaction state changes.** Everything else snaps. Selecting an option, focusing a row, switching the rail from `--ink-20` to `--ink-100` — all of these are instantaneous. The ink-on-paper metaphor requires that state changes not be cushioned: when you mark a line, the mark is there immediately.

The consequence: `transition` and `animation` in CSS are never used for `transform`. Spring-driven entrance is handled entirely by Motion. CSS handles only `opacity` for the first-paint fade (§7.2).

The global CSS rule that enforces interaction snapping remains:

```
* { transition-property: opacity; transition-duration: 400ms; transition-timing-function: ease-out }
```

Any `transform` that Motion writes to a DOM node during entrance bypasses this rule; any `transform` that CSS would write via `transition` is correctly blocked by it.

### 7.2 Spring vocabulary

Two named springs. Both are soft relative to typical UI springs — WHISPER content should feel like something settling, not something bouncing.

```
--spring-enter    stiffness: 100, damping: 18, mass: 1
                  use: questions entering the scroll flow, result-page sections
--spring-surface  stiffness: 260, damping: 22, mass: 1
                  use: the "说不出" sink-and-return gesture only
```

**`--spring-enter`** is the quieter of the two. It is slightly underdamped — content overshoots by roughly one pixel before settling. The overshoot is deliberate: it gives weight to the arrival without drawing attention to itself. The y-offset at entrance is `16px` (moving upward into position). Opacity travels from `0` to `1` over the same duration the spring takes to settle (~320 ms at these parameters).

**`--spring-surface`** is used only for the "说不出 / I cannot say" tap response, where the entire question block sinks 6 px and returns. It is faster and crisper because it represents a physical press, not an arrival.

These parameter values are provisional. The names are not. Code must reference them by name (`springs.enter`, `springs.surface`) so that tuning happens in one place.

### 7.3 Entrance rules

**Questions** in the scroll-reading flow do not pre-render and wait. Each question enters when the previous question's answer is committed — it arrives from `y: 16` to `y: 0` with `springs.enter`. Questions that have already been answered and are scrolled back into view do not re-animate; they are static.

**Result page** sections — type name, monologue paragraphs, ink lines, block cards, reincarnation note — enter with staggered `springs.enter`. The stagger delay between items is `80ms`. The type name enters first; subsequent items follow in document order. The total stagger span across all items should not exceed ~600 ms.

**"说不出" tap response** — on selecting the "cannot say" option, the question block animates `y: 0 → 6px → 0` using `springs.surface`. The option rail still snaps to `--ink-100` on the same frame; the spring affects only the question block's vertical position, not its visual state. The intended reading is: *this question did not land*.

**No other component has an entrance animation.** The page frame, the progress line, the hairlines, the ink-line SVG — all of these appear without motion.

### 7.4 The first-paint fade

The root element starts at `opacity: 0` and transitions to `1` via the CSS rule in §7.1 once the prose webfont has loaded and the initial content is in the DOM. This is a CSS `opacity` transition, not a Motion spring. Duration: 400 ms, `ease-out`. The intended reading is "ink soaking into the page," not "a product loading."

There is no page-transition animation between `/`, `/quiz`, and `/result`. Route changes are instantaneous.

### 7.5 Reduced motion

```
@media (prefers-reduced-motion: reduce) {
  * { transition: none !important }
}
```

When `prefers-reduced-motion: reduce` is active, Motion's `useReducedMotion()` hook must be read at the top of every component that uses `springs.enter` or `springs.surface`. If it returns `true`, the animation is skipped — the element is rendered at its final position with `opacity: 1` immediately. No fallback "gentler" animation is substituted; the element simply appears. This is consistent with the product's voice and requires no additional design work.

---

## 16. Interaction and accessibility

WHISPER is allowed to forbid color, forbid motion, and forbid chrome. It is **not** allowed to forbid accessibility. Quiet is a virtue; arrogant is not, and those two things are not far apart.

### 8.1 Options are rows, not buttons

An option on the quiz page visually reads as a line of text with a thin ink rail down its left edge. In the unselected state the rail is `--ink-20`. In the selected state the rail is `--ink-100`. This is the entire visual vocabulary of selection: the rail goes from pale ink to full ink.

There is no button chrome. There is no background fill on hover. There is no scaled-up outline on selection. There is no check mark, no radio dot, no highlight color behind the text. The rail is sufficient because the rail is honest — it says *this row is the one you chose*, in the only language the system speaks.

Under the hood the option is still a real button element (`<button type="button">`), with `aria-pressed` reflecting selection state. The **hit target is ≥ 44×44pt** — this is achieved by giving the row `--space-3` vertical and `--space-4` horizontal padding, which also stretches the clickable region to the full prose measure. A user tapping near the row's edge still hits the row.

### 8.2 Focus state is deliberate, not decorative

Keyboard focus cannot be hidden. WHISPER's solution is to reuse the selection rail:

- `:focus-visible` turns the left rail to `--ink-100`, exactly matching the visual of the selected state.
- A secondary `outline: 2px solid var(--ink-60); outline-offset: 4px` is added, also only under `:focus-visible`.

Keyboard users see both the rail change and the outline and can distinguish focus (outline present) from selection (outline absent). Mouse users see neither on hover and only the rail change on click, because `:focus-visible` does not fire for mouse interaction. The outline color is `--ink-60`, not browser blue, so it stays inside the palette.

### 8.3 Contrast budget

Every foreground/background pair must clear WCAG AA contrast for body copy (4.5:1).

```
--ink-80 on --paper    ≈ 10.7 : 1     AAA           body copy
--ink-60 on --paper    ≈  5.1 : 1     AA body       secondary copy
--ink-40 on --paper    ≈  2.6 : 1     fails AA      decorative only
--ink-20 on --paper    ≈  1.4 : 1     fails AA      hairlines only
```

**`--ink-40` and `--ink-20` may never carry information.** The quiz progress line (`第 7 题 / 共 20 题`) must be `--ink-60`, never `--ink-40`, even though `--ink-40` would visually "feel lighter" and match the intended tone — this is a case where accessibility overrides aesthetics, and the aesthetic cost is one shade of gray.

The night face must be verified to the same budget with each token pair before any release that touches colors.

### 8.4 `prefers-contrast: more`

For users who have asked their OS for higher contrast, WHISPER promotes each token one stop toward pure ink:

```
@media (prefers-contrast: more) {
  :root {
    --ink-60: var(--ink-80);
    --ink-40: var(--ink-60-base);   /* the original ink-60 value */
  }
}
```

The low-contrast aesthetic is intentional for the default case but should not be imposed on users who need more.

### 8.5 `prefers-reduced-data`

No special reduced-data branch is required for fonts. The upstream package CSS already shards files by `unicode-range`, so browsers naturally request fewer font assets when less text is needed. WHISPER therefore keeps one font-loading path for all users instead of introducing a second, reduced-data-specific font policy.

---

## 17. Enforcement

Design rules that are not enforced are design suggestions. WHISPER's token system is small enough that a handful of Stylelint rules can physically prevent every violation listed in this document.

### 17.1 Stylelint rules

```
declaration-strict-value: [
  color, background-color, border-color, outline-color, fill, stroke,
  box-shadow, border-radius, font-family, transition-property
]
```

Every one of those properties must reference a token via `vars.*` — literal hex values, literal `rgb(...)` calls, literal font names, and literal radius values all fail the build. The allowlist is `vars` only.

### 17.2 TypeScript-level enforcement

Because WHISPER uses vanilla-extract (开发文档 §1.5), the token layer is TypeScript. `vars.color.ink` is a real symbol with a real type. Renaming a token at the contract is a type error everywhere it is used, and adding a token that is not in the contract is also a type error. This is stronger than any Stylelint rule and is the main reason 开发文档 §1.1 picked vanilla-extract over Tailwind.

### 17.3 Review checklist

When reviewing a PR that touches visual code, apply these five questions. If any answer is "yes," the PR is not ready.

1. Does this change introduce a new color literal, anywhere?
2. Does this change introduce a new `transition` on any property other than `opacity`?
3. Does this change introduce a `box-shadow`, a `border-radius > 2px`, or a `background-image` gradient?
4. Does this change use a font family other than the two declared in §3.1?
5. Does this change add a component from the forbidden list in §12?

A sixth question, softer but worth asking: *does the result of this change look more like a product than it did before?* If yes, it is probably wrong regardless of whether it violates a specific rule.

---

## 18. Mobile breakpoint

At widths below `--measure-tight` (`28em` / ~448px), `--page-padding-x` compresses to `20px` via `clamp`. At widths below **360px**, `--text-lg` drops from `18px` to `17px` to maintain the ~24-character-per-line reading rhythm. This is the only responsive type adjustment in the system.

```css
@media (max-width: 360px) {
  :root { --text-lg: 17px; }
}
```

No other token changes at this breakpoint. The prose measure, line height, and spacing scale remain fixed. At 360px and below the layout is already at minimum padding; the one-pixel font reduction is the only concession made to very narrow viewports.

---

## 19. Illustration

Each type has one editorial illustration — one per 32 types (16 face + 16 hidden) — rendered at the top of the result page. Source assets are square (`1:1`) and are treated as fixed content, not responsive art direction.

The constraints are narrow on purpose: **illustrations must remain compatible with the ink-on-paper vocabulary**. Monochrome. No tonal gradients beyond two grays. No rendered 3D lighting. The result page presents them as quiet plates, centered above the type mark, with no caption, overlay, or chrome beyond a 1px ink hairline. Missing art falls back to an empty raised-paper block rather than collapsing the layout.
