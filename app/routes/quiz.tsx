import { useEffect, useMemo, useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";

import type { Route } from "./+types/quiz";
import { PageFrame } from "~/components/PageFrame";
import { QuestionBlock } from "~/components/QuestionBlock";
import { resolveQuestionContent } from "~/lib/data/questions";
import {
  answerCellFromOption,
  buildQuizFlow,
  buildRawAnswers,
  isQuizComplete,
} from "~/lib/logic/branching";
import { decodeQuizState, encode, encodeQuizState } from "~/lib/logic/codec";
import { isBranchStep, isQuestionStep } from "~/lib/types";
import { useQuizStore } from "~/stores/useQuizStore";
import * as styles from "./quiz.css";

const QUIZ_STATE_QUERY_KEY = "state";

export function meta(_: Route.MetaArgs) {
  return [{ title: "WHISPER · 测试中" }];
}

export default function Quiz() {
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
  const progressCurrent = currentStep?.ordinal ?? flow.length;
  const progressTotal = flow.length;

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
    setSearchParams(nextSearchParams, { replace: true });
  }, [queryState, searchParams, setSearchParams, storeRuntime]);

  useEffect(() => {
    if (!runtime.routing) {
      return;
    }
    if (!isQuizComplete(runtime) || currentStep) {
      return;
    }

    const ciphertext = encode(buildRawAnswers(runtime));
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
    element.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [currentStep, flow]);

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
      <p className={styles.progress}>第 {progressCurrent} 题 / 共 {progressTotal} 题</p>

      <section className={styles.flow}>
        {flow.map((step, index) => {
          const stepAnswer =
            isQuestionStep(step)
              ? runtime.trunkAnswers[step.question.id]
              : runtime.branchAnswers[step.question.id];
          const resolved = resolveQuestionContent(step.question, runtime.routing);
          const answered = Boolean(stepAnswer) && index < (activeIndex >= 0 ? activeIndex : flow.length);

          return (
            <QuestionBlock
              key={step.id}
              ref={(node) => {
                stepRefs.current[step.id] = node;
              }}
              prompt={resolved.prompt}
              options={resolved.options}
              answer={stepAnswer}
              answered={answered}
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
