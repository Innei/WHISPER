import type { RefObject } from "react";
import { useEffect } from "react";
import { useReducedMotion } from "motion/react";

import type { PaperEntranceConfig } from "~/lib/paper-entrance";
import {
  computeFrame,
  interpolateShadow,
  PORTRAIT_ENTRANCE,
} from "~/lib/paper-entrance";

export function usePaperEntrance(
  ref: RefObject<HTMLElement | null>,
  config: PaperEntranceConfig = PORTRAIT_ENTRANCE,
  delay = 0,
) {
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (reduceMotion) {
      el.style.opacity = String(config.opacityStart);
      el.style.transition = "opacity 300ms ease-out";
      requestAnimationFrame(() => {
        el.style.opacity = "1";
      });
      return;
    }

    el.style.opacity = "0";

    let rafId: number;
    let start: number | null = null;
    let delayRafId: number;

    const tick = (now: number) => {
      if (start === null) start = now;
      const elapsed = now - start;
      const frame = computeFrame(elapsed, config);

      el.style.transform = `translateY(${-frame.y}px) translateX(${frame.swayX}px) rotate(${frame.rotation}deg)`;
      el.style.opacity = String(frame.opacity);
      el.style.filter =
        frame.blur > 0.01 ? `blur(${frame.blur.toFixed(2)}px)` : "";
      el.style.boxShadow = interpolateShadow(frame.progress);

      if (!frame.done) {
        rafId = requestAnimationFrame(tick);
      } else {
        el.style.transform = "";
        el.style.opacity = "";
        el.style.filter = "";
        el.style.boxShadow = "";
      }
    };

    if (delay > 0) {
      const startTime = performance.now();
      const waitForDelay = (now: number) => {
        if (now - startTime >= delay) {
          rafId = requestAnimationFrame(tick);
        } else {
          delayRafId = requestAnimationFrame(waitForDelay);
        }
      };
      delayRafId = requestAnimationFrame(waitForDelay);
    } else {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(delayRafId);
      el.style.transform = "";
      el.style.opacity = "";
      el.style.filter = "";
      el.style.boxShadow = "";
    };
  }, [ref, config, delay, reduceMotion]);
}
