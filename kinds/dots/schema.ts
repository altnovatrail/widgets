// The JSON Schema 2020-12 of the kind dots: its root a scene, and under $defs a move, a state and
// the form of a scene's key, with the parts they share. It follows the conventions of the module
// format's schemas, so that a validator in Go reads it as one in JavaScript does; a scene that the
// kind refuses for a reason a schema cannot say — two points at one place, a point on no line, a
// line of a point the scene lacks, not straight in its order, passing a point it does not name,
// drawing a stretch twice or crossing another where no point of both is, a part of the drawing
// inside a piece of another, a piece whose outline passes a point twice, more pieces than a drawing
// may cut or than the count reads within the kind's limits, a box that lacks the count or stands
// beside a count past its greatest number — may still match it.
import type { Json } from "../../cores/kind.js";
import { searchKeySchema } from "../../cores/search.js";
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
export const version = "1.0";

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
  choose:
    "A tap on a number of Pip's box chooses it, and on the one chosen lets it go; the scene has a box; no parameters.",
};

/** The kind's scene schema, assembled from its parts. */
export function dotsSchema(): Schema {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(version),
    title: "A scene of the widget kind dots",
    description:
      'A drawing of points and straight lines, and the figures in it: the points by name at whole coordinates, the lines through them, Pip\'s box of numbers, the operations the scene plays and at most one goal, how many triangles or squares the drawing holds. The lines cut the drawing into pieces, the regions they bound, numbered from 1 by their middles from the left and then from the top; a piece is the part "piece-<n>", a number of the box "box-<n>". Under $defs, a move and a state of the kind, and the form of a scene\'s key.',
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
          "The goal: how many figures of a shape the drawing holds, each a set of pieces whose outline is one triangle or one square, a square on its corner too. A state meets it where the number chosen is the count.",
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
    required: ["points", "lines"],
    allOf: [
      {
        description: "The operation choose needs the box, whose numbers it takes.",
        not: {
          description: "The operation choose with no box.",
          properties: {
            operations: {
              description: "The operations, choose among them.",
              properties: Object.fromEntries(
                operationNames.map((name) => [name, { description: `The operation ${name}.` }]),
              ),
              required: ["choose"],
              unevaluatedProperties: false,
            },
          },
          required: ["operations"],
          not: {
            description: "The member box.",
            properties: { box: { description: "The member box." } },
            required: ["box"],
          },
        },
      },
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
      move: {
        description: "A tap on a piece, or a tap on a number of the box.",
        oneOf: [
          {
            description: "A tap on a piece: it is shaded, and a shaded one let go.",
            type: "object",
            properties: { pick: ref("The piece.", "piece") },
            required: ["pick"],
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
