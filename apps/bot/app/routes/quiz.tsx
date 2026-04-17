import { m, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";

import type { Route } from "./+types/quiz";
import { PageFrame } from "~/components/PageFrame";
import { QuestionBlock } from "~/components/QuestionBlock";
import { resolveQuestionContent } from "virtual:whisper/data";
import {
  answerCellFromOption,
  buildQuizFlow,
  buildRawAnswers,
  isQuizComplete,
} from "~/lib/logic/branching";
import { decodeQuizState, encode, encodeQuizState } from "~/lib/logic/codec";
import { springs } from "~/lib/motion";
import { buildMeta } from "~/lib/seo";
import { springScrollToElement } from "~/lib/springScroll";
import { isBranchStep, isQuestionStep } from "~/lib/types";
import { track } from "~/lib/telemetry";
import { useQuizStore } from "~/stores/useQuizStore";
import * as styles from "./quiz.css";

const QUIZ_STATE_QUERY_KEY = "state";
const QUESTION_TOP_VISUAL_ANCHOR_RATIO = 0.22;
const QUESTION_TOP_VISUAL_ANCHOR_MIN = 96;
const QUESTION_TOP_VISUAL_ANCHOR_MAX = 176;
const PROGRESSIVE_BLUR_LAYERS = [
  styles.progressiveBlurLayer1,
  styles.progressiveBlurLayer2,
  styles.progressiveBlurLayer3,
  styles.progressiveBlurLayer4,
  styles.progressiveBlurLayer5,
  styles.progressiveBlurLayer6,
  styles.progressiveBlurLayer7,
] as const;

export function meta(_: Route.MetaArgs) {
  return buildMeta({
    title: "WHISPER · 测试中",
    description: "最近的你，更像哪一种时刻？请顺着此刻把这次测试做完。",
    pathname: "/quiz",
    robots: "noindex,nofollow",
  });
}

export default function Quiz() {
  const reduceMotion = useReducedMotion();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const routing = useQuizStore((state) => state.routing);
  const trunkAnswers = useQuizStore((state) => state.trunkAnswers);
  const branchAnswers = useQuizStore((state) => state.branchAnswers);
  const triggeredBranchIds = useQuizStore((state) => state.triggeredBranchIds);
  const cursor = useQuizStore((state) => state.cursor);
  const restore = useQuizStore((state) => state.restore);
  const answerTrunk = useQuizStore((state) => state.answerTrunk);
  const answerBranch = useQuizStore((state) => state.answerBranch);
  const advance = useQuizStore((state) => state.advance);

  const storeRuntime = useMemo(
    () => ({
      routing,
      trunkAnswers,
      branchAnswers,
      triggeredBranchIds,
      cursor,
    }),
    [branchAnswers, cursor, routing, trunkAnswers, triggeredBranchIds],
  );
  const queryState = searchParams.get(QUIZ_STATE_QUERY_KEY);
  const queryRuntime = useMemo(
    () => (queryState ? decodeQuizState(queryState) : null),
    [queryState],
  );
  const isHydratingFromQuery = Boolean(queryRuntime && !routing);
  const runtime = queryRuntime && !routing ? queryRuntime : storeRuntime;

  const flow = useMemo(() => buildQuizFlow(runtime), [runtime]);
  const activeStepIdRef = useRef<string | null>(null);
  const stepRefs = useRef<Record<string, HTMLElement | null>>({});
  const activeIndex = flow.findIndex((step) =>
    isQuestionStep(step)
      ? !runtime.trunkAnswers[step.question.id]
      : !runtime.branchAnswers[step.question.id],
  );
  const currentStep = activeIndex >= 0 ? flow[activeIndex] : null;
  const answeredCount = activeIndex >= 0 ? activeIndex : flow.length;
  const progressCurrent = currentStep?.ordinal ?? flow.length;
  const progressTotal = flow.length;
  const progressRatio = progressTotal > 0 ? answeredCount / progressTotal : 0;

  useEffect(() => {
    if (!queryRuntime || routing) {
      return;
    }
    restore(queryRuntime);
  }, [queryRuntime, restore, routing]);

  useEffect(() => {
    if (!storeRuntime.routing) {
      return;
    }

    const encodedState = encodeQuizState(storeRuntime);
    if (queryState === encodedState) {
      return;
    }

    const nextSearchParams = new URLSearchParams(searchParams);
    nextSearchParams.set(QUIZ_STATE_QUERY_KEY, encodedState);
    setSearchParams(nextSearchParams, { replace: true, preventScrollReset: true });
  }, [queryState, searchParams, setSearchParams, storeRuntime]);

  useEffect(() => {
    if (!runtime.routing) {
      return;
    }
    if (!isQuizComplete(runtime) || currentStep) {
      return;
    }

    const ciphertext = encode(buildRawAnswers(runtime));
    track("quiz_complete", { routing: runtime.routing });
    navigate(`/result/${ciphertext}`, { replace: true });
  }, [currentStep, navigate, runtime]);

  useEffect(() => {
    const previousStepId = activeStepIdRef.current;
    const nextStepId = currentStep?.id ?? null;
    activeStepIdRef.current = nextStepId;
    if (!nextStepId || !previousStepId || previousStepId === nextStepId) {
      return;
    }
    const element = stepRefs.current[nextStepId];
    if (!element) {
      return;
    }
    const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
    const visualAnchor = Math.min(
      QUESTION_TOP_VISUAL_ANCHOR_MAX,
      Math.max(QUESTION_TOP_VISUAL_ANCHOR_MIN, viewportHeight * QUESTION_TOP_VISUAL_ANCHOR_RATIO),
    );

    if (reduceMotion) {
      const targetTop = Math.max(
        0,
        window.scrollY + element.getBoundingClientRect().top - visualAnchor,
      );
      window.scrollTo(0, targetTop);
      return;
    }

    const animation = springScrollToElement(element, -visualAnchor);
    return () => {
      animation?.stop();
    };
  }, [currentStep, flow, reduceMotion]);

  if (!runtime.routing) {
    return (
      <PageFrame>
        <p className={styles.prompt}>测试尚未开始。请选择一个进入时刻，再回到这里。</p>
        <p className={styles.hint}>
          <Link to="/">回到首页</Link>
        </p>
      </PageFrame>
    );
  }

  if (!currentStep && !flow.length) {
    return (
      <PageFrame>
        <p className={styles.prompt}>正在整理这一次作答留下的轨迹。</p>
      </PageFrame>
    );
  }

  return (
    <PageFrame>
      <div className={styles.viewportEffects} aria-hidden="true">
        <div className={`${styles.progressiveBlur} ${styles.progressiveBlurTop}`}>
          {PROGRESSIVE_BLUR_LAYERS.map((className, index) => (
            <div key={`top-blur-${index}`} className={className} />
          ))}
          <div className={styles.progressiveBlurGradient} />
        </div>
        <div className={`${styles.progressiveBlur} ${styles.progressiveBlurBottom}`}>
          {PROGRESSIVE_BLUR_LAYERS.map((className, index) => (
            <div key={`bottom-blur-${index}`} className={className} />
          ))}
          <div className={styles.progressiveBlurGradient} />
        </div>
      </div>

      <p className={styles.progress}>第 {progressCurrent} 题 / 共 {progressTotal} 题</p>

      <aside
        className={styles.floatingProgress}
        aria-label={`答题进度：第 ${progressCurrent} 题，共 ${progressTotal} 题`}
      >
        <div className={styles.floatingProgressRing}>
          <svg
            className={styles.floatingProgressSvg}
            viewBox="0 0 72 72"
            aria-hidden="true"
          >
            <circle
              className={styles.floatingProgressTrack}
              cx="36"
              cy="36"
              r="30"
            />
            <m.circle
              className={styles.floatingProgressArc}
              cx="36"
              cy="36"
              r="30"
              initial={false}
              animate={{ pathLength: progressRatio }}
              transition={reduceMotion ? { duration: 0 } : springs.surface}
            />
          </svg>
          <div className={styles.floatingProgressInner}>
            <span className={styles.floatingProgressCurrent}>{progressCurrent}</span>
            <span className={styles.floatingProgressTotal}>/ {progressTotal}</span>
          </div>
        </div>
      </aside>

      <section className={styles.flow}>
        {flow.map((step, index) => {
          const stepAnswer =
            isQuestionStep(step)
              ? runtime.trunkAnswers[step.question.id]
              : runtime.branchAnswers[step.question.id];
          const resolved = resolveQuestionContent(step.question, runtime.routing);
          const active = currentStep?.id === step.id;

          return (
            <QuestionBlock
              key={step.id}
              ref={(node) => {
                stepRefs.current[step.id] = node;
              }}
              prompt={resolved.prompt}
              options={resolved.options}
              answer={stepAnswer}
              active={active}
              interactive={
                !isHydratingFromQuery && index <= (activeIndex >= 0 ? activeIndex : flow.length)
              }
              onSelect={(option, optionIndex) => {
                const cell = answerCellFromOption(option, optionIndex);
                if (isQuestionStep(step)) {
                  answerTrunk(step.question.id, cell);
                } else if (isBranchStep(step)) {
                  answerBranch(step.question.id, cell);
                }
                if (index === activeIndex) {
                  advance();
                }
              }}
            />
          );
        })}
      </section>

      <p className={styles.hint}>题目会根据你的主线选择插入追问，因此总题数会轻微浮动。</p>
    </PageFrame>
  );
}
