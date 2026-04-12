import { useEffect, useMemo, useRef, useState } from "react";
import { m, useReducedMotion } from "motion/react";
import { Link, useParams } from "react-router";

import type { Route } from "./+types/result.$hash";
import { DeckleFilter } from "~/components/DeckleFilter";
import { InkDots } from "~/components/InkDots";
import { PageFrame } from "~/components/PageFrame";
import { ShareModal } from "~/components/ShareModal";
import { usePaperEntrance } from "~/hooks/usePaperEntrance";
import { CARD_ENTRANCE } from "~/lib/paper-entrance";
import { decode } from "~/lib/logic/codec";
import { getPersonality } from "~/lib/logic/scoring";
import { buildTransitionLine, resolvePrior } from "~/lib/logic/transitions";
import { springs } from "~/lib/motion";
import { getPortrait } from "~/lib/portraits";
import { buildMeta } from "~/lib/seo";
import type { PriorRecord } from "~/lib/types";
import { track } from "~/lib/telemetry";
import { usePriorStore } from "~/stores/usePriorStore";
import * as styles from "./result.css";

const DRIFT_NOTE =
  "PS：你这次答题的时候，好像有几道题你自己也没想清楚。这很正常。有些日子人就是没有锚点，像一条船在内湖里轻轻晃。今天的你测出来是现在这一种，下周也许会是别的什么，不必太认真。";

export function meta({ params }: Route.MetaArgs) {
  const hash = params.hash ?? "";
  const decoded = hash ? decode(hash) : { retired: true as const };

  if ("retired" in decoded) {
    return buildMeta({
      title: "WHISPER · 结果暂时不可读",
      description:
        "这个链接暂时读不出来。它可能在复制时丢了字符，也可能不是一个有效的 WHISPER 结果。",
      pathname: hash ? `/result/${hash}` : "/result",
      robots: "noindex,nofollow",
    });
  }

  const personality = getPersonality(decoded.code);

  return buildMeta({
    title: personality
      ? `WHISPER · ${decoded.code} · ${personality.name}`
      : "WHISPER · 结果",
    description: personality?.excerpt ?? "这一次的结果已经生成。",
    pathname: `/result/${hash}`,
    robots: "noindex,nofollow",
  });
}

function PortraitSection({ portrait }: { portrait: string | undefined }) {
  const ref = useRef<HTMLDivElement>(null);
  usePaperEntrance(ref);

  return (
    <div ref={ref} className={styles.portraitWrap}>
      <div className={styles.portraitOuter}>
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
    </div>
  );
}

function BlockCard({
  title,
  body,
  delay,
}: {
  title: string;
  body: string;
  delay: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  usePaperEntrance(ref, CARD_ENTRANCE, delay);

  return (
    <div ref={ref} className={styles.blockWrap}>
      <article className={styles.block}>
        <p className={styles.blockTitle}>{title}</p>
        <p className={styles.blockBody}>{body}</p>
      </article>
    </div>
  );
}

function HistoryItem({ record }: { record: PriorRecord }) {
  const decoded = useMemo(() => decode(record.ciphertext), [record.ciphertext]);
  if ("retired" in decoded) return null;
  const personality = getPersonality(decoded.code);
  if (!personality) return null;
  return (
    <li className={styles.historyItem}>
      <Link className={styles.historyLink} to={`/result/${record.ciphertext}`}>
        <span className={styles.historyCode}>{decoded.code}</span>
        <span className={styles.historyName}>{personality.name}</span>
      </Link>
    </li>
  );
}

export default function ResultRoute() {
  const { hash } = useParams();
  const history = usePriorStore((state) => state.history);
  const savePrior = usePriorStore((state) => state.savePrior);
  const clearPrior = usePriorStore((state) => state.clearPrior);
  const priorSnapshot = useRef(history[0] ?? null);
  const otherHistory = history.filter((r) => r.ciphertext !== hash);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const reduceMotion = useReducedMotion();

  const decoded = useMemo(() => (hash ? decode(hash) : { retired: true as const }), [hash]);
  const prior = useMemo(() => resolvePrior(priorSnapshot.current), []);

  useEffect(() => {
    if (!hash || "retired" in decoded) {
      return;
    }
    savePrior(decoded.ciphertext);
    track("result_view", {
      code: decoded.code,
      isHidden: decoded.isHidden,
    });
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
      <div className={styles.resultContent}>
        <DeckleFilter />
        <InkDots code={decoded.code} />

        {/* Portrait — deckle edge, paper-entrance animation */}
        <PortraitSection portrait={portrait} />

        {/* Type code + name */}
        <m.header
          className={styles.top}
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={reduceMotion ? undefined : { duration: 0.4, ease: "easeOut" }}
        >
          <p className={styles.mark}>{decoded.code}</p>
          <h1 className={styles.name}>{personality.name}</h1>
        </m.header>

        {/* Excerpt */}
        <m.p
          className={styles.excerpt}
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={reduceMotion ? undefined : { duration: 0.4, ease: "easeOut", delay: 0.08 }}
        >
          {personality.excerpt}
        </m.p>

        {/* Monologue */}
        <section className={styles.monologue}>
          {personality.monologue.split(/\n{2,}/).map((paragraph, index) => (
            <m.p
              key={paragraph}
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={reduceMotion ? undefined : { duration: 0.4, ease: "easeOut", delay: 0.16 + index * 0.08 }}
            >
              {paragraph}
            </m.p>
          ))}
        </section>

        {/* Dimension note (replaces ink lines) */}
        {personality.dimensionNote ? (
          <m.p
            className={styles.dimensionNote}
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={reduceMotion ? undefined : { duration: 0.4, ease: "easeOut", delay: 0.4 }}
          >
            {personality.dimensionNote}
          </m.p>
        ) : null}

        {/* Block cards — deckle edge, paper-entrance */}
        <section className={styles.blocks}>
          <BlockCard title="此刻" body={personality.blocks.moment} delay={480} />
          <BlockCard title="回避" body={personality.blocks.avoid} delay={600} />
          <BlockCard title="如果是一本书" body={personality.blocks.book} delay={720} />
        </section>

        {/* Hidden face note — only when skipCount >= 3 */}
        {decoded.isHidden && decoded.skipCount >= 3 ? (
          <m.div
            className={styles.hiddenNote}
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={reduceMotion ? undefined : { duration: 0.4, ease: "easeOut", delay: 0.8 }}
          >
            <p className={styles.hiddenNoteText}>
              你在 {decoded.skipCount} 道题上说不出口。这一面不给别人看也没关系，我知道就好。
            </p>
          </m.div>
        ) : null}

        {/* Drift note + reincarnation line */}
        {decoded.driftCount >= 5 || transitionLine ? (
          <m.section
            className={styles.conditional}
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={reduceMotion ? undefined : { duration: 0.4, ease: "easeOut", delay: 0.88 }}
          >
            {decoded.driftCount >= 5 ? <p className={styles.note}>{DRIFT_NOTE}</p> : null}
            {transitionLine ? <p className={styles.reincarnation}>{transitionLine}</p> : null}
          </m.section>
        ) : null}

        {/* Share */}
        <m.div
          className={styles.shareWrap}
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={reduceMotion ? undefined : { duration: 0.4, ease: "easeOut", delay: 0.96 }}
        >
          <button type="button" className={styles.action} onClick={() => { track("share_open", { code: decoded.code }); setIsShareOpen(true); }}>
            分享
          </button>
        </m.div>

        {otherHistory.length > 0 ? (
          <m.section
            className={styles.historySection}
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={reduceMotion ? undefined : { duration: 0.4, ease: "easeOut", delay: 1.04 }}
          >
            <p className={styles.historyTitle}>过往测试</p>
            <ul className={styles.historyList}>
              {otherHistory.map((record) => (
                <HistoryItem key={record.ciphertext} record={record} />
              ))}
            </ul>
          </m.section>
        ) : null}

        <m.div
          className={styles.utilityWrap}
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={reduceMotion ? undefined : { duration: 0.4, ease: "easeOut", delay: 1.12 }}
        >
          <Link className={styles.action} to="/">
            再测一次
          </Link>
          <button type="button" className={styles.action} onClick={() => clearPrior()}>
            清空本地历史
          </button>
        </m.div>
      </div>

      <ShareModal
        ciphertext={decoded.ciphertext}
        typeName={personality.name}
        typeCode={decoded.code}
        hookLine={personality.excerpt}
        dimensionScores={decoded.dimensions}
        portraitUrl={portrait}
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
      />
    </PageFrame>
  );
}
