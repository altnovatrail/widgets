// The JSON Schema 2020-12 of the kind sums: its root a scene, and under $defs a brick, a move, a
// state and the form of a scene's key. It follows the conventions of the module format's schemas,
// so that a validator in Go reads it as one in JavaScript does; a scene that the kind refuses for
// a reason a schema cannot say — a second "?", a given brick that is not the sum of the two under
// it, a goal the wall does not answer or the box cannot meet — may still match it.
import type { Json } from "../../cores/kind.js";
import { maxBox } from "./scene.js";
import { maxNumber, maxRows } from "./wall.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.0";

/** The $id of the kind's schema at a version: a name, which need not resolve. */
export function schemaId(at: string): string {
  return `https://altnovatrail.github.io/widgets/kinds/sums/${at}/sums.schema.json`;
}

type Schema = { readonly [keyword: string]: Json };

const ref = (description: string, name: string): Schema => ({
  description,
  $ref: `#/$defs/${name}`,
});

/** A brick's part, by its row from the bottom and its place from the left. */
const brickPattern = `^brick-[1-${maxRows}]-[1-${maxRows}]$`;
const brickId = (description: string): Schema => ({
  description,
  type: "string",
  pattern: brickPattern,
});

const number = (description: string): Schema => ({
  description,
  type: "integer",
  minimum: 0,
  maximum: maxNumber,
});

/** A row of the wall of a length. */
const row = (length: number, description: string): Schema => ({
  description,
  type: "array",
  items: ref("A brick, from the left.", "brick"),
  minItems: length,
  maxItems: length,
});

/** A wall of rows from the top, the top one brick, each one longer than the one above. */
const wallOf = (rows: number): Schema => ({
  description: `A wall of ${rows} rows.`,
  prefixItems: Array.from({ length: rows }, (_, r) =>
    row(r + 1, r === 0 ? "The top brick." : `Row ${r + 1} from the top, ${r + 1} bricks.`),
  ),
  minItems: rows,
  maxItems: rows,
});

/** The kind's scene schema. */
export function sumsSchema(): Schema {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(version),
    title: "A scene of the widget kind sums",
    description:
      'The number figure: a wall of number bricks, every brick above the bottom row the sum of the two under it, some given, some empty and at most one the "?", the brick a task asks; Pip\'s box of number cards under it, whose number a tap puts into a brick to fill or chooses; and at most one goal, the number on the "?" or the wall filled. A brick is the part "brick-<row>-<place>", its row from the bottom and its place from the left, the top of a wall of three "brick-3-1"; Pip\'s box "box", a card "box-5", a second card of one number "box-5-2". Under $defs, a brick, a move and a state of the kind, and the form of a scene\'s key.',
    type: "object",
    properties: {
      wall: {
        description: `The wall, its rows from the top, ${maxRows - 1} or ${maxRows}: the top one brick, each row one brick longer than the one above, each brick half over the two under it. A brick given above two given ones is their sum; at most one brick is the "?".`,
        type: "array",
        oneOf: [wallOf(maxRows - 1), wallOf(maxRows)],
      },
      box: {
        description: `Pip's box: 1 to ${maxBox} number cards in the order it shows them, each a number to put into a brick as often as asked; a number may stand twice.`,
        type: "array",
        items: number(`A card's number, 0 to ${maxNumber}.`),
        minItems: 1,
        maxItems: maxBox,
      },
      goal: {
        description:
          'The goal, one, only beside Pip\'s box. value, the number on the "?", the brick the member names: its key is the number, read off the wall by the core of constraints, and the box holds it; a state meets it where the "?" holds that number, or, with nothing put there, where its card is chosen. A wall that leaves the "?" two numbers or none is refused. fill, every brick to fill filled: true, to the wall\'s one filling; or the bricks tried, each with a number of the box, and every other brick to fill the sum of the two under it, the bricks given left as they are. Its key is the number of each brick to fill, in the order of their parts, read off the wall by the core of constraints, and the box holds each; a state meets it where every brick to fill holds its number. A wall with no one filling, or a try that leaves a brick unfilled or passes the numbers a brick holds, is refused.',
        type: "object",
        properties: {
          value: brickId('The "?", by its part.'),
          fill: {
            description: "true, or the bricks tried, by their parts, each with its number.",
            anyOf: [
              { description: "The wall's one filling.", const: true },
              {
                description: "The bricks tried.",
                type: "object",
                propertyNames: brickId("A brick to fill, by its part."),
                additionalProperties: number("The number tried in it."),
                minProperties: 1,
              },
            ],
          },
        },
        minProperties: 1,
        maxProperties: 1,
        unevaluatedProperties: false,
      },
    },
    required: ["wall"],
    dependentRequired: { goal: ["box"] },
    unevaluatedProperties: false,
    $defs: {
      brick: {
        description: `A brick: a number from 0 to ${maxNumber}, given; null, empty, a brick to fill; or "?", the brick a task asks, to fill too.`,
        anyOf: [
          number("A number given."),
          { description: "An empty brick.", type: "null" },
          { description: "The brick asked.", const: "?" },
        ],
      },
      move: {
        description:
          "A number of the box put into a brick to fill, or a card of the box chosen by its number.",
        oneOf: [
          {
            description:
              "A tap on a brick to fill, then on a card: its number goes there, in place of one put there before.",
            type: "object",
            properties: {
              fill: {
                description: "The brick and the number.",
                type: "object",
                properties: {
                  at: brickId('The brick, by its part: empty, or the "?".'),
                  number: number("A number of the box."),
                },
                required: ["at", "number"],
                unevaluatedProperties: false,
              },
            },
            required: ["fill"],
          },
          {
            description:
              "A tap on a card with no brick chosen: it is chosen, another moves the choice, the one chosen again lets it go.",
            type: "object",
            properties: { choose: number("The card, by its number.") },
            required: ["choose"],
          },
        ],
      },
      state: {
        description:
          "On a scene with Pip's box, the bricks filled and the card chosen; {} on one with no box, which plays nothing.",
        type: "object",
        properties: {
          filled: {
            description:
              "The number put into each brick to fill, by the brick's part, in the order of the parts, a brick with none left out, so that two orders of the same fills give one JSON.",
            type: "object",
            propertyNames: brickId("A brick, by its part."),
            additionalProperties: number("Its number."),
          },
          chosen: {
            description: "The card chosen, by its number, or null where none is.",
            anyOf: [number("The card's number."), { description: "None.", type: "null" }],
          },
        },
      },
      key: {
        description:
          'The key of a scene, the form of the kind solver\'s proof, read off the wall by the core of constraints: the number on the "?" the goal value asks, or the number of each brick to fill the goal fill asks, in the order of their parts.',
        oneOf: [
          number('The number on the "?".'),
          {
            description: "The number of each brick to fill, in the order of their parts.",
            type: "array",
            items: number("A brick's number."),
            minItems: 1,
            maxItems: (maxRows * (maxRows + 1)) / 2,
          },
        ],
      },
    },
  };
}
