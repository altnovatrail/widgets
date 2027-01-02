// The parts of the kind's schema that say a closed box, the ways over its faces and what a
// building has outside: the scene's member, the goals, the moves and the members of the state.
import type { Json } from "../../cores/kind.js";
import { maxWords } from "../line/things.js";
import { alongNames, layings, maxEdge, maxUnit } from "./cuboid.js";
import { outsides } from "./outside.js";

type Schema = { readonly [keyword: string]: Json };

/** What each pair of faces is, for every list of them. */
const pairs =
  "front-top, the front and the top laid above it; front-right, the front and the right laid at its right; or left-top, the top and the left laid at its left";

const layingList = (description: string, minItems: number): Schema => ({
  description,
  type: "array",
  items: { description: "A pair of faces.", enum: [...layings] },
  minItems,
  maxItems: layings.length,
  uniqueItems: true,
});

/** The goal of a member true alone. */
const plain = (goal: string, description: string, asked: string): Schema => ({
  description,
  type: "object",
  properties: { [goal]: { description: asked, const: true } },
  required: [goal],
});

export const cuboidMember: Schema = {
  description: `A closed box, in place of a building, seen from the front, the right and above, and the way over its faces from its lower front corner at the left to its upper back corner at the right. Its parts are cuboid and, where a learner lays its faces flat, each pair of them, flat-<pair>, with what it writes, its short sides, sides-<pair>, and the square of its way, squares-<pair>; the two faces laid flat, flat, while a pair is; and the button way.`,
  type: "object",
  properties: {
    size: {
      description:
        "How long it is, from the left to the right, how wide, from the back to the front, and how high.",
      type: "array",
      items: { description: "Units of length.", type: "integer", minimum: 1, maximum: maxEdge },
      minItems: 3,
      maxItems: 3,
    },
    flat: {
      description:
        "A learner lays two faces flat by the move flat and draws the straight line over them by the move way. The box stands as it is where left out.",
      const: true,
    },
    unit: {
      description: `What is written after each length on the box, in the lesson's language: ${maxUnit} characters at most, as cm.`,
      type: "string",
      minLength: 1,
      maxLength: maxUnit,
      pattern: "\\S",
    },
    label: {
      description: "Its caption in the lesson's language.",
      type: "string",
      minLength: 1,
      maxLength: maxWords,
      pattern: "\\S",
    },
  },
  required: ["size"],
  unevaluatedProperties: false,
};

/** The goals by their names, each a definition of its own, "<name>-goal". */
export const cuboidGoalSchemas: Readonly<Record<string, Schema>> = {
  "shortest-goal": plain(
    "shortest",
    "How long the shortest way over the faces of a box is, a whole number: met where the card of that number is chosen. A box whose shortest way is no whole number asks the goal best.",
    "The shortest way asked.",
  ),
  "over-goal": {
    description:
      "The square of the straight way over a pair of faces laid flat, its two short sides multiplied each by itself and added: met where the card of that number is chosen, whatever is laid.",
    type: "object",
    properties: { over: { description: `The pair: ${pairs}.`, enum: [...layings] } },
    required: ["over"],
  },
  "best-goal": plain(
    "best",
    "The shortest way drawn: a pair of faces laid flat over which no way is longer than over another, and the straight line over it, as a box whose shortest way is no whole number asks. Met whatever is chosen, the key the parts of the pairs that are shortest.",
    "The pair of the shortest way asked.",
  ),
  "opened-goal": {
    description:
      "These pairs of faces laid flat and no other, any of them in sight, and the straight line drawn, as a step of a lesson asks before the question: met whatever is chosen, the key the fewest moves to it.",
    type: "object",
    properties: { opened: layingList("The pairs asked.", 1) },
    required: ["opened"],
  },
  "surface-goal": plain(
    "surface",
    "How many squares of a cube's face the building has outside, its bottom and its hollows too: met where the card of that number is chosen.",
    "The squares outside asked.",
  ),
  "outside-goal": {
    description:
      "How many dots a building has outside, its bottom too, where every cube is an ordinary die, each turned so that they are as many or as few as can be: met where the card of that number is chosen.",
    type: "object",
    properties: {
      outside: { description: "The most dots, or the fewest.", enum: [...outsides] },
    },
    required: ["outside"],
  },
};

export const flatMove: Schema = {
  description:
    "A tap on a pair of faces: laid flat and in sight, in place of the pair before, whose numbers stay; the one in sight laid back.",
  type: "object",
  properties: { flat: { description: `The pair: ${pairs}.`, enum: [...layings] } },
  required: ["flat"],
  maxProperties: 1,
};

export const waySupposed: Schema = {
  description:
    "A way over a box: along three edges; straight over the front, the top or the right and along an edge; or straight over a pair of faces, laid flat with its numbers.",
  type: "object",
  properties: { along: { description: "The way.", enum: [...alongNames] } },
  required: ["along"],
};

export const cuboidState: Readonly<Record<string, Schema>> = {
  opened: layingList("The pairs of faces laid flat so far, whose numbers are written.", 0),
  shown: {
    description: "The pair of faces that lies flat in sight, or null where none does.",
    enum: [null, ...layings],
  },
  way: {
    description: "Whether the straight line over the faces laid flat is drawn.",
    type: "boolean",
  },
};
