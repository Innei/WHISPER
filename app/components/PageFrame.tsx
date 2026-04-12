import type { ReactNode } from "react";

import * as styles from "./PageFrame.css";

type Measure = "prose" | "tight" | "wide";

const measureClassMap = {
  prose: styles.prose,
  tight: styles.tight,
  wide: styles.wide,
} as const;

export function PageFrame({
  children,
  measure = "prose",
}: {
  children: ReactNode;
  measure?: Measure;
}) {
  return (
    <main className={styles.page}>
      <div className={styles.inner}>
        <div className={measureClassMap[measure]}>{children}</div>
      </div>
    </main>
  );
}
