import { style } from "@vanilla-extract/css";

import { vars } from "~/styles/tokens.css";

export const root = style({
  position: "fixed",
  inset: 0,
  zIndex: 20,
});

export const backdrop = style({
  position: "absolute",
  inset: 0,
  background: vars.color.ink20,
  opacity: 0.6,
});

export const panelWrap = style({
  position: "relative",
  minHeight: "100vh",
  display: "grid",
  placeItems: "center",
  paddingLeft: vars.measure.pagePaddingX,
  paddingRight: vars.measure.pagePaddingX,
  paddingTop: vars.space.s8,
  paddingBottom: vars.space.s8,
});

export const panel = style({
  position: "relative",
  width: "100%",
  maxWidth: "720px",
  background: vars.color.paper,
  paddingTop: vars.space.s8,
  paddingBottom: vars.space.s8,
  paddingLeft: vars.measure.pagePaddingX,
  paddingRight: vars.measure.pagePaddingX,
});

export const close = style({
  position: "absolute",
  top: vars.space.s3,
  right: vars.space.s3,
  width: 44,
  height: 44,
  display: "grid",
  placeItems: "center",
  color: vars.color.ink60,
  fontSize: vars.text.sm,
  cursor: "pointer",
});

export const preview = style({
  width: "100%",
  display: "block",
  background: vars.color.paperRaised,
});

export const error = style({
  color: vars.color.ink60,
  fontSize: vars.text.sm,
  lineHeight: vars.lineHeight.normal,
});

export const actions = style({
  marginTop: vars.space.s6,
  display: "grid",
  gap: vars.space.s4,
});

export const action = style({
  color: vars.color.ink80,
  fontSize: vars.text.sm,
  lineHeight: vars.lineHeight.normal,
  textAlign: "left",
  textDecoration: "underline",
  textUnderlineOffset: "0.2em",
  cursor: "pointer",
});
