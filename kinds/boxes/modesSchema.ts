// What the schema of boxes says of its two modes beside the bag, things shared out and heaps: the
// root's members, the goals, the moves and the members of a state, and which of them each mode
// takes. A scene the kind refuses for its numbers — things that make no such number sure, a row
// whose fullest box the total does not hold, a total too small for different numbers in every box or
// large enough to use them all — may still match it.
import type { Json } from "../../cores/kind.js";
import { FIVE, heapsMoves, maxHeaps, maxTotal, minHeaps } from "./heaps.js";
import { maxLabel, moveNames } from "./scene.js";
import { maxBoxes, maxName, maxThings, minBoxes, minThings, spreadMoves } from "./spread.js";

type Schema = { readonly [keyword: string]: Json };

const whole = (description: string, minimum: number, maximum: number): Schema => ({
  description,
  type: "integer",
  minimum,
  maximum,
});

const closed = (
  description: string,
  properties: Schema,
  required: readonly string[] = Object.keys(properties),
): Schema => ({
  description,
  type: "object",
  properties,
  required: [...required],
  unevaluatedProperties: false,
});

/** The words of a button, an object of one label. */
export const buttonSchema = (description: string): Schema =>
  closed(description, {
    label: {
      description: "The words on the button, in the lesson's language.",
      type: "string",
      minLength: 1,
      maxLength: maxLabel,
    },
  });

/** The root's members of the two modes. */
export const modesMembers: { readonly [name: string]: Schema } = {
  spread: closed(
    "The mode of things shared out: things alike put into boxes, one into every box or one into the next, always as evenly as they can be.",
    {
      things: whole(
        "How many things the hand holds at the start; as many as the learner takes where left out.",
        minThings,
        maxThings,
      ),
      boxes: {
        description: "The boxes: how many, or the names written on them, one for each.",
        oneOf: [
          whole("How many boxes, with no names.", minBoxes, maxBoxes),
          {
            description: "A name for each box, from the first.",
            type: "array",
            items: {
              description: "A name, in the lesson's language, a long word cut short.",
              type: "string",
              minLength: 1,
              maxLength: maxName,
            },
            minItems: minBoxes,
            maxItems: maxBoxes,
          },
        ],
      },
    },
    ["boxes"],
  ),
  heaps: closed(
    "The mode of heaps: a total of things alike to lie in boxes, none empty and no two alike, the boxes from the emptiest to the fullest.",
    {
      total: whole("How many things all the boxes hold together.", 1, maxTotal),
      boxes: whole("How many boxes.", minHeaps, maxHeaps),
      fives: {
        description: "Whether a tap may move five things at once too; one alone where left out.",
        type: "boolean",
      },
    },
    ["total", "boxes"],
  ),
  round: buttonSchema(
    "The button that puts one thing into every box, where a scene of things shared out plays round.",
  ),
  put: buttonSchema(
    "The button that puts one thing into the next box, where a scene of things shared out plays put.",
  ),
};

/** The goals of the two modes, by their names. */
export const modesGoals: { readonly [name: string]: Schema } = {
  fullest: {
    description:
      "How many things the fullest box holds: least, the fewest it can — of things shared out, what some box holds however they lie —, or, of heaps alone, most.",
    enum: ["least", "most"],
  },
  rounds: {
    description: "On things shared out: how often every box gets one.",
    const: true,
  },
  enough: whole(
    "On things shared out: the fewest things that make some box hold this many however they lie.",
    2,
    maxThings,
  ),
  emptiest: { description: "On heaps: the most the emptiest box can hold.", const: "most" },
  used: {
    description:
      "On heaps more than the total fills: the most boxes that hold things, no two alike; the others stay empty.",
    const: "most",
  },
  under: whole(
    "On heaps: the most things the boxes hold together with this many in the fullest.",
    1,
    maxTotal,
  ),
  over: whole(
    "On heaps: the fewest things the boxes hold together with this many in the emptiest, past the total too.",
    1,
    maxTotal,
  ),
};

/** Things put into a box or taken out of it, by its place. */
const shifted = (description: string): Schema =>
  closed(description, {
    box: whole("The box, by its place from 1, the emptiest.", 1, maxHeaps),
    count: {
      description: "How many things: one, or five where the scene lets a tap move five.",
      enum: [1, FIVE],
    },
  });

const only = (name: string, description: string, value: Schema): Schema => ({
  description,
  type: "object",
  properties: { [name]: value },
  required: [name],
});

const supposed = (name: string, description: string): Schema =>
  only(name, description, whole("How many things.", 1, maxTotal));

/** The moves of the two modes but a tap on an option, which every mode's is. */
export const modesMoveForms: readonly Schema[] = [
  only("round", "One thing into every box, so many times.", whole("How many times.", 1, maxThings)),
  only(
    "put",
    "Things one after another, each into the next box.",
    whole("How many things.", 1, maxThings),
  ),
  only("give", "Things put into a box of heaps.", shifted("The box and how many.")),
  only("take", "Things taken out of a box of heaps.", shifted("The box and how many.")),
  only(
    "suppose",
    "What a fork's option supposes: of things shared out, how many the fullest box holds; of heaps, the row of numbers one after another by its fullest box or its emptiest.",
    {
      description: "The box and how many things it holds.",
      oneOf: [
        supposed("fullest", "The fullest box."),
        supposed("emptiest", "The emptiest box, of heaps alone."),
      ],
      unevaluatedProperties: false,
    },
  ),
];

/** The members of a state of the two modes but the option chosen, which every mode's has. */
export const modesStateMembers: { readonly [name: string]: Schema } = {
  rounds: whole("On things shared out, how many lie in every box.", 0, maxThings),
  more: whole("On things shared out, how many boxes hold one more.", 0, maxBoxes - 1),
  supposed: {
    description:
      "On things shared out that play suppose, how many the fullest box is supposed to hold, or null.",
    anyOf: [
      whole("How many things.", 1, maxThings),
      { description: "Nothing supposed.", type: "null" },
    ],
  },
  heaps: {
    description:
      "On heaps, how many things each box holds, from the emptiest to the fullest, so that the same heaps are one JSON.",
    type: "array",
    items: whole("How many things a box holds.", 0, maxTotal),
    minItems: minHeaps,
    maxItems: maxHeaps,
  },
};

/** Members named in a condition, each by its description alone. */
const named = (names: readonly string[]): Schema =>
  Object.fromEntries(names.map((name) => [name, { description: `The member ${name}.` }]));

/** A mode by its root member: the members of the others it lacks, its moves and its goals. */
const mode = (
  name: string,
  foreign: readonly string[],
  moves: readonly string[],
  goals: Schema,
): Schema => ({
  description: `A scene of ${name}, its moves and its goals.`,
  properties: {
    [name]: { description: `The member ${name}.` },
    moves: {
      description: `The moves of ${name}.`,
      type: "array",
      items: { description: "A move of the mode.", enum: [...moves] },
    },
    goal: {
      description: `The goals of ${name}.`,
      type: "object",
      properties: goals,
      unevaluatedProperties: false,
    },
  },
  required: [name],
  not: {
    description: "A member of another mode.",
    anyOf: foreign.map((other) => ({
      description: `With ${other}.`,
      properties: named([other]),
      required: [other],
    })),
  },
});

/** The three modes, one of which each scene is. */
export const modeForms: readonly Schema[] = [
  mode("bag", ["spread", "heaps", "round", "put"], moveNames, named(["unlucky", "sure"])),
  mode("spread", ["bag", "heaps", "draw"], spreadMoves, {
    fullest: { description: "The fewest the fullest box can hold.", const: "least" },
    ...named(["rounds", "enough"]),
  }),
  mode(
    "heaps",
    ["bag", "spread", "draw", "round", "put"],
    heapsMoves,
    named(["fullest", "emptiest", "used", "under", "over"]),
  ),
];

/** A scene that names a move among those a tap plays. */
export const plays = (name: string): Schema => ({
  description: `A scene that plays ${name}.`,
  properties: {
    moves: {
      description: `With ${name}.`,
      contains: { description: `${name}.`, const: name },
    },
  },
  required: ["moves"],
});

const having = (name: string): Schema => ({
  description: `A scene with ${name}.`,
  properties: named([name]),
  required: [name],
});

/** One condition of the schema's: where a scene is as `where` says, it is as `then` says too. */
const when = (description: string, where: Schema, then: Schema): Schema => ({
  description,
  if: where,
  then,
});

/** Things shared out that the scene gives. */
const givenThings: Schema = {
  description: "The things given.",
  properties: {
    spread: {
      description: "With its things.",
      properties: { ...named(["things", "boxes"]) },
      required: ["things"],
      unevaluatedProperties: false,
    },
  },
};

/** A scene whose goal is one of those named. */
const asking = (...goals: readonly string[]): Schema => ({
  description: `A scene whose goal is ${goals.join(" or ")}.`,
  properties: {
    goal: {
      description: "The goal.",
      properties: named(["fullest", "rounds", "enough", "emptiest", "used", "under", "over"]),
      anyOf: goals.map((name) => ({
        description: `With ${name}.`,
        properties: named([name]),
        required: [name],
      })),
      unevaluatedProperties: false,
    },
  },
  required: ["goal"],
});

/** What a scene of the two modes gives beside the moves it plays and the goal it asks. */
export const modesConditions: readonly Schema[] = [
  ...["round", "put"].flatMap((name) => [
    when(`${name} only beside the button's words.`, plays(name), having(name)),
    when(`The words of ${name} only where the scene plays it.`, having(name), plays(name)),
  ]),
  when("take only beside give.", plays("take"), plays("give")),
  when("suppose never beside a goal of enough.", asking("enough"), {
    description: "No suppose.",
    not: plays("suppose"),
  }),
  when(
    "suppose over things shared out only where the scene gives them.",
    plays("suppose"),
    givenThings,
  ),
  when(
    "Of things shared out, the goals of the fullest box and of the rounds only where the scene gives them.",
    asking("fullest", "rounds"),
    givenThings,
  ),
];
