// The JSON Schema 2020-12 of the kind moves: its root a scene of one of six modes, and under $defs
// a move of water, of a boat, of things turned over and of a board, a move, a state and the form of
// a scene's key. What a boat, things, a train and a board give is boatSchema.ts's,
// thingsSchema.ts's, trainSchema.ts's and boardSchema.ts's. It follows the conventions of the
// module format's schemas, so that a validator in Go reads it as one in JavaScript does; a scene
// the kind refuses for a reason a schema cannot say — two jugs of one ID, a told move that moves no
// water, a minute the road does not run to — may still match it.
import { searchKeySchema } from "../../cores/search.js";
import { idPattern, maxIdLength } from "../line/things.js";
import { boardGoals, boardMoves } from "./boardScene.js";
import {
  boardGoalSchemas,
  boardRules,
  boardSchema,
  boardStateSchemas,
  wipedSchema,
} from "./boardSchema.js";
import { boatGoals, boatMoves } from "./boatScene.js";
import {
  aboardSchema,
  boatGoalSchemas,
  boatRules,
  boatSchema,
  boatStateSchemas,
} from "./boatSchema.js";
import {
  maxBox,
  maxLog,
  maxNumber,
  maxTitle,
  maxTold,
  minBox,
  minLog,
  twoWays,
  usualLog,
} from "./reading.js";
import { maxMinutes, units, ways } from "./road.js";
import {
  GAP,
  jugGoals,
  lastHour,
  maxCapacity,
  maxJugs,
  maxLabel,
  maxLength,
  maxSpeed,
  minJugs,
  modes,
  movers,
  roadGoals,
  roadMoves,
  waterMoves,
} from "./scene.js";
import { closed, having, named, partly, ref, type Schema, whole, words } from "./schemaParts.js";
import { thingsGoals, thingsMoves } from "./thingsScene.js";
import {
  thingsGoalSchemas,
  thingsRules,
  thingsSchema,
  thingsStateSchemas,
  turnedSchema,
} from "./thingsSchema.js";
import { trainGoals, trainMoves } from "./trainScene.js";
import {
  secondSchema,
  trainGoalSchemas,
  trainRules,
  trainSchema,
  trainStateSchemas,
} from "./trainSchema.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.8";

/** The $id of the kind's schema at a version: a name, which need not resolve. */
export function schemaId(at: string): string {
  return `https://altnovatrail.github.io/widgets/kinds/moves/${at}/moves.schema.json`;
}

/** The modes told in time, which a riddle's row may stand beside, and no two ways. */
const timed: readonly string[] = ["road", "train"];

/** A scene of a mode, which gives none of the members of the others' own. */
const mode = (
  description: string,
  member: string,
  moves: readonly string[],
  goals: readonly string[],
  told?: string,
): Schema => {
  const none = [
    ...modes.filter((name) => name !== member),
    ...(member === "jugs" ? [] : ["tap"]),
    ...(timed.includes(member) ? ["ways"] : ["box"]),
  ];
  return {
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
      ...(told === undefined
        ? {}
        : {
            ways: {
              description: "The ways of the mode.",
              items: partly({
                description: "A way of the mode.",
                properties: {
                  moves: {
                    description: "Its moves.",
                    items: partly(ref("A move of the mode.", told)),
                  },
                },
              }),
            },
          }),
    },
    not: {
      description: `A scene that gives ${none.join(" or ")}.`,
      anyOf: none.map((name) => having(`A scene that gives ${name}.`, [name])),
    },
  };
};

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
      'A puzzle of moves with a log, a line for each move. A scene of one of six modes. Jugs: two or three with no marks, each with what it takes and holds, a tap and a sink beside them or none; what a tap of the learner plays, a jug filled, emptied or poured into another until one is empty or the other full; and at most one goal, an amount in the fewest moves or what a jug holds after the moves told; or two ways told side by side, each laid whole into a log of its own. A road: two movers, each with its pace, its side and where it stands; the move minute, which both go; and at most one goal, the minute they meet or one catches up, or how far apart they are at a minute; or, in place of the move, the log and the goal, a row of numbers to guess among. A boat: riders of a few sorts on the near bank of a river and the boat or the raft that takes them over, the move cross, and pairs of them who may not be left together or none; and at most one goal, all across or a place on the way in the fewest crossings, or which crossing told breaks a rule; or two ways told. Things: a row of things alike, turned over exactly so many at a time by the move turn; and at most one goal, so many standing up in the fewest moves, or which number told can come or never can; or two ways told. A train: its length, its pace and the bridge or the post it passes, or a tunnel or a tree; the move second, which it goes; and at most one goal, its last carriage off, or how long the bridge or the train is; or, in place of the move, the log and the goal, a row of numbers to guess among, as beside a road; the train may pass another train in place of a bridge, one towards it or a slower one ahead, and the goal is then the second they part or the length of either. A board: three to seven whole numbers, of which the move wipe takes two and writes their difference, or by sum their sum and so many more, until one is left; and at most one goal, a number alone on the board or the numbers left, in the fewest moves, or which number told can be the last one or never can; or two ways told. Of jugs the tap is the part "tap", the sink "sink", a jug "jug-big" and the number under it "level-big"; of a road a mover is "mover-dog", the gap "gap", what a minute does to it "change", the button "minute" and a number of the row "number-6"; of a river the banks are "near" and "far", the boat or the raft "boat", two who may not be left together "apart-1", …, a rider "rider-goat-1" and the button "cross"; of things each is "thing-1", … from the left and the button "turn"; of a train it is "train", its length "train-length", the bridge "bridge", its length "bridge-length", the post "post", a place on the way "place-1", … from the left, the button "second", a number of the row "number-4", and another train "other", its length "other-length"; of a board a place a number stands at is "tile-1", … from the left. The log is "log", its lines "log.0", the state before any move, "log.1", …, and a number in one "log.1.big" or "log.1.gap", of a river "log.1.near", "log.1.boat" and "log.1.far", of things "log.1.row" and "log.1.up", of a train "log.1.front", how far its front has gone, and "log.1.rest", how much of it is not off yet, or beside another train "log.1.front", "log.1.other" and "log.1.passed", how much of the two is past the other, of a board "log.1.pair", the two wiped, "log.1.left", the numbers left, and "log.1.sum", their sum; a way is "way-first" and its lines "way-first.0", …. Under $defs, a move of water, of a boat, of things and of a board, a move and a state of the kind, and the form of a scene\'s key.',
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
          "Two ways told side by side, each with a log of its own, on two jugs, a river, things or a board: the move lay lays one whole from the scene as given, so that a fork's options are played and their moves counted. The scene then plays no other move and has no goal.",
        type: "array",
        items: closed(
          "A way.",
          {
            id: ref('The way\'s ID, its part "way-<id>".', "id"),
            label: words("The title over the way's log, in the lesson's language.", maxTitle),
            moves: {
              description:
                "The way's moves, from the scene as given; on a river one with nobody aboard is laid too, the mistake of a boat that comes back by itself.",
              type: "array",
              items: { description: "A move of the scene's mode, which its rules take." },
              minItems: 1,
              maxItems: maxTold,
            },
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
          clock: whole(
            "The hour of the day at which the scene begins: the log then writes 6:00, 7:00 in place of the hours gone, or 6:00, 6:01 of the minutes, and a mover that waits says when it sets out. The moves, the state, the goals and their keys count from 0 all the same. No clock where left out.",
            0,
            lastHour,
          ),
          gap: {
            description:
              'Whether what the gap does is shown: the log draws the gap after each minute as a bar beside its number, and under the road stands what the last minute did to it, as "30 km less", the part "change"; not where left out.',
            type: "boolean",
          },
          letters: {
            description:
              "The letters a task names the two ends of the road by, in the lesson's language, the left one's first, written at them; none where left out.",
            type: "array",
            items: words("A letter.", 1),
            minItems: 2,
            maxItems: 2,
            uniqueItems: true,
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
      boat: boatSchema,
      things: thingsSchema,
      train: trainSchema,
      board: boardSchema,
      box: {
        description:
          "The row of numbers a riddle's guess is chosen among, in the order it shows them, each once, only beside a road or a train: a tap chooses one, the one chosen lets it go, and nothing judges it. The scene then plays no minute and no second, keeps no log and has no goal.",
        type: "array",
        items: whole("A number of the row.", 0, maxNumber),
        minItems: minBox,
        maxItems: maxBox,
        uniqueItems: true,
      },
      moves: {
        description:
          "What a tap plays. On jugs: fill, a jug filled to the top at the tap; empty, a jug emptied into the sink; pour, a jug poured into another until the first is empty or the other full. On a road: minute, a minute run. On a river: cross, the boat taken over with those seated. Of things: turn, those tapped turned over. Of a train: second, a second run. Of a board: wipe, two numbers wiped and what they become written. None where left out, a scene only to look at and mark with the pen.",
        type: "array",
        items: {
          description: "A move.",
          enum: [
            ...waterMoves,
            ...roadMoves,
            ...boatMoves,
            ...thingsMoves,
            ...trainMoves,
            ...boardMoves,
          ],
        },
        minItems: 1,
        maxItems: waterMoves.length,
        uniqueItems: true,
      },
      log: whole(
        `How many lines the log keeps room for beside its first, the state before any move; once more moves are made the earliest lines go. ${usualLog} where left out, or as many as the moves the goal tells, or of a board as every move takes.`,
        minLog,
        maxLog,
      ),
      goal: {
        description:
          "The goal, one. On jugs: amount, so many litres in a jug in the fewest moves, or unreachable; after, what a jug holds after the moves told, which the log lists. On a road: meet, the minute the two stand at one place, coming towards each other or one catching up; apart, how many metres are between them at a minute. On a river: across, all on the far bank in the fewest crossings, or unreachable; stands, all standing as told; breaks, which of the crossings told is the first that breaks a rule. Of things: up, so many standing up in the fewest moves, or unreachable; comes, which of the numbers told can stand up; never, which of them never can. Of a train: off, the second its last carriage is off the bridge or past the post, or the two trains part; length, how long the bridge or a train is. Of a board: last, a number alone on it, and left, the numbers left, each in the fewest moves, or unreachable; comes, which of the numbers told can be the last one; never, which of them never can.",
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
          ...boatGoalSchemas,
          ...thingsGoalSchemas,
          ...trainGoalSchemas,
          ...boardGoalSchemas,
        },
        minProperties: 1,
        maxProperties: 1,
        unevaluatedProperties: false,
      },
    },
    oneOf: [
      mode("A scene of jugs.", "jugs", waterMoves, jugGoals, "water"),
      mode("A scene of a road.", "road", roadMoves, roadGoals),
      mode("A scene of a river.", "boat", boatMoves, boatGoals, "aboard"),
      mode("A scene of things turned over.", "things", thingsMoves, thingsGoals, "turned"),
      mode("A scene of a train.", "train", trainMoves, trainGoals),
      mode("A scene of a board.", "board", boardMoves, boardGoals, "wiped"),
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
        description:
          "A riddle's row takes the place of the minutes or the seconds, the goal and the log.",
        not: {
          description: "A row beside moves, a goal or a log.",
          ...having("The row.", ["box"]),
          anyOf: ["moves", "goal", "log"].map((name) => having(`With ${name}.`, [name])),
        },
      },
      ...[
        { goal: "amount", what: "amount, whose key is moves the learner makes" },
        { goal: "meet", what: "meet, whose key is minutes the learner runs" },
        { goal: "across", what: "across, whose key is crossings the learner makes" },
        { goal: "stands", what: "stands, whose key is crossings the learner makes" },
        { goal: "up", what: "up, whose key is moves the learner makes" },
        { goal: "off", what: "off, whose key is seconds the learner runs" },
        { goal: "last", what: "last, whose key is moves the learner makes" },
        { goal: "left", what: "left, whose key is moves the learner makes" },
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
      ...boatRules,
      ...thingsRules,
      ...trainRules,
      ...boardRules,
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
      aboard: aboardSchema,
      turned: turnedSchema,
      wiped: wipedSchema,
      move: {
        description:
          "A move of water, a way laid whole, minutes run, a number of the row chosen, the boat taken over, things turned over, seconds run, or two numbers of a board wiped.",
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
          ref("The boat taken over.", "aboard"),
          ref("Things turned over.", "turned"),
          secondSchema,
          ref("Two numbers wiped.", "wiped"),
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
              "On two ways told, those laid, in the order laid; the jugs, the riders, the things or the numbers stand as the last leaves them.",
            type: "array",
            items: ref("A way.", "id"),
            maxItems: twoWays,
            uniqueItems: true,
          },
          minute: whole("On a road, how many minutes have run.", 0, maxMinutes),
          chosen: {
            description:
              "On a road or of a train with a riddle's row, the number chosen, or null for none.",
            type: ["integer", "null"],
            minimum: 0,
            maximum: maxNumber,
          },
          ...boatStateSchemas,
          ...thingsStateSchemas,
          ...trainStateSchemas,
          ...boardStateSchemas,
        },
      },
      key: searchKeySchema,
    },
  };
}
