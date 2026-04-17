import * as styles from "./InkLines.css";
import { inkValues, strokeLength, strokeStart } from "~/lib/logic/ink";

const TRACK_WIDTH = 128;
const LINE_GAP = 16;
const BASELINE = 1;
const STROKE = 2;

export function InkLines({
  dimensions,
}: {
  dimensions: {
    lightShadow: number;
    nearFar: number;
    motionQuiet: number;
    warmCool: number;
  };
}) {
  const values = inkValues(dimensions);

  return (
    <div className={styles.wrap} aria-hidden="true">
      <svg
        className={styles.svg}
        viewBox={`0 0 ${TRACK_WIDTH} ${LINE_GAP * values.length}`}
        role="presentation"
      >
        {values.map((score, index) => {
          const y = LINE_GAP * index + 10;
          const start = strokeStart(score, TRACK_WIDTH);
          const end = start + strokeLength(score, TRACK_WIDTH);
          return (
            <g key={`${index}-${score}`}>
              <line
                x1="0"
                y1={y}
                x2={TRACK_WIDTH}
                y2={y}
                stroke="currentColor"
                strokeWidth={BASELINE}
                strokeDasharray="4 5"
                opacity="0.35"
              />
              <line
                x1={start}
                y1={y}
                x2={end}
                y2={y}
                stroke="currentColor"
                strokeWidth={STROKE}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
