import { style } from "@vanilla-extract/css";

import { vars } from "~/styles/tokens.css";

export const wrap = style({
  display: "flex",
  justifyContent: "center",
  color: vars.color.ink80,
});

export const svg = style({
  width: "128px",
  height: "88px",
  overflow: "visible",
});
