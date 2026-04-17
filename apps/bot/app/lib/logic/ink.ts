export interface InkDimensions {
  lightShadow: number;
  nearFar: number;
  motionQuiet: number;
  warmCool: number;
}

export function normalizeInkScore(score: number) {
  return Math.min(1, Math.abs(score) / 8);
}

export function strokeLength(score: number, trackWidth: number) {
  return (normalizeInkScore(score) * 0.6 + 0.2) * trackWidth;
}

export function strokeStart(score: number, trackWidth: number) {
  return (trackWidth - strokeLength(score, trackWidth)) / 2;
}

export function inkValues(dimensions: InkDimensions) {
  return [
    dimensions.lightShadow,
    dimensions.nearFar,
    dimensions.motionQuiet,
    dimensions.warmCool,
  ];
}
