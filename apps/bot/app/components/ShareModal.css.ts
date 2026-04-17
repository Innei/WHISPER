import { keyframes, style } from "@vanilla-extract/css";

import { vars } from "~/styles/tokens.css";

const fadeIn = keyframes({
  from: { opacity: 0 },
  to: { opacity: 1 },
});

const fadeOut = keyframes({
  from: { opacity: 1 },
  to: { opacity: 0 },
});

const slideUp = keyframes({
  from: { transform: "translateY(100%)" },
  to: { transform: "translateY(0)" },
});

const slideDown = keyframes({
  from: { transform: "translateY(0)" },
  to: { transform: "translateY(100%)" },
});

const pulse = keyframes({
  "0%, 100%": { opacity: 0.4 },
  "50%": { opacity: 0.8 },
});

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
  animation: `${fadeIn} 200ms ease-out both`,
  selectors: {
    "&[data-closing]": {
      animation: `${fadeOut} 200ms ease-out both`,
    },
  },
  "@media": {
    "(prefers-reduced-motion: reduce)": {
      animation: "none",
      opacity: 0.6,
    },
  },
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
  "@media": {
    "(max-width: 639px)": {
      minHeight: "auto",
      height: "100vh",
      placeItems: "end center",
      paddingLeft: 0,
      paddingRight: 0,
      paddingTop: 0,
      paddingBottom: 0,
    },
  },
});

export const panel = style({
  position: "relative",
  width: "100%",
  maxWidth: "520px",
  background: vars.color.paper,
  paddingTop: vars.space.s8,
  paddingBottom: vars.space.s6,
  paddingLeft: vars.measure.pagePaddingX,
  paddingRight: vars.measure.pagePaddingX,
  animation: `${fadeIn} 200ms ease-out both`,
  selectors: {
    "&[data-closing]": {
      animation: `${fadeOut} 200ms ease-out both`,
    },
  },
  "@media": {
    "(max-width: 639px)": {
      maxWidth: "none",
      borderRadius: "12px 12px 0 0",
      paddingTop: vars.space.s4,
      paddingBottom: `calc(${vars.space.s6} + env(safe-area-inset-bottom, 0px))`,
      animation: `${slideUp} 280ms ease-out both`,
      selectors: {
        "&[data-closing]": {
          animation: `${slideDown} 280ms ease-out both`,
        },
      },
    },
    "(prefers-reduced-motion: reduce)": {
      animation: "none",
    },
  },
});

export const handle = style({
  display: "none",
  width: 36,
  height: 4,
  borderRadius: 2,
  background: vars.color.ink20,
  margin: "0 auto",
  marginBottom: vars.space.s4,
  "@media": {
    "(max-width: 639px)": {
      display: "block",
    },
  },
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
  fontSize: "24px",
  lineHeight: 1,
  background: "transparent",
  border: "none",
  cursor: "pointer",
  "@media": {
    "(max-width: 639px)": {
      top: vars.space.s4,
    },
  },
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

export const loading = style({
  width: "100%",
  aspectRatio: "3 / 4",
  background: vars.color.paperRaised,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: vars.space.s3,
});

export const loadingBlock = style({
  background: vars.color.ink20,
  borderRadius: vars.radius.nib,
  animation: `${pulse} 1.8s ease-in-out infinite`,
});

export const loadingText = style({
  color: vars.color.ink40,
  fontSize: vars.text.sm,
  lineHeight: vars.lineHeight.normal,
  animation: `${pulse} 1.8s ease-in-out infinite`,
});

export const actions = style({
  marginTop: vars.space.s6,
  display: "flex",
  justifyContent: "center",
  gap: vars.space.s6,
});

export const actionsDisabled = style({
  opacity: 0.35,
  pointerEvents: "none",
});

export const action = style({
  color: vars.color.ink80,
  fontSize: vars.text.sm,
  lineHeight: vars.lineHeight.normal,
  textAlign: "center",
  textDecoration: "underline",
  textUnderlineOffset: "0.2em",
  cursor: "pointer",
  padding: `${vars.space.s1} 0`,
});
