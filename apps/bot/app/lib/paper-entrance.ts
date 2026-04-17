export interface PaperEntranceConfig {
  startY: number;
  duration: number;
  swayAmp: number;
  swayFreq: number;
  rotAmp: number;
  blurMax: number;
  opacityStart: number;
  damping: number;
}

export const PORTRAIT_ENTRANCE: PaperEntranceConfig = {
  startY: 15,
  duration: 800,
  swayAmp: 0.5,
  swayFreq: 0.3,
  rotAmp: 1.5,
  blurMax: 0.9,
  opacityStart: 0.8,
  damping: 6.1,
};

export const CARD_ENTRANCE: PaperEntranceConfig = {
  startY: 8,
  duration: 800,
  swayAmp: 0.3,
  swayFreq: 0.3,
  rotAmp: 0.8,
  blurMax: 0.4,
  opacityStart: 0.85,
  damping: 6.1,
};

function easeOutCubic(t: number) {
  return 1 - (1 - t) ** 3;
}

export interface PaperFrame {
  y: number;
  swayX: number;
  rotation: number;
  blur: number;
  opacity: number;
  progress: number;
  done: boolean;
}

export function computeFrame(
  elapsedMs: number,
  config: PaperEntranceConfig,
): PaperFrame {
  const t = Math.min(1, elapsedMs / config.duration);
  const eased = easeOutCubic(t);
  const elapsedSec = elapsedMs / 1000;
  const decay = Math.exp(-config.damping * t);

  const y = config.startY * (1 - eased);
  const swayX =
    config.swayAmp *
    Math.sin(elapsedSec * config.swayFreq * Math.PI * 2) *
    decay;
  const rotation =
    config.rotAmp *
    Math.sin(elapsedSec * config.swayFreq * Math.PI * 2 + 0.5) *
    decay;
  const blur = config.blurMax * (1 - eased) ** 2;
  const opacity = config.opacityStart + (1 - config.opacityStart) * eased;

  return { y, swayX, rotation, blur, opacity, progress: eased, done: t >= 1 };
}

export function interpolateShadow(progress: number): string {
  const p = Math.min(1, progress);

  const airY = 3 * (1 - p);
  const airBlur = 6 * (1 - p);
  const airSpread = 4 * (1 - p);
  const contactBlur = 3 * p;
  const contactSpread = -2 * p;

  const ringAlpha = 0.02 + 0.02 * p;
  const mainAlpha = 0.03 * (1 - p) + 0.06 * p;
  const contactAlpha = 0.04 * p;

  return [
    `0 0 0 0.5px rgba(0,0,0,${ringAlpha.toFixed(3)})`,
    `0 ${(airY + 0.5 * p).toFixed(1)}px ${(airBlur + contactBlur).toFixed(1)}px ${(airSpread + contactSpread).toFixed(1)}px rgba(0,0,0,${mainAlpha.toFixed(3)})`,
    `0 ${(1 * p).toFixed(1)}px ${(3 * p).toFixed(1)}px 0 rgba(0,0,0,${contactAlpha.toFixed(3)})`,
  ].join(", ");
}
