import { globalStyle, style } from "@vanilla-extract/css";

import { vars } from "~/styles/tokens.css";

export const page = style({
  minHeight: "100vh",
  background: vars.color.paper,
  position: "relative",
});

globalStyle(`${page}::before`, {
  content: '""',
  position: "absolute",
  inset: 0,
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23n)' opacity='0.035'/%3E%3C/svg%3E")`,
  pointerEvents: "none",
  zIndex: 0,
});

export const inner = style({
  position: "relative",
  zIndex: 1,
  maxWidth: vars.measure.pageWide,
  margin: "0 auto",
  paddingTop: vars.space.s16,
  paddingBottom: vars.space.s16,
  paddingLeft: vars.measure.pagePaddingX,
  paddingRight: vars.measure.pagePaddingX,
});

export const prose = style({
  maxWidth: vars.measure.prose,
});

export const tight = style({
  maxWidth: vars.measure.tight,
});

export const wide = style({
  maxWidth: vars.measure.pageMax,
});

export const extraWide = style({
  maxWidth: vars.measure.pageWide,
});
