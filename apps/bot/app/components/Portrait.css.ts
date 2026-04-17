import { style } from "@vanilla-extract/css";

import { vars } from "~/styles/tokens.css";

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
