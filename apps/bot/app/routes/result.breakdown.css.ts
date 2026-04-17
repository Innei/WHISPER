import { style } from "@vanilla-extract/css";

import { vars } from "~/styles/tokens.css";

export const header = style({
  marginTop: vars.space.s4,
  textAlign: "center",
  display: "grid",
  gap: vars.space.s2,
});

export const title = style({
  color: vars.color.ink100,
  fontSize: vars.text.xxl,
  lineHeight: vars.lineHeight.tight,
});

export const subtitle = style({
  color: vars.color.ink40,
  fontSize: vars.text.sm,
  lineHeight: vars.lineHeight.normal,
});

export const list = style({
  marginTop: vars.space.s8,
  display: "grid",
  gap: vars.space.s6,
  listStyle: "none",
  padding: 0,
});

export const card = style({
  background: vars.color.paperRaised,
  padding: vars.space.s4,
});

export const stepLabel = style({
  color: vars.color.ink40,
  fontFamily: vars.font.mark,
  fontSize: vars.text.xs,
  letterSpacing: "0.1em",
});

export const prompt = style({
  marginTop: vars.space.s2,
  color: vars.color.ink80,
  fontSize: vars.text.base,
  lineHeight: vars.lineHeight.prose,
});

export const chosen = style({
  marginTop: vars.space.s3,
  color: vars.color.ink100,
  fontSize: vars.text.sm,
  lineHeight: vars.lineHeight.normal,
});

export const scoreTag = style({
  display: "inline-block",
  marginRight: "6px",
  fontFamily: vars.font.mark,
  fontSize: vars.text.xs,
  letterSpacing: "0.06em",
  color: vars.color.ink60,
});

export const rationale = style({
  marginTop: vars.space.s2,
  color: vars.color.ink60,
  fontSize: vars.text.sm,
  lineHeight: vars.lineHeight.normal,
  fontStyle: "italic",
});

export const backWrap = style({
  marginTop: vars.space.s8,
  textAlign: "center",
});

export const backLink = style({
  color: vars.color.ink60,
  fontSize: vars.text.sm,
  lineHeight: vars.lineHeight.normal,
  textDecoration: "underline",
  textUnderlineOffset: "0.2em",
});
