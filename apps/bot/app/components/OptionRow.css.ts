import { style } from "@vanilla-extract/css";

import { vars } from "~/styles/tokens.css";

export const option = style({
  width: "100%",
  display: "block",
  textAlign: "left",
  paddingTop: vars.space.s3,
  paddingBottom: vars.space.s3,
  paddingLeft: vars.space.s4,
  paddingRight: vars.space.s4,
  minHeight: 44,
  borderLeft: `1px solid ${vars.color.ink20}`,
  color: vars.color.ink80,
  cursor: "pointer",
  fontFamily: vars.font.prose,
  fontSize: vars.text.base,
  lineHeight: vars.lineHeight.normal,
  borderRadius: vars.radius.none,
  selectors: {
    '&[data-active="true"]': {
      borderLeftColor: vars.color.ink100,
      color: vars.color.ink100,
    },
    "&:disabled": {
      cursor: "default",
      opacity: 1,
    },
    "&:focus-visible": {
      borderLeftColor: vars.color.ink100,
      outline: `2px solid ${vars.color.ink60}`,
      outlineOffset: "4px",
    },
  },
});

export const meta = style({
  display: "block",
  marginTop: vars.space.s1,
  color: vars.color.ink60,
  fontSize: vars.text.sm,
});
