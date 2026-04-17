import {
  createGlobalTheme,
  globalStyle,
} from "@vanilla-extract/css";

export const vars = createGlobalTheme(":root", {
  color: {
    paper: "#F5F2EC",
    paperRaised: "#FAF8F3",
    ink100: "#1A1714",
    ink80: "#3A342C",
    ink60: "#6E665A",
    ink40: "#A59C8E",
    ink20: "#D5CEC0",
  },
  font: {
    prose:
      '"Noto Serif SC", "Source Han Serif SC", "Songti SC", ui-serif, serif',
    mark:
      '"Cormorant Garamond", "EB Garamond", "Noto Serif SC", ui-serif, serif',
  },
  text: {
    xs: "12px",
    sm: "14px",
    base: "16px",
    lg: "18px",
    xxl: "24px",
    xxxl: "36px",
  },
  lineHeight: {
    tight: "1.35",
    normal: "1.7",
    prose: "1.85",
  },
  space: {
    s1: "4px",
    s2: "8px",
    s3: "16px",
    s4: "24px",
    s6: "40px",
    s8: "64px",
    s12: "96px",
    s16: "128px",
  },
  measure: {
    prose: "36em",
    tight: "28em",
    pageMax: "680px",
    pageWide: "800px",
    pagePaddingX: "clamp(20px, 6vw, 56px)",
  },
  radius: {
    none: "0px",
    nib: "2px",
  },
  motion: {
    fadeDuration: "400ms",
    fadeEasing: "ease-out",
  },
});

globalStyle(":root", {
  colorScheme: "light",
  "@media": {
    "(max-width: 360px)": {
      vars: {
        [vars.text.lg]: "17px",
      },
    },
    "(prefers-color-scheme: dark)": {
      colorScheme: "dark",
      vars: {
        [vars.color.paper]: "#14120E",
        [vars.color.paperRaised]: "#1C1915",
        [vars.color.ink100]: "#E8E2D4",
        [vars.color.ink80]: "#C9C2B2",
        [vars.color.ink60]: "#8E8776",
        [vars.color.ink40]: "#5E584D",
        [vars.color.ink20]: "#2E2B24",
      },
    },
    "(prefers-contrast: more)": {
      vars: {
        [vars.color.ink60]: "#3A342C",
        [vars.color.ink40]: "#6E665A",
      },
    },
  },
});

globalStyle("*", {
  boxSizing: "border-box",
  transitionProperty: "opacity",
  transitionDuration: vars.motion.fadeDuration,
  transitionTimingFunction: vars.motion.fadeEasing,
});

globalStyle("*::before, *::after", {
  boxSizing: "border-box",
});

globalStyle("*", {
  "@media": {
    "(prefers-reduced-motion: reduce)": {
      transition: "none !important",
    },
  },
});

globalStyle("html", {
  background: vars.color.paper,
});
