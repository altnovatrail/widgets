// What the schema of bars says of its mode of two plans: the root's member, the operation and the
// goal, the move and the member of a state. A scene the kind refuses for its numbers — two plans
// that give each as many or never use as many things, options none of which is the answer —, for a
// supposition where the goal does not ask who gets, or for a goal the start would meet may still
// match it.
import { closed, label, move, options, type Schema, whole } from "./forms.js";
import { maxEach, maxOver, maxPlanLabel, maxWho, planAsks } from "./plans.js";

/** The root's member of the mode of two plans. */
export const plansMember: Schema = closed(
  "The mode of two plans: the same things shared out among the same who get them in two ways, each plan a strip of a group for each of them, with what is left over at its end, or what is missing.",
  {
    who: label(
      'Those who get, written before how many they are, as "Children"; whatever a plan has a group for, tables or coins of a price too.',
      maxPlanLabel,
    ),
    what: label('What is shared out, as "Sweets".', maxPlanLabel),
    shares: {
      description: "The two plans, the upper first.",
      type: "array",
      items: {
        ...closed(
          "A plan; one with nothing left over and nothing missing gives neither.",
          {
            each: whole("How many each gets.", 1, maxEach),
            left: whole("How many are left over.", 0, maxOver),
            short: whole("How many are missing.", 0, maxOver),
          },
          ["each"],
        ),
        not: {
          description: "Both left over and missing.",
          properties: {
            left: { description: "Left over." },
            short: { description: "Missing." },
          },
          required: ["left", "short"],
        },
      },
      minItems: 2,
      maxItems: 2,
    },
    options,
  },
  ["who", "what", "shares"],
);

/** The operation of the mode of two plans, by its name; suppose is the strips' too. */
export const plansOperations: { readonly [name: string]: Schema } = {
  group: closed(
    "On two plans: a tap on a button lays one more who gets in both plans at once, or one fewer. With it the strips are laid for the fewest for whom both plans have a thing; without it no one is counted, and the middle of each strip is left out, so more get than the groups its ends lay.",
    {},
  ),
};

/** The goal of the mode of two plans, by its name. */
export const plansGoals: { readonly [name: string]: Schema } = {
  plan: closed(
    "On two plans: how many get, how many things there are, how many more one gets in the larger plan, or how many more all of them together. A state meets it where the option chosen is that number, or, with none chosen, where both strips end alike.",
    {
      of: {
        description:
          'What is asked: "who", how many get; "what", the things; "each", how many more one gets; "gap", how many more all get.',
        enum: [...planAsks],
      },
    },
  ),
};

/** The move of the mode of two plans but a tap on an option and suppose. */
export const plansMoveForms: readonly Schema[] = [
  move("So many more who get in both plans, or, below 0, fewer.", "group", {
    ...whole("How many; never 0.", 1 - maxWho, maxWho - 1),
    not: { description: "No one.", const: 0 },
  }),
];

/** The member of a state of the mode of two plans but the number supposed and the option chosen. */
export const plansStateMembers: { readonly [name: string]: Schema } = {
  laid: whole("On two plans that play group, for how many the strips are laid.", 1, maxWho),
};
