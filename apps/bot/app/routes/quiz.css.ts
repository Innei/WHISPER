import { style } from "@vanilla-extract/css";

import { vars } from "~/styles/tokens.css";

const viewportBlurHeight = "clamp(72px, 12vh, 128px)";
const progressiveBlurLayerBase = style({
  position: "absolute",
  inset: 0,
});

function createProgressiveBlurLayer(blur: number, mask: string) {
  return style([
    progressiveBlurLayerBase,
    {
      maskImage: mask,
      WebkitMaskImage: mask,
      "@supports": {
        "(backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))": {
          backdropFilter: `blur(${blur}px)`,
          WebkitBackdropFilter: `blur(${blur}px)`,
        },
      },
    },
  ]);
}

export const progressiveBlurLayer1 = createProgressiveBlurLayer(
  1,
  "linear-gradient(to bottom, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 1) 10%, rgba(0, 0, 0, 1) 28%, rgba(0, 0, 0, 0) 40%)",
);
export const progressiveBlurLayer2 = createProgressiveBlurLayer(
  2,
  "linear-gradient(to bottom, rgba(0, 0, 0, 0) 8%, rgba(0, 0, 0, 1) 18%, rgba(0, 0, 0, 1) 38%, rgba(0, 0, 0, 0) 50%)",
);
export const progressiveBlurLayer3 = createProgressiveBlurLayer(
  4,
  "linear-gradient(to bottom, rgba(0, 0, 0, 0) 14%, rgba(0, 0, 0, 1) 28%, rgba(0, 0, 0, 1) 50%, rgba(0, 0, 0, 0) 62%)",
);
export const progressiveBlurLayer4 = createProgressiveBlurLayer(
  8,
  "linear-gradient(to bottom, rgba(0, 0, 0, 0) 22%, rgba(0, 0, 0, 1) 38%, rgba(0, 0, 0, 1) 62%, rgba(0, 0, 0, 0) 74%)",
);
export const progressiveBlurLayer5 = createProgressiveBlurLayer(
  16,
  "linear-gradient(to bottom, rgba(0, 0, 0, 0) 34%, rgba(0, 0, 0, 1) 52%, rgba(0, 0, 0, 1) 76%, rgba(0, 0, 0, 0) 88%)",
);
export const progressiveBlurLayer6 = createProgressiveBlurLayer(
  24,
  "linear-gradient(to bottom, rgba(0, 0, 0, 0) 52%, rgba(0, 0, 0, 1) 72%, rgba(0, 0, 0, 1) 100%)",
);
export const progressiveBlurLayer7 = createProgressiveBlurLayer(
  32,
  "linear-gradient(to bottom, rgba(0, 0, 0, 0) 66%, rgba(0, 0, 0, 1) 100%)",
);

export const viewportEffects = style({
  pointerEvents: "none",
});

export const progressiveBlur = style({
  position: "fixed",
  insetInline: 0,
  height: viewportBlurHeight,
  overflow: "hidden",
  pointerEvents: "none",
  zIndex: 6,
});

export const progressiveBlurTop = style({
  top: 0,
  transform: "scaleY(-1)",
  transformOrigin: "center",
});

export const progressiveBlurBottom = style({
  bottom: 0,
});

export const progressiveBlurGradient = style({
  position: "absolute",
  inset: 0,
  background: `linear-gradient(
    to bottom,
    transparent 0%,
    color-mix(in srgb, ${vars.color.paper} 72%, transparent) 56%,
    color-mix(in srgb, ${vars.color.paper} 90%, transparent) 82%,
    ${vars.color.paper} 100%
  )`,
});

export const progress = style({
  color: vars.color.ink60,
  fontSize: vars.text.xs,
  lineHeight: vars.lineHeight.normal,
});

export const floatingProgress = style({
  position: "fixed",
  right: `calc(${vars.measure.pagePaddingX} + env(safe-area-inset-right, 0px))`,
  bottom: `calc(${vars.space.s4} + env(safe-area-inset-bottom, 0px))`,
  zIndex: 10,
  pointerEvents: "none",
});

export const floatingProgressRing = style({
  position: "relative",
  inlineSize: "72px",
  blockSize: "72px",
  borderRadius: "999px",
  display: "grid",
  placeItems: "center",
  "@media": {
    "(max-width: 480px)": {
      inlineSize: "64px",
      blockSize: "64px",
    },
  },
});

export const floatingProgressSvg = style({
  position: "absolute",
  inset: 0,
  overflow: "visible",
  transform: "rotate(-90deg)",
});

export const floatingProgressTrack = style({
  fill: "none",
  stroke: vars.color.ink20,
  strokeWidth: 4,
});

export const floatingProgressArc = style({
  fill: "none",
  stroke: vars.color.ink100,
  strokeWidth: 4,
  strokeLinecap: "round",
});

export const floatingProgressInner = style({
  inlineSize: "56px",
  blockSize: "56px",
  borderRadius: "999px",
  background: vars.color.paperRaised,
  display: "grid",
  alignContent: "center",
  justifyItems: "center",
  boxShadow: `0 0 0 1px ${vars.color.ink20}`,
  "@media": {
    "(max-width: 480px)": {
      inlineSize: "50px",
      blockSize: "50px",
    },
  },
});

export const floatingProgressCurrent = style({
  color: vars.color.ink100,
  fontSize: vars.text.base,
  lineHeight: "1",
});

export const floatingProgressTotal = style({
  marginTop: vars.space.s1,
  color: vars.color.ink60,
  fontSize: vars.text.xs,
  lineHeight: "1",
});

export const flow = style({
  marginTop: vars.space.s6,
  display: "grid",
  gap: vars.space.s6,
});

export const prompt = style({
  marginTop: vars.space.s3,
  color: vars.color.ink80,
  fontSize: vars.text.base,
  lineHeight: vars.lineHeight.prose,
});

export const hint = style({
  marginTop: vars.space.s8,
  color: vars.color.ink60,
  fontSize: vars.text.sm,
  lineHeight: vars.lineHeight.normal,
});
