// The parts of the schema of balance that a weighing of the learner's own takes: the member alike of
// a scene, the forms of its goal, its moves and its state, which schema.ts lays among the kind's.
import type { Json } from "../../cores/kind.js";
import { lookForms, maxLetter, pictures } from "../line/things.js";
import { maxAlike, maxLog, minAlike, odds } from "./alike.js";
import { tilts } from "./scene.js";
import { places } from "./trial.js";

type Schema = { readonly [keyword: string]: Json };

/** The most things a pan of a weighing takes. */
const most = maxAlike / 2;

const thing = (description: string): Schema => ({
  description,
  type: "integer",
  minimum: 1,
  maximum: maxAlike,
});

const pan = (description: string, least: number): Schema => ({
  description,
  type: "array",
  items: thing("A thing, by its place among the letters."),
  minItems: least,
  maxItems: most,
  uniqueItems: true,
});

const goal = (member: string, description: string, count: string, maximum: number): Schema => ({
  description,
  type: "object",
  properties: { [member]: { description: count, type: "integer", minimum: 1, maximum } },
  required: [member],
});

/** The look of things alike: the forms of a thing but a card, whose number is no letter, and a name. */
const looks = (): Json => {
  const [bead, shape] = lookForms(pictures);
  return [
    bead as Schema,
    shape as Schema,
    {
      description: "A picture of the set.",
      type: "object",
      properties: { picture: { description: "The picture.", enum: [...pictures] } },
      required: ["picture"],
    },
  ];
};

/** The member alike of a scene. */
export const alikeSchema: Schema = {
  description:
    'Things that look alike, one of them heavier or lighter than the rest, which weigh the same, and an empty balance on which the learner weighs them, in place of the scene\'s things and balances. A thing is the part "thing-<n>", by its place among the letters from 1. A tap puts one beside the balance on the pan with fewer, the left on a tie, and takes one on a pan off it; the button "Weigh", the part "weigh", weighs pans that hold as many. The balance answers against the learner: with the answer after which the most weighings are still needed, of equal ones the one that leaves the most things possible, and level before a tilt. The things stay on the pans for the answer to be seen, and the next one tapped empties the pans and starts another weighing. The log under the balance writes each weighing with its answer, the part "log-<n>", and marks none of the things.',
  type: "object",
  properties: {
    look: {
      description: "How each of the things looks: a bead, a shape or a picture with no name.",
      oneOf: looks(),
      unevaluatedProperties: false,
    },
    letters: {
      description: `Each thing's letter, in the lesson's language, as "A", written on it: ${minAlike} to ${maxAlike} letters, each once, a thing for each.`,
      type: "array",
      items: {
        description: `A letter of 1 to ${maxLetter} characters, not only spaces.`,
        type: "string",
        minLength: 1,
        maxLength: maxLetter,
        pattern: "\\S",
      },
      minItems: minAlike,
      maxItems: maxAlike,
      uniqueItems: true,
    },
    odd: { description: "Which way the one differs from the rest.", enum: [...odds] },
    log: {
      description:
        "How many weighings the log has room for, a line each from the first step: past it none is made.",
      type: "integer",
      minimum: 1,
      maximum: maxLog,
    },
  },
  required: ["look", "letters", "odd", "log"],
  unevaluatedProperties: false,
};

/** The goals of a weighing of the learner's own, by their names under $defs. */
export const alikeGoalSchemas: Readonly<Record<string, Schema>> = {
  "laid-goal": goal(
    "laid",
    "So many things laid on each pan, whichever they are. A state meets it where each pan holds as many, weighed or not; the key is the fewest moves to it.",
    "How many on each pan, at most half of the things.",
    most,
  ),
  "weighed-goal": goal(
    "weighed",
    "How many things can still be the one, whatever the balance answers, once so many on each pan are weighed. A state meets it where the first weighing of its log was of so many; the key is that number, those on a pan or those beside the balance, whichever are more, read off the scene with no search.",
    "How many on each pan, at most half of the things.",
    most,
  ),
  "possible-goal": goal(
    "possible",
    'Weighings until at most so many things can still be the one, with 1 the one found. A state meets it where its log leaves so many; the key is the fewest weighings that are sure whatever the balance answers, by the core of games, or "unreachable" where the log has no room for them.',
    "How many can still be the one, fewer than the things.",
    maxAlike - 1,
  ),
};

/** The moves of a weighing of the learner's own. */
export const alikeMoves: readonly Schema[] = [
  {
    description:
      "One of the things alike put on a pan, or beside the balance, from wherever it lies; after a weighing the pans are emptied first.",
    type: "object",
    properties: {
      put: thing("The thing, by its place among the letters."),
      on: { description: "Where it is put.", enum: [...places] },
    },
    required: ["put", "on"],
  },
  {
    description: "What lies on the pans weighed, as many on each; or things laid there at once.",
    type: "object",
    properties: {
      weigh: {
        description: "What lies there, or the things laid.",
        oneOf: [
          { description: "What lies there.", const: true },
          {
            description: "The things on each pan, as many on one as on the other.",
            type: "object",
            properties: {
              left: pan("The left pan.", 1),
              right: pan("The right pan.", 1),
            },
            required: ["left", "right"],
          },
        ],
        unevaluatedProperties: false,
      },
    },
    required: ["weigh"],
  },
];

/** The state of a weighing of the learner's own. */
export const alikeState: Schema = {
  description:
    "Where the learner weighs things alike, those on each pan, in the order of their letters, and the weighings made.",
  type: "object",
  properties: {
    left: pan("The left pan.", 0),
    right: pan("The right pan.", 0),
    weighed: {
      description:
        "Whether the pans still hold the last weighing of the log: true from the weighing until the next thing is put, which empties them.",
      type: "boolean",
    },
    log: {
      description: "The weighings made, the first first.",
      type: "array",
      items: {
        description: "A weighing: its pans and the balance's answer.",
        type: "object",
        properties: {
          left: pan("The left pan.", 1),
          right: pan("The right pan.", 1),
          tilt: { description: "The lower pan, or level.", enum: [...tilts] },
        },
        required: ["left", "right", "tilt"],
        unevaluatedProperties: false,
      },
      maxItems: maxLog,
    },
  },
  required: ["left", "right", "weighed", "log"],
};
