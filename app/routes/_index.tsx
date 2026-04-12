import { m, useReducedMotion } from "motion/react";
import { Link, useNavigate } from "react-router";

import type { Route } from "./+types/_index";
import { OptionRow } from "~/components/OptionRow";
import { PageFrame } from "~/components/PageFrame";
import { routingOptions } from "virtual:whisper/data";
import { decode, encodeQuizState } from "~/lib/logic/codec";
import { getPersonality } from "~/lib/logic/scoring";
import { springs } from "~/lib/motion";
import { buildMeta, HOME_DESCRIPTION } from "~/lib/seo";
import type { PriorRecord } from "~/lib/types";
import { usePriorStore } from "~/stores/usePriorStore";
import { useQuizStore } from "~/stores/useQuizStore";
import * as styles from "./_index.css";

export function meta(_: Route.MetaArgs) {
  return buildMeta({
    title: "WHISPER · 晚风集",
    description: HOME_DESCRIPTION,
    pathname: "/",
  });
}

function HistoryItem({ record }: { record: PriorRecord }) {
  const decoded = decode(record.ciphertext);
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

export default function Index() {
  const navigate = useNavigate();
  const setRouting = useQuizStore((state) => state.setRouting);
  const history = usePriorStore((state) => state.history);
  const reduceMotion = useReducedMotion();
  const heroTimings = {
    pageDuration: 0.42,
    ruleDelay: 0.5,
    ruleDuration: 0.55,
    epigraphDelay: 1.02,
    questionDelay: 1.22,
  } as const;

  return (
    <PageFrame>
      <m.section
        className={styles.titleBlock}
        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={
          reduceMotion
            ? undefined
            : { duration: heroTimings.pageDuration, ease: "easeOut" }
        }
      >
        <m.h1 className={styles.title}>晚风集</m.h1>
        <div className={styles.ruleWrap}>
          <m.div
            className={styles.rule}
            initial={reduceMotion ? false : { scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={
              reduceMotion
                ? undefined
                : {
                    duration: heroTimings.ruleDuration,
                    ease: "easeInOut",
                    delay: heroTimings.ruleDelay,
                  }
            }
          />
        </div>
        <p className={styles.subtitle}>二十四种独处</p>
      </m.section>

      <m.p
        className={styles.epigraph}
        initial={reduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={
          reduceMotion
            ? undefined
            : { duration: 0.28, ease: "easeOut", delay: heroTimings.epigraphDelay }
        }
      >
        有些状态你没跟任何人说过。
      </m.p>

      <m.section
        className={styles.questionBlock}
        initial={reduceMotion ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={
          reduceMotion
            ? undefined
            : { ...springs.enter, delay: heroTimings.questionDelay }
        }
      >
        <p className={styles.prompt}>最近的你，更像哪一种时刻？</p>

        <section className={styles.list} aria-label="起始场景">
          {routingOptions.map((option) => (
            <OptionRow
              key={option.key}
              label={option.label}
              onSelect={() => {
                setRouting(option.key);
                navigate(
                  `/quiz?state=${encodeQuizState({
                    routing: option.key,
                    trunkAnswers: {},
                    branchAnswers: {},
                  })}`,
                );
              }}
            />
          ))}
        </section>
      </m.section>

      {history.length > 0 ? (
        <m.section
          className={styles.historySection}
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={
            reduceMotion
              ? undefined
              : { duration: 0.28, ease: "easeOut", delay: heroTimings.questionDelay + 0.2 }
          }
        >
          <p className={styles.historyTitle}>过往测试</p>
          <ul className={styles.historyList}>
            {history.map((record) => (
              <HistoryItem key={record.ciphertext} record={record} />
            ))}
          </ul>
        </m.section>
      ) : null}
    </PageFrame>
  );
}
