// The part of the kind's JSON Schema that is of a picture of areas: the two members of a scene that
// draw one, `slide` by lengths and `shares` by the parts of lines, with their operations, their goals,
// their moves and what a state holds of them, and how an option of a fork reads them. schema.ts puts
// each in its place, and says what each needs of a scene.
import type { Json } from "../../cores/kind.js";
import {
  maxLengths,
  maxOutlines,
  maxPart,
  maxRegionArea,
  maxRegionLength,
  maxRegionLines,
  maxRegionPoints,
  maxTold,
  minRegionPoints,
  regionFigure,
  regionName,
  regionSide,
} from "./regions.js";
import {
  maxAdded,
  maxAlternatives,
  maxOf,
  maxPassed,
  type regionGoals,
  type regionOperations,
} from "./regionsPlay.js";
import { maxDrawn } from "./shares.js";
import { sheetUnit } from "./sheet.js";
import { maxHeights, maxReach, maxSquares, maxSteps, maxTips } from "./slide.js";

type Schema = { readonly [keyword: string]: Json };

const text = (description: string, pattern: string): Schema => ({
  description,
  type: "string",
  pattern,
});

const whole = (description: string, minimum: number, maximum: number): Schema => ({
  description,
  type: "integer",
  minimum,
  maximum,
});

const list = (description: string, items: Schema, maxItems: number, minItems = 1): Schema => ({
  description,
  type: "array",
  items,
  minItems,
  maxItems,
  uniqueItems: true,
});

/** An object by its members, one of several ways to write a thing: what is past them the thing itself refuses. */
const way = (
  description: string,
  properties: Schema,
  required = Object.keys(properties),
): Schema => ({ description, type: "object", properties, required });

const members = (
  description: string,
  properties: Schema,
  required?: readonly string[],
): Schema => ({
  ...way(description, properties, required === undefined ? undefined : [...required]),
  unevaluatedProperties: false,
});

const side = (description: string): Schema => text(description, regionSide);
const figure = (description: string): Schema => text(description, regionFigure);

const place = (description: string, most: number): Schema => ({
  description,
  type: "array",
  items: whole("How far it is from the left, or from the top.", 0, most),
  minItems: 2,
  maxItems: 2,
});

const parts: Schema = {
  description: "The two parts, in order, in units of their own.",
  type: "array",
  items: whole("A part.", 1, maxPart),
  minItems: 2,
  maxItems: 2,
};

const untold: Schema = {
  description:
    "Only true: the picture marks no parts of the line, as where the statement does not tell them. The line wears equal parts where left out.",
  const: true,
};

/** The points of a picture by their names, each by its place or by the lines it lies on. */
const pointsMember = (description: string, most: number): Schema => ({
  description,
  type: "object",
  propertyNames: text("A point's name.", regionName),
  additionalProperties: {
    description: "Where a point is.",
    anyOf: [
      place("Its place, [x, y].", most),
      way(
        "A point of the line from one point to another, by the two parts it makes of it.",
        { on: side("The line, by its two ends, the first part from the first."), parts, untold },
        ["on", "parts"],
      ),
      way(
        "A point past the second end of a line, by the line's own part and the one it is led on by.",
        { past: side("The line, by its two ends, led on past the second."), parts, untold },
        ["past", "parts"],
      ),
      way("The point where two lines cross, led on where they must be.", {
        cross: list("The two lines.", side("A line, by two points."), 2, 2),
      }),
    ],
    unevaluatedProperties: false,
  },
  minProperties: minRegionPoints,
  maxProperties: maxRegionPoints,
});

const shown: Schema = {
  figures: list(
    'Figures whose sides are drawn, each by its points all round, as "ABCD".',
    figure("A figure."),
    maxOutlines,
  ),
  lines: list("Lines drawn beside them.", side("A line, by two points."), maxRegionLines),
  unit: text(
    "The unit after each length, and with a small 2 after each area, one to four letters; none where left out.",
    sheetUnit,
  ),
};

const told = (description: string): Schema =>
  list(
    description,
    members("A figure and its area.", {
      figure: figure("The figure, by its points all round."),
      area: whole("Its area.", 1, maxRegionArea),
    }),
    maxTold,
  );

const named =
  'A point is the part "point:<name>", each two points of a line drawn its side "seg:<from>-<to>", and a figure "area:<points>", spelled from the first letter of the alphabet towards the nearer of its two neighbours.';

/** The member of a scene whose areas are told by lengths. */
export const slideMember: Schema = {
  description: `Points at places of the statement's own units, with figures and lines between them, in place of every other way to draw; and, where it has one, a triangle whose tip slides along a line beside its base, so that its area stays. ${named} The triangle is the part "triangle-1", each tip that stays after it "triangle-2" and on, a place of the tip "top:<n>", and a height "height-<n>", in the order given. Each length and each area told is what the places give it, or the scene is refused.`,
  type: "object",
  properties: {
    points: pointsMember(
      "The points by their names, a capital letter each, in units from the left and from the top.",
      maxReach,
    ),
    ...shown,
    lengths: list(
      "The lengths written.",
      members("A side and its length.", {
        side: side("The side, by two points."),
        length: whole("Its length.", 1, maxRegionLength),
      }),
      maxLengths,
    ),
    told: told("The areas written on their figures, whose every side the scene draws."),
    squares: whole(
      "How many squares of the places one unit of area takes, as where a statement tells areas alone; the scene then writes no length. One where left out.",
      2,
      maxSquares,
    ),
    triangle: members(
      "A triangle whose tip stands on a line that runs as its base does.",
      {
        base: side("The base, by two points."),
        from: place("The first place of the tip, [x, y].", maxReach),
        to: place("The last place of the tip.", maxReach),
        steps: whole(
          "How many steps the tip's line has, each from one whole place to another; as many as it can where left out.",
          1,
          maxSteps,
        ),
        tips: list(
          "Where tips stand from the start, by the steps from the first place. The first is the one that slides; each other one keeps its triangle there, as for the same base drawn again.",
          whole("A place of the tip.", 0, maxSteps),
          maxTips,
        ),
        name: text("The letter of the tip that slides; none where left out.", regionName),
      },
      ["base", "from", "to", "tips"],
    ),
    heights: list(
      "Heights drawn dashed, each with its length: a whole number of units. None where left out.",
      members("A height.", {
        from: {
          description: "Where it starts: a point, or a place of the tip by its number.",
          anyOf: [text("A point.", regionName), whole("A place of the tip.", 0, maxSteps)],
        },
        to: side("The side whose line it meets, which runs straight across or down."),
      }),
      maxHeights,
    ),
  },
  required: ["points"],
  unevaluatedProperties: false,
};

/** The member of a scene whose areas are told by the parts of lines. */
export const sharesMember: Schema = {
  description: `A triangle's corners and points that divide its lines in parts, with the lines between them, in place of every other way to draw: three points have a place, which says only how the picture is drawn, and every other is told by the parts of a line or a crossing. ${named} The areas told give every other by the parts of the lines, and hold together, or the scene is refused. Lines cross at points of the scene alone.`,
  type: "object",
  properties: {
    points: pointsMember(
      "The points by their names, a capital letter each; three of them by a place, in units of the scene's own from the left and from the top.",
      maxDrawn,
    ),
    ...shown,
    told: told(
      "The areas told, one or more, each written on its figure, whose every side the scene draws.",
    ),
  },
  required: ["points", "told"],
  unevaluatedProperties: false,
};

export const regionsOperations: Readonly<Record<(typeof regionOperations)[number], string>> = {
  pass: `A tap on a piece whose area is known and then on one beside it, of the same tip and with its base on the same line, writes there the area that the parts of the line give it, and it stays; the area passed on is that of the smallest triangle of known pieces the first is of. The scene has areas by shares, of at most ${maxPassed} pieces, each a whole number, and plays no link; no parameters.`,
};

const two = (description: string): Schema =>
  list(description, figure("A figure, by its points all round."), 2, 2);

/** The goals of a picture of areas that no other picture has. */
export const regionsGoals: Readonly<Record<(typeof regionGoals)[number], Schema>> = {
  difference: two(
    "How much larger the area of the first figure is than that of the second, 0 where they are equal: a whole number. A state meets it where the number chosen is it.",
  ),
  times: two(
    "How many times the area of the first figure is that of the second: a whole number. A state meets it where the number chosen is it.",
  ),
  parallel: side(
    "A line drawn between two points that runs as this side does, beside it: a state meets it once any such line lies. The scene has areas by lengths and plays link.",
  ),
  tip: whole(
    "The place of the tip a triangle's tip is slid to, by the steps from its first place, another than it begins at. The scene plays slide.",
    0,
    maxSteps,
  ),
  "drawn-line": list(
    "The lines any one of which is the line asked: a state meets it once one of them lies and no other. The scene has areas by shares and plays link.",
    side("A line, by two points."),
    maxAlternatives,
  ),
};

/** What a goal of an area asks it of, on a picture of areas. */
export const areaAsked: readonly Schema[] = [
  figure("A figure of a picture of areas, by its points all round."),
  list(
    "Figures of a picture of areas, whose areas are added.",
    figure("A figure, by its points all round."),
    maxOf,
  ),
];

export const regionsMoves: readonly Schema[] = [
  {
    description:
      "A tap on a piece whose area is known and then on one beside it: its area is written there.",
    type: "object",
    properties: {
      pass: members("The two pieces, whichever first.", {
        from: figure("The piece known, by its points all round."),
        to: figure("The other."),
      }),
    },
    required: ["pass"],
  },
];

export const regionsState: Schema = {
  passed: list(
    "On a scene that plays pass, the pieces an area was passed on to, in the picture's order; empty where none was.",
    figure("A piece."),
    maxPassed,
    0,
  ),
};

export const regionsSupposed: Schema = {
  areas: members(
    `The areas added, and those taken away, as an option reads a picture of areas, at most ${maxAdded} in all: each is tinted, and their sum written.`,
    {
      add: list("The figures added.", figure("A figure, by its points all round."), maxAdded),
      less: list("The figures taken away.", figure("A figure."), maxAdded - 1),
    },
    ["add"],
  ),
};
