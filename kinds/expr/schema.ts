// The JSON Schema 2020-12 of the kind expr: its root a scene, and under $defs a move, a state and
// the form of a scene's key, with the parts they share. It follows the conventions of the module
// format's schemas, so that a validator in Go reads it as one in JavaScript does; a scene that the
// kind refuses for a reason a schema cannot say — tiles not one more than the boxes, given numbers
// that do not tell every tile or disagree, a number in or out of a box past 0 to 20, a box asked
// that would do nothing or more than its step, a turned box given that is not the opposite of its
// box or a turned row not as long as the chain, more places to fill than a chain fills, two "?", a
// card given twice, a fork whose tile in is given or whose box is asked, a goal of a tile or a box
// that is not the one asked or whose answer the box lacks — may still match it.
import type { Json } from "../../cores/kind.js";
import { maxNumber, maxStep, minNumber } from "./chain.js";
import { maxBox, maxOps, maxToFill, minOps } from "./scene.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.0";

/** The $id of the kind's schema at a version: a name, which need not resolve. */
export function schemaId(at: string): string {
  return `https://altnovatrail.github.io/widgets/kinds/expr/${at}/expr.schema.json`;
}

type Schema = { readonly [keyword: string]: Json };

const ref = (description: string, name: string): Schema => ({
  description,
  $ref: `#/$defs/${name}`,
});

// A goal of the member asks another member of the scene: no such goal without it.
const goalNeeds = (goal: string, member: string, description: string): Schema => ({
  description,
  not: {
    description: `The goal ${goal} with no ${member}.`,
    properties: {
      goal: {
        description: "The goal.",
        properties: { [goal]: { description: `The member ${goal}.` } },
        required: [goal],
        unevaluatedProperties: false,
      },
    },
    required: ["goal"],
    not: {
      description: `The member ${member}.`,
      properties: { [member]: { description: `The member ${member}.` } },
      required: [member],
    },
  },
});

const places = maxOps + 1;

/** The kind's scene schema, assembled from its parts. */
export function exprSchema(): Schema {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(version),
    title: "A scene of the widget kind expr",
    description:
      'A number machine: the chain from the left, tiles and boxes in turn, each box adding or taking away a number; the machine turned round, a box under each box; Pip\'s box of number cards and operation cards; whether a fork\'s option lays a number in the tile in; and at most one goal: the number of the tile asked, what the box asked does, the turned machine filled, or every empty tile filled. A tile is the part "tile-<n>", a box "op-<n>", a turned box "turn-op-<n>", counted from the left. Under $defs, a move and a state of the kind, and the form of a scene\'s key.',
    type: "object",
    properties: {
      chain: {
        description:
          'The chain: its boxes, and its tiles, one more than the boxes, a tile before each box and one after the last. The numbers given and the known boxes tell every tile, every number in or out of a box from 0 to 20; one tile or box at most is asked, by "?".',
        type: "object",
        properties: {
          ops: {
            description:
              'The boxes, in order from the left: an operation, or "?" where it is asked.',
            type: "array",
            items: {
              description: "A box.",
              anyOf: [
                ref("What the box does.", "op"),
                { description: "The box asked.", const: "?" },
              ],
            },
            minItems: minOps,
            maxItems: maxOps,
          },
          tiles: {
            description:
              'The tiles, in order from the left, the tile in first and the tile out last: a number, "?" where it is asked, or null, empty.',
            type: "array",
            items: {
              description: "A tile.",
              anyOf: [
                ref("The number on the tile.", "number"),
                { description: "The tile asked.", const: "?" },
                { description: "An empty tile.", type: "null" },
              ],
            },
            minItems: minOps + 1,
            maxItems: places,
          },
        },
        required: ["ops", "tiles"],
        unevaluatedProperties: false,
      },
      turned: {
        description:
          "The machine turned round, read from the tile out back to the tile in: a box under each box, in order from the left, empty, null, or given, the opposite of the box above it.",
        type: "array",
        items: {
          description: "A turned box.",
          anyOf: [
            ref("What the turned box does.", "op"),
            { description: "An empty turned box.", type: "null" },
          ],
        },
        minItems: minOps,
        maxItems: maxOps,
      },
      box: {
        description:
          'Pip\'s box: the cards a learner puts on a place or chooses, in the order the box shows them, each once; each its part, "box-15" for a number, "box-add-3" and "box-take-3" for "+3" and "-3".',
        type: "array",
        items: ref("A card.", "card"),
        minItems: 1,
        maxItems: maxBox,
        uniqueItems: true,
      },
      suppose: {
        description:
          "Whether a fork's option may lay a number in the tile in and run it through the boxes, the move suppose, which no tap makes; the tile in is asked or empty, and every box known.",
        type: "boolean",
      },
      goal: {
        description:
          "The goal, by one member: the number of the tile asked, by its part; what the box asked does, by its part; every turned box the opposite of its box; or every tile the scene leaves to fill holding its number.",
        type: "object",
        properties: {
          tile: {
            description: "The tile asked, by its part.",
            type: "string",
            pattern: `^tile-[1-${places}]$`,
          },
          op: {
            description: "The box asked, by its part.",
            type: "string",
            pattern: `^op-[1-${maxOps}]$`,
          },
          turned: { description: "Every turned box filled with its opposite.", const: true },
          run: { description: "Every empty tile filled with its number.", const: true },
        },
        minProperties: 1,
        maxProperties: 1,
        unevaluatedProperties: false,
      },
    },
    required: ["chain"],
    allOf: [
      goalNeeds("tile", "box", "A goal of a tile needs the box, which holds its answer."),
      goalNeeds("op", "box", "A goal of a box needs the box, which holds its answer."),
      goalNeeds("turned", "turned", "A goal of the turned machine needs it."),
    ],
    unevaluatedProperties: false,
    $defs: {
      number: {
        description: `A number a tile holds, from ${minNumber} to ${maxNumber}.`,
        type: "integer",
        minimum: minNumber,
        maximum: maxNumber,
      },
      op: {
        description: `An operation, the sign always written: "+1" to "+${maxStep}" adds, "-1" to "-${maxStep}" takes away.`,
        type: "string",
        pattern: `^[+-]([1-9]|${maxStep})$`,
      },
      card: {
        description: "A card of Pip's box: a number, or an operation.",
        anyOf: [ref("A number card.", "number"), ref("An operation card.", "op")],
      },
      place: {
        description:
          'A place to fill, by its part: a tile the scene leaves empty or asks, "tile-<n>"; the box asked, "op-<n>"; an empty turned box, "turn-op-<n>".',
        type: "string",
        pattern: `^(tile-[1-${places}]|op-[1-${maxOps}]|turn-op-[1-${maxOps}])$`,
      },
      move: {
        description:
          "A card put on a place, a tap on the place and then on the card; a tap on a card with no place chosen; or a number supposed in the tile in, which no tap makes.",
        oneOf: [
          {
            description:
              "A card of the box put on a place, in place of the one there: a number on a tile, an operation on a box.",
            type: "object",
            properties: {
              fill: {
                description: "The place and the card.",
                type: "object",
                properties: {
                  at: ref("The place.", "place"),
                  card: ref("The card.", "card"),
                },
                required: ["at", "card"],
                unevaluatedProperties: false,
              },
            },
            required: ["fill"],
          },
          {
            description:
              "A tap on a card with no place chosen: the card chosen tapped again is let go.",
            type: "object",
            properties: { choose: ref("The card.", "card") },
            required: ["choose"],
          },
          {
            description:
              "A number laid in the tile in and run through the boxes, as a fork's option shows it; the next move clears it.",
            type: "object",
            properties: {
              suppose: {
                description: "The number.",
                type: "object",
                properties: { number: ref("The number in the tile in.", "number") },
                required: ["number"],
                unevaluatedProperties: false,
              },
            },
            required: ["suppose"],
          },
        ],
      },
      state: {
        description:
          "The cards put on places, the card chosen, and on a scene that names the supposition the number supposed.",
        type: "object",
        properties: {
          filled: {
            description:
              "The cards put on places, by the places' parts, along the chain from the left and then along the turned machine; empty where none is.",
            type: "object",
            propertyNames: ref("A place.", "place"),
            additionalProperties: ref("The card on it.", "card"),
            maxProperties: maxToFill,
          },
          chosen: {
            description: "The card chosen, or null where none is.",
            anyOf: [ref("The card.", "card"), { description: "None.", type: "null" }],
          },
          supposed: {
            description:
              "On a scene that names the supposition, the number supposed in the tile in, or null where none is.",
            anyOf: [ref("The number.", "number"), { description: "None.", type: "null" }],
          },
        },
        required: ["filled", "chosen"],
      },
      key: {
        description:
          "The key of a scene, the form of the kind solver's proof: the number of the tile asked, or what the box asked does, its sign the operation's, -3 for \"-3\", read off the scene; the fewest moves to the turned machine or every empty tile filled; or unreachable, where no moves reach it.",
        oneOf: [
          {
            description:
              "A whole number: a tile's number, an operation's signed number, or the fewest moves.",
            type: "integer",
            minimum: -maxStep,
            maximum: Number.MAX_SAFE_INTEGER,
          },
          {
            description: "No state of the scene's state graph meets the goal.",
            const: "unreachable",
          },
        ],
      },
    },
  };
}
