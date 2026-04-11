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
--font-prose   "Noto Serif SC Subset", "Source Han Serif SC",
               "Songti SC", ui-serif, serif
--font-mark    "Cormorant Garamond", "EB Garamond",
               "Noto Serif SC Subset", ui-serif, serif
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

### 3.4 Font loading — self-hosted, subsetted, `font-display: block`

The prose family is self-hosted. The full Noto Serif SC face is ~10 MB; WHISPER does not need it. The flow is:

1. A build-time script (`scripts/build-font-subset.ts`) reads every string file that ships to the client — `app/data/questions.ts`, the monologues file, the blocks file, the reincarnation dictionary, and `app/ui/strings.ts` — and emits a deduplicated character set to `build/chars.txt`. Expected size: ~1800–2400 unique CJK characters.
2. `pyftsubset` produces `app/assets/fonts/noto-serif-sc-subset.woff2` from that character set plus a reserved Unicode range covering ASCII, CJK punctuation, and full-width ASCII (to absorb any character that slips in from future copy). Expected file size: ~280–360 KB across Regular and Medium weights.
3. The subset is declared once in `tokens.css.ts` via `globalFontFace`, with `font-display: block`.
4. A `<link rel="preload" as="font" crossorigin>` tag is injected by the root document so the subset starts loading in parallel with the HTML.

Why `block` rather than the usual `swap`. `swap` renders immediately in the system fallback and then flips to the webfont once it arrives. For most products this is fine. For WHISPER it is destructive: the first impression is supposed to be "this is a page of a book, quietly opening," and watching PingFang visibly flip into Noto Serif SC ~200ms after first paint is the exact opposite of that. `block` produces up to ~100 ms of invisible text before the webfont loads; the first-screen layout is designed around whitespace anyway, so the user does not perceive a delay — they perceive the page settling.

The fallback chain still needs to match metrics in case `block` times out after ~3 seconds on a slow connection. This is what `size-adjust`, `ascent-override`, and `descent-override` are for on the `@font-face` declaration, tuned so that Songti SC and Noto Serif SC share baseline and x-height within a pixel.

The mark family (Cormorant Garamond) follows the same subsetting flow but needs only ~26 Latin letters plus a handful of punctuation, producing a woff2 under 20 KB.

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

## 5. Layout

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

## 6. Edges and elevation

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

## 7. Motion

### 7.1 One permitted transition

WHISPER permits exactly one property to animate: `opacity`. Nothing else. Not `transform`, not `background-color`, not `color`, not `width`, not `height`, not `filter`, not `box-shadow`, not `border-color`.

```
--motion-fade-duration   400ms
--motion-fade-easing     ease-out
```

This is enforced by a single global rule in `tokens.css.ts`:

```
* { transition-property: opacity; transition-duration: 400ms; transition-timing-function: ease-out }
```

The unusual global selector is load-bearing. Even if a component author writes `transition: background 200ms`, the global selector will override `transition-property` back to `opacity` and the background change will not animate. This is exactly the intent: state changes on WHISPER **snap**. The ink is already dry.

### 7.2 The one fade

The only place the 400 ms fade is actually observed is on first paint, and only there. The root element starts at `opacity: 0` and transitions to `1` once the prose webfont has loaded and the initial content is in the DOM. The effect is not "a product loading in" — the intended reading is "ink soaking into the page." The user should not consciously notice it; they should only feel that the first screen did not stutter.

There is no page-transition animation between `/`, `/quiz`, and `/result`. Route changes are instantaneous. A hover state on a selectable row produces no visual change *at all* — interaction is communicated at click time, not at hover time, via the option rail's ink stop (§8.1).

### 7.3 Reduced motion

```
@media (prefers-reduced-motion: reduce) { * { transition: none !important } }
```

Applied globally. The first-paint fade disappears along with everything else. The page simply appears, which is, if anything, more in keeping with the product's voice than the fade itself.

---

## 8. Interaction and accessibility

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

Self-hosted font subsets are already small, but if the browser asks for reduced data WHISPER drops the mark family entirely and falls back to the prose family for the type code. The prose family is already loading, so no additional bytes are requested. This saves ~20 KB and is unlikely to be noticed.

---

## 9. Components — only the ones that exist

WHISPER's component vocabulary is intentionally small. Adding a component to this list requires a justification written into this document; removing a component does not.

**`PageFrame`** — single-column container, supplies `--page-padding-x`, constrains content to `--measure-prose`, applies first-paint opacity fade.

**`ProseBlock`** — a paragraph of body prose. Accepts plain text only; no nested components, no inline styles. Applies `--text-lg --lh-prose --ink-80 --font-prose`.

**`Question`** — renders a prompt (`--text-base --ink-80`) and a list of `Option`s, separated by `--space-4`.

**`Option`** — a row with left rail, per §8.1. Its entire API is `{ label, selected, onSelect, disabled? }`. There is no icon slot, no helper-text slot, no badge slot.

**`InkLines`** — the four-line visualization from 设计文档 §6.4. Pure static SVG; no hover, no click, no tooltip. Dimensions follow `--line-height`, `--line-weight-hi`, `--line-weight-lo` from the tokens layer. Stroke is `currentColor` so the component inherits `--ink-80` (or `--ink-100` where contrast allows) from its parent and the night face flips correctly.

**`TypeMark`** — the four-letter type code. Uses `--font-mark --text-3xl --ink-100 --lh-tight`.

**`ReincarnationNote`** — the single line of copy that connects the previous result to the current one. `--text-sm --ink-60`, italic, preceded by a dashed hairline and `--space-12` of air.

The following components **do not exist** and proposals to add them should be treated as proposals to change the product, not the design system:

```
Button · Card · Modal · Dialog · Toast · Snackbar · Tooltip
Alert · Banner · Badge · Chip · Tag · Pill · Avatar
Tabs · Accordion · Stepper · ProgressBar · Skeleton
Sidebar · Drawer · Popover · Dropdown · Select · Autocomplete
```

Each of these would be useful in a different product. None of them is useful in this one. Most of them exist because they make information denser or make interaction more discoverable, and WHISPER is fighting on the opposite side of both of those fights.

---

## 10. Enforcement

Design rules that are not enforced are design suggestions. WHISPER's token system is small enough that a handful of Stylelint rules can physically prevent every violation listed in this document.

### 10.1 Stylelint rules

```
declaration-strict-value: [
  color, background-color, border-color, outline-color, fill, stroke,
  box-shadow, border-radius, font-family, transition-property
]
```

Every one of those properties must reference a token via `vars.*` — literal hex values, literal `rgb(...)` calls, literal font names, and literal radius values all fail the build. The allowlist is `vars` only.

### 10.2 TypeScript-level enforcement

Because WHISPER uses vanilla-extract (开发文档 §1.5), the token layer is TypeScript. `vars.color.ink` is a real symbol with a real type. Renaming a token at the contract is a type error everywhere it is used, and adding a token that is not in the contract is also a type error. This is stronger than any Stylelint rule and is the main reason 开发文档 §1.1 picked vanilla-extract over Tailwind.

### 10.3 Review checklist

When reviewing a PR that touches visual code, apply these five questions. If any answer is "yes," the PR is not ready.

1. Does this change introduce a new color literal, anywhere?
2. Does this change introduce a new `transition` on any property other than `opacity`?
3. Does this change introduce a `box-shadow`, a `border-radius > 2px`, or a `background-image` gradient?
4. Does this change use a font family other than the two declared in §3.1?
5. Does this change add a component from the forbidden list in §9?

A sixth question, softer but worth asking: *does the result of this change look more like a product than it did before?* If yes, it is probably wrong regardless of whether it violates a specific rule.

---

## 11. Open questions

These are decisions deferred until they become blocking. Listing them here so the next contributor does not have to rediscover them.

**Ink-line geometry.** The exact length mapping from a dimension score to a line length has not been specified. 设计文档 §6.4 forbids numbers, scales, and legends, but does not fix the minimum and maximum stroke lengths. Provisional guidance: each of the four lines occupies a fixed horizontal track of width `--space-16` (128 px), and the actual stroke length within that track is `(score_normalized × 0.6 + 0.2) × track_width`, so that even a zero score still shows a visible stub and a maximum score never fills the whole track. This should be settled before the first result page ships.

**Mobile breakpoint.** At widths below `--measure-tight`, `--page-padding-x` compresses to `20px` via `clamp`, but the prose measure is not further adjusted. There may be a case for dropping `--text-lg` from 18px to 17px on very narrow screens (< 360 px) to keep the 24-character-per-line reading rhythm. Needs device testing.

**Share image.** When a user shares a result, the target platforms (WeChat, Weibo, Xiaohongshu) expect an image preview. An image preview of WHISPER risks translating the system back into a "card." Whether to generate one at all — and if so, whether it should be a static server-side rendering of the result page or a dedicated share-card artwork — is unresolved. The fallback is a plain-text share with a link, which is acceptable.

**Illustration.** WHISPER may eventually want a single editorial illustration per type. If so, the illustration must obey the same ink/paper vocabulary — monochrome, no tonal gradients beyond two grays, no rendered 3D lighting. A plate from a woodblock print is closer to the target than any current web-illustration style. This is deferred until the core product is shipped.
