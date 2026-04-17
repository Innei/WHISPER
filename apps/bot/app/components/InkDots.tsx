import type { TypeCode } from "~/lib/types";
import * as styles from "~/routes/result.css";

function hashCode(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

interface Dot {
  top: string;
  left?: string;
  right?: string;
  width: number;
  height: number;
  opacity: number;
  borderRadius: string;
}

function generateDots(code: TypeCode): Dot[] {
  const seed = hashCode(code);
  const pseudo = (i: number) => ((seed * (i + 1) * 2654435761) >>> 0) / 4294967296;

  return [
    {
      top: `${15 + pseudo(0) * 10}%`,
      right: `${8 + pseudo(1) * 6}%`,
      width: 4 + pseudo(2) * 3,
      height: 4 + pseudo(3) * 2,
      opacity: 0.04 + pseudo(4) * 0.02,
      borderRadius: `${50 + pseudo(5) * 20}% ${40 + pseudo(6) * 20}% ${45 + pseudo(7) * 20}% ${50 + pseudo(8) * 15}%`,
    },
    {
      top: `${50 + pseudo(9) * 15}%`,
      left: `${5 + pseudo(10) * 5}%`,
      width: 3 + pseudo(11) * 2,
      height: 3 + pseudo(12) * 1,
      opacity: 0.03 + pseudo(13) * 0.02,
      borderRadius: `${55 + pseudo(14) * 15}% ${45 + pseudo(15) * 15}% ${50 + pseudo(16) * 15}% ${40 + pseudo(17) * 20}%`,
    },
    {
      top: `${78 + pseudo(18) * 10}%`,
      right: `${10 + pseudo(19) * 8}%`,
      width: 5 + pseudo(20) * 3,
      height: 4 + pseudo(21) * 3,
      opacity: 0.035 + pseudo(22) * 0.02,
      borderRadius: `${45 + pseudo(23) * 20}% ${55 + pseudo(24) * 15}% ${40 + pseudo(25) * 20}% ${50 + pseudo(26) * 15}%`,
    },
  ];
}

export function InkDots({ code }: { code: TypeCode }) {
  const dots = generateDots(code);

  return (
    <>
      {dots.map((dot, i) => (
        <div
          key={i}
          className={styles.inkDot}
          aria-hidden="true"
          style={{
            top: dot.top,
            left: dot.left,
            right: dot.right,
            width: dot.width,
            height: dot.height,
            opacity: dot.opacity,
            borderRadius: dot.borderRadius,
          }}
        />
      ))}
    </>
  );
}
