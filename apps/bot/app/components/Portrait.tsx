import { useRef } from "react";

import { usePaperEntrance } from "~/hooks/usePaperEntrance";

import * as styles from "./Portrait.css";

export function Portrait({ src }: { src: string | undefined }) {
  const ref = useRef<HTMLDivElement>(null);
  usePaperEntrance(ref);

  return (
    <div ref={ref} className={styles.portraitWrap}>
      <div className={styles.portraitOuter}>
        {src ? (
          <img
            className={styles.portrait}
            src={src}
            alt=""
            aria-hidden="true"
            decoding="async"
          />
        ) : (
          <div className={styles.portraitPlaceholder} aria-hidden="true" />
        )}
      </div>
    </div>
  );
}
