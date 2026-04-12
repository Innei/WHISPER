import { exactTransitionLines } from "~/lib/data/transitions";
import { getPersonality } from "~/lib/logic/scoring";
import type { PriorRecord, Result } from "~/lib/types";
import { familyOfVisible, visibleOf } from "~/lib/types";
import { decode } from "~/lib/logic/codec";

const SAME_FAMILY_FALLBACKS = {
  "light-near":
    "上次你是「{{prior}}」，这次你是「{{current}}」。都是朝向光的，都靠着人，只是今天的状态不一样了。",
  "light-far":
    "上次你是「{{prior}}」，这次你是「{{current}}」。还是往远处走，还是朝着光，只是走法变了。",
  "shadow-near":
    "上次你是「{{prior}}」，这次你是「{{current}}」。都是暗的底色，都还靠着人，细节不一样了。",
  "shadow-far":
    "上次你是「{{prior}}」，这次你是「{{current}}」。还是在远处，还是暗的，但你换了一种待法。",
} as const;

const CROSS_FALLBACKS = {
  "light-near->light-far":
    "上次你是「{{prior}}」，这次你是「{{current}}」。还是朝向光的，只是你想一个人走了。",
  "light-far->light-near":
    "上次你是「{{prior}}」，这次你是「{{current}}」。还是朝向光的，只是你靠近人了。",
  "light->shadow":
    "上次你是「{{prior}}」，这次你是「{{current}}」。天色暗了一点，但你还在。",
  "shadow->light":
    "上次你是「{{prior}}」，这次你是「{{current}}」。你从暗的地方，走到了亮一点的地方。",
  "shadow-near->shadow-far":
    "上次你是「{{prior}}」，这次你是「{{current}}」。你离人远了一些，也更安静了。",
  "shadow-far->shadow-near":
    "上次你是「{{prior}}」，这次你是「{{current}}」。你靠过来了一点，还是带着暗的底色。",
  "near->far":
    "上次你是「{{prior}}」，这次你是「{{current}}」。你想一个人待一会儿了。",
  "far->near":
    "上次你是「{{prior}}」，这次你是「{{current}}」。你走近了，不管是什么驱动你来的。",
} as const;

const HIDDEN_FALLBACKS = {
  "visible->hidden":
    "上次你是「{{prior}}」，这次你是「{{current}}」。这次你藏了更多，没关系，我知道就好。",
  "hidden->visible":
    "上次你是「{{prior}}」，这次你是「{{current}}」。你说出来的东西，比上次多了一点。",
  "hidden->hidden-same":
    "还是那片没开灯的地方，只是你换了个姿势。上次「{{prior}}」，这次「{{current}}」。",
  "hidden->hidden-cross":
    "还是那种没开灯的状态，但这次你换了一个房间。上次「{{prior}}」，这次「{{current}}」。",
} as const;

const UNIVERSAL_FALLBACK =
  "上次是「{{prior}}」，这次是「{{current}}」。你变了，或者你没变，只是换了一个角度被看见。";

function renderTemplate(template: string, prior: string, current: string) {
  return template
    .replaceAll("{{prior}}", prior)
    .replaceAll("{{current}}", current);
}

export function resolvePrior(record: PriorRecord | null) {
  if (!record) {
    return null;
  }
  const decoded = decode(record.ciphertext);
  return "retired" in decoded ? null : decoded;
}

export function buildTransitionLine(prior: Result, current: Result) {
  if (prior.ciphertext === current.ciphertext || prior.code === current.code) {
    return "";
  }

  const priorName = getPersonality(prior.code)?.name ?? prior.code;
  const currentName = getPersonality(current.code)?.name ?? current.code;
  const exact = exactTransitionLines[`${prior.code}->${current.code}`];

  if (exact) {
    return exact;
  }

  if (!prior.isHidden && !current.isHidden) {
    const priorFamily = familyOfVisible(visibleOf(prior.code));
    const currentFamily = familyOfVisible(visibleOf(current.code));

    if (priorFamily === currentFamily) {
      return renderTemplate(SAME_FAMILY_FALLBACKS[priorFamily], priorName, currentName);
    }

    const priorLight = prior.visibleOrigin.startsWith("L");
    const currentLight = current.visibleOrigin.startsWith("L");
    const priorNear = prior.visibleOrigin[1] === "N";
    const currentNear = current.visibleOrigin[1] === "N";

    if (priorFamily === "light-near" && currentFamily === "light-far") {
      return renderTemplate(CROSS_FALLBACKS["light-near->light-far"], priorName, currentName);
    }
    if (priorFamily === "light-far" && currentFamily === "light-near") {
      return renderTemplate(CROSS_FALLBACKS["light-far->light-near"], priorName, currentName);
    }
    if (priorFamily === "shadow-near" && currentFamily === "shadow-far") {
      return renderTemplate(
        CROSS_FALLBACKS["shadow-near->shadow-far"],
        priorName,
        currentName,
      );
    }
    if (priorFamily === "shadow-far" && currentFamily === "shadow-near") {
      return renderTemplate(
        CROSS_FALLBACKS["shadow-far->shadow-near"],
        priorName,
        currentName,
      );
    }
    if (priorLight && !currentLight) {
      return renderTemplate(CROSS_FALLBACKS["light->shadow"], priorName, currentName);
    }
    if (!priorLight && currentLight) {
      return renderTemplate(CROSS_FALLBACKS["shadow->light"], priorName, currentName);
    }
    if (priorNear && !currentNear) {
      return renderTemplate(CROSS_FALLBACKS["near->far"], priorName, currentName);
    }
    if (!priorNear && currentNear) {
      return renderTemplate(CROSS_FALLBACKS["far->near"], priorName, currentName);
    }
  }

  if (!prior.isHidden && current.isHidden) {
    return renderTemplate(HIDDEN_FALLBACKS["visible->hidden"], priorName, currentName);
  }
  if (prior.isHidden && !current.isHidden) {
    return renderTemplate(HIDDEN_FALLBACKS["hidden->visible"], priorName, currentName);
  }
  if (prior.isHidden && current.isHidden) {
    const priorFamily = familyOfVisible(visibleOf(prior.code));
    const currentFamily = familyOfVisible(visibleOf(current.code));
    return renderTemplate(
      priorFamily === currentFamily
        ? HIDDEN_FALLBACKS["hidden->hidden-same"]
        : HIDDEN_FALLBACKS["hidden->hidden-cross"],
      priorName,
      currentName,
    );
  }

  return renderTemplate(UNIVERSAL_FALLBACK, priorName, currentName);
}
