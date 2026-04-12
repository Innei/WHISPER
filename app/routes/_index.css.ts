import { style } from "@vanilla-extract/css";

import { vars } from "~/styles/tokens.css";

export const title = style({
  color: vars.color.ink100,
  fontFamily: vars.font.prose,
  fontSize: "48px",
  lineHeight: vars.lineHeight.tight,
});

export const ruleWrap = style({
  marginTop: vars.space.s2,
  marginBottom: vars.space.s2,
  display: "flex",
  justifyContent: "center",
});

export const rule = style({
  width: "112px",
  height: "1px",
  background: vars.color.ink40,
  transformOrigin: "center",
});

export const subtitle = style({
  color: vars.color.ink60,
  fontSize: vars.text.sm,
  lineHeight: vars.lineHeight.normal,
});

export const titleBlock = style({
  display: "grid",
  gap: vars.space.s2,
  justifyItems: "center",
  textAlign: "center",
});

export const questionBlock = style({
  marginTop: vars.space.s8,
});

export const epigraph = style({
  color: vars.color.ink60,
  fontSize: vars.text.sm,
  lineHeight: vars.lineHeight.prose,
  fontStyle: "italic",
});

export const list = style({
  marginTop: vars.space.s6,
  display: "grid",
  gap: vars.space.s3,
});

export const prompt = style({
  marginTop: vars.space.s6,
  color: vars.color.ink80,
  fontSize: vars.text.base,
  lineHeight: vars.lineHeight.prose,
});
