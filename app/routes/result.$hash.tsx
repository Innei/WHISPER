import { useEffect, useMemo, useRef, useState } from "react";
import { m, useReducedMotion } from "motion/react";
import { Link, useParams } from "react-router";

import type { Route } from "./+types/result.$hash";
import { InkLines } from "~/components/InkLines";
import { PageFrame } from "~/components/PageFrame";
import { ShareModal } from "~/components/ShareModal";
import { decode } from "~/lib/logic/codec";
import { getPersonality } from "~/lib/logic/scoring";
import { buildTransitionLine, resolvePrior } from "~/lib/logic/transitions";
import { springs } from "~/lib/motion";
import { getPortrait } from "~/lib/portraits";
import { usePriorStore } from "~/stores/usePriorStore";
import * as styles from "./result.css";

const DRIFT_NOTE =
  "PS：你这次答题的时候，好像有几道题你自己也没想清楚。这很正常。有些日子人就是没有锚点，像一条船在内湖里轻轻晃。今天的你测出来是现在这一种，下周也许会是别的什么，不必太认真。";

export function meta(_: Route.MetaArgs) {
  return [{ title: "WHISPER · 结果" }];
}

export default function ResultRoute() {
  const { hash } = useParams();
  const priorRecord = usePriorStore((state) => state.prior);
  const savePrior = usePriorStore((state) => state.savePrior);
  const clearPrior = usePriorStore((state) => state.clearPrior);
  const priorSnapshot = useRef(priorRecord);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const reduceMotion = useReducedMotion();

  const decoded = useMemo(() => (hash ? decode(hash) : { retired: true as const }), [hash]);
  const prior = useMemo(() => resolvePrior(priorSnapshot.current), []);

  useEffect(() => {
    if (!hash || "retired" in decoded) {
      return;
    }
    savePrior(decoded.ciphertext);
  }, [decoded, hash, savePrior]);

  if ("retired" in decoded) {
    return (
      <PageFrame>
        <section className={styles.top}>
          <h1 className={styles.name}>这个链接暂时读不出来</h1>
          <p className={styles.excerpt}>
            它可能在复制时丢了字符，也可能不是一个有效的 WHISPER 结果。
          </p>
        </section>
        <div className={styles.utilityWrap}>
          <Link className={styles.action} to="/">
            重新开始一次测试
          </Link>
        </div>
      </PageFrame>
    );
  }

  const personality = getPersonality(decoded.code);
  const transitionLine = prior ? buildTransitionLine(prior, decoded) : "";
  const portrait = getPortrait(decoded.code);

  if (!personality) {
    return (
      <PageFrame>
        <p className={styles.excerpt}>结果已经生成，但文案数据尚未就绪。</p>
      </PageFrame>
    );
  }

  return (
    <PageFrame measure="wide">
      <m.section
        className={styles.hero}
        initial={reduceMotion ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={reduceMotion ? undefined : springs.enter}
      >
        <div className={styles.portraitFrame}>
          {portrait ? (
            <img
              className={styles.portrait}
              src={portrait}
              alt=""
              aria-hidden="true"
              decoding="async"
            />
          ) : (
            <div className={styles.portraitPlaceholder} aria-hidden="true" />
          )}
        </div>

        <header className={styles.top}>
          <p className={styles.mark}>{decoded.code}</p>
          <h1 className={styles.name}>{personality.name}</h1>
        </header>
      </m.section>

      <m.p
        className={styles.excerpt}
        initial={reduceMotion ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={reduceMotion ? undefined : { ...springs.enter, delay: 0.08 }}
      >
        {personality.excerpt}
      </m.p>

      <section className={styles.monologue}>
        {personality.monologue.split(/\n{2,}/).map((paragraph, index) => (
          <m.p
            key={paragraph}
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reduceMotion ? undefined : { ...springs.enter, delay: 0.16 + index * 0.08 }}
          >
            {paragraph}
          </m.p>
        ))}
      </section>

      <m.section
        className={styles.blocks}
        initial={reduceMotion ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={reduceMotion ? undefined : { ...springs.enter, delay: 0.48 }}
      >
        <article className={styles.block}>
          <p className={styles.blockTitle}>此刻</p>
          <p className={styles.blockBody}>{personality.blocks.moment}</p>
        </article>
        <article className={styles.block}>
          <p className={styles.blockTitle}>回避</p>
          <p className={styles.blockBody}>{personality.blocks.avoid}</p>
        </article>
        <article className={styles.block}>
          <p className={styles.blockTitle}>如果是一本书</p>
          <p className={styles.blockBody}>{personality.blocks.book}</p>
        </article>
      </m.section>

      <m.section
        className={styles.linesWrap}
        initial={reduceMotion ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={reduceMotion ? undefined : { ...springs.enter, delay: 0.56 }}
      >
        <InkLines dimensions={decoded.dimensions} />
      </m.section>

      {decoded.driftCount >= 5 || transitionLine ? (
        <m.section
          className={styles.conditional}
          initial={reduceMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reduceMotion ? undefined : { ...springs.enter, delay: 0.64 }}
        >
          {decoded.driftCount >= 5 ? <p className={styles.note}>{DRIFT_NOTE}</p> : null}
          {transitionLine ? <p className={styles.reincarnation}>{transitionLine}</p> : null}
        </m.section>
      ) : null}

      <div className={styles.shareWrap}>
        <button type="button" className={styles.action} onClick={() => setIsShareOpen(true)}>
          分享
        </button>
      </div>

      <div className={styles.utilityWrap}>
        <Link className={styles.action} to="/">
          再测一次
        </Link>
        <button type="button" className={styles.action} onClick={() => clearPrior()}>
          清空本地历史
        </button>
      </div>

      <ShareModal
        ciphertext={decoded.ciphertext}
        typeName={personality.name}
        typeCode={decoded.code}
        hookLine={personality.excerpt}
        dimensionScores={decoded.dimensions}
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
      />
    </PageFrame>
  );
}
