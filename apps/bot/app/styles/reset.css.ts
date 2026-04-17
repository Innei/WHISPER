import { globalStyle } from "@vanilla-extract/css";

import { vars } from "~/styles/tokens.css";

globalStyle("html, body", {
  margin: 0,
  minHeight: "100%",
  background: vars.color.paper,
  color: vars.color.ink80,
  fontFamily: vars.font.prose,
  textRendering: "optimizeLegibility",
});

globalStyle("body", {
  minHeight: "100vh",
});

globalStyle("button, input, textarea, select", {
  font: "inherit",
});

globalStyle("button", {
  border: "none",
  background: "none",
  padding: 0,
});

globalStyle("a", {
  color: vars.color.ink100,
  textUnderlineOffset: "0.2em",
});

globalStyle("p", {
  margin: 0,
});

globalStyle("ul", {
  margin: 0,
  padding: 0,
  listStyle: "none",
});

globalStyle("h1, h2, h3, h4", {
  margin: 0,
  fontWeight: 400,
});
