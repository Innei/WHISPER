import { animateValue, type SpringOptions } from "motion/react";

const spring: SpringOptions = {
  stiffness: 1000,
  damping: 250,
};

type SpringScrollAnimation = ReturnType<typeof animateValue>;

let activeAnimation: SpringScrollAnimation | null = null;
let activeCleanup: (() => void) | null = null;

function getScrollTop() {
  return window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
}

function getMaxScrollTop() {
  return Math.max(
    0,
    document.documentElement.scrollHeight - (window.visualViewport?.height ?? window.innerHeight),
  );
}

function stopActiveAnimation() {
  activeCleanup?.();
  activeAnimation?.stop();
  activeAnimation = null;
  activeCleanup = null;
}

export function springScrollTo(y: number) {
  const scrollTop = getScrollTop();
  const targetTop = Math.min(getMaxScrollTop(), Math.max(0, y));

  if (Math.abs(targetTop - scrollTop) < 1) {
    window.scrollTo(0, targetTop);
    return null;
  }

  stopActiveAnimation();

  let animation: SpringScrollAnimation;

  const stopSpringScroll = () => {
    animation.stop();
  };
  const cleanup = () => {
    window.removeEventListener("wheel", stopSpringScroll);
    window.removeEventListener("touchmove", stopSpringScroll);

    if (activeAnimation === animation) {
      activeAnimation = null;
    }
    if (activeCleanup === cleanup) {
      activeCleanup = null;
    }
  };

  const from = scrollTop === 0 ? 1 : scrollTop;

  animation = animateValue({
    keyframes: [from, targetTop],
    autoplay: false,
    ...spring,
    type: "spring",
    onPlay() {
      window.addEventListener("wheel", stopSpringScroll);
      window.addEventListener("touchmove", stopSpringScroll);
    },
    onStop: cleanup,
    onComplete: cleanup,
    onUpdate(latest) {
      if (latest <= 0) {
        window.scrollTo(0, 0);
        animation.stop();
        return;
      }

      window.scrollTo(0, latest);
    },
  });

  activeAnimation = animation;
  activeCleanup = cleanup;
  animation.play();
  void animation.then(cleanup, cleanup);

  return animation;
}

export function springScrollToTop() {
  return springScrollTo(0);
}

export function springScrollToElement(element: HTMLElement, offset = 0) {
  const targetTop = window.scrollY + element.getBoundingClientRect().top + offset;
  return springScrollTo(targetTop);
}
