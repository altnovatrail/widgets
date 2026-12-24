// The JSON Schema 2020-12 of the kind moves: its root a scene of one of two modes, and under $defs
// a move of water, a move, a state and the form of a scene's key. It follows the conventions of the
// module format's schemas, so that a validator in Go reads it as one in JavaScript does; a scene
// the kind refuses for a reason a schema cannot say — two jugs of one ID, a told move that moves no
// water, a minute the road does not run to — may still match it.
import type { Json } from "../../cores/kind.js";
import { searchKeySchema } from "../../cores/search.js";
import { idPattern, maxIdLength } from "../line/things.js";
import { maxMinutes, units, ways } from "./road.js";
import {
  GAP,
  jugGoals,
  maxBox,
  maxCapacity,
  maxJugs,
  maxLabel,
  maxLength,
  maxLog,
  maxNumber,
  maxSpeed,
  maxTitle,
  maxTold,
  minBox,
  minJugs,
  minLog,
  movers,
  roadGoals,
  roadMoves,
  twoWays,
  usualLog,
  waterMoves,
} from "./scene.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.1";

/** The $id of the kind's schema at a version: a name, which need not resolve. */
export function schemaId(at: string): string {
  return `https://altnovatrail.github.io/widgets/kinds/moves/${at}/moves.schema.json`;
}

type Schema = { readonly [keyword: string]: Json };

const ref = (description: string, name: string): Schema => ({
  description,
  $ref: `#/$defs/${name}`,
});

const whole = (description: string, minimum: number, maximum: number): Schema => ({
  description,
  type: "integer",
  minimum,
  maximum,
});

const words = (description: string, maxLength: number): Schema => ({
  description,
  type: "string",
  minLength: 1,
  maxLength,
});

const closed = (
  description: string,
  properties: { readonly [member: string]: Schema },
  required: readonly string[],
): Schema => ({
  description,
  type: "object",
  properties,
  required,
  unevaluatedProperties: false,
});

/** Members named, each with a word of its own, for a condition. */
const named = (names: readonly string[]): Schema =>
  Object.fromEntries(names.map((name) => [name, { description: `The member ${name}.` }]));

const having = (description: string, names: readonly string[]): Schema => ({
  description,
  properties: named(names),
  required: names,
});

/** A scene of a mode, which gives none of the members of the other's own. */
const mode = (
  description: string,
  member: string,
  moves: readonly string[],
  goals: readonly string[],
  none: readonly string[],
): Schema => ({
  ...having(description, [member]),
  properties: {
    ...named([member]),
    moves: {
      description: "The moves of the mode.",
      items: { description: "A move of the mode.", enum: moves },
    },
    goal: {
      description: "The goal of the mode.",
      propertyNames: { description: "A goal of the mode.", enum: goals },
    },
  },
  ...(none.length === 0
    ? {}
    : {
        not: {
          description: `A scene that gives ${none.join(" or ")}.`,
          anyOf: none.map((name) => having(`A scene that gives ${name}.`, [name])),
        },
      }),
});

const told = (description: string): Schema => ({
  description,
  type: "array",
  items: ref("A move, which must move some water where it is played.", "water"),
  minItems: 1,
  maxItems: maxTold,
});

/** The kind's scene schema, assembled from its parts. */
export function movesSchema(): Schema {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(version),
    title: "A scene of the widget kind moves",
    description:
      'A puzzle of moves with a log, a line for each move. A scene of one of two modes. Jugs: two or three with no marks, each with what it takes and holds, a tap and a sink beside them or none; what a tap of the learner plays, a jug filled, emptied or poured into another until one is empty or the other full; and at most one goal, an amount in the fewest moves or what a jug holds after the moves told; or two ways told side by side, each laid whole into a log of its own. A road: two movers, each with its pace, its side and where it stands; the move minute, which both go; and at most one goal, the minute they meet or one catches up, or how far apart they are at a minute; or, in place of the move, the log and the goal, a row of numbers to guess among. Of jugs the tap is the part "tap", the sink "sink", a jug "jug-big" and the number under it "level-big"; of a road a mover is "mover-dog", the gap "gap", the button "minute" and a number of the row "number-6". The log is "log", its lines "log.0", the state before any move, "log.1", …, and a number in one "log.1.big" or "log.1.gap"; a way is "way-first" and its lines "way-first.0", …. Under $defs, a move of water, a move and a state of the kind, and the form of a scene\'s key.',
    type: "object",
    properties: {
      jugs: {
        description:
          "The jugs from the left, each with an ID of its own, drawn to one scale. No jug has a mark, so only empty and full are sure.",
        type: "array",
        items: closed(
          "A jug.",
          {
            id: ref('The jug\'s ID, its part "jug-<id>".', "id"),
            capacity: whole("How many litres it takes.", 1, maxCapacity),
            holds: whole(
              "How many litres it holds at first, at most what it takes; none where left out.",
              0,
              maxCapacity,
            ),
            label: words(
              "A letter or a short name of the jug on the panel, in the lesson's language, as a task names it; its litres name it where left out. Two jugs of the same litres are told apart in the log by the first two letters of their labels at most.",
              maxLabel,
            ),
          },
          ["id", "capacity"],
        ),
        minItems: minJugs,
        maxItems: maxJugs,
      },
      tap: {
        description:
          "Whether a tap to fill a jug at and a sink to empty one into stand beside the jugs; none where left out, and all the water stays in the jugs.",
        type: "boolean",
      },
      ways: {
        description:
          "Two ways told side by side, each with a log of its own, on two jugs: the move lay lays one whole from the scene as given, so that a fork's options are played and their moves counted. The scene then plays no other move and has no goal.",
        type: "array",
        items: closed(
          "A way.",
          {
            id: ref('The way\'s ID, its part "way-<id>".', "id"),
            label: words("The title over the way's log, in the lesson's language.", maxTitle),
            moves: told("The way's moves, from the scene as given."),
          },
          ["id", "label", "moves"],
        ),
        minItems: twoWays,
        maxItems: twoWays,
      },
      road: closed(
        "The road and the two on it.",
        {
          length: whole(
            "The road's length in its unit, drawn whole: no mover passes its ends.",
            1,
            maxLength,
          ),
          unit: {
            description:
              "What the road is told in: m, metres and minutes, where left out; km, kilometres and hours — a pace is then so many kilometres each hour, and every minute of the scene, of a move and of a state is an hour.",
            enum: [...units],
          },
          movers: {
            description:
              "The two, the first drawn over the road's middle line and the second under it, each with an ID of its own.",
            type: "array",
            items: closed(
              "A mover.",
              {
                id: {
                  ...ref('The mover\'s ID, its part "mover-<id>".', "id"),
                  not: { description: "The column of the gap.", const: GAP },
                },
                picture: {
                  description:
                    "Its picture, one of the line's set, turned the way it goes where it is seen from the side.",
                  enum: [...movers],
                },
                name: words(
                  "Its name in the lesson's language; its picture's where left out.",
                  maxLabel,
                ),
                at: whole(
                  "Where it stands at first, in the road's unit from its left end, on the road.",
                  0,
                  maxLength,
                ),
                speed: whole(
                  "How many metres it goes each minute, or kilometres each hour.",
                  1,
                  maxSpeed,
                ),
                goes: { description: "Which way it goes.", enum: [...ways] },
                waits: whole(
                  "How many minutes it stands before it sets out; none where left out.",
                  0,
                  maxMinutes,
                ),
              },
              ["id", "picture", "at", "speed", "goes"],
            ),
            minItems: 2,
            maxItems: 2,
          },
        },
        ["length", "movers"],
      ),
      box: {
        description:
          "The row of numbers a riddle's guess is chosen among, in the order it shows them, each once, only beside a road: a tap chooses one, the one chosen lets it go, and nothing judges it. The scene then plays no minute, keeps no log and has no goal.",
        type: "array",
        items: whole("A number of the row.", 0, maxNumber),
        minItems: minBox,
        maxItems: maxBox,
        uniqueItems: true,
      },
      moves: {
        description:
          "What a tap plays. On jugs: fill, a jug filled to the top at the tap; empty, a jug emptied into the sink; pour, a jug poured into another until the first is empty or the other full. On a road: minute, a minute run. None where left out, a scene only to look at and mark with the pen.",
        type: "array",
        items: { description: "A move.", enum: [...waterMoves, ...roadMoves] },
        minItems: 1,
        maxItems: waterMoves.length,
        uniqueItems: true,
      },
      log: whole(
        `How many lines the log keeps room for beside its first, the state before any move; once more moves are made the earliest lines go. ${usualLog} where left out, or as many as the moves the goal tells.`,
        minLog,
        maxLog,
      ),
      goal: {
        description:
          "The goal, one. On jugs: amount, so many litres in a jug in the fewest moves, or unreachable; after, what a jug holds after the moves told, which the log lists. On a road: meet, the minute the two stand at one place, coming towards each other or one catching up; apart, how many metres are between them at a minute.",
        type: "object",
        properties: {
          amount: closed(
            "So many litres in one jug.",
            {
              litres: whole("How many litres.", 1, maxCapacity),
              in: ref("The jug they are asked in; any jug where left out.", "id"),
            },
            ["litres"],
          ),
          after: closed(
            "What a jug holds after the moves told.",
            {
              moves: told("The moves told, from the scene as given."),
              of: ref("The jug asked.", "id"),
            },
            ["moves", "of"],
          ),
          meet: { description: "The two meet, or one catches up.", const: true },
          apart: closed(
            "How far apart the two are.",
            { at: whole("At which minute, one the road runs to.", 1, maxMinutes) },
            ["at"],
          ),
        },
        minProperties: 1,
        maxProperties: 1,
        unevaluatedProperties: false,
      },
    },
    oneOf: [
      mode("A scene of jugs.", "jugs", waterMoves, jugGoals, ["road", "box"]),
      mode("A scene of a road.", "road", roadMoves, roadGoals, ["jugs", "tap", "ways"]),
    ],
    allOf: [
      {
        description: "Two ways take the place of the learner's moves, the goal and the one log.",
        not: {
          description: "Two ways beside moves, a goal or a log.",
          ...having("The ways.", ["ways"]),
          anyOf: ["moves", "goal", "log"].map((name) => having(`With ${name}.`, [name])),
        },
      },
      {
        description: "A riddle's row takes the place of the minutes, the goal and the log.",
        not: {
          description: "A row beside moves, a goal or a log.",
          ...having("The row.", ["box"]),
          anyOf: ["moves", "goal", "log"].map((name) => having(`With ${name}.`, [name])),
        },
      },
      ...[
        { goal: "amount", what: "amount, whose key is moves the learner makes" },
        { goal: "meet", what: "meet, whose key is minutes the learner runs" },
      ].map(({ goal, what }) => ({
        description: `The goal ${what}, only where the scene plays moves.`,
        if: {
          description: `A scene with the goal ${goal}.`,
          properties: {
            goal: {
              description: "The goal.",
              properties: { [goal]: { description: `${goal}.` } },
              required: [goal],
              unevaluatedProperties: false,
            },
          },
          required: ["goal"],
        },
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: having("What a tap plays.", ["moves"]),
      })),
      ...(["fill", "empty"] as const).map((name) => ({
        description: `${name} only beside a tap.`,
        if: {
          description: `A scene that plays ${name}.`,
          properties: {
            moves: {
              description: `With ${name}.`,
              contains: { description: `${name}.`, const: name },
            },
          },
          required: ["moves"],
        },
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          description: "The tap.",
          properties: { tap: { description: "It stands there.", const: true } },
          required: ["tap"],
        },
      })),
    ],
    unevaluatedProperties: false,
    $defs: {
      id: {
        description: `An ID: kebab-case, from a letter, at most ${maxIdLength} characters.`,
        type: "string",
        pattern: idPattern.source,
        maxLength: maxIdLength,
      },
      water: {
        description: "A move of water.",
        oneOf: [
          {
            description: "A jug filled to the top at the tap.",
            type: "object",
            properties: { fill: ref("The jug, by its ID.", "id") },
            required: ["fill"],
          },
          {
            description: "A jug emptied into the sink.",
            type: "object",
            properties: { empty: ref("The jug, by its ID.", "id") },
            required: ["empty"],
          },
          {
            description: "A jug poured into another until the first is empty or the other full.",
            type: "object",
            properties: {
              pour: closed(
                "From which jug into which.",
                {
                  from: ref("The jug poured from, by its ID.", "id"),
                  to: ref("The jug poured into, by its ID.", "id"),
                },
                ["from", "to"],
              ),
            },
            required: ["pour"],
          },
        ],
      },
      move: {
        description:
          "A move of water, a way laid whole, minutes run, or a number of the row chosen.",
        oneOf: [
          ref("A move of water.", "water"),
          {
            description: "A way the scene tells, laid whole from the scene as given into its log.",
            type: "object",
            properties: { lay: ref("The way, by its ID.", "id") },
            required: ["lay"],
          },
          {
            description:
              "Minutes run one after another, one by a tap; several at once as a fork's option plays them, taken back whole by one undo.",
            type: "object",
            properties: { minute: whole("How many minutes.", 1, maxMinutes) },
            required: ["minute"],
          },
          {
            description: "A number of a riddle's row chosen; the one chosen is let go.",
            type: "object",
            properties: { choose: whole("The number.", 0, maxNumber) },
            required: ["choose"],
          },
        ],
      },
      state: {
        description:
          "A state: numbers alone, never the log, which the panel writes from the moves made.",
        type: "object",
        properties: {
          holds: {
            description: "On jugs, how many litres each holds, by its ID.",
            type: "object",
            propertyNames: ref("A jug.", "id"),
            additionalProperties: whole("Its litres.", 0, maxCapacity),
            minProperties: minJugs,
            maxProperties: maxJugs,
          },
          laid: {
            description:
              "On two ways told, those laid, in the order laid; the jugs stand as the last leaves them.",
            type: "array",
            items: ref("A way.", "id"),
            maxItems: twoWays,
            uniqueItems: true,
          },
          minute: whole("On a road, how many minutes have run.", 0, maxMinutes),
          chosen: {
            description: "On a road with a riddle's row, the number chosen, or null for none.",
            type: ["integer", "null"],
            minimum: 0,
            maximum: maxNumber,
          },
        },
      },
      key: searchKeySchema,
    },
  };
}
