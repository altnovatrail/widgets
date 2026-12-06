// The JSON Schema 2020-12 of the kind dots: its root a scene, and under $defs a move, a state and
// the form of a scene's key, with the parts they share. It follows the conventions of the module
// format's schemas, so that a validator in Go reads it as one in JavaScript does; a scene that the
// kind refuses for a reason a schema cannot say — two points at one place, a point on no line, a
// line of a point the scene lacks, not straight in its order, passing a point it does not name,
// drawing a stretch twice or crossing another where no point of both is, a part of the drawing
// inside a piece of another, a piece whose outline passes a point twice, more pieces than a drawing
// may cut or than the count reads within the kind's limits, a place left out that a sheet of
// paper lacks or a sheet with every place left out, copies kept on a drawing of more pieces than
// a copy's part names, a corner of a band that its lattice lacks or that lies on a straight side, a
// band that touches or crosses itself or another or lies inside one, an ID or a colour of two
// bands, a place of a stick that its lattice lacks or whose points are no neighbours or stand the
// farther first, an empty place that holds a stick, a row asked of sticks that are no row of
// squares or a longer one, sticks whose pieces the count of squares does not read, a box that
// lacks the count or stands beside a count past its greatest number — may still match it.
import type { Json } from "../../cores/kind.js";
import { searchKeySchema } from "../../cores/search.js";
import { idPattern, maxIdLength } from "../line/things.js";
import { bandColors, looks, maxBands, maxCorners, maxPegs, minCorners, minPegs } from "./bands.js";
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
import { counts, maxBox, maxNumber, minBox, minNumber, operationNames } from "./scene.js";
import { maxPlaces, maxRow, minRow, placePattern } from "./sticks.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.3";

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
  check:
    "A move lays the sides and the square corners of the bands it names, in place of any laid before, and lets go the very bands laid; the scene has bands, and no goal of triangles; no parameters.",
  lay: "A tap on an empty place lays a stick there, which stays; the scene has empty places; no parameters.",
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
 * What a scene may not say together, which the schema says by a not: each member named in the
 * form given, with the scene lacking what is given beside them.
 */
const never = (
  description: string,
  what: string,
  members: Schema,
  lacking: Schema = {},
): Schema => ({
  description,
  not: { description: what, properties: members, required: Object.keys(members), ...lacking },
});

/** The operations as a member named in a condition: the operation among them, in the form given. */
const playing = (operation: string, form: Schema = {}): Schema => ({
  operations: {
    description: `The operations, ${operation} among them.`,
    properties: named("operation", ...operationNames),
    required: [operation],
    unevaluatedProperties: false,
    ...form,
  },
});

/** The members of a count named in a condition, with what it counts in the form given. */
const counted = (of: Schema = {}): Schema => ({ ...named("member", "of", "in", "row"), ...of });

/** A lattice as a member named in a condition, in the form given. */
const latticed = (description: string, form: Schema): Schema => ({
  lattice: {
    description,
    properties: named("member", "across", "down", "look"),
    unevaluatedProperties: false,
    ...form,
  },
});

/** The goal as a member named in a condition: a count in the form given. */
const counting = (description: string, form: Schema): Schema => ({
  goal: {
    description: "The goal, a count.",
    properties: {
      count: {
        description,
        properties: counted(),
        unevaluatedProperties: false,
        ...form,
      },
    },
    required: ["count"],
    unevaluatedProperties: false,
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
): Schema =>
  never(
    description,
    `The operation ${operation} without it.`,
    playing(operation, lacking.operations),
    lacking.scene,
  );

/** A count of pegs along a lattice, within the largest. */
const peg = (description: string): Schema => ({
  description,
  type: "integer",
  minimum: 0,
  maximum: maxPegs - 1,
});

/** How many pegs a lattice is one way. */
const pegs = (description: string): Schema => ({
  description,
  type: "integer",
  minimum: minPegs,
  maximum: maxPegs,
});

/** A list of places of sticks, each once. */
const places = (description: string): Schema => ({
  description,
  type: "array",
  items: ref("A place.", "place"),
  minItems: 1,
  maxItems: maxPlaces,
  uniqueItems: true,
});

/** The lattice of a scene of bands or of sticks, and the bands or the sticks on it. */
const latticeMembers: Schema = {
  lattice: {
    description:
      'A lattice in place of the points and the lines: of pegs, or of the dots of dot paper, with the bands on it, or of points with sticks on its sides. A peg is [x, y], from 0 at the left and at the top; a point of sticks is "x.y", counted the same.',
    type: "object",
    properties: {
      across: pegs("How many pegs or points the lattice is across."),
      down: pegs("How many pegs or points the lattice is down."),
      look: {
        description:
          "How a lattice of bands looks, which says it: pegs with rubber bands round them, or dot paper with shapes drawn on it. A lattice of sticks says none: the sticks alone are drawn.",
        enum: [...looks],
      },
    },
    required: ["across", "down"],
    unevaluatedProperties: false,
  },
  sticks: places(
    'The sticks on the sides of the lattice as the scene is given, each one step long, by its place: its two neighbouring points, the one nearer the top left first, "2.0-2.1". A stick or an empty place is the part of that name, and a cell the part "cell-<x>.<y>" by its top left point.',
  ),
  empty: places(
    "The empty places, drawn dashed: where a stick was taken away, or room for a row that grows. None holds a stick as the scene is given. None where left out.",
  ),
  bands: {
    description:
      "The bands on the lattice, in the order the scene shows them, each of an ID and a colour of its own. No band touches or crosses itself or another, and none lies inside another.",
    type: "array",
    items: {
      description: "A band: a closed line round the pegs it turns at.",
      type: "object",
      properties: {
        id: ref('The band\'s ID: its part is "band-<id>", a side of it "band-<id>:<n>".', "band"),
        color: { description: "The band's colour, by its name.", enum: [...bandColors] },
        corners: {
          description:
            "The pegs the band turns at, in order round it, each a peg of the lattice; a peg on a straight side is no corner. A side is numbered from 1, the first from the first corner to the second.",
          type: "array",
          items: {
            description: "A peg: how many from the left, then from the top, from 0.",
            type: "array",
            items: peg("A count of pegs."),
            minItems: 2,
            maxItems: 2,
          },
          minItems: minCorners,
          maxItems: maxCorners,
          uniqueItems: true,
        },
      },
      required: ["id", "color", "corners"],
      unevaluatedProperties: false,
    },
    minItems: 1,
    maxItems: maxBands,
  },
};

/** The kind's scene schema, assembled from its parts. */
export function dotsSchema(): Schema {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(version),
    title: "A scene of the widget kind dots",
    description:
      'A drawing of points and straight lines, and the figures in it: the points by name at whole coordinates and the lines through them, or a sheet of squared paper in their place, or a lattice of pegs with bands stretched on it, or a lattice of points with sticks on its sides; Pip\'s box of numbers, the operations the scene plays and at most one goal, how many triangles or squares the drawing holds, how many of the bands are one, or how many sticks lie, how many a row of squares takes or how many squares the sticks make. The lines cut the drawing into pieces, the regions they bound, numbered from 1 by their middles from the left and then from the top; a piece is the part "piece-<n>", a number of the box "box-<n>", a copy kept "copy:<n>.<n>" by its pieces, a band "band-<id>" and its side "band-<id>:<n>", a stick or an empty place its name, "<x>.<y>-<x>.<y>", and a cell among sticks "cell-<x>.<y>". Under $defs, a move and a state of the kind, and the form of a scene\'s key.',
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
      ...latticeMembers,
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
          "The goal: how many figures of a shape the drawing holds, each a set of pieces whose outline is one triangle or one square, a square on its corner too; or, on a scene of bands, how many of the bands are the shape; or, on a scene of sticks, how many sticks lie as the scene is given, how many a row of squares side by side takes, or how many squares have every side lying, small and big, whatever is laid since. A state meets it where the number chosen is the count, where the copies kept are every figure of the shape and nothing else, or where a stick is laid and the sticks that lie are the row asked and no other.",
        type: "object",
        properties: {
          count: {
            description: "What to count.",
            type: "object",
            properties: {
              of: {
                description:
                  "Figures of a shape, a triangle never on a scene of sticks; or sticks, on a scene of sticks alone.",
                enum: [...counts],
              },
              in: {
                description:
                  "Where they are counted, on a scene of bands, which names it: among the bands, each a figure by its corners.",
                const: "bands",
              },
              row: {
                description:
                  "With a count of sticks: how many squares side by side the row has whose sticks are counted, 3 for each square and 1 more, in place of the sticks that lie. The scene's sticks are such a row, of one square or more and of no more than asked.",
                type: "integer",
                minimum: minRow,
                maximum: maxRow,
              },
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
    dependentRequired: {
      points: ["lines"],
      lines: ["points"],
      bands: ["lattice"],
      sticks: ["lattice"],
      empty: ["sticks"],
    },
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
      {
        description: "Bands or sticks on a lattice.",
        properties: named("member", "lattice"),
        required: ["lattice"],
      },
    ],
    allOf: [
      never(
        "A lattice holds bands or sticks.",
        "A lattice with neither.",
        named("member", "lattice"),
        {
          allOf: [
            { description: "No bands.", ...lacks("member", "bands") },
            { description: "No sticks.", ...lacks("member", "sticks") },
          ],
        },
      ),
      never(
        "Bands and sticks stand on no one lattice.",
        "Bands beside sticks.",
        named("member", "bands", "sticks"),
      ),
      never("A lattice of bands says how it looks.", "Bands on a lattice with no look.", {
        ...named("member", "bands"),
        ...latticed("A lattice with no look.", lacks("member", "look")),
      }),
      never("A lattice of sticks says no look.", "Sticks on a lattice with a look.", {
        ...named("member", "sticks"),
        ...latticed("A lattice with a look.", { required: ["look"] }),
      }),
      never(
        "The operation pick needs the pieces of a drawing or of a sheet: a scene on a lattice has none.",
        "The operation pick on a lattice.",
        { ...named("member", "lattice"), ...playing("pick") },
      ),
      needs("keep", "The operation keep needs the operation pick, whose pieces shaded it keeps.", {
        operations: lacks("operation", "pick"),
      }),
      needs("check", "The operation check needs the bands, whose sides and corners it lays.", {
        scene: lacks("member", "bands"),
      }),
      needs("lay", "The operation lay needs the empty places, on one of which it lays a stick.", {
        scene: lacks("member", "empty"),
      }),
      never(
        "A check lays what makes a band a square: it stands beside no count of triangles.",
        "The operation check beside a count of triangles.",
        {
          ...playing("check"),
          ...counting("A count of triangles.", {
            properties: counted({ of: { description: "Triangles.", const: "triangle" } }),
          }),
        },
      ),
      never(
        "On a scene of bands the goal counts them, and says so.",
        "A count on a scene of bands that names no bands.",
        {
          ...named("member", "bands"),
          ...counting("A count that names nothing to count in.", lacks("member", "in")),
        },
      ),
      never(
        "A goal counts in bands on a scene of bands alone.",
        "A count in bands on a scene with no bands.",
        counting("A count in bands.", { required: ["in"] }),
        lacks("member", "bands"),
      ),
      never(
        "Sticks are counted on a scene of sticks alone.",
        "A count of sticks on a scene with none.",
        counting("A count of sticks.", {
          properties: counted({ of: { description: "Sticks.", const: "sticks" } }),
        }),
        lacks("member", "sticks"),
      ),
      never(
        "Sticks on the sides of a lattice make no triangle.",
        "A count of triangles on a scene of sticks.",
        {
          ...named("member", "sticks"),
          ...counting("A count of triangles.", {
            properties: counted({ of: { description: "Triangles.", const: "triangle" } }),
          }),
        },
      ),
      never(
        "A row is of a count of sticks.",
        "A row beside a count of figures.",
        counting("A count of figures with a row.", {
          properties: counted({ of: { description: "A figure's shape.", enum: [...shapes] } }),
          required: ["row"],
        }),
      ),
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
      band: {
        description: `A band's ID: kebab-case, at most ${maxIdLength} characters.`,
        type: "string",
        pattern: idPattern.source,
        maxLength: maxIdLength,
      },
      place: {
        description:
          'A place of a stick: its two neighbouring points, each its steps across, a dot and its steps down, the one nearer the top left first, as "2.0-2.1".',
        type: "string",
        pattern: placePattern,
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
          "A tap on a piece, on the empty copy, on a copy kept, on an empty place of sticks, or on a number of the box; or bands checked.",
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
            description:
              "Bands checked: their sides and square corners are laid, in place of any laid before, and the very bands laid are let go.",
            type: "object",
            properties: {
              check: {
                description: "The bands, by their IDs, each once.",
                type: "array",
                items: ref("A band of the scene.", "band"),
                minItems: 1,
                maxItems: maxBands,
                uniqueItems: true,
              },
            },
            required: ["check"],
          },
          {
            description: "A tap on an empty place: a stick is laid there, and stays.",
            type: "object",
            properties: { lay: ref("The place.", "place") },
            required: ["lay"],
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
          checked: {
            description:
              "On a scene that plays check, the bands checked, by their IDs in the scene's order; empty where none is.",
            type: "array",
            items: ref("A band checked.", "band"),
            maxItems: maxBands,
            uniqueItems: true,
          },
          laid: {
            description:
              "On a scene that plays lay, the places a stick was laid on, by their names in the order of their UTF-16 code units; empty where none is.",
            type: "array",
            items: ref("A place a stick was laid on.", "place"),
            maxItems: maxPlaces,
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
