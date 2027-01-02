// What the schema of moves says of things turned over: the row, its goals, its move and its state,
// and what holds between their members.
import { maxWritten } from "./boardScene.js";
import { maxAmong, maxTold, minAmong } from "./reading.js";
import { closed, having, partly, type Schema, whole } from "./schemaParts.js";
import { looks } from "./things.js";
import { maxOnWays, maxThings, minThings } from "./thingsScene.js";

export const thingsSchema: Schema = closed(
  "A row of things alike, each of which stands up or not and is turned over by a move. How many stand up is all a state says.",
  {
    look: {
      description:
        "What stands there: cup, upright or upside down; card, face up or face down; lamp, lit or out; disc, red or blue side up.",
      enum: [...looks],
    },
    count: whole("How many there are.", minThings, maxThings),
    up: {
      description:
        "The places, from 1 at the left, of those that stand up at first — upright, face up, lit, red —; none where left out.",
      type: "array",
      items: whole("A place.", 1, maxThings),
      maxItems: maxThings,
      uniqueItems: true,
    },
    turn: whole("How many are turned over at a move, exactly.", 1, maxThings),
  },
  ["look", "count", "turn"],
);

const among = (description: string): Schema =>
  closed(
    description,
    {
      among: {
        description: "The numbers, exactly one of which answers.",
        type: "array",
        items: whole("A number.", 0, maxWritten),
        minItems: minAmong,
        maxItems: maxAmong,
        uniqueItems: true,
      },
      after: whole(
        "Of things, after exactly how many moves; after any number of them, none too, where left out. A board is played to its last number, and jugs are asked of any number of moves.",
        1,
        maxTold,
      ),
    },
    ["among"],
  );

export const thingsGoalSchemas: { readonly [goal: string]: Schema } = {
  up: whole("How many are to stand up.", 0, maxThings),
  comes: among(
    "Which of some numbers of things can stand up, or of a board can be the last one, or of litres can be in a jug.",
  ),
  never: among(
    "Which of some numbers of things never can stand up, or of a board never can be the last one, or of litres never can be in a jug.",
  ),
};

export const turnedSchema: Schema = {
  description: "Things turned over, as many as the scene says a move turns.",
  type: "object",
  properties: {
    turn: closed(
      "How many of them stood up, and how many did not.",
      {
        up: whole("How many that stood up.", 0, maxThings),
        down: whole("How many that did not.", 0, maxThings),
      },
      ["up", "down"],
    ),
  },
  required: ["turn"],
};

export const thingsStateSchemas: { readonly [member: string]: Schema } = {
  up: whole("Of things turned over, how many stand up.", 0, maxThings),
};

export const thingsRules: readonly Schema[] = [
  {
    description: "Numbers of things to choose among are numbers a row may have.",
    if: having("Things.", ["things"]),
    // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
    then: {
      description: `Up to ${maxThings}.`,
      properties: {
        goal: partly({
          description: "The goal.",
          type: "object",
          properties: Object.fromEntries(
            ["comes", "never"].map((name) => [
              name,
              partly({
                description: `${name}.`,
                properties: {
                  among: {
                    description: "The numbers.",
                    items: { description: "A number.", type: "integer", maximum: maxThings },
                  },
                },
              }),
            ]),
          ),
        }),
      },
    },
  },
  {
    description: `At most ${maxOnWays} things beside two ways, whose logs are narrow.`,
    if: having("Two ways.", ["ways"]),
    // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
    then: {
      description: "So many things at most.",
      properties: {
        things: partly({
          description: "The things.",
          type: "object",
          properties: { count: { description: "So many.", type: "integer", maximum: maxOnWays } },
        }),
      },
    },
  },
];
