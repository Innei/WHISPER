import { useMemo } from "react";
import { m, useReducedMotion } from "motion/react";
import { Link, useParams } from "react-router";

import { DeckleFilter } from "~/components/DeckleFilter";
import { PageFrame } from "~/components/PageFrame";
import { Portrait } from "~/components/Portrait";
import { decodeDetailed } from "~/lib/logic/codec";
import { getPersonality } from "~/lib/logic/scoring";
import { getPortrait } from "~/lib/portraits";
import { buildMeta } from "~/lib/seo";
import type { AnswerBreakdown, Dimension } from "~/lib/types";
import * as styles from "./result.breakdown.css";

import type { Route } from "./+types/result.$hash.breakdown";

export function meta({ params }: Route.MetaArgs) {
  const hash = params.hash ?? "";
  return buildMeta({
    title: "WHISPER · 解析",
    description: "逐题给分依据",
    pathname: `/result/${hash}/breakdown`,
    robots: "noindex,nofollow",
  });
}

function formatScores(scores: Partial<Record<Dimension, number>>) {
  return Object.entries(scores)
    .filter(([, v]) => v)
    .map(([dim, v]) => `${(v as number) > 0 ? "+" : ""}${v}${dim}`)
    .join(" ");
}

function BreakdownCard({ item, index }: { item: AnswerBreakdown; index: number }) {
  const reduceMotion = useReducedMotion();
  const scoreStr = formatScores(item.scores);
  return (
    <m.li
      className={styles.card}
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={reduceMotion ? undefined : { duration: 0.4, ease: "easeOut", delay: 0.12 + index * 0.06 }}
    >
      <p className={styles.stepLabel}>{item.stepId}</p>
      <p className={styles.prompt}>{item.prompt}</p>
      <p className={styles.chosen}>
        {item.chosenLabel}
        {scoreStr ? (
          <>
            {" "}
            <span className={styles.scoreTag}>{scoreStr}</span>
          </>
        ) : null}
      </p>
      {item.rationale ? (
        <p className={styles.rationale}>{item.rationale}</p>
      ) : null}
    </m.li>
  );
}

export default function BreakdownRoute() {
  const { hash } = useParams();
  const reduceMotion = useReducedMotion();
  const decoded = useMemo(
    () => (hash ? decodeDetailed(hash) : { retired: true as const }),
    [hash],
  );

  if ("retired" in decoded) {
    return (
      <PageFrame>
        <section className={styles.header}>
          <h1 className={styles.title}>链接无法解析</h1>
        </section>
        <div className={styles.backWrap}>
          <Link className={styles.backLink} to="/">
            返回首页
          </Link>
        </div>
      </PageFrame>
    );
  }

  const personality = getPersonality(decoded.code);
  const portrait = getPortrait(decoded.code);

  return (
    <PageFrame measure="extraWide">
      <DeckleFilter />
      <Portrait src={portrait} />

      <m.section
        className={styles.header}
        initial={reduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={reduceMotion ? undefined : { duration: 0.4, ease: "easeOut", delay: 0.06 }}
      >
        <h1 className={styles.title}>逐题解析</h1>
        <p className={styles.subtitle}>
          {decoded.code}
          {personality ? ` · ${personality.name}` : ""}
        </p>
      </m.section>

      <ul className={styles.list}>
        {decoded.breakdown.map((item, index) => (
          <BreakdownCard key={item.stepId} item={item} index={index} />
        ))}
      </ul>

      <m.div
        className={styles.backWrap}
        initial={reduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={reduceMotion ? undefined : { duration: 0.4, ease: "easeOut", delay: 0.12 + decoded.breakdown.length * 0.06 }}
      >
        <Link className={styles.backLink} to={`/result/${hash}`}>
          返回结果页
        </Link>
      </m.div>
    </PageFrame>
  );
}
