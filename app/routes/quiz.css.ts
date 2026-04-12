import { style } from "@vanilla-extract/css";

import { vars } from "~/styles/tokens.css";

export const progress = style({
  color: vars.color.ink60,
  fontSize: vars.text.xs,
  lineHeight: vars.lineHeight.normal,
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
