// The JSON Schema 2020-12 of the kind dots: its root a scene, and under $defs a move, a state and
// the form of a scene's key, with the parts they share. It follows the conventions of the module
// format's schemas, so that a validator in Go reads it as one in JavaScript does; a scene that the
// kind refuses for a reason a schema cannot say — two points at one place, a point on no line, a
// line of a point the scene lacks, not straight in its order, passing a point it does not name,
// drawing a stretch twice or crossing another where no point of both is, a part of the drawing
// inside a piece of another, a piece whose outline passes a point twice, more pieces than a drawing
// may cut or than the count reads within the kind's limits, a place left out that a sheet of
// paper lacks or a sheet with every place left out, copies kept on a drawing of more pieces than
// a copy's part names, a box that lacks the count or stands beside a count past its greatest
// number — may still match it.
import type { Json } from "../../cores/kind.js";
import { searchKeySchema } from "../../cores/search.js";
import { maxOut, maxSide } from "./paper.js";
import {
  maxCoordinate,
  maxLines,
  maxOnLine,
  maxPieces,
  maxPoints,
  minPoints,
  namePattern,
  shapes,
} from "./pieces.js";
import { maxBox, maxNumber, minBox, minNumber, operationNames } from "./scene.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.1";

/** The $id of the kind's schema at a version: a name, which need not resolve. */
export function schemaId(at: string): string {
  return `https://altnovatrail.github.io/widgets/kinds/dots/${at}/dots.schema.json`;
}

type Schema = { readonly [keyword: string]: Json };

const ref = (description: string, name: string): Schema => ({
  description,
  $ref: `#/$defs/${name}`,
});

const operations: Readonly<Record<(typeof operationNames)[number], string>> = {
  pick: "A tap on a piece shades it, and on a shaded one lets it go; no parameters.",
  keep: "A tap on the empty copy keeps the pieces shaded as a copy and lets them go, and a tap on a copy lets it go; the scene plays pick; no parameters.",
  choose:
    "A tap on a number of Pip's box chooses it, and on the one chosen lets it go; the scene has a box; no parameters.",
};

/**
 * Members named in a condition, each a member of the scene or an operation: Ajv's strict mode
 * asks each beside the required that names it.
 */
const named = (what: "member" | "operation", ...members: readonly string[]): Schema =>
  Object.fromEntries(members.map((name) => [name, { description: `The ${what} ${name}.` }]));

/** The condition that an object lacks a member. */
const lacks = (what: "member" | "operation", member: string): Schema => ({
  not: {
    description: `The ${what} ${member}.`,
    properties: named(what, member),
    required: [member],
  },
});

/**
 * What an operation needs, which the schema says by a not: the operation among the scene's, with
 * the operations or the scene lacking what it needs.
 */
const needs = (
  operation: string,
  description: string,
  lacking: { readonly operations?: Schema; readonly scene?: Schema },
): Schema => ({
  description,
  not: {
    description: `The operation ${operation} without it.`,
    properties: {
      operations: {
        description: `The operations, ${operation} among them.`,
        properties: named("operation", ...operationNames),
        required: [operation],
        unevaluatedProperties: false,
        ...lacking.operations,
      },
    },
    required: ["operations"],
    ...lacking.scene,
  },
});

/** The kind's scene schema, assembled from its parts. */
export function dotsSchema(): Schema {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(version),
    title: "A scene of the widget kind dots",
    description:
      'A drawing of points and straight lines, and the figures in it: the points by name at whole coordinates and the lines through them, or a sheet of squared paper in their place, Pip\'s box of numbers, the operations the scene plays and at most one goal, how many triangles or squares the drawing holds. The lines cut the drawing into pieces, the regions they bound, numbered from 1 by their middles from the left and then from the top; a piece is the part "piece-<n>", a number of the box "box-<n>", a copy kept "copy:<n>.<n>" by its pieces. Under $defs, a move and a state of the kind, and the form of a scene\'s key.',
    type: "object",
    properties: {
      points: {
        description:
          "The points, by name, each at a place of its own: where two lines meet or cross, a line's ends, and any point a line is to be cut at. Every point is on a line.",
        type: "object",
        propertyNames: ref("A point's name.", "point"),
        additionalProperties: {
          description: "The point's place: x to the right, then y down.",
          type: "array",
          items: {
            description: "A coordinate.",
            type: "integer",
            minimum: 0,
            maximum: maxCoordinate,
          },
          minItems: 2,
          maxItems: 2,
        },
        minProperties: minPoints,
        maxProperties: maxPoints,
      },
      lines: {
        description:
          "The lines, each straight through two or more points in its order. A line names every point that lies on it; two lines meet or cross only at a point both name, and no two draw one stretch.",
        type: "array",
        items: {
          description: "A line: its points from one end to the other.",
          type: "array",
          items: ref("A point of the line.", "point"),
          minItems: 2,
          maxItems: maxOnLine,
          uniqueItems: true,
        },
        minItems: 1,
        maxItems: maxLines,
      },
      paper: {
        description:
          'A sheet of squared paper in place of the points and the lines, as a shape cut from it: the kind draws the sides of its cells, a cell\'s side 1, and each cell is a piece. A point at a corner of a cell is named by the letter of its row of points, from A at the top, and its place along the row, from 0: "B3".',
        type: "object",
        properties: {
          across: {
            description: "How many cells the sheet is across.",
            type: "integer",
            minimum: 1,
            maximum: maxSide,
          },
          down: {
            description: "How many cells the sheet is down.",
            type: "integer",
            minimum: 1,
            maximum: maxSide,
          },
          out: {
            description:
              "The places left out, each once and each on the sheet, never every one: such a place is no piece, among cells too. None where left out.",
            type: "array",
            items: {
              description:
                "A place left out: how many cells from the left, then from the top, from 0.",
              type: "array",
              items: {
                description: "A count of cells.",
                type: "integer",
                minimum: 0,
                maximum: maxSide - 1,
              },
              minItems: 2,
              maxItems: 2,
            },
            maxItems: maxOut,
            uniqueItems: true,
          },
        },
        required: ["across", "down"],
        unevaluatedProperties: false,
      },
      box: {
        description:
          "Pip's box: the numbers a learner chooses among, in the order the box shows them, each once. With a goal, it holds the count.",
        type: "array",
        items: ref("A number of the box.", "number"),
        minItems: minBox,
        maxItems: maxBox,
        uniqueItems: true,
      },
      operations: {
        description: "The operations the scene plays, by their names; none where it plays none.",
        type: "object",
        properties: Object.fromEntries(
          operationNames.map((name) => [
            name,
            { description: operations[name], type: "object", unevaluatedProperties: false },
          ]),
        ),
        unevaluatedProperties: false,
      },
      goal: {
        description:
          "The goal: how many figures of a shape the drawing holds, each a set of pieces whose outline is one triangle or one square, a square on its corner too. A state meets it where the number chosen is the count, or where the copies kept are every figure of the shape and nothing else.",
        type: "object",
        properties: {
          count: {
            description: "The figures to count.",
            type: "object",
            properties: {
              of: { description: "Their shape.", enum: [...shapes] },
            },
            required: ["of"],
            unevaluatedProperties: false,
          },
        },
        minProperties: 1,
        maxProperties: 1,
        unevaluatedProperties: false,
      },
    },
    dependentRequired: { points: ["lines"], lines: ["points"] },
    oneOf: [
      {
        description: "A drawing by its points and lines.",
        properties: named("member", "points"),
        required: ["points"],
      },
      {
        description: "A sheet of squared paper.",
        properties: named("member", "paper"),
        required: ["paper"],
      },
    ],
    allOf: [
      needs("keep", "The operation keep needs the operation pick, whose pieces shaded it keeps.", {
        operations: lacks("operation", "pick"),
      }),
      needs("choose", "The operation choose needs the box, whose numbers it takes.", {
        scene: lacks("member", "box"),
      }),
    ],
    unevaluatedProperties: false,
    $defs: {
      point: {
        description: "A point's name: a capital letter and up to two digits.",
        type: "string",
        pattern: namePattern,
      },
      number: {
        description: `A number of Pip's box, from ${minNumber} to ${maxNumber}.`,
        type: "integer",
        minimum: minNumber,
        maximum: maxNumber,
      },
      piece: {
        description: "A piece of the drawing, by its number, from 1.",
        type: "integer",
        minimum: 1,
        maximum: maxPieces,
      },
      copy: {
        description: "A copy: its pieces, by their numbers, ascending.",
        type: "array",
        items: ref("A piece of the copy.", "piece"),
        minItems: 1,
        maxItems: maxPieces,
        uniqueItems: true,
      },
      move: {
        description:
          "A tap on a piece, on the empty copy, on a copy kept, or on a number of the box.",
        oneOf: [
          {
            description: "A tap on a piece: it is shaded, and a shaded one let go.",
            type: "object",
            properties: { pick: ref("The piece.", "piece") },
            required: ["pick"],
          },
          {
            description:
              "A tap on the empty copy: the pieces shaded are kept as a copy, and let go.",
            type: "object",
            properties: {
              keep: {
                description: "No parameters.",
                type: "object",
                unevaluatedProperties: false,
              },
            },
            required: ["keep"],
          },
          {
            description: "A tap on a copy kept: it is let go.",
            type: "object",
            properties: { drop: ref("The copy, as the state holds it.", "copy") },
            required: ["drop"],
          },
          {
            description: "A tap on a number of the box: it is chosen, and the one chosen let go.",
            type: "object",
            properties: { choose: ref("The number.", "number") },
            required: ["choose"],
          },
        ],
      },
      state: {
        description: "A member for each operation the scene plays.",
        type: "object",
        properties: {
          picked: {
            description:
              "On a scene that plays pick, the pieces shaded, by their numbers, ascending; empty where none is.",
            type: "array",
            items: ref("A piece shaded.", "piece"),
            maxItems: maxPieces,
            uniqueItems: true,
          },
          kept: {
            description:
              "On a scene that plays keep, the copies kept, each once, by their pieces from the first, of two that begin alike the shorter first; empty where none is.",
            type: "array",
            items: ref("A copy kept.", "copy"),
            uniqueItems: true,
          },
          chosen: {
            description: "On a scene that plays choose, the number chosen, or null where none is.",
            anyOf: [ref("The number.", "number"), { description: "None.", type: "null" }],
          },
        },
      },
      key: searchKeySchema,
    },
  };
}
