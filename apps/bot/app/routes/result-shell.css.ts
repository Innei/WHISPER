import { style } from "@vanilla-extract/css";

import { vars } from "~/styles/tokens.css";

export const shell = style({
  color: vars.color.ink60,
  fontSize: vars.text.xxl,
  lineHeight: vars.lineHeight.tight,
});
