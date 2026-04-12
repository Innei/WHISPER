import { globalStyle, style } from "@vanilla-extract/css";

import { vars } from "~/styles/tokens.css";

/* ── Ink dots container ── */

export const resultContent = style({
  position: "relative",
});

/* ── Ink dots ── */

export const inkDot = style({
  position: "absolute",
  borderRadius: "50%",
  background: vars.color.ink80,
  pointerEvents: "none",
  zIndex: 2,
});

/* ── Portrait ── */

export const portraitWrap = style({
  width: "min(100%, 260px)",
  margin: "0 auto",
  position: "relative",
  willChange: "transform, opacity, filter",
});

export const portraitOuter = style({
  aspectRatio: "1 / 1",
  overflow: "visible",
  filter: "url(#deckle-portrait)",
});

export const portrait = style({
  display: "block",
  width: "100%",
  height: "100%",
  objectFit: "cover",
});

export const portraitPlaceholder = style({
  width: "100%",
  height: "100%",
  background: vars.color.paperRaised,
});

/* ── Hero header ── */

export const hero = style({
  display: "grid",
  gap: vars.space.s6,
});

export const top = style({
  marginTop: vars.space.s6,
  display: "grid",
  gap: vars.space.s2,
  textAlign: "center",
});

export const mark = style({
  color: vars.color.ink100,
  fontFamily: vars.font.mark,
  fontSize: vars.text.xxxl,
  lineHeight: vars.lineHeight.tight,
  letterSpacing: "0.08em",
});

export const name = style({
  color: vars.color.ink100,
  fontSize: vars.text.xxl,
  lineHeight: vars.lineHeight.tight,
});

/* ── Excerpt ── */

export const excerpt = style({
  marginTop: vars.space.s4,
  color: vars.color.ink60,
  fontSize: vars.text.sm,
  lineHeight: vars.lineHeight.normal,
  fontStyle: "italic",
  textAlign: "center",
});

/* ── Monologue ── */

export const monologue = style({
  marginTop: vars.space.s12,
  display: "grid",
  gap: vars.space.s4,
  color: vars.color.ink80,
  fontSize: vars.text.lg,
  lineHeight: vars.lineHeight.prose,
});

/* ── Dimension note (replaces ink lines) ── */

export const dimensionNote = style({
  marginTop: vars.space.s8,
  color: vars.color.ink60,
  fontSize: vars.text.base,
  lineHeight: vars.lineHeight.prose,
  textAlign: "center",
});

/* ── Block cards ── */

export const blocks = style({
  marginTop: vars.space.s12,
  display: "grid",
  gap: vars.space.s4,
});

export const blockWrap = style({
  position: "relative",
  willChange: "transform, opacity, filter",
});

export const block = style({
  background: vars.color.paperRaised,
  paddingTop: vars.space.s4,
  paddingBottom: vars.space.s4,
  paddingLeft: vars.space.s4,
  paddingRight: vars.space.s4,
  filter: "url(#deckle-card)",
});

export const blockTitle = style({
  color: vars.color.ink40,
  fontSize: vars.text.xs,
  lineHeight: vars.lineHeight.normal,
  letterSpacing: "0.12em",
});

export const blockBody = style({
  marginTop: vars.space.s2,
  color: vars.color.ink80,
  fontSize: vars.text.base,
  lineHeight: vars.lineHeight.prose,
});

/* ── Hidden face note ── */

export const hiddenNote = style({
  marginTop: vars.space.s8,
  paddingTop: vars.space.s4,
  position: "relative",
  textAlign: "center",
});

globalStyle(`${hiddenNote}::before`, {
  content: '""',
  position: "absolute",
  top: 0,
  left: "20%",
  right: "20%",
  height: "1px",
  background: `linear-gradient(90deg, transparent, ${vars.color.ink40} 30%, ${vars.color.ink40} 50%, transparent 70%, ${vars.color.ink40} 85%, transparent)`,
  opacity: 0.5,
});

export const hiddenNoteText = style({
  color: vars.color.ink40,
  fontSize: vars.text.sm,
  fontStyle: "italic",
  lineHeight: vars.lineHeight.normal,
});

/* ── Conditional notes ── */

export const conditional = style({
  marginTop: vars.space.s4,
  display: "grid",
  gap: vars.space.s4,
});

export const note = style({
  color: vars.color.ink60,
  fontSize: vars.text.sm,
  lineHeight: vars.lineHeight.normal,
  fontStyle: "italic",
});

export const reincarnation = style({
  paddingTop: vars.space.s4,
  borderTop: `1px dashed ${vars.color.ink20}`,
  color: vars.color.ink60,
  fontSize: vars.text.sm,
  lineHeight: vars.lineHeight.normal,
  fontStyle: "italic",
});

/* ── History ── */

export const historySection = style({
  marginTop: vars.space.s12,
  paddingTop: vars.space.s6,
  textAlign: "center",
  position: "relative",
});

globalStyle(`${historySection}::before`, {
  content: '""',
  position: "absolute",
  top: 0,
  left: "20%",
  right: "20%",
  height: "1px",
  background: `linear-gradient(90deg, transparent, ${vars.color.ink40} 30%, ${vars.color.ink40} 50%, transparent 70%, ${vars.color.ink40} 85%, transparent)`,
  opacity: 0.5,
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

/* ── Actions ── */

export const shareWrap = style({
  marginTop: vars.space.s8,
  textAlign: "center",
});

export const utilityWrap = style({
  marginTop: vars.space.s12,
  display: "grid",
  gap: vars.space.s4,
  textAlign: "center",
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
