import { style } from "@vanilla-extract/css";

import { vars } from "~/styles/tokens.css";

export const top = style({
  display: "grid",
  gap: vars.space.s2,
});

export const mark = style({
  color: vars.color.ink100,
  fontFamily: vars.font.mark,
  fontSize: vars.text.xxxl,
  lineHeight: vars.lineHeight.tight,
});

export const name = style({
  color: vars.color.ink100,
  fontSize: vars.text.xxl,
  lineHeight: vars.lineHeight.tight,
});

export const excerpt = style({
  marginTop: vars.space.s4,
  color: vars.color.ink60,
  fontSize: vars.text.sm,
  lineHeight: vars.lineHeight.normal,
  fontStyle: "italic",
});

export const monologue = style({
  marginTop: vars.space.s12,
  display: "grid",
  gap: vars.space.s4,
  color: vars.color.ink80,
  fontSize: vars.text.lg,
  lineHeight: vars.lineHeight.prose,
});

export const linesWrap = style({
  marginTop: vars.space.s8,
});

export const blocks = style({
  marginTop: vars.space.s12,
  display: "grid",
  gap: vars.space.s4,
});

export const block = style({
  background: vars.color.paperRaised,
  paddingTop: vars.space.s4,
  paddingBottom: vars.space.s4,
  paddingLeft: vars.space.s4,
  paddingRight: vars.space.s4,
});

export const blockTitle = style({
  color: vars.color.ink60,
  fontSize: vars.text.sm,
  lineHeight: vars.lineHeight.normal,
});

export const blockBody = style({
  marginTop: vars.space.s2,
  color: vars.color.ink80,
  fontSize: vars.text.base,
  lineHeight: vars.lineHeight.prose,
});

export const note = style({
  color: vars.color.ink60,
  fontSize: vars.text.sm,
  lineHeight: vars.lineHeight.normal,
  fontStyle: "italic",
});

export const conditional = style({
  marginTop: vars.space.s12,
  display: "grid",
  gap: vars.space.s4,
});

export const reincarnation = style({
  paddingTop: vars.space.s12,
  borderTop: `1px dashed ${vars.color.ink20}`,
  color: vars.color.ink60,
  fontSize: vars.text.sm,
  lineHeight: vars.lineHeight.normal,
  fontStyle: "italic",
});

export const shareWrap = style({
  marginTop: vars.space.s8,
});

export const utilityWrap = style({
  marginTop: vars.space.s12,
  display: "grid",
  gap: vars.space.s4,
});

export const action = style({
  color: vars.color.ink60,
  fontSize: vars.text.sm,
  lineHeight: vars.lineHeight.normal,
  textDecoration: "underline",
  textUnderlineOffset: "0.2em",
  background: "transparent",
  cursor: "pointer",
});
