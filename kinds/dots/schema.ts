// The JSON Schema 2020-12 of the kind dots: its root a scene, and under $defs a move, a state and
// the form of a scene's key, with the parts they share. It follows the conventions of the module
// format's schemas, so that a validator in Go reads it as one in JavaScript does; a scene that the
// kind refuses for a reason a schema cannot say — two points at one place, a point on no line, a
// line of a point the scene lacks, not straight in its order, passing a point it does not name,
// drawing a stretch twice or crossing another where no point of both is, a part of the drawing
// inside a piece of another, a piece whose outline passes a point twice, more pieces than a drawing
// may cut or than the count reads within the kind's limits, a place left out that a sheet of paper
// lacks or a sheet with every place left out, a size of which the drawing holds no figure, copies
// kept on a drawing of more pieces than a copy's part names, a corner of a band that its lattice
// lacks or that lies on a straight side, a band that touches or crosses itself or another or lies
// inside one, an ID or a colour of two bands, a place of a stick that its lattice lacks or whose
// points are no neighbours or stand the farther first, an empty place that holds a stick, a row
// asked of sticks that are no row of squares or a longer one, sticks whose pieces the count of
// squares does not read, a text to reach that is the scene's own or of other symbols, an ID or a
// sum that two sums of a box have, a box of which one stick moved makes no thing or two, a box that
// lacks the count or stands beside a count past its greatest number, two corners of a plane figure
// or of a figure on squared paper at one place, two such figures not apart or without a letter
// each, an area of a figure the sheet lacks or of the smaller of two over the larger, a corner a
// straight side passes, sides that touch or cross, an inner side that is none or none beside a
// push, other than a side for each corner, a second "?", ticks no other side has or beside "equal",
// or two lengths for one set of equal sides, lengths that do not fit the figure or the scale it is
// drawn to, or tell no perimeter, no area or no "?", sides to write whose lengths the figure does
// not tell or the box lacks, a part of a figure that goes round nothing or is the whole of it, a
// side that is no whole number of the shortest or whose number the box lacks, a rectangle that lies
// not inside the figure or meets another, a path not as wide at each side or too thin for its
// width's words, squares to draw on a figure not laid by them, a sum that is true as it stands or
// that one stick mends, and one that two sticks make true no way or two, a staircase that pushes
// out to no rectangle, a sheet whose cells make no one shape beside its perimeter, a corner off the
// squared paper, an area that is no whole number of squares, a figure whose halves a join or a
// supposition does not take, a figure to draw in one stroke with a part that hangs loose or more
// lines from point to point than it takes, the ends asked of one that has no two points of an odd
// number of lines, a sheet cut apart whose two cuts stand at one place or off it, that is too thin or
// whose goal asks what its picture tells already or never does, or whose colours are fewer or more
// than its parts, a top of a triangle off its side, its height drawn already where a tap draws it, a
// rectangle too tall or too long, an area that is no whole number, a ring of points whose numbers no
// lines give where a goal counts the lines, a picture of angles drawn otherwise than it says, whose
// angles and sides do not hold together, or that does not settle the one a goal asks, a picture of
// areas one of whose lengths or areas is not what the rest of it gives, or whose lines cross where no
// point is — may still match it.
import type { Json } from "../../cores/kind.js";
import { searchKeySchema } from "../../cores/search.js";
import { idPattern, maxIdLength } from "../line/things.js";
import { angleGoals, angleOperations } from "./anglesPlay.js";
import {
  anglesGoals,
  anglesMember,
  anglesMoves,
  anglesOperations,
  anglesState,
  anglesSupposed,
} from "./anglesSchema.js";
import { areaOf, maxInside } from "./areas.js";
import {
  bandColors,
  figureColors,
  looks,
  maxBands,
  maxCorners,
  maxPegs,
  minCorners,
  minPegs,
} from "./bands.js";
import { maxDegree, maxJoined, maxLinks, maxRing, maxTold, minRing } from "./degrees.js";
import {
  maxSymbols,
  placeNames,
  sumPattern,
  symbolPattern,
  symbolPlacePattern,
  textPattern,
} from "./digits.js";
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
import {
  maxInner,
  maxLength,
  maxPlaneCorners,
  maxRuns,
  maxTicks,
  maxTotal,
  minLength,
  minPlaneCorners,
  unitPattern,
  ways,
} from "./plane.js";
import { regionOperations } from "./regionsPlay.js";
import {
  areaAsked,
  regionsGoals,
  regionsMoves,
  regionsOperations,
  regionsState,
  regionsSupposed,
  sharesMember,
  slideMember,
} from "./regionsSchema.js";
import {
  arcsMember,
  comparedKey,
  halvesMember,
  roundsGoalTexts,
  roundsMoves,
  roundsOperationTexts,
  roundsState,
  roundsSupposed,
} from "./roundsSchema.js";
import { maxPartSides, minPartSides } from "./scaled.js";
import { counts, maxArea, maxBox, maxNumber, minBox, minNumber, operationNames } from "./scene.js";
import {
  maxCuts,
  maxParts,
  maxSheet,
  maxWays,
  minCuts,
  minParts,
  sheetUnit,
  wholeAsks,
} from "./sheet.js";
import {
  halvesAs,
  labelPattern,
  maxCells,
  maxFigureCorners,
  maxFigures,
  maxHalves,
  minCells,
} from "./squares.js";
import { maxPlaces, maxRow, minRow, placePattern } from "./sticks.js";
import { maxAskedPoints, maxStrokeLines, maxStrokePoints, minStrokePoints } from "./stroke.js";
import { maxSupposed } from "./suppose.js";
import { maxSlide, maxTops, maxTriangle, triangleParts } from "./triangle.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.17";

/** The $id of the kind's schema at a version: a name, which need not resolve. */
export function schemaId(at: string): string {
  return `https://altnovatrail.github.io/widgets/kinds/dots/${at}/dots.schema.json`;
}

type Schema = { readonly [keyword: string]: Json };

const ref = (description: string, name: string): Schema => ({
  description,
  $ref: `#/$defs/${name}`,
});

/** An object of $defs at its place, where it takes no other member. */
const closed = (description: string, name: string): Schema => ({
  ...ref(description, name),
  unevaluatedProperties: false,
});

const operations: Readonly<Record<(typeof operationNames)[number], string>> = {
  pick: "A tap on a piece shades it, and on a shaded one lets it go; no parameters.",
  keep: "A tap on the empty copy keeps the pieces shaded as a copy and lets them go, and a tap on a copy lets it go; the scene plays pick; no parameters.",
  check:
    "A move lays the sides and the square corners of the bands it names, in place of any laid before, and lets go the very bands laid; the scene has bands, and no goal of triangles; no parameters.",
  lay: "A tap on an empty place lays a stick there, which stays; the scene has empty places, or a text, whose every place with no stick is one; no parameters.",
  move: "A stick of a digit is lifted and put on a place with no stick of the same number, the digits that stand side by side, or, with across, of any digit, plus or minus; the scene has a text.",
  walk: "A ladybird stands at the first corner of a plane figure, and a tap on the side that leads on from her, in the order of the sides, takes her along it to its far corner, till she is back where she began; a side walked stays so; the scene has a plane figure; no parameters.",
  write:
    "A tap on a side of a plane figure and then on a length of the box writes it on the side, in place of the one written there, and the very length written there again lets it go; beside walk, only once the ladybird has gone all round; the scene has a plane figure with a side whose length is not given, and a box, and plays no choose; no parameters.",
  measure:
    "A tap on a side of the part of a figure drawn to scale, or, where the scene names no part, of the figure, and then on a number of the box says how many of the shortest side it is, in place of the number said there, and the very number said there again lets it go; each side is a whole number of the shortest, and the box holds it; the scene has a plane figure drawn to scale and a box, and plays no choose, write, walk or push; with shorts, the numbers of the box said of sides alone, the scene plays choose, which takes the others, and its goal may be any of lengths.",
  push: "A tap on a step of a staircase, or a move, pushes its steps of one way out to the sides of its box, where they lie end to end as a rectangle's sides, and the same again brings them back; beside walk or write the sides take those taps, and the push is a move alone; the scene has a plane figure whose every side runs across or down; no parameters.",
  join: "A tap on a half of a square and then on another joins the two into a square, and they stay joined; the scene has a figure on squared paper of halves in an even count, few enough to keep in mind; no parameters.",
  draw: "A tap on a point sets the pencil down there, and a tap on a point a line leads to from it draws the line; a line is drawn once and stays; the scene has points and lines, a figure to draw in one stroke, and plays no suppose; no parameters.",
  suppose:
    "A move, and no tap, lays over the picture how an option of a fork reads it, in place of any laid before, and lets go the very one laid: the sides of a plane figure it counts, or the outer rectangle it reckons with where a path goes round one inside; how it takes the halves of a figure on squared paper; or the sticks of a text it moves or adds, where the goal is one stick moved across the text, or two, and no tap moves one; or the stroke it draws on a figure of points and lines, beside no draw; or the length it takes each cut of a sheet for, with how much more the parts then make; or the rectangle whose area it takes for a triangle's; or the lines it draws between the points of a ring, in place of the learner's while they lie; or the angles it lays into an angle marked, or the two sides of a triangle it takes for equal; or the areas of a picture of areas it adds, and those it takes away; or the half circles of a figure it counts, or the lengths it takes those of a line for; no parameters.",
  ...anglesOperations,
  ...regionsOperations,
  ...roundsOperationTexts,
  apart:
    "A tap, or a move, draws the parts of a sheet cut apart away from one another, each cut then two sides, and the same again brings them back; the scene has a sheet; no parameters.",
  height:
    "A tap, or a move, draws the height of a triangle from its top to its base, which cuts the rectangle in two and each of them in halves, and the same again takes it away; the scene has one triangle; no parameters.",
  slide: `A tap on a place of the side across, or a move, slides the triangle's top there; of two, the first one's; the scene has a triangle, its base at most ${maxSlide}. Or a tap on a place of the line beside the base of a picture of areas by lengths, whose triangle's tip slides there, beside no link; no parameters.`,
  link: "A tap on a point of a ring and then on another joins the two by a line, and the same two again takes it off; no point is joined to itself, and none twice to another; the scene has a ring of points, each with its number. Or on two points of a picture of areas with no line between them: by lengths, one line lies at a time, another in its place; by shares, a line crosses others at points of the scene alone; beside no slide and no pass; no parameters.",
  choose:
    "A tap on a thing among the options chooses it, and on the one chosen lets it go; the scene has a box; no parameters.",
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
const counted = (of: Schema = {}): Schema => ({
  ...named("member", "of", "in", "row", "sizes", "first"),
  ...of,
});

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

/** The goal as a member named in a condition: one that asks what its one member names. */
const asking = (name: string): Schema => ({
  goal: {
    description: `The goal, ${name}.`,
    properties: named("member", name),
    required: [name],
    unevaluatedProperties: false,
  },
});

/** The scene's text as a member named in a condition, by a pattern. */
const texted = (description: string, pattern: string): Schema => ({
  text: { description, type: "string", pattern },
});

/** The row of options as a member named in a condition: one that holds a number, or a thing that is none. */
const boxed = (description: string, holds: "number" | "sum"): Schema => {
  const number: Schema = { description: "A number.", type: "integer" };
  const sum: Schema = { description: "A thing that is no number.", not: number };
  return { box: { description, contains: holds === "number" ? number : sum } };
};

/** A side of a plane figure whose length is "?", or, by false, one whose length is not given. */
const given = (length: "?" | false): Schema =>
  length === "?"
    ? {
        properties: {
          ...named("member", "ticks"),
          length: { description: 'The length "?".', const: "?" },
        },
        required: ["length"],
        unevaluatedProperties: false,
      }
    : {
        not: {
          description: "A length given.",
          properties: { length: { description: "A length.", type: "integer" } },
          required: ["length"],
        },
      };

/** A plane figure as a member named in a condition: one with no side of the form given. */
const sidesWithout = (description: string, side: Schema): Schema => ({
  plane: {
    description: "A plane figure.",
    properties: {
      ...named(
        "member",
        "corners",
        "unit",
        "inner",
        "equal",
        "runs",
        "scaled",
        "part",
        "told",
        "inside",
        "path",
        "grid",
      ),
      sides: {
        description: "Its sides, none such.",
        not: { description: "Such a side among them.", contains: { description, ...side } },
      },
    },
    unevaluatedProperties: false,
  },
});

/** A plane figure as a member named in a condition, in the form given. */
const planed = (description: string, form: Schema): Schema => ({
  plane: {
    description,
    properties: named("member", ...Object.keys(planeMember.properties as Schema)),
    unevaluatedProperties: false,
    ...form,
  },
});

/**
 * The goal as a member named in a condition: one whose own member, of the members named, is in the
 * form given.
 */
const askingWith = (name: string, members: readonly string[], form: Schema): Schema => ({
  goal: {
    description: `The goal, ${name}.`,
    properties: {
      [name]: {
        description: `The goal ${name}, such.`,
        properties: named("member", ...members),
        unevaluatedProperties: false,
        ...form,
      },
    },
    required: [name],
    unevaluatedProperties: false,
  },
});

/** The condition that a scene plays no such operation. */
const playsNo = (operation: string): Schema => ({
  description: `No operation ${operation}.`,
  not: {
    description: `The operation ${operation}.`,
    properties: playing(operation),
    required: ["operations"],
  },
});

/** A place of a symbol of a text, by its part. */
const symbolPlace = (description: string): Schema => ref(description, "symbolPlace");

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

/** A list of a figure's corners, each [x, y], no farther than the greatest given. */
const cornersOf = (description: string, most: number, mostCorners: number): Schema => ({
  description,
  type: "array",
  items: corner(most),
  minItems: minPlaneCorners,
  maxItems: mostCorners,
  uniqueItems: true,
});

/** A corner's place, [x, y]. */
const corner = (most: number): Schema => ({
  description: "A corner: x to the right, then y down.",
  type: "array",
  items: { description: "A coordinate.", type: "integer", minimum: 0, maximum: most },
  minItems: 2,
  maxItems: 2,
});

/** The colour a figure's statement names it by. */
const figureColor = (what: string): Schema => ({
  description: `${what}, by its name, as where the statement names it by its colour; the pale colour of every figure where left out.`,
  enum: [...figureColors],
});

/** A figure on squared paper. */
const squaresMember: Schema = {
  description:
    'Squared paper with a figure drawn on it, or two apart, in place of every other way to draw: a sheet of cells and each figure by its corners, where the sheet\'s lines cross. A figure is the part "figure-<n>" by its number from 1, and every cell of the sheet the part "cell-<x>.<y>" by its top left point, one the figure takes half of by a side from corner to corner standing for that half. The squares its halves are joined into are the part "joined", where the scene plays join.',
  type: "object",
  properties: {
    across: {
      description: "How many cells the sheet is across.",
      type: "integer",
      minimum: minCells,
      maximum: maxCells,
    },
    down: {
      description: "How many cells the sheet is down.",
      type: "integer",
      minimum: minCells,
      maximum: maxCells,
    },
    figures: {
      description:
        "The figures: one, or two that share no cell and touch nowhere, each with a letter of its own.",
      type: "array",
      items: {
        description: "A figure.",
        type: "object",
        properties: {
          corners: cornersOf(
            "The corners in order round the figure, either way, each on the sheet and at a place of its own, the figure turning at each: x cells from the left, then y from the top. No side touches or crosses another but at a shared corner.",
            maxCells,
            maxFigureCorners,
          ),
          label: {
            description:
              'Its letter, one capital in the script of the lesson\'s language, written in it, as "A" or "Б"; none where left out.',
            type: "string",
            pattern: labelPattern,
          },
          color: figureColor("The colour the figure is painted in"),
        },
        required: ["corners"],
        unevaluatedProperties: false,
      },
      minItems: 1,
      maxItems: maxFigures,
    },
  },
  required: ["across", "down", "figures"],
  unevaluatedProperties: false,
};

/** A side of a plane figure by its number. */
const sideNumber = (description: string): Schema => ({
  description,
  type: "integer",
  minimum: 1,
  maximum: maxPlaneCorners,
});

/** A plane figure with the lengths of its sides. */
const planeMember: Schema = {
  description:
    'A plane figure in place of every other way to draw: a polygon of whole corners, each side a part "side-<n>" with what the picture writes on it, its length, a "?" or nothing, and the ticks that mark equal sides. The figure is the part "plane". The picture is no measure unless the scene says it is drawn to scale: the corners lay it out, and a side\'s length is what the scene writes.',
  type: "object",
  properties: {
    corners: cornersOf(
      "The corners in order round the figure, either way, each at a place of its own, the figure turning at each, but at one where an inner side ends and parts a straight side in two. A side is numbered from 1, the first from the first corner to the second. No side touches or crosses another but at a shared corner.",
      maxCoordinate,
      maxPlaneCorners,
    ),
    inner: {
      description:
        'The sides inside a figure made of several joined at their sides, each its two ends: a corner of the figure, or an end another inner side has too, all of it inside the figure and meeting the other sides at its ends alone. Each is a part "inner-<n>", drawn as the sides of the edge are, in no walk and no perimeter and with no length written. None where left out.',
      type: "array",
      items: {
        description: "An inner side: its two ends.",
        type: "array",
        items: corner(maxCoordinate),
        minItems: 2,
        maxItems: 2,
        uniqueItems: true,
      },
      minItems: 1,
      maxItems: maxInner,
    },
    runs: {
      description:
        'Runs of sides whose length the picture tells together, beside them, as "36 cm" along the top of three squares in a row: each two sides or more along one straight line, no side in two of them. Equal sides of a run share its length. Each is a part "run-<n>". None where left out.',
      type: "array",
      items: {
        description: "A run: its first side and its last by their numbers, and their length.",
        type: "object",
        properties: {
          from: sideNumber("The first side."),
          to: sideNumber("The last side."),
          length: {
            description: "How long they are together.",
            type: "integer",
            minimum: minLength,
            maximum: maxLength,
          },
        },
        required: ["from", "to", "length"],
        unevaluatedProperties: false,
      },
      minItems: 1,
      maxItems: maxRuns,
    },
    equal: {
      description:
        "Only true: every side is equal, as the statement says it, and the picture ticks none, since ticks on the sides of the edge alone would tell them from the inner ones. None where left out.",
      const: true,
    },
    scaled: {
      description:
        "Only true: the figure is drawn to scale, every side as long as its corners are apart, as squares cut into equal strips are, so that one length told of it, of the way round it or round its part, tells every other. Every side runs across or down, and equal sides are drawn as long as one another. None where left out.",
      const: true,
    },
    part: {
      description:
        'A part of a figure drawn to scale, tinted, as one strip of a square: its sides by their parts, "side-<n>" and "inner-<n>", one after another round it, one inside at the least. It is the part "part". None where left out.',
      type: "array",
      items: ref("A side round the part.", "side"),
      minItems: minPartSides,
      maxItems: maxPartSides,
      uniqueItems: true,
    },
    told: {
      description:
        'Only true: the way round the part, which the goal gives as "part", is written within it, "P = 160 m", as where the statement calls it P and leaves the number to the picture. The part is a rectangle with no side inside it and room for the words. None where left out.',
      const: true,
    },
    inside: {
      description:
        'Rectangles that lie inside the figure, as a rug on a floor, apart from one another, on a figure whose every side runs across or down, with no side inside it and not drawn to scale. Each is a part "inside-<n>". None where left out.',
      type: "array",
      items: {
        description: "A rectangle inside: its corners and its lengths.",
        type: "object",
        properties: {
          from: corner(maxCoordinate),
          to: {
            ...corner(maxCoordinate),
            description: "Its corner at the bottom right, from at the top left.",
          },
          across: {
            description: "How long it is across; no length is written where left out.",
            type: "integer",
            minimum: minLength,
            maximum: maxLength,
          },
          down: {
            description: "How long it is down; no length is written where left out.",
            type: "integer",
            minimum: minLength,
            maximum: maxLength,
          },
        },
        required: ["from", "to"],
        unevaluatedProperties: false,
      },
      minItems: 1,
      maxItems: maxInside,
    },
    path: {
      description:
        'The width of the path between a rectangle and the one rectangle inside it, as wide at each of its sides and drawn so, a ninth of the figure\'s width and a seventh of its height at the least: the outer lengths are the inner ones and twice the width. Its strips are the parts "path-top", "path-right", "path-bottom" and "path-left". None where left out.',
      type: "integer",
      minimum: minLength,
      maximum: maxLength,
    },
    grid: {
      description:
        "Only true: the squares of the unit are drawn on the figure, to count its area by, a side of a square one step of the corners' places. Every side runs across or down, none longer than 12, and every length told, of a rectangle inside and of the path too, is as many as it is drawn. None where left out.",
      const: true,
    },
    sides: {
      description:
        'The sides in order, one for each corner: what the picture writes on each. At most one "?". Sides of one count of ticks are equal, two or more of them, and given no two lengths.',
      type: "array",
      items: {
        description: "What a side shows; nothing where it is an empty object.",
        type: "object",
        properties: {
          length: {
            description: 'Its length, written with the unit, or "?" for the side a goal asks.',
            anyOf: [
              { description: "A length.", type: "integer", minimum: minLength, maximum: maxLength },
              { description: "The side asked.", const: "?" },
            ],
          },
          ticks: {
            description: "How many ticks mark it as equal to the sides of as many.",
            type: "integer",
            minimum: 1,
            maximum: maxTicks,
          },
        },
        unevaluatedProperties: false,
      },
      minItems: minPlaneCorners,
      maxItems: maxPlaneCorners,
    },
    unit: {
      description:
        'The unit written after each length, in the lesson\'s language, as "cm" or "см"; none where left out.',
      type: "string",
      pattern: unitPattern,
    },
  },
  dependentRequired: { part: ["scaled"], told: ["part"], path: ["inside"] },
  required: ["corners", "sides"],
  unevaluatedProperties: false,
};

/** The member that lists the numbers of the box said of sides. */
const sideNumbers: Schema = {
  shorts: {
    description:
      "The numbers of the box said of sides alone, each once: a tap on one says the side chosen, and a tap on any other chooses it. The answer is none of them.",
    type: "array",
    items: ref("A number of the box.", "number"),
    minItems: 1,
    maxItems: maxBox - 1,
    uniqueItems: true,
  },
};

/** The member that says a stick of a text goes from any symbol to any other. */
const across: Schema = {
  across: {
    description:
      "Only true: a stick goes from any digit or sign to any other, so that a minus given a stick is a plus and a plus with one taken a minus; an equals keeps its two, and no symbol gives its last. The operation move and the goal of one stick moved both say it, or neither does. A stick stays within its number where left out.",
    const: true,
  },
};

/** The move and the goal of one stick moved as members named in a condition, across the text or not. */
const acrossSaid = (which: "move" | "move-one", said: boolean): Schema => {
  const form: Schema = said ? { required: ["across"] } : lacks("member", "across");
  const one: Schema = {
    [which]: {
      description: `One stick moved, ${said ? "across the text" : "within one number"}.`,
      properties: named("member", "across"),
      unevaluatedProperties: false,
      ...form,
    },
  };
  return which === "move"
    ? playing("move", { properties: { ...named("operation", ...operationNames), ...one } })
    : {
        goal: {
          description: "The goal, one stick moved.",
          properties: one,
          required: ["move-one"],
          unevaluatedProperties: false,
        },
      };
};

/** What lays a stroke on a figure, the learner's or an option's. */
const strokeLaid: readonly Schema[] = (["draw", "suppose"] as const).map((operation) => ({
  description: `The operation ${operation}.`,
  properties: playing(operation),
  required: ["operations"],
}));

/**
 * What says that a scene's points and lines are a figure to draw in one stroke, one of the six.
 */
const strokeSaid: Schema = {
  anyOf: [
    ...strokeLaid,
    ...(["one-stroke", "ends", "odd", "strokes"] as const).map((goal) => ({
      description: `The goal ${goal}.`,
      properties: asking(goal),
      required: ["goal"],
    })),
  ],
};

/** The points of a figure to draw in one stroke, to a most, where the scene says what is given. */
const strokePoints = (figure: string, most: number, said: Schema): Schema =>
  never(
    `${figure} has ${minStrokePoints} to ${most} points.`,
    "Fewer or more points of a figure to draw.",
    {
      points: {
        description: "Fewer or more points.",
        not: {
          description: "As many as it takes.",
          type: "object",
          minProperties: minStrokePoints,
          maxProperties: most,
        },
      },
    },
    said,
  );

/** What a figure to draw in one stroke needs of a scene. */
const strokeAdditions: readonly Schema[] = [
  needs("draw", "The operation draw needs the points and the lines of a figure.", {
    scene: lacks("member", "points"),
  }),
  ...(["one-stroke", "ends", "odd", "strokes"] as const).map((goal) =>
    never(
      "A stroke draws a figure of points and lines.",
      `The goal ${goal} on a scene with no points.`,
      asking(goal),
      lacks("member", "points"),
    ),
  ),
  never(
    "The figure is drawn by the operation draw.",
    "The goal one-stroke on a scene that plays no draw.",
    asking("one-stroke"),
    { allOf: [playsNo("draw")] },
  ),
  never(
    "A supposition lays its stroke where the learner's would lie.",
    "The operation suppose beside draw.",
    playing("suppose", { required: ["suppose", "draw"] }),
  ),
  strokePoints("A figure to draw in one stroke", maxAskedPoints, strokeSaid),
  strokePoints("A figure a stroke is laid on", maxStrokePoints, { anyOf: strokeLaid }),
  never(
    "A figure to draw in one stroke has no pieces.",
    "The operation pick on a figure to draw.",
    { ...named("member", "points"), ...playing("pick") },
    strokeSaid,
  ),
  never(
    "A figure to draw in one stroke has no pieces to count.",
    "A count on a figure to draw.",
    { ...named("member", "points"), ...asking("count") },
    strokeSaid,
  ),
];

/** A whole length of a sheet or a triangle, from a least to a greatest. */
const measure = (description: string, least: number, most: number): Schema => ({
  description,
  type: "integer",
  minimum: least,
  maximum: most,
});

/** The unit after each length, as a plane figure has it. */
const unitMember: Schema = {
  description: "The unit written after each length, one to four letters; none where left out.",
  type: "string",
  pattern: sheetUnit,
};

/** The sheet cut apart, the triangle in its rectangle, the ring of points, the angles and the areas. */
const figuredMembers: Schema = {
  sheet: {
    description:
      'A sheet cut apart, in place of every other way to draw: a rectangle by its two lengths, drawn to scale, with one to four straight cuts from side to side. It is the part "sheet"; its sides are "edge-top", "edge-right", "edge-bottom" and "edge-left"; each cut is the part "cut-<n>" in the order given, and the two edges it makes "cut-<n>:1", to its left or above it, and "cut-<n>:2"; and each part of the sheet is "piece-<n>", in rows from the top, each from the left. No side is longer than three times the other, and no part thinner than a tenth of the longer.',
    type: "object",
    properties: {
      across: measure("How long it is across.", 2, maxSheet),
      down: measure("How long it is down.", 2, maxSheet),
      unit: unitMember,
      blank: {
        description:
          "The lengths the picture leaves blank, each once, as where a goal asks a cut as long as that side; both are written where left out.",
        type: "array",
        items: { description: "A way.", enum: [...ways] },
        minItems: 1,
        maxItems: ways.length,
        uniqueItems: true,
      },
      cuts: {
        description: "The cuts, each at a place of its own between two sides.",
        type: "array",
        items: {
          description: "A cut, by one member: the way it runs, and where it stands.",
          type: "object",
          properties: {
            down: measure("A cut that runs down, how far it is from the left.", 1, maxSheet - 1),
            across: measure("A cut that runs across, how far it is from the top.", 1, maxSheet - 1),
          },
          minProperties: 1,
          maxProperties: 1,
          unevaluatedProperties: false,
        },
        minItems: minCuts,
        maxItems: maxCuts,
        uniqueItems: true,
      },
      colors: {
        description:
          "The colour of each part by its name, one for every part in the order of their numbers, two alike allowed, as where a task tells its parts by their colours; the sheet is of one pale colour where left out.",
        type: "array",
        items: { description: "A colour.", enum: [...bandColors] },
        minItems: minParts,
        maxItems: maxParts,
      },
    },
    required: ["across", "down", "cuts"],
    unevaluatedProperties: false,
  },
  triangle: {
    description:
      'A triangle on the base of a rectangle, its top on the side across, in place of every other way to draw; or two of one base and one height, each in a rectangle of its own, side by side. A triangle is the part "triangle-<n>", its rectangle "rectangle-<n>", and the height drawn from its top "height". The height is from a quarter of the base to one and a half of it.',
    type: "object",
    properties: {
      base: measure("The base, which is how long the rectangle is across.", 1, maxTriangle),
      height: measure("The height, which is how long the rectangle is down.", 1, maxTriangle),
      tops: {
        description:
          "Where the top of each triangle stands along its side, a whole length from the left, from 0 to the base.",
        type: "array",
        items: measure("A top's place.", 0, maxTriangle),
        minItems: 1,
        maxItems: maxTops,
        uniqueItems: true,
      },
      unit: unitMember,
      color: figureColor("The colour the triangles are painted in"),
      dashed: {
        description:
          "Only true: each height stands from the start as a dashed line, which a statement speaks of, with no length but the rectangle's; the scene then plays no height. No line where left out.",
        const: true,
      },
    },
    required: ["base", "height", "tops"],
    unevaluatedProperties: false,
  },
  degrees: {
    description: `Points in a ring, each with how many lines it is to have, in place of every other way to draw: the numbers in the ring's order, clockwise from the top. The points are named A, B, C and on, each the part "point:<name>"; at most ${maxJoined} of them where the scene plays link or suppose, which draw lines. Lines may join any two of them, but none a point to itself and none the same two twice.`,
    type: "array",
    items: {
      description: 'How many lines the point is to have, fewer than there are points, or "?".',
      anyOf: [
        measure("A number of lines.", 0, maxDegree),
        { description: "The number the goal asks.", const: "?" },
      ],
    },
    minItems: minRing,
    maxItems: maxRing,
  },
  angles: anglesMember,
  slide: slideMember,
  shares: sharesMember,
  arcs: arcsMember,
  halves: halvesMember,
};

/** None of some members in a scene, each by its name. */
const lacksAll = (members: readonly string[]): Schema => ({
  allOf: members.map((member) => ({ description: `No ${member}.`, ...lacks("member", member) })),
});

/**
 * What a sheet cut apart, a triangle, a ring of points, and a picture of angles, of areas or of
 * half circles need of a scene.
 */
const figuredAdditions: readonly Schema[] = [
  ...(
    ["sheet", "triangle", "degrees", "angles", "slide", "shares", "arcs", "halves"] as const
  ).flatMap((member) => [
    never("The picture has no pieces of a drawing.", `The operation pick beside ${member}.`, {
      ...named("member", member),
      ...playing("pick"),
    }),
    never("The picture has no figures to count.", `A count beside ${member}.`, {
      ...named("member", member),
      ...asking("count"),
    }),
  ]),
  ...(
    [
      ["apart", "sheet"],
      ["height", "triangle"],
      ...angleOperations.map((operation) => [operation, "angles"] as const),
      ...regionOperations.map((operation) => [operation, "shares"] as const),
      ["fit", "arcs"],
      ["shift", "halves"],
      ["arc", "halves"],
    ] as const
  ).map(([operation, member]) =>
    needs(operation, `The operation ${operation} needs the member ${member}.`, {
      scene: lacks("member", member),
    }),
  ),
  ...(
    [
      ["slide", ["triangle", "slide"]],
      ["link", ["degrees", "slide", "shares"]],
    ] as const
  ).map(([operation, members]) =>
    needs(operation, `The operation ${operation} needs one of the members ${members.join(", ")}.`, {
      scene: lacksAll(members),
    }),
  ),
  ...(["slide", "pass"] as const).map((operation) =>
    never(
      "A tap on a point, and a line drawn there, is of the operation link alone.",
      `The operation link beside ${operation}.`,
      playing("link", { required: ["link", operation] }),
    ),
  ),
  ...(["difference", "times"] as const).map((goal) =>
    never(
      `The goal ${goal} is of a picture of areas.`,
      `The goal ${goal} without one.`,
      asking(goal),
      lacksAll(["slide", "shares"]),
    ),
  ),
  ...(
    [
      ["perimeters", "sheet"],
      ["cut", "sheet"],
      ["whole", "sheet"],
      ["lines", "degrees"],
      ["possible", "degrees"],
      ["wanted", "degrees"],
      ...angleGoals.map((goal) => [goal, "angles"] as const),
      ["parallel", "slide"],
      ["tip", "slide"],
      ["drawn-line", "shares"],
      ["fitted", "arcs"],
      ["way", "halves"],
      ["pieces", "halves"],
      ["written", "halves"],
    ] as const
  ).map(([goal, member]) =>
    never(
      `The goal ${goal} is of the member ${member}.`,
      `The goal ${goal} without it.`,
      asking(goal),
      lacks("member", member),
    ),
  ),
  never(
    "Half circles are on a figure or on a line.",
    "The goal compare on a scene with neither.",
    asking("compare"),
    lacksAll(["arcs", "halves"]),
  ),
  ...(["link", "suppose"] as const).map((operation) =>
    never(
      `The lines of a ring of at most ${maxJoined} points are drawn.`,
      `The operation ${operation} on a ring of more.`,
      {
        ...playing(operation),
        degrees: { description: "More points.", type: "array", minItems: maxJoined + 1 },
      },
    ),
  ),
  never(
    "The lines are drawn by the operation link.",
    "The goal possible on a scene that plays no link.",
    asking("possible"),
    { allOf: [playsNo("link")] },
  ),
  ...(
    [
      ["equal-sides", "tick"],
      ["prolong", "prolong"],
      ["carry", "carry"],
      ["parallel", "link"],
      ["tip", "slide"],
      ["drawn-line", "link"],
      ["fitted", "fit"],
      ["pieces", "shift"],
      ["written", "arc"],
    ] as const
  ).map(([goal, operation]) =>
    never(
      `The goal ${goal} is met by the operation ${operation}.`,
      `The goal ${goal} on a scene that plays no ${operation}.`,
      asking(goal),
      { allOf: [playsNo(operation)] },
    ),
  ),
  ...(["fill", "arc"] as const).map((operation) =>
    needs(operation, `The operation ${operation} needs the box, whose numbers it writes.`, {
      scene: lacks("member", "box"),
    }),
  ),
  ...(
    [
      ["fill", "choose", "A tap on the box writes a number on the angle tapped."],
      ["arc", "choose", "A tap on the box writes a number on the half circle tapped."],
      ["arc", "shift", "A length written is of a piece that stays."],
      ["suppose", "shift", "The lengths an option takes are of pieces that stay."],
      ["prolong", "tick", "A tap on a side leads it on, or ticks it."],
    ] as const
  ).map(([operation, other, why]) =>
    never(
      why,
      `The operation ${operation} beside ${other}.`,
      playing(operation, { required: [operation, other] }),
    ),
  ),
];

/** The operations, measure among them in the form given. */
const measured = (description: string, form: Schema): Schema => ({
  ...named("operation", ...operationNames),
  measure: {
    description,
    properties: named("member", "shorts"),
    unevaluatedProperties: false,
    ...form,
  },
});

/** What squared paper, a supposition and a stick that goes across the text need of a scene. */
const additions: readonly Schema[] = [
  never("A figure on squared paper has no pieces.", "The operation pick on squared paper.", {
    ...named("member", "squares"),
    ...playing("pick"),
  }),
  never("A figure on squared paper has no pieces to count.", "A count on squared paper.", {
    ...named("member", "squares"),
    ...asking("count"),
  }),
  needs("join", "The operation join needs a figure on squared paper, whose halves it joins.", {
    scene: lacks("member", "squares"),
  }),
  never(
    "The squares of a figure are asked of squared paper.",
    "The goal pairs on a scene with no squared paper.",
    asking("pairs"),
    lacks("member", "squares"),
  ),
  never(
    "An area is of a figure on squared paper, of a plane figure, of a triangle, of a picture of areas or of a figure with half circles.",
    "An area on a scene with none of them.",
    asking("area"),
    {
      allOf: [
        { description: "No plane figure.", ...lacks("member", "plane") },
        { description: "No squared paper.", ...lacks("member", "squares") },
        { description: "No triangle.", ...lacks("member", "triangle") },
        { description: "No areas by lengths.", ...lacks("member", "slide") },
        { description: "No areas by shares.", ...lacks("member", "shares") },
        { description: "No figure with half circles.", ...lacks("member", "arcs") },
      ],
    },
  ),
  never(
    "A plane figure has one area to ask, or that of what lies inside it.",
    "An area of a figure by its number, or of two compared, on a plane figure.",
    {
      ...named("member", "plane"),
      ...askingWith("area", ["of", "more", "than"], {
        anyOf: [
          {
            description: "By a number.",
            properties: { of: { description: "A number.", type: "integer" } },
            required: ["of"],
          },
          { description: "Compared.", properties: named("member", "more"), required: ["more"] },
        ],
      }),
    },
  ),
  never(
    "Nothing lies inside a figure on squared paper.",
    "An area of what lies inside a figure on squared paper.",
    {
      ...named("member", "squares"),
      ...askingWith("area", [], {
        properties: { of: { description: "A word.", type: "string" } },
        required: ["of"],
      }),
    },
  ),
  never(
    "What lies inside a figure is asked of one that holds a rectangle.",
    "An area of what lies inside a plane figure with nothing inside.",
    {
      ...askingWith("area", [], {
        properties: { of: { description: "A word.", type: "string" } },
        required: ["of"],
      }),
      ...planed("A plane figure with nothing inside.", lacks("member", "inside")),
    },
  ),
  needs("measure", "The operation measure needs a plane figure, whose sides it says.", {
    scene: lacks("member", "plane"),
  }),
  needs("measure", "The operation measure needs the box, whose numbers it writes.", {
    scene: lacks("member", "box"),
  }),
  ...(["walk", "write", "push"] as const).map((operation) =>
    never(
      "A tap on a side, and one on the box, is of the operation measure alone.",
      `The operation measure beside ${operation}.`,
      playing("measure", { required: ["measure", operation] }),
    ),
  ),
  never(
    "The numbers a tap says of sides and those it chooses are told apart by the list of the first.",
    "The operation measure with no list beside choose.",
    playing("measure", {
      properties: measured("No list.", lacks("member", "shorts")),
      required: ["measure", "choose"],
    }),
  ),
  never(
    "Where the numbers of the sides are listed, the others are chosen.",
    "The operation measure with a list beside no choose.",
    playing("measure", {
      properties: measured("A list.", { required: ["shorts"] }),
      ...lacks("operation", "choose"),
    }),
  ),
  never(
    "The short sides are said of a figure drawn to scale.",
    "The operation measure on a figure not drawn to scale.",
    { ...playing("measure"), ...planed("A figure not drawn to scale.", lacks("member", "scaled")) },
  ),
  never(
    "The short sides are counted on a plane figure.",
    "The goal shorts on a scene with no plane figure.",
    asking("shorts"),
    lacks("member", "plane"),
  ),
  never(
    "The short sides are counted on a figure drawn to scale.",
    "The goal shorts on a figure not drawn to scale.",
    { ...asking("shorts"), ...planed("A figure not drawn to scale.", lacks("member", "scaled")) },
  ),
  never(
    "The part whose way round the statement gives or asks is one the figure names.",
    "A part's way round on a figure that names no part.",
    {
      ...askingWith("perimeter", ["of", "whole", "part"], {
        anyOf: (["of", "part"] as const).map((member) => ({
          description: `One with ${member}.`,
          properties: named("member", member),
          required: [member],
        })),
      }),
      ...planed("A plane figure with no part.", lacks("member", "part")),
    },
  ),
  never(
    "The part's way round is asked, or given.",
    "The part's way round both asked and given.",
    askingWith("perimeter", ["of", "whole", "part"], { required: ["of", "part"] }),
  ),
  never(
    "Two sticks moved are the goal of a text.",
    "Two sticks moved on a scene with no text.",
    asking("move-two"),
    lacks("member", "text"),
  ),
  never("Two sticks moved make a sum true.", "Two sticks moved in a text with no =.", {
    ...asking("move-two"),
    ...texted("A text with no =.", "^[^=]*$"),
  }),
  never(
    "Two sticks moved are the box's sum, or are laid by the operation move.",
    "Two sticks moved on a scene with no box that plays no move.",
    asking("move-two"),
    { allOf: [{ description: "No box.", ...lacks("member", "box") }, playsNo("move")] },
  ),
  never("Two sticks moved make a sum of the box.", "Two sticks moved beside a box of numbers.", {
    ...asking("move-two"),
    ...boxed("A box that holds a number.", "number"),
  }),
  never(
    "Two sticks moved go across the text.",
    "Two sticks moved on a scene whose move stays within one number.",
    { ...asking("move-two"), ...acrossSaid("move", false) },
  ),
  never(
    "Every half joined is the goal of the operation join.",
    "The goal pairs on a scene that plays no join.",
    asking("pairs"),
    { allOf: [playsNo("join")] },
  ),
  needs(
    "suppose",
    "The operation suppose needs a picture an option reads: a plane figure, a figure on squared paper, a text, a figure to draw in one stroke, a sheet cut apart, a triangle, a ring of points, or a picture of angles, of areas or of half circles.",
    {
      scene: {
        allOf: [
          { description: "No plane figure.", ...lacks("member", "plane") },
          { description: "No squared paper.", ...lacks("member", "squares") },
          { description: "No text.", ...lacks("member", "text") },
          { description: "No points.", ...lacks("member", "points") },
          { description: "No sheet cut apart.", ...lacks("member", "sheet") },
          { description: "No triangle.", ...lacks("member", "triangle") },
          { description: "No ring.", ...lacks("member", "degrees") },
          { description: "No picture of angles.", ...lacks("member", "angles") },
          { description: "No areas by lengths.", ...lacks("member", "slide") },
          { description: "No areas by shares.", ...lacks("member", "shares") },
          { description: "No figure with half circles.", ...lacks("member", "arcs") },
          { description: "No line with them.", ...lacks("member", "halves") },
        ],
      },
    },
  ),
  ...strokeAdditions,
  ...figuredAdditions,
  never(
    "A supposition moves the sticks of a text whose goal is one stick moved across it, or two.",
    "The operation suppose on a text of another goal, or of none.",
    { ...named("member", "text"), ...playing("suppose") },
    {
      not: {
        description: "One stick moved across the text, or two.",
        anyOf: [
          {
            description: "One.",
            properties: acrossSaid("move-one", true),
            required: ["goal"],
          },
          { description: "Two.", properties: asking("move-two"), required: ["goal"] },
        ],
      },
    },
  ),
  ...(["move", "lay"] as const).map((operation) =>
    never(
      "A supposition lays the sticks of a text where they would lie: no tap moves them beside it.",
      `The operation suppose beside ${operation}.`,
      playing("suppose", { required: ["suppose", operation] }),
    ),
  ),
  ...([true, false] as const).map((said) =>
    never(
      "The operation move and the goal of one stick moved both go across the text, or neither does.",
      `Only the ${said ? "move" : "goal"} goes across.`,
      { ...acrossSaid("move", said), ...acrossSaid("move-one", !said) },
    ),
  ),
];

/** A figure on squared paper by its number. */
const figureNumber = (description: string): Schema => ({
  description,
  type: "integer",
  minimum: 1,
  maximum: maxFigures,
});

/** The kind's scene schema, assembled from its parts. */
export function dotsSchema(): Schema {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(version),
    title: "A scene of the widget kind dots",
    description:
      'A drawing of points and straight lines, and the figures in it: the points by name at whole coordinates and the lines through them, or a sheet of squared paper in their place, or a lattice of pegs with bands stretched on it, or a lattice of points with sticks on its sides, or a plane figure with the lengths of its sides, or a figure on squared paper, or a sheet cut apart, or a triangle in its rectangle, or a ring of points to join; the row of options of numbers, the operations the scene plays and at most one goal, how many triangles or squares the drawing holds, how many of the bands are one, or how many sticks lie, how many a row of squares takes or how many squares the sticks make. The lines cut the drawing into pieces, the regions they bound, numbered from 1 by their middles from the left and then from the top; a piece is the part "piece-<n>", a number of the box "box-<n>", a copy kept "copy:<n>.<n>" by its pieces, a band "band-<id>" and its side "band-<id>:<n>", a stick or an empty place its name, "<x>.<y>-<x>.<y>", and a cell among sticks "cell-<x>.<y>". Under $defs, a move and a state of the kind, and the form of a scene\'s key.',
    type: "object",
    properties: {
      points: {
        description:
          "The points, by name, each at a place of its own: where two lines meet or cross, a line's ends, and any point a line is to be cut at. Every point is on a line. Of a figure to draw in one stroke — a scene that plays draw, supposes a stroke or asks one —, 4 to 9 points, each drawn with its name, no line passing one it does not name.",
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
          "The lines, each straight through two or more points in its order. A line names every point that lies on it; two lines meet or cross only at a point both name, and no two draw one stretch. Lines of a figure to draw in one stroke may cross where no point is, and the pencil goes straight on there, but none passes nearer a point it does not name than a third of the way between the two nearest points; they lead from every point to every other, and are at most 14 from point to point.",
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
      plane: planeMember,
      squares: squaresMember,
      ...figuredMembers,
      text: ref(
        "A text of digits and signs in place of every other way to draw, each symbol laid with sticks as a digital clock draws it, one after the other. A symbol is the part \"s<n>\" by its place in the text from 1, and a place of a stick in it \"s<n>:<place>\": a digit's top, upper-left, upper-right, middle, lower-left, lower-right and bottom; a plus's across and upright; a minus's across, and its upright too where a stick goes across the text; an equals's upper and lower.",
        "text",
      ),
      box: {
        description:
          "Options: the things a learner chooses among, in the order the box shows them, each once: numbers, or sums beside a text that is a sum. With a count, it holds the count; with one stick moved, the one thing that it makes; with two, the one sum that they make true; beside measure with its numbers listed, those and the answer among the others.",
        type: "array",
        minItems: minBox,
        maxItems: maxBox,
        uniqueItems: true,
        oneOf: [
          {
            description: "A box of numbers.",
            type: "array",
            items: ref("A number of the box.", "number"),
          },
          {
            description: "A box of sums.",
            type: "array",
            items: {
              description: 'A sum of the box: its part is "box-<id>".',
              type: "object",
              properties: {
                id: ref("The sum's ID, its own in the box.", "thing"),
                sum: {
                  description:
                    "The sum, its own in the box: a text with its =, true or not, as an option of a task gives it with its spaces left out.",
                  type: "string",
                  pattern: sumPattern,
                  maxLength: maxSymbols,
                },
              },
              required: ["id", "sum"],
              unevaluatedProperties: false,
            },
          },
        ],
      },
      operations: {
        description: "The operations the scene plays, by their names; none where it plays none.",
        type: "object",
        properties: Object.fromEntries(
          operationNames.map((name) => [
            name,
            {
              description: operations[name],
              type: "object",
              ...(name === "move" ? { properties: across } : {}),
              ...(name === "measure" ? { properties: sideNumbers } : {}),
              unevaluatedProperties: false,
            },
          ]),
        ),
        unevaluatedProperties: false,
      },
      goal: {
        description:
          "The goal, by its one member. A count: how many figures of a shape the drawing holds, each a set of pieces whose outline is one triangle, one square or one rectangle, a square on its corner too and a square a rectangle as well, or with sizes only those made of so many pieces; or, on a scene of bands, how many of the bands are the shape; or, on a scene of sticks, how many sticks lie as the scene is given, how many a row of squares side by side takes, or how many squares have every side lying, small and big, whatever is laid since; or, on a text, how many sticks its symbols have as given. A state meets it where the number chosen is the count, where the copies kept are every figure counted and nothing else, or where a stick is laid and the sticks that lie are the row asked and no other. On a text, one stick moved, two moved or a text to reach. On a plane figure, its perimeter or its part's, the length of its side asked, how many short sides go round one drawn to scale, its area or that of what lies inside, the walk all round it, or the rectangle its steps make; on a sheet of squared paper, its perimeter. Of a figure drawn on squared paper, its area, or every half of its squares joined. Of a figure of points and lines, the whole of it drawn in one stroke, the points where such a stroke begins and ends, how many points an odd number of lines meets at, or the fewest strokes. Of a sheet cut apart, the ways round its parts, how long a cut is, or a side of the sheet or its own way round from what those ways add up to. Of a triangle in its rectangle, an area. Of a ring of points, how many lines give each its number, those lines drawn, or the number of one of them.",
        type: "object",
        properties: {
          perimeters: {
            description:
              "How long the ways round all the parts of the sheet are together: the sheet's own, and every cut twice; or, with of, the way round one part. Both lengths of the sheet are written. A state meets it where the number chosen is it.",
            type: "object",
            properties: { of: measure("The part, by its number.", 1, maxParts) },
            unevaluatedProperties: false,
          },
          cut: {
            description:
              "How long a cut of the sheet is. With of, the cut of that number, as long as a side whose length is written; with more, each of the cuts, which all run one way, from how much more the ways round the parts make than the sheet's own: every cut is counted twice in it. The picture leaves that length blank, and the number given is the one the sheet makes. A state meets it where the number chosen is it.",
            type: "object",
            properties: {
              of: measure("The cut, by its number.", 1, maxCuts),
              more: measure("How much more the ways round the parts make.", 1, maxWays),
            },
            minProperties: 1,
            maxProperties: 1,
            unevaluatedProperties: false,
          },
          whole: {
            description:
              "The sheet itself, from what the ways round all its parts add up to: every side of the sheet is in the sum once and every cut twice. The picture leaves the length asked blank; the other is written, or both are blank and the sheet is a square, as the statement says. The sum given is the one the sheet drawn makes. A state meets it where the number chosen is the answer.",
            type: "object",
            properties: {
              sum: measure("What the ways round all the parts add up to.", 1, maxWays),
              ask: {
                description:
                  "What is asked: a side of the sheet, by the way it runs, or the way round the sheet.",
                enum: [...wholeAsks],
              },
            },
            required: ["sum", "ask"],
            unevaluatedProperties: false,
          },
          lines: {
            description:
              "How many lines give each point of the ring its number: half of what the numbers add up to. Lines can, or the scene is refused. A state meets it where the number chosen is it, or once each point has its number of lines. No members.",
            type: "object",
            unevaluatedProperties: false,
          },
          possible: {
            description:
              "Lines that give each point of the ring its number: a state meets it once each has it, by whichever lines. The key is how many lines they are, or unreachable where none do, as the sum of the numbers and what the points of the greatest of them ask of the others tell. The scene plays link. No members.",
            type: "object",
            unevaluatedProperties: false,
          },
          wanted: {
            description:
              'How many lines the point of the "?" has, by how many lines there are: twice them, less the numbers told. A state meets it where the number chosen is it.',
            type: "object",
            properties: { lines: measure("How many lines there are in all.", 1, maxTold) },
            required: ["lines"],
            unevaluatedProperties: false,
          },
          ...anglesGoals,
          ...regionsGoals,
          ...roundsGoalTexts,
          count: {
            description: "What to count.",
            type: "object",
            properties: {
              of: {
                description:
                  "Figures of a shape, a triangle or a rectangle never on a scene of sticks and none on a text; or sticks, on a scene of sticks or on a text alone. A plane figure counts none.",
                enum: [...counts],
              },
              in: {
                description:
                  "Where they are counted, on a scene of bands, which names it: among the bands, each a figure by its corners.",
                const: "bands",
              },
              row: {
                description:
                  "With a count of sticks: how many squares side by side the row has whose sticks are counted, 3 for each square and 1 more, in place of the sticks that lie; a lattice shows no more than 12 of them. The scene's sticks are such a row, of one square or more and of no more than asked.",
                type: "integer",
                minimum: minRow,
                maximum: maxRow,
              },
              sizes: {
                description:
                  "With a count of figures of a drawing of lines or of a sheet of paper: the figures counted are only those made of so many pieces, each number once, as a lesson's step asks the small pieces alone, or the figures of one piece and of two. The key is how many such figures there are, and a state meets the goal where the copies kept are those figures and nothing else. The drawing holds a figure of each size given.",
                type: "array",
                items: {
                  description: "How many pieces a figure counted is made of.",
                  type: "integer",
                  minimum: 1,
                  maximum: maxPieces,
                },
                minItems: 1,
                maxItems: maxPieces,
                uniqueItems: true,
              },
              first: {
                description:
                  "With a count of figures of a drawing of lines or of a sheet of paper: the figures counted are only those whose first piece, the least of their numbers, is one of these, as a lesson's step keeps the rectangles of a strip that start from its first line. The key is how many such figures there are, of the sizes given too where the count names them, and a state meets the goal where the copies kept are those figures and nothing else. A figure counted starts at each piece given.",
                type: "array",
                items: ref("A first piece.", "piece"),
                minItems: 1,
                maxItems: maxPieces,
                uniqueItems: true,
              },
            },
            required: ["of"],
            unevaluatedProperties: false,
          },
          "move-one": {
            description:
              "Which thing of the box one stick moved makes, of the text as given: a number of a text of digits alone, a sum that is true of a sum. The stick moves within one number, or anywhere with across, as the operation move has it. Every stick is tried in every empty place of every symbol: the box holds one thing so made and no more, and a stick moved so makes it. A state meets the goal where that thing is chosen.",
            type: "object",
            properties: across,
            unevaluatedProperties: false,
          },
          "move-two": {
            description:
              "Two sticks moved at once, each to any digit, plus or minus, that make the text true. The text is a sum with its =, not true as it stands, which no one stick mends and two mend one way, or, beside a box, one way of the box's sums. A state meets the goal where that sum is chosen, or where the sticks lie as it; the key is its part of the box, or, with no box, the fewest moves, 2. The scene has a box of sums or plays move. No members.",
            type: "object",
            unevaluatedProperties: false,
          },
          perimeter: {
            description:
              "How long the line all round a plane figure is, from the lengths its sides are given — a side of ticks as long as its twin, and on a figure whose every side runs across or down the sides going one way as long together as those going back —, or all round the cells of a sheet of squared paper, each side of a cell 1. The figure's lengths tell it, and the sheet's cells make one shape with no hole. A state meets it where the number chosen is the perimeter, or where every side not given is written with the length the figure tells. With no member, of the figure by what the picture gives; of a figure drawn to scale with a part, by the part's where the goal gives it, or, with of, of the part, by the figure's where the goal gives it.",
            type: "object",
            properties: {
              of: { description: "The part's perimeter is asked.", const: "part" },
              whole: {
                description:
                  "The figure's perimeter the statement gives, where its part's is asked.",
                type: "integer",
                minimum: 1,
                maximum: maxTotal,
              },
              part: {
                description:
                  "The part's perimeter the statement gives, where the figure's is asked.",
                type: "integer",
                minimum: 1,
                maximum: maxTotal,
              },
            },
            dependentRequired: { whole: ["of"] },
            unevaluatedProperties: false,
          },
          "side-length": {
            description:
              'How long the side of a plane figure with the "?" is, from the lengths given as for the perimeter and, where the goal gives it, from the perimeter less the other sides, from the perimeter of the part of a figure drawn to scale, or from the area of a rectangle. A state meets it where the number chosen is the length, or where it is written on the side.',
            type: "object",
            properties: {
              perimeter: {
                description: "The perimeter the statement gives.",
                type: "integer",
                minimum: 1,
                maximum: maxTotal,
              },
              part: {
                description:
                  "The perimeter the statement gives of the part of a figure drawn to scale.",
                type: "integer",
                minimum: 1,
                maximum: maxTotal,
              },
              area: {
                description:
                  "The area the statement gives of a rectangle one of whose two lengths the picture gives.",
                type: "integer",
                minimum: 1,
                maximum: maxArea,
              },
            },
            maxProperties: 1,
            unevaluatedProperties: false,
          },
          shorts: {
            description:
              "How many of the shortest side go round the part of a figure drawn to scale, or round the figure where the scene names no part, each side a whole number of them. A state meets it where the number chosen is it, or where every side is said by how many it is, under the operation measure. No members.",
            type: "object",
            unevaluatedProperties: false,
          },
          round: {
            description:
              "The walk all round a plane figure: a state meets it once the ladybird has gone along every side, each once, and is back at the corner she began at, whatever else it holds. The key is how many sides she walks. The scene plays walk. No members.",
            type: "object",
            unevaluatedProperties: false,
          },
          area: {
            description:
              "How many squares a figure on squared paper takes: its whole squares, and its halves two by two; of a slanting side of another slope, what its corners tell. With no member, of the one figure; with of, of one of two; with more and than, how many more the one takes than the other. Or the area of a plane figure in the squares of its unit, by the lengths that tell every side of it: with no member of the whole of it, or, with of, of the rectangles inside it, or of what lies between them and its edge. Or the area of a triangle in its rectangle, half of it, or, with of, of the rectangle, or, of one triangle whose top stays, of the rectangle to the left or the right of its height, or of the half the triangle takes of it. Or the area of a picture of areas: with of, of a figure by its points or of some figures together, and with no member, of the triangle whose tip slides; under the operation pass, one piece's is met too once it is written there. It is a whole number from 1. A state meets it where the number chosen is it.",
            type: "object",
            properties: {
              of: {
                description:
                  "The figure on squared paper whose area is asked, by its number; or, on a plane figure, what lies inside it or between; or, on a triangle, the rectangle, or what its height makes of it; or, on a picture of areas, a figure or a list of them. A figure with half circles is asked with no member.",
                anyOf: [
                  figureNumber("A figure."),
                  {
                    description: "The rectangles inside, or what lies between.",
                    enum: areaOf.filter((of) => of !== "whole"),
                  },
                  { description: "What a triangle's height makes.", enum: [...triangleParts] },
                  ...areaAsked,
                ],
              },
              more: figureNumber("The larger figure of the two compared."),
              than: figureNumber("The smaller figure of the two."),
            },
            dependentRequired: { more: ["than"], than: ["more"] },
            maxProperties: 2,
            unevaluatedProperties: false,
          },
          pairs: {
            description:
              "Every half of the figure's squares joined, two by two, whichever two: a state meets it once none is left. The key is how many squares they make. The scene plays join. No members.",
            type: "object",
            unevaluatedProperties: false,
          },
          "one-stroke": {
            description:
              "The figure of points and lines drawn whole in one stroke, no line twice: a state meets it once every line is drawn, whichever way. The key is how many lines the stroke draws, each from a point to the next, or unreachable where no one stroke draws them: more than two points have an odd number of lines. The scene plays draw. No members.",
            type: "object",
            unevaluatedProperties: false,
          },
          ends: {
            description:
              "The two points one stroke that draws the figure begins and ends at, whichever first: those an odd number of lines meets at, and the figure has just two. They are the two a line added between brings the pencil home by. The key is the two points' parts. A state meets it once the whole figure is drawn, where the scene plays draw. No members.",
            type: "object",
            unevaluatedProperties: false,
          },
          odd: {
            description:
              "How many points of the figure an odd number of lines meets at: none, or two, or more, always an even number. A state meets it where the number chosen is it. No members.",
            type: "object",
            unevaluatedProperties: false,
          },
          strokes: {
            description:
              "The fewest strokes that draw the figure whole, no line twice: 1 where no point or two have an odd number of lines, and else half as many as there are such points. A state meets it where the number chosen is it. No members.",
            type: "object",
            unevaluatedProperties: false,
          },
          rectangle: {
            description:
              "The rectangle a staircase's steps make: a state meets it once the steps of both ways lie pushed out. The key is how many ways are pushed, 2. The figure has a step of each way, and the scene plays push and neither walk nor write, which take the taps on its sides. No members.",
            type: "object",
            unevaluatedProperties: false,
          },
          reach: {
            description:
              "The fewest sticks moved and laid that make the text read as another. A state meets the goal where its sticks read as that text, however many were moved.",
            type: "object",
            properties: {
              text: ref(
                "The text to reach: a digit for each digit of the scene's text and each sign as it is, but a plus for a minus or a minus for a plus where a stick goes across, and not the scene's own.",
                "text",
              ),
            },
            required: ["text"],
            unevaluatedProperties: false,
          },
        },
        minProperties: 1,
        maxProperties: 1,
        unevaluatedProperties: false,
      },
      tally: {
        description:
          "Only true, beside a goal that asks a row of sticks: under each whole square of the run of whole squares side by side that holds the row the scene gives, the panel writes the sticks from the run's left end to the square's right side, 4, 7, 10, 13, as they are laid; a square past a gap in the run has none. The numbers are no part, and the state holds none of them. None where left out.",
        const: true,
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
      {
        description: "A text of digits and signs.",
        properties: named("member", "text"),
        required: ["text"],
      },
      {
        description: "A plane figure.",
        properties: named("member", "plane"),
        required: ["plane"],
      },
      {
        description: "A figure on squared paper.",
        properties: named("member", "squares"),
        required: ["squares"],
      },
      {
        description: "A sheet cut apart.",
        properties: named("member", "sheet"),
        required: ["sheet"],
      },
      {
        description: "A triangle in its rectangle.",
        properties: named("member", "triangle"),
        required: ["triangle"],
      },
      {
        description: "A ring of points.",
        properties: named("member", "degrees"),
        required: ["degrees"],
      },
      {
        description: "A picture of angles.",
        properties: named("member", "angles"),
        required: ["angles"],
      },
      {
        description: "Areas by lengths.",
        properties: named("member", "slide"),
        required: ["slide"],
      },
      {
        description: "Areas by shares.",
        properties: named("member", "shares"),
        required: ["shares"],
      },
      {
        description: "A figure with half circles.",
        properties: named("member", "arcs"),
        required: ["arcs"],
      },
      {
        description: "A line with half circles.",
        properties: named("member", "halves"),
        required: ["halves"],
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
      never(
        "The operation pick needs the pieces of a drawing or of a sheet: a plane figure has none.",
        "The operation pick on a plane figure.",
        { ...named("member", "plane"), ...playing("pick") },
      ),
      needs("walk", "The operation walk needs a plane figure, along whose sides it goes.", {
        scene: lacks("member", "plane"),
      }),
      needs("write", "The operation write needs a plane figure, on whose sides it writes.", {
        scene: lacks("member", "plane"),
      }),
      needs("write", "The operation write needs the box, whose lengths it writes.", {
        scene: lacks("member", "box"),
      }),
      never(
        "A tap on the box writes a length, or chooses: never both.",
        "The operation write beside choose.",
        playing("write", { required: ["write", "choose"] }),
      ),
      never(
        "A length is written on a side whose length the picture does not give.",
        "The operation write on a figure whose every side is given.",
        { ...playing("write"), ...sidesWithout("A side whose length is not given.", given(false)) },
      ),
      ...(["area", "shorts"] as const).map((goal) =>
        never(
          "The lengths written answer a perimeter or a side's length.",
          `The operation write beside the goal ${goal}.`,
          { ...playing("write"), ...asking(goal) },
        ),
      ),
      needs("push", "The operation push needs a plane figure, whose steps it pushes out.", {
        scene: lacks("member", "plane"),
      }),
      ...(
        [
          ["round", "walk", "The walk all round a figure is the goal of the operation walk."],
          ["rectangle", "push", "The rectangle of the steps is the goal of the operation push."],
        ] as const
      ).map(([goal, operation, description]) =>
        never(
          description,
          `The goal ${goal} on a scene that plays no ${operation}.`,
          asking(goal),
          { allOf: [playsNo(operation)] },
        ),
      ),
      ...(["walk", "write"] as const).map((operation) =>
        never(
          "The rectangle of the steps is pushed out by taps on them.",
          `The goal rectangle beside ${operation}, which takes those taps.`,
          { ...asking("rectangle"), ...playing(operation) },
        ),
      ),
      ...additions,
      never("A plane figure has no pieces to count.", "A count on a plane figure.", {
        ...named("member", "plane"),
        ...asking("count"),
      }),
      never(
        'The length asked is of a side whose length is "?".',
        'A side\'s length on a plane figure with no side "?".',
        { ...asking("side-length"), ...sidesWithout('A side whose length is "?".', given("?")) },
      ),
      never(
        "The length of a side is asked of a plane figure.",
        "A side's length on a scene with no plane figure.",
        asking("side-length"),
        lacks("member", "plane"),
      ),
      never(
        "A perimeter is of a plane figure or of a sheet of squared paper.",
        "A perimeter on a scene with neither.",
        asking("perimeter"),
        {
          allOf: [
            { description: "No plane figure.", ...lacks("member", "plane") },
            { description: "No sheet.", ...lacks("member", "paper") },
          ],
        },
      ),
      needs("check", "The operation check needs the bands, whose sides and corners it lays.", {
        scene: lacks("member", "bands"),
      }),
      never(
        "The operation pick needs the pieces of a drawing or of a sheet: a text has none.",
        "The operation pick on a text.",
        { ...named("member", "text"), ...playing("pick") },
      ),
      needs(
        "lay",
        "The operation lay needs the empty places or a text, on a place of which it lays a stick.",
        {
          scene: {
            allOf: [
              { description: "No empty places.", ...lacks("member", "empty") },
              { description: "No text.", ...lacks("member", "text") },
            ],
          },
        },
      ),
      needs("move", "The operation move needs the text, a stick of whose digits it moves.", {
        scene: lacks("member", "text"),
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
        "Sticks are counted on a scene of sticks or on a text alone.",
        "A count of sticks on a scene with none.",
        counting("A count of sticks.", {
          properties: counted({ of: { description: "Sticks.", const: "sticks" } }),
        }),
        {
          allOf: [
            { description: "No sticks.", ...lacks("member", "sticks") },
            { description: "No text.", ...lacks("member", "text") },
          ],
        },
      ),
      never("The symbols of a text make no figure.", "A count of figures on a text.", {
        ...named("member", "text"),
        ...counting("A count of figures.", {
          properties: counted({ of: { description: "A figure's shape.", enum: [...shapes] } }),
        }),
      }),
      never("A row is of squares on a lattice.", "A row asked of a text.", {
        ...named("member", "text"),
        ...counting("A count with a row.", { required: ["row"] }),
      }),
      never(
        "One stick moved is the goal of a text.",
        "One stick moved on a scene with no text.",
        asking("move-one"),
        lacks("member", "text"),
      ),
      never(
        "A text to reach is the goal of a text.",
        "A text to reach on a scene with no text.",
        asking("reach"),
        lacks("member", "text"),
      ),
      never(
        "One stick moved makes a thing of the box.",
        "One stick moved on a scene with no box.",
        asking("move-one"),
        lacks("member", "box"),
      ),
      never(
        "One stick moved makes a number of a text of digits alone, or a sum of a sum.",
        "One stick moved in a text with a plus or a minus and no =.",
        {
          ...asking("move-one"),
          ...texted("A text with a plus or a minus and no =.", "^[^=]*[+-][^=]*$"),
        },
      ),
      never(
        "One stick moved in a sum makes a sum of the box.",
        "One stick moved in a sum beside a box of numbers.",
        {
          ...asking("move-one"),
          ...texted("A sum, a text with its =.", "="),
          ...boxed("A box that holds a number.", "number"),
        },
      ),
      never(
        "Sums stand in a box beside a text that is a sum.",
        "A box of sums beside no text.",
        boxed("A box that holds a sum.", "sum"),
        lacks("member", "text"),
      ),
      never(
        "Sums stand in a box beside a text that is a sum.",
        "A box of sums beside a text with no =.",
        { ...boxed("A box that holds a sum.", "sum"), ...texted("A text with no =.", "^[^=]*$") },
      ),
      never("A count is a number of the box.", "A box of sums beside a count.", {
        ...boxed("A box that holds a sum.", "sum"),
        ...counting("A count.", {}),
      }),
      never(
        "A text is reached by sticks moved or laid.",
        "A text to reach on a scene that plays neither move nor lay.",
        asking("reach"),
        { allOf: [playsNo("move"), playsNo("lay")] },
      ),
      never(
        "The count of sticks reads their squares alone: no triangle and no rectangle.",
        "A count of triangles or rectangles on a scene of sticks.",
        {
          ...named("member", "sticks"),
          ...counting("A count of triangles or rectangles.", {
            properties: counted({
              of: { description: "Triangles or rectangles.", enum: ["triangle", "rectangle"] },
            }),
          }),
        },
      ),
      never(
        "Sizes are of a count of figures, made of pieces.",
        "Sizes beside a count of sticks.",
        counting("A count of sticks with sizes.", {
          properties: counted({ of: { description: "Sticks.", const: "sticks" } }),
          required: ["sizes"],
        }),
      ),
      never(
        "Sizes count the figures of a drawing or of a sheet: a lattice has no piece.",
        "Sizes beside a lattice.",
        {
          ...named("member", "lattice"),
          ...counting("A count with sizes.", { required: ["sizes"] }),
        },
      ),
      never(
        "First pieces are of a count of figures, made of pieces.",
        "First pieces beside a count of sticks.",
        counting("A count of sticks with first pieces.", {
          properties: counted({ of: { description: "Sticks.", const: "sticks" } }),
          required: ["first"],
        }),
      ),
      never(
        "First pieces count the figures of a drawing or of a sheet: a lattice has no piece.",
        "First pieces beside a lattice.",
        {
          ...named("member", "lattice"),
          ...counting("A count with first pieces.", { required: ["first"] }),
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
      never(
        "The tally stands under the squares of a row a goal asks of sticks.",
        "A tally beside no row asked.",
        named("member", "tally"),
        {
          not: {
            description: "A goal that asks a row.",
            properties: counting("A count with a row.", { required: ["row"] }),
            required: ["goal"],
          },
        },
      ),
    ],
    unevaluatedProperties: false,
    $defs: {
      point: {
        description: "A point's name: a capital letter and up to two digits.",
        type: "string",
        pattern: namePattern,
      },
      number: {
        description: `A number of the row of options, from ${minNumber} to ${maxNumber}.`,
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
      text: {
        description: `A text of at most ${maxSymbols} symbols: a number, numbers joined by + and -, or two such sides of one =, as "5+3=7". The minus is the hyphen of ASCII; no number of several digits begins with 0, and the text has no spaces.`,
        type: "string",
        pattern: textPattern,
        maxLength: maxSymbols,
      },
      symbol: {
        description: 'A symbol of a text, by its place in it from 1: "s1".',
        type: "string",
        pattern: symbolPattern,
      },
      symbolPlace: {
        description:
          'A place of a stick in a symbol of a text: the symbol, a colon and the place\'s name there, as "s1:top".',
        type: "string",
        pattern: symbolPlacePattern,
      },
      thing: {
        description: `The ID of a sum of the row of options: kebab-case, at most ${maxIdLength} characters.`,
        type: "string",
        pattern: idPattern.source,
        maxLength: maxIdLength,
      },
      copy: {
        description: "A copy: its pieces, by their numbers, ascending.",
        type: "array",
        items: ref("A piece of the copy.", "piece"),
        minItems: 1,
        maxItems: maxPieces,
        uniqueItems: true,
      },
      side: {
        description:
          'A side of a plane figure by its part: "side-<n>" on the edge, "inner-<n>" inside it.',
        type: "string",
        pattern: "^(side-([1-9]|1[0-2])|inner-[1-8])$",
      },
      cell: {
        description: 'A cell of a sheet of squared paper, by its part: "cell-3.0".',
        type: "string",
        pattern: "^cell-([0-9]|1[01])\\.([0-9]|1[01])$",
      },
      stick: {
        description: "A stick of a text lifted from one place and put on another.",
        type: "object",
        properties: {
          from: symbolPlace("The place the stick is lifted from."),
          to: symbolPlace("The place it is put on."),
        },
        required: ["from", "to"],
      },
      added: {
        description: "A stick a reading adds to a text, which no move brings.",
        type: "object",
        properties: { to: symbolPlace("The place it is put on.") },
        required: ["to"],
      },
      supposed: {
        description:
          "How an option of a fork reads the picture, by one member: the sides of a plane figure it counts, or the outer rectangle it reckons with where a path goes round one inside; how it takes the halves of a figure on squared paper; the sticks of a text it moves or adds, one after another from the text as given; or the stroke it draws on a figure of points and lines; the length it takes each cut of a sheet for; or the rectangle whose area it takes for a triangle's; or the lines it draws between the points of a ring; or the angles it lays into an angle marked, or the two sides of a triangle it takes for equal; or the areas of a picture of areas it adds, and those it takes away; or the half circles it counts on a figure, or the lengths it takes those of a line for.",
        type: "object",
        properties: {
          ...anglesSupposed,
          ...regionsSupposed,
          ...roundsSupposed,
          links: {
            description: "The lines drawn, each by its two points, once, in the ring's order.",
            type: "array",
            items: {
              description: "The two points of a line.",
              type: "array",
              items: ref("A point.", "point"),
              minItems: 2,
              maxItems: 2,
              uniqueItems: true,
            },
            minItems: 1,
            maxItems: maxLinks,
            uniqueItems: true,
          },
          cut: measure(
            "The length each cut is taken for: the cuts all run one way, and the panel writes how much more the parts then make.",
            1,
            maxWays / 2,
          ),
          area: { description: "The rectangle's area, whole.", const: "rectangle" },
          sides: {
            description:
              "The sides counted, each once; in a state those of the edge in order and then the inner ones.",
            type: "array",
            items: ref("A side.", "side"),
            minItems: 1,
            maxItems: maxPlaneCorners + maxInner,
            uniqueItems: true,
          },
          outer: {
            description:
              "The outer rectangle reckoned with, its length across and then down: each the inside's, or that and the path's width once or twice.",
            type: "array",
            items: {
              description: "A length.",
              type: "integer",
              minimum: minLength,
              maximum: maxLength,
            },
            minItems: 2,
            maxItems: 2,
          },
          halves: {
            description:
              "Each half counted as a whole square, none of them counted, or two by two as one square.",
            enum: [...halvesAs],
          },
          sticks: {
            description: "The sticks moved or added, in order.",
            type: "array",
            items: {
              description: "A stick.",
              anyOf: [ref("A stick moved.", "stick"), ref("A stick added.", "added")],
              unevaluatedProperties: false,
            },
            minItems: 1,
            maxItems: maxSupposed,
          },
          stroke: {
            description:
              "The points the stroke passes, in order, each led to by a line from the one before, none drawn twice; it may stop with lines left.",
            type: "array",
            items: ref("A point.", "point"),
            minItems: 2,
            maxItems: maxStrokeLines + 1,
          },
        },
        minProperties: 1,
        maxProperties: 1,
      },
      move: {
        description:
          "A tap on a piece, on the empty copy, on a copy kept, on an empty place of sticks, or on a thing of the box; bands checked; a stick of a text moved; a side of a plane figure walked; a length written on one, or how many short sides it is; a staircase's steps pushed out; two halves of squares joined; the pencil set down at a point or led to one; a sheet's parts drawn apart; a triangle's height drawn, or its top slid; two points of a ring or of a picture of areas joined; a side of a picture of angles led on or ticked, an angle carried to one equal to it, or a number written on one; an area passed on to a piece beside; or a reading of the picture supposed.",
        oneOf: [
          ...(
            [
              ["apart", "The parts of a sheet drawn apart, or brought back."],
              ["height", "The height of a triangle drawn, or taken away."],
            ] as const
          ).map(
            ([name, description]): Schema => ({
              description,
              type: "object",
              properties: {
                [name]: {
                  description: "No parameters.",
                  type: "object",
                  unevaluatedProperties: false,
                },
              },
              required: [name],
            }),
          ),
          {
            description:
              "A tap on a place of the side across, or of a tip's line: the triangle's top slides there.",
            type: "object",
            properties: {
              slide: measure(
                "The place, from the left, or from the first place of the tip's line.",
                0,
                maxSlide,
              ),
            },
            required: ["slide"],
          },
          {
            description:
              "A tap on a point of a ring, or of a picture of areas, and then on another: a line joins them, or the one there is taken off.",
            type: "object",
            properties: {
              link: {
                description: "The two points, by their names.",
                type: "array",
                items: ref("A point.", "point"),
                minItems: 2,
                maxItems: 2,
                uniqueItems: true,
              },
            },
            required: ["link"],
          },
          ...anglesMoves,
          ...regionsMoves,
          ...roundsMoves,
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
            properties: {
              lay: {
                description: "The place: of a lattice, or of a symbol of a text.",
                anyOf: [ref("A place of a lattice.", "place"), symbolPlace("A place of a symbol.")],
              },
            },
            required: ["lay"],
          },
          {
            description:
              "A stick of a text lifted and put on a place with no stick, of the same number or, where a stick goes across, of any digit, plus or minus.",
            type: "object",
            properties: { move: closed("The stick's two places.", "stick") },
            required: ["move"],
          },
          {
            description:
              "A tap on the side of a plane figure that leads on from the ladybird: she goes along it.",
            type: "object",
            properties: {
              walk: {
                description: "The side, by its number from 1.",
                type: "integer",
                minimum: 1,
                maximum: maxPlaneCorners,
              },
            },
            required: ["walk"],
          },
          {
            description:
              "A tap on a side and then on a length of the box: the length is written on the side, in place of the one there, and the very length there let go.",
            type: "object",
            properties: {
              write: {
                description: "The side and the length.",
                type: "object",
                properties: {
                  side: {
                    description: "The side, by its number from 1.",
                    type: "integer",
                    minimum: 1,
                    maximum: maxPlaneCorners,
                  },
                  length: {
                    description: "A length of the box.",
                    type: "integer",
                    minimum: minLength,
                    maximum: maxLength,
                  },
                },
                required: ["side", "length"],
                unevaluatedProperties: false,
              },
            },
            required: ["write"],
          },
          {
            description:
              "A tap on a side of a figure drawn to scale, or of its part, and then on a number of the box: the side is said to be so many of the shortest, in place of the number there, and the very number there let go.",
            type: "object",
            properties: {
              measure: {
                description: "The side and the number.",
                type: "object",
                properties: {
                  side: ref("The side, by its part.", "side"),
                  shorts: ref(
                    "How many of the shortest side it is, a number of the box.",
                    "number",
                  ),
                },
                required: ["side", "shorts"],
                unevaluatedProperties: false,
              },
            },
            required: ["measure"],
          },
          {
            description:
              "A staircase's steps of a way pushed out to the sides of its box, or brought back where they lie pushed.",
            type: "object",
            properties: {
              push: {
                description: "The way: the steps across, or those up and down.",
                enum: [...ways],
              },
            },
            required: ["push"],
          },
          {
            description: "A tap on a half of a square and then on another: the two are joined.",
            type: "object",
            properties: {
              join: {
                description: "The two halves, by their cells' parts.",
                type: "array",
                items: ref("A half.", "cell"),
                minItems: 2,
                maxItems: 2,
                uniqueItems: true,
              },
            },
            required: ["join"],
          },
          {
            description:
              "A tap on a point of a figure: the pencil is set down there, or the line to it from where the pencil stands is drawn.",
            type: "object",
            properties: { draw: ref("The point.", "point") },
            required: ["draw"],
          },
          {
            description:
              "How an option reads the picture laid over it, in place of any laid before, and the very one laid let go.",
            type: "object",
            properties: { suppose: closed("The reading.", "supposed") },
            required: ["suppose"],
          },
          {
            description: "A tap on a thing of the box: it is chosen, and the one chosen let go.",
            type: "object",
            properties: {
              choose: {
                description: "The thing: a number, or a sum by its ID.",
                anyOf: [ref("A number.", "number"), ref("A sum's ID.", "thing")],
              },
            },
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
          symbols: {
            description:
              "On a text that plays lay or move, each symbol's places that hold a stick, by their names in the order of their UTF-16 code units; a symbol of none is empty.",
            type: "object",
            propertyNames: ref("A symbol of the text.", "symbol"),
            additionalProperties: {
              description: "The places of the symbol that hold a stick.",
              type: "array",
              items: { description: "A place, by its name in the symbol.", enum: [...placeNames] },
              maxItems: placeNames.length,
              uniqueItems: true,
            },
            maxProperties: maxSymbols,
          },
          moves: {
            description:
              "On a text that plays lay or move, how many sticks were moved and laid since the scene as given, so that a text made in two moves is another state than the same made in one.",
            type: "integer",
            minimum: 0,
            maximum: Number.MAX_SAFE_INTEGER,
          },
          walked: {
            description:
              "On a scene that plays walk, the sides walked, by their numbers in the order walked, 1, 2, 3 and on; empty while the ladybird stands where she begins.",
            type: "array",
            items: {
              description: "A side walked.",
              type: "integer",
              minimum: 1,
              maximum: maxPlaneCorners,
            },
            maxItems: maxPlaneCorners,
            uniqueItems: true,
          },
          written: {
            description:
              "On a scene that plays write, the length written on each side in order, null where none is, and on every side whose length is given; none beside walk before every side is walked.",
            type: "array",
            items: {
              description: "A length written, or none.",
              anyOf: [
                {
                  description: "A length.",
                  type: "integer",
                  minimum: minLength,
                  maximum: maxLength,
                },
                { description: "None.", type: "null" },
              ],
            },
            minItems: minPlaneCorners,
            maxItems: maxPlaneCorners,
          },
          measured: {
            description:
              "On a scene that plays measure, how many of the shortest side each side round the part, or round the figure where the scene names no part, is said to be, in order round it, null where none is said.",
            type: "array",
            items: {
              description: "A number said, or none.",
              anyOf: [ref("A number.", "number"), { description: "None.", type: "null" }],
            },
            minItems: minPartSides,
            maxItems: maxPartSides,
          },
          pushed: {
            description:
              "On a scene that plays push, the ways whose steps lie pushed out, across before down; empty where none does.",
            type: "array",
            items: { description: "A way.", enum: [...ways] },
            maxItems: ways.length,
            uniqueItems: true,
          },
          joined: {
            description:
              "On a scene that plays join, the halves joined, by their cells' parts in rows from the top left, an even count, with no word of which two were joined; empty where none is.",
            type: "array",
            items: ref("A half joined.", "cell"),
            maxItems: maxHalves,
            uniqueItems: true,
          },
          drawn: {
            description:
              "On a scene that plays draw, the lines drawn, each from a point to its neighbour by its part, in the scene's order and with no word of the order they were drawn in; empty where none is.",
            type: "array",
            items: {
              description: 'A line, "seg:<point>-<point>".',
              type: "string",
              pattern: "^seg:[A-Z][0-9]{0,2}-[A-Z][0-9]{0,2}$",
            },
            maxItems: maxStrokeLines,
            uniqueItems: true,
          },
          pencil: {
            description:
              "On a scene that plays draw, the point the pencil stands at; null until it is set down, and again once every line is drawn, so that the figure drawn whole is one state from whichever point it was begun.",
            anyOf: [ref("The point.", "point"), { description: "None.", type: "null" }],
          },
          apart: {
            description: "On a scene that plays apart, whether the sheet's parts are drawn apart.",
            type: "boolean",
          },
          height: {
            description: "On a scene that plays height, whether the triangle's height is drawn.",
            type: "boolean",
          },
          top: measure(
            "On a scene that plays slide, where the triangle's top stands, from the left, or from the first place of its line.",
            0,
            maxSlide,
          ),
          links: {
            description:
              "On a scene that plays link, the lines drawn, each by its part, in the ring's order, or in the alphabet's on a picture of areas; empty where none is.",
            type: "array",
            items: {
              description: 'A line, "seg:<point>-<point>".',
              type: "string",
              pattern: "^seg:[A-Z]-[A-Z]$",
            },
            maxItems: maxLinks,
            uniqueItems: true,
          },
          ...anglesState,
          ...regionsState,
          ...roundsState,
          supposed: {
            description:
              "On a scene that plays suppose, how an option reads the picture laid over it, or null where none is.",
            anyOf: [ref("The reading.", "supposed"), { description: "None.", type: "null" }],
            unevaluatedProperties: false,
          },
          chosen: {
            description:
              "On a scene that plays choose, the thing chosen, a number or a sum by its ID, or null where none is.",
            anyOf: [
              ref("The number.", "number"),
              ref("The sum's ID.", "thing"),
              { description: "None.", type: "null" },
            ],
          },
        },
      },
      key: {
        description:
          "The key of a scene, the form of the kind solver's proof: a whole number or unreachable, as the search core proves it; where the goal asks which thing of the box one stick moved makes, or two, that thing's part of the row of options; where it asks the ends of a stroke, the parts of its two points; where it asks two equal sides, their parts; where it asks which of two is more, one word.",
        oneOf: [
          ...(searchKeySchema as { readonly oneOf: readonly Json[] }).oneOf,
          {
            description:
              "The part of the row of options that one stick moved makes, or two, the one ID of the key.",
            type: "array",
            items: {
              description: 'A part of the box, "box-<number>" or "box-<id>".',
              type: "string",
              pattern: `^box-(0|[1-9][0-9]{0,3}|10000|${idPattern.source.slice(1, -1)})$`,
            },
            minItems: 1,
            maxItems: 1,
          },
          {
            description: "The two points a stroke begins and ends at, by their parts.",
            type: "array",
            items: {
              description: 'A point, "point:<name>".',
              type: "string",
              pattern: "^point:[A-Z][0-9]{0,2}$",
            },
            minItems: 2,
            maxItems: 2,
            uniqueItems: true,
          },
          {
            description: "The two equal sides of a triangle, by their parts.",
            type: "array",
            items: {
              description: 'A stretch of a line, "seg:<from>-<to>".',
              type: "string",
              pattern: "^seg:[A-Z]-[A-Z]$",
            },
            minItems: 2,
            maxItems: 2,
            uniqueItems: true,
          },
          comparedKey,
        ],
      },
    },
  };
}
