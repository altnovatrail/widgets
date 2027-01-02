// What the schema of moves says of beads of three colours: the colours with their beads, what comes
// for the two that go, the goals, the moves and the state, and what holds between their members.
import { colors } from "../line/things.js";
import { gaps, gifts } from "./counters.js";
import { maxBeads, threeColors, WHICH } from "./countersScene.js";
import { closed, having, partly, type Schema, whole } from "./schemaParts.js";

const color = (description: string): Schema => ({ description, enum: [...colors] });

const flag = (description: string): Schema => ({ description, type: "boolean" });

export const countersSchema: Schema = closed(
  "Beads of three colours: a move takes one bead of each of two colours and puts so many of the third in their place.",
  {
    colors: {
      description: `The colours from the left, each once, ${maxBeads} beads in all at most and of two colours at least.`,
      type: "array",
      items: closed(
        "A colour.",
        {
          color: color('Its name, its part "color-<name>".'),
          count: whole("How many beads of it there are at first.", 0, maxBeads),
        },
        ["color", "count"],
      ),
      minItems: threeColors,
      maxItems: threeColors,
    },
    gives: {
      description:
        "How many beads of the third colour come for the two that go; two where left out.",
      enum: [...gifts],
    },
    gaps: flag(
      "Whether under the beads stands how many of one colour there are more than of another, for each two; not where left out.",
    ),
    rests: flag(
      "Whether under each gap stands what is left over of it once it is shared by three, or by two where one bead comes; not where left out. Where the scene plays rest the learner writes it.",
    ),
  },
  ["colors"],
);

export const countersGoalSchemas: { readonly [goal: string]: Schema } = {
  alone: {
    description: `One colour alone in the fewest moves: any where true, or the one named; or ${WHICH}, which of them can be alone, whose key is their parts.`,
    enum: [true, ...colors, WHICH],
  },
  beads: {
    description: "So many beads of each colour, none of one left out.",
    type: "object",
    propertyNames: color("A colour of the scene."),
    additionalProperties: whole("How many.", 0, maxBeads),
    minProperties: 1,
    maxProperties: threeColors,
  },
  rests: { description: "The rest of every gap written as it is.", const: true },
};

export const changedSchema: Schema = {
  description: "One bead of each of two colours gone, and those of the third come.",
  type: "object",
  properties: {
    change: {
      description: "The two colours that go, in either order.",
      type: "array",
      items: color("A colour."),
      minItems: 2,
      maxItems: 2,
    },
  },
  required: ["change"],
};

const rest = (description: string): Schema => whole(description, 0, gifts.at(-1) as number);

export const restSchema: Schema = {
  description: "What is left over of a gap written under it.",
  type: "object",
  properties: {
    rest: closed(
      "The gap and its rest.",
      {
        gap: whole(
          "The gap: 1, between the first two colours, 2, between the last two, 3, between the first and the last.",
          1,
          gaps.length,
        ),
        is: rest("What is left over."),
      },
      ["gap", "is"],
    ),
  },
  required: ["rest"],
};

export const countersStateSchemas: { readonly [member: string]: Schema } = {
  beads: {
    description: "Of beads, how many there are of each colour, by its name.",
    type: "object",
    propertyNames: color("A colour of the scene."),
    additionalProperties: whole("How many.", 0, maxBeads),
    minProperties: threeColors,
    maxProperties: threeColors,
  },
  rests: {
    description:
      "Of beads whose rests the learner writes, the one under each gap, or null for none yet; a change of beads takes them away.",
    type: "array",
    items: {
      description: "A rest.",
      oneOf: [rest("What is written."), { description: "Nothing yet.", type: "null" }],
    },
    minItems: gaps.length,
    maxItems: gaps.length,
  },
};

/** The moves rest and change stand where the scene lays what they act on. */
const playing = (name: string): Schema => ({
  description: `A scene that plays ${name}.`,
  properties: {
    moves: { description: `With ${name}.`, contains: { description: `${name}.`, const: name } },
  },
  required: ["moves"],
});

export const countersRules: readonly Schema[] = [
  {
    description: "Rests stand under gaps alone.",
    properties: {
      counters: partly({
        description: "The beads.",
        dependentRequired: { rests: ["gaps"] },
      }),
    },
  },
  {
    description: "A rest is written where the rests stand.",
    if: playing("rest"),
    // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
    then: {
      description: "Beads with their rests.",
      properties: {
        counters: partly({
          description: "The beads.",
          properties: { rests: { description: "The rests.", const: true } },
          required: ["rests"],
        }),
      },
      required: ["counters"],
    },
  },
  {
    description: "The goals beads and rests stand only where the scene plays their moves.",
    allOf: [
      ["beads", "change"],
      ["rests", "rest"],
    ].map(([goal, move]) => ({
      description: `The goal ${goal}.`,
      if: {
        description: `A scene with the goal ${goal}.`,
        properties: {
          goal: partly({ type: "object", ...having("The goal.", [goal as string]) }),
        },
        required: ["goal"],
      },
      // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
      then: playing(move as string),
    })),
  },
];
