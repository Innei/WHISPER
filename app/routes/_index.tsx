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
import { track } from "~/lib/telemetry";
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
                track("quiz_start", { routing: option.key });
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

      <m.footer
        className={styles.footer}
        initial={reduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={
          reduceMotion
            ? undefined
            : { duration: 0.28, ease: "easeOut", delay: heroTimings.questionDelay + 0.35 }
        }
      >
        <p className={styles.footerLine}>
          晚风集 by{" "}
          <a
            className={styles.footerLink}
            href="https://innei.in"
            target="_blank"
            rel="noreferrer"
          >
            innei
          </a>
        </p>
        <p className={styles.footerLine}>
          <a
            className={`${styles.footerLink} ${styles.githubLink}`}
            href="https://github.com/innei/WHISPER"
            target="_blank"
            rel="noreferrer"
          >
            <svg
              className={styles.githubIcon}
              viewBox="0 0 98 96"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M48.854 0C21.839 0 0 22 0 49.217c0 21.756 13.993 40.172 33.405 46.69 2.427.49 3.316-1.059 3.316-2.362 0-1.141-.08-5.052-.08-9.127-13.59 2.934-16.42-5.867-16.42-5.867-2.184-5.704-5.42-7.17-5.42-7.17-4.448-3.015.324-3.015.324-3.015 4.934.326 7.523 5.052 7.523 5.052 4.367 7.496 11.404 5.378 14.235 4.074.404-3.178 1.699-5.378 3.074-6.6-10.839-1.141-22.243-5.378-22.243-24.283 0-5.378 1.94-9.778 5.014-13.2-.485-1.222-2.184-6.275.486-13.038 0 0 4.125-1.304 13.426 5.052a46.97 46.97 0 0 1 12.214-1.63c4.125 0 8.33.571 12.213 1.63 9.302-6.356 13.427-5.052 13.427-5.052 2.67 6.763.97 11.816.485 13.038 3.155 3.422 5.015 7.822 5.015 13.2 0 18.905-11.404 23.06-22.324 24.283 1.78 1.548 3.316 4.481 3.316 9.126 0 6.6-.08 11.897-.08 13.526 0 1.304.89 2.853 3.316 2.364 19.412-6.52 33.405-24.935 33.405-46.691C97.707 22 75.788 0 48.854 0z"
                fill="currentColor"
              />
            </svg>
            GitHub
          </a>
        </p>
      </m.footer>
    </PageFrame>
  );
}
