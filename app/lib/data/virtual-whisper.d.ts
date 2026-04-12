declare module "virtual:whisper/data" {
  import type {
    Branch,
    PersonalityContent,
    Question,
    QuestionVariant,
    Routing,
    RoutingOption,
    TypeCode,
  } from "~/lib/types";

  export const questions: Question[];
  export const questionsById: Record<number, Question>;
  export const branches: Branch[];
  export const branchesById: Record<string, Branch>;
  export const branchSlotIds: string[];
  export const routingOptions: RoutingOption[];
  export const personalityByCode: Record<TypeCode, PersonalityContent>;
  export const exactTransitionLines: Partial<
    Record<`${TypeCode}->${TypeCode}`, string>
  >;
  export const rationaleByStep: Record<string, Record<number, string>>;

  export function resolveQuestionContent(
    item: Question | Branch,
    routing: Routing | null,
  ): {
    prompt: string;
    options: import("~/lib/types").Option[];
  };
}
