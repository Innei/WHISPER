import { motion, useReducedMotion } from "motion/react";
import { useNavigate } from "react-router";

import type { Route } from "./+types/_index";
import { OptionRow } from "~/components/OptionRow";
import { PageFrame } from "~/components/PageFrame";
import { routingOptions } from "~/lib/data/questions";
import { encodeQuizState } from "~/lib/logic/codec";
import { springs } from "~/lib/motion";
import { useQuizStore } from "~/stores/useQuizStore";
import * as styles from "./_index.css";

export function meta(_: Route.MetaArgs) {
  return [
    { title: "WHISPER · 晚风集" },
    {
      name: "description",
      content: "测最近的你，不测永远的你。",
    },
  ];
}

export default function Index() {
  const navigate = useNavigate();
  const setRouting = useQuizStore((state) => state.setRouting);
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
      <motion.section
        className={styles.titleBlock}
        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={
          reduceMotion
            ? undefined
            : { duration: heroTimings.pageDuration, ease: "easeOut" }
        }
      >
        <motion.h1 className={styles.title}>晚风集</motion.h1>
        <div className={styles.ruleWrap}>
          <motion.div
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
      </motion.section>

      <motion.p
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
      </motion.p>

      <motion.section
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
      </motion.section>
    </PageFrame>
  );
}
