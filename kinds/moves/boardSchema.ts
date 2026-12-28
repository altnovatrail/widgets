// What the schema of moves says of a board of numbers: the numbers, what two become, its goals, its move and its
// state, and what holds between their members.
import { grounds, maxNumbers, maxWritten, minNumbers, mostMore } from "./boardScene.js";
import { closed, having, partly, type Schema, whole } from "./schemaParts.js";

export const boardSchema: Schema = closed(
  "A board of whole numbers: a move wipes two of them and writes their difference, or by sum their sum and so many more, until one is left.",
  {
    numbers: {
      description: "The numbers in the order they are written; some may be alike.",
      type: "array",
      items: whole("A number.", 1, maxWritten),
      minItems: minNumbers,
      maxItems: maxNumbers,
    },
    sum: whole(
      `What the two wiped become: their sum and so many more, or fewer where below nought, never less than 0 or more than ${maxWritten}. Their difference where left out.`,
      -mostMore,
      mostMore,
    ),
    on: {
      description:
        "What the numbers are written on, by which the panel's words go: a board, a pavement, cards or clouds. A board where left out.",
      type: "string",
      enum: [...grounds],
    },
  },
  ["numbers"],
);

export const boardGoalSchemas: { readonly [goal: string]: Schema } = {
  last: whole("The number that is to be alone on the board.", 0, maxWritten),
  left: whole("How many numbers are to be left, whichever they are.", 1, maxNumbers - 1),
};

export const wipedSchema: Schema = {
  description:
    "Two numbers wiped and what they become written in the place of the second, in either order of the greater and the less.",
  type: "object",
  properties: {
    wipe: {
      description: "The two numbers, as they stand on the board.",
      type: "array",
      items: whole("A number.", 0, maxWritten),
      minItems: 2,
      maxItems: 2,
    },
  },
  required: ["wipe"],
};

export const boardStateSchemas: { readonly [member: string]: Schema } = {
  board: {
    description: "Of a board, the numbers left, from the least.",
    type: "array",
    items: whole("A number.", 0, maxWritten),
    minItems: 1,
    maxItems: maxNumbers,
  },
};

export const boardRules: readonly Schema[] = [
  {
    description: "A board is played to its last number, so no count of moves is asked.",
    if: having("A board.", ["board"]),
    // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
    then: {
      description: "Numbers alone.",
      properties: {
        goal: partly({
          description: "The goal.",
          type: "object",
          properties: Object.fromEntries(
            ["comes", "never"].map((name) => [
              name,
              { description: `${name}.`, not: having("After so many moves.", ["after"]) },
            ]),
          ),
        }),
      },
    },
  },
];
