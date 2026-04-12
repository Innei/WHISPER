import { style } from "@vanilla-extract/css";

import { vars } from "~/styles/tokens.css";

export const page = style({
  minHeight: "100vh",
  background: vars.color.paper,
});

export const inner = style({
  maxWidth: vars.measure.pageMax,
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
