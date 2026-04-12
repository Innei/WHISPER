import { forwardRef } from "react";
import { motion, useAnimationControls, useReducedMotion } from "motion/react";

import type { AnswerCell, Branch, Option, Question } from "~/lib/types";
import { springs } from "~/lib/motion";
import { OptionRow } from "./OptionRow";
import * as styles from "./QuestionBlock.css";

function isSelected(answer: AnswerCell | undefined, option: Option, optionIndex: number) {
  if (!answer) {
    return false;
  }
  if (answer.kind === "skip") {
    return option.kind === "skip";
  }
  if (answer.kind === "drift") {
    return option.kind === "drift";
  }
  if (answer.kind === "see") {
    return option.kind === "see" && answer.optionIndex === optionIndex;
  }
  return option.kind === "score" && answer.optionIndex === optionIndex;
}

export const QuestionBlock = forwardRef<
  HTMLElement,
  {
    prompt: string;
    options: Option[];
    answer?: AnswerCell;
    answered: boolean;
    interactive?: boolean;
    onSelect: (option: Option, optionIndex: number) => void;
  }
>(function QuestionBlock(
  { prompt, options, answer, answered, interactive = true, onSelect },
  ref,
) {
  const controls = useAnimationControls();
  const reduceMotion = useReducedMotion();
  const targetOpacity = answered ? 0.4 : 1;

  return (
    <motion.section
      ref={ref}
      className={styles.question}
      initial={reduceMotion ? false : { opacity: 0, y: 16 }}
      animate={reduceMotion ? { opacity: targetOpacity, y: 0 } : { opacity: targetOpacity, y: 0 }}
      transition={reduceMotion ? undefined : springs.enter}
      style={{ y: 0 }}
    >
      <motion.div animate={controls}>
        <p className={styles.prompt}>{prompt}</p>
        <div className={styles.options}>
          {options.map((option, optionIndex) => (
            <OptionRow
              key={`${prompt}-${optionIndex}`}
              label={option.label}
              active={isSelected(answer, option, optionIndex)}
              disabled={!interactive}
              onSelect={() => {
                if (!reduceMotion && option.kind === "skip") {
                  void controls.start({
                    y: [0, 6, 0],
                    transition: springs.surface,
                  });
                }
                onSelect(option, optionIndex);
              }}
            />
          ))}
        </div>
      </motion.div>
    </motion.section>
  );
});
