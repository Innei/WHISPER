import { style } from "@vanilla-extract/css";

import { vars } from "~/styles/tokens.css";

export const question = style({
  scrollMarginTop: vars.space.s12,
  transitionProperty: "none",
});

export const answered = style({
  opacity: 0.4,
});

export const prompt = style({
  color: vars.color.ink80,
  fontSize: vars.text.base,
  lineHeight: vars.lineHeight.prose,
});

export const options = style({
  marginTop: vars.space.s4,
  display: "grid",
  gap: vars.space.s3,
});
