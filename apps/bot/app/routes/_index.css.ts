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

/* ── History ── */

export const historySection = style({
  marginTop: vars.space.s12,
  textAlign: "center",
});

export const historyTitle = style({
  color: vars.color.ink40,
  fontSize: vars.text.xs,
  lineHeight: vars.lineHeight.normal,
  letterSpacing: "0.12em",
});

export const historyList = style({
  marginTop: vars.space.s3,
  display: "grid",
  gap: vars.space.s2,
  listStyle: "none",
  padding: 0,
});

export const historyItem = style({});

export const historyLink = style({
  color: vars.color.ink60,
  fontSize: vars.text.sm,
  lineHeight: vars.lineHeight.normal,
  textDecoration: "none",
  display: "inline-flex",
  gap: vars.space.s2,
  alignItems: "baseline",
  selectors: {
    "&:hover": {
      color: vars.color.ink80,
    },
  },
});

export const historyCode = style({
  fontFamily: vars.font.mark,
  fontSize: vars.text.sm,
  letterSpacing: "0.06em",
});

export const historyName = style({});

/* ── Footer ── */

export const footer = style({
  marginTop: vars.space.s16,
  textAlign: "center",
  display: "grid",
  gap: vars.space.s2,
});

export const footerLine = style({
  color: vars.color.ink60,
  fontSize: vars.text.xs,
  lineHeight: vars.lineHeight.normal,
});

export const footerLink = style({
  color: vars.color.ink100,
  textDecoration: "underline",
  textUnderlineOffset: "2px",
  selectors: {
    "&:hover": {
      color: vars.color.ink80,
    },
  },
});

export const githubLink = style({
  display: "inline-flex",
  alignItems: "center",
  gap: vars.space.s1,
});

export const githubIcon = style({
  width: "12px",
  height: "12px",
});
