// The part of the kind's JSON Schema that is of half circles: the two members of a scene that draw
// them, `arcs` on the sides of a figure and `halves` on the pieces of a line, with their
// operations, their goals, their moves and what a state holds of them, and how an option of a fork
// reads them. schema.ts puts each in its place, and says what each needs of a scene.
import type { Json } from "../../cores/kind.js";
import {
  maxArcsSide,
  maxHalfCircles,
  maxLeg,
  maxRadius,
  minArcsSide,
  sheetEdges,
  ways,
} from "./arcs.js";
import {
  arcPattern,
  dotPattern,
  maxDividing,
  maxHalvesLength,
  maxTaken,
  minHalvesLength,
} from "./halves.js";
import type { roundsGoals, roundsOperations } from "./rounds.js";
import { compared, maxOrders } from "./rounds.js";
import { sheetUnit } from "./sheet.js";

type Schema = { readonly [keyword: string]: Json };

const whole = (description: string, minimum: number, maximum: number): Schema => ({
  description,
  type: "integer",
  minimum,
  maximum,
});

const list = (
  description: string,
  items: Schema,
  minItems: number,
  maxItems: number,
  uniqueItems = true,
): Schema => ({ description, type: "array", items, minItems, maxItems, uniqueItems });

const members = (
  description: string,
  properties: Schema,
  required: readonly string[] = Object.keys(properties),
): Schema => ({
  description,
  type: "object",
  properties,
  required: [...required],
  unevaluatedProperties: false,
});

/** One of several ways to write a thing, by the members it has. */
const having = (description: string, names: readonly string[]): Schema => ({
  description,
  properties: Object.fromEntries(names.map((name) => [name, { description: "The member." }])),
  required: [...names],
});

const arc = (description: string): Schema => ({ description, type: "string", pattern: arcPattern });
const bulge = (description: string): Schema => whole(description, 1, maxHalfCircles);

/** The member of a scene whose half circles stand on the sides of a figure. */
export const arcsMember: Schema = {
  description:
    'A figure with half circles on its sides, in place of every other way to draw: a rectangle on squared paper, each half circle going into it, a hollow, or out of it, a bulge, none over another; or, in place of both, a triangle with a square corner and a half circle on each side, whose two moons are what the half circles of its legs leave past the one of its longest side. The figure is the part "shape", each bulge "bulge-<n>" and each hollow "hollow-<n>", in the order given; of a triangle the bulges are its legs\' and the hollow its longest side\'s. π is its sign, never a decimal.',
  type: "object",
  properties: {
    sheet: list(
      "The rectangle's squares across and down.",
      whole("A side.", minArcsSide, maxArcsSide),
      2,
      2,
      false,
    ),
    parts: list(
      "The half circles.",
      members("A half circle, both its ends on its side of the rectangle.", {
        side: { description: "The side it stands on.", enum: [...sheetEdges] },
        at: whole(
          "How far its middle is from the side's left end, or from its upper one.",
          1,
          maxArcsSide - 1,
        ),
        radius: whole("Its radius, in sides of a square.", 1, maxRadius),
        way: { description: "Whether it goes into the rectangle or out of it.", enum: [...ways] },
      }),
      1,
      maxHalfCircles,
    ),
    triangle: list(
      "The legs of a triangle, down and across, whose longest side is a whole number too.",
      whole("A leg.", 1, maxLeg),
      2,
      2,
      false,
    ),
  },
  dependentRequired: { sheet: ["parts"], parts: ["sheet"] },
  oneOf: [
    having("A rectangle and its half circles.", ["sheet", "parts"]),
    having("A triangle, its half circles its own.", ["triangle"]),
  ],
  unevaluatedProperties: false,
};

const dots = (description: string): Schema =>
  list(
    description,
    whole("A dividing point, so far from the left.", 1, maxHalvesLength - 1),
    0,
    maxDividing,
  );

/** The member of a scene whose half circles stand on the pieces of a line. */
export const halvesMember: Schema = {
  description:
    'A line with half circles on its pieces, above it, below it or on both sides, in place of every other way to draw: the dividing points of a side part it, and a half circle stands on every piece, half a π as long as the piece. The line is the part "line", a half circle "above-<n>" or "below-<n>" from the left, a dividing point "dot-above-<n>" and a side\'s sum "sum-above". π is its sign, never a decimal, and a number of the box is drawn and said with it, as 6π.',
  type: "object",
  properties: {
    length: whole("The line's length.", minHalvesLength, maxHalvesLength),
    unit: {
      description: "The unit after each length, one to four letters; none where left out.",
      type: "string",
      pattern: sheetUnit,
    },
    above: dots(
      "The dividing points above the line, from the left; none for one half circle on the whole of it. No half circles above where left out.",
    ),
    below: dots(
      "The dividing points below the line, likewise. No half circles below where left out.",
    ),
    told: list(
      "The half circles whose lengths stand written from the start, by their parts.",
      arc("A half circle."),
      1,
      2 * (maxDividing + 1),
    ),
    sum: {
      description:
        "Only true: each side's way is drawn straightened under the picture, its half circles end to end and as long as they are, with their lengths as a sum, which a dividing point moved rewrites. None where left out.",
      const: true,
    },
  },
  required: ["length"],
  anyOf: [having("Half circles above.", ["above"]), having("Half circles below.", ["below"])],
  unevaluatedProperties: false,
};

export const roundsOperationTexts: Readonly<Record<(typeof roundsOperations)[number], string>> = {
  fit: "A tap on a bulge of a figure and then on a hollow, or on the hollow first, moves the bulge into it, turned as it must be, where the two have one radius, and a tap on it there takes it back to its side; the scene has a rectangle with a bulge and a hollow of one radius; no parameters.",
  shift:
    "A tap on a dividing point of a line with half circles chooses it, the only one being chosen by itself, and a tap on a button moves it by one; a move puts it on any whole place between its neighbours; the scene has a dividing point with another place to go to, none of whose side's lengths is told or asked alone, and plays no arc and no suppose; no parameters.",
  arc: "A tap on a half circle of a line and then on a number of the box writes there so many π as its length, in place of the one written there, and the very same again lets it go; a half circle on an odd piece has half a π, which no number of the box is; the scene has a half circle on an even piece, its length not told, and a box of numbers, and plays no shift and no choose; no parameters.",
};

/** The goals of half circles that no other picture has. */
export const roundsGoalTexts: Readonly<Record<(typeof roundsGoals)[number], Schema>> = {
  compare: members(
    `Which is more: the area of a figure with half circles than its rectangle's, or of its moons than its triangle's; or the way above a line than the one below. The key is "${compared.join('", "')}", and no state shows it. No members.`,
    {},
  ),
  fitted: list(
    "The hollows filled, by their numbers, each by any bulge of its radius: a state meets it once each of them is, whatever another holds. The key is how many ways there are. The scene plays fit, and no choose.",
    whole("A hollow.", 1, maxHalfCircles),
    1,
    maxHalfCircles,
  ),
  way: {
    description:
      "How many π long the way along the half circles is, a whole number: above the line, below it, there by the one and back by the other, or along one half circle. A state meets it where the number chosen is it.",
    type: "string",
    pattern: "^(above|below|both|(above|below)-[1-5])$",
  },
  pieces: list(
    `The pieces the dividing points of the one side that has some are to make, in any order, other than they make at the start: of at most ${maxOrders} orders. The key is how many orders there are. The scene plays shift, and no choose.`,
    whole("A piece.", 1, maxHalvesLength),
    2,
    maxDividing + 1,
    false,
  ),
  written: members(
    "Every half circle's length written, but for those told, each on an even piece. The scene plays arc. No members.",
    {},
  ),
};

const move = (name: string, description: string, form: Schema): Schema => ({
  description,
  type: "object",
  properties: { [name]: form },
  required: [name],
});

export const roundsMoves: readonly Schema[] = [
  move(
    "fit",
    "A tap on a bulge and on a hollow: the bulge fills the hollow.",
    members("The two, by their numbers.", {
      bulge: bulge("The bulge."),
      hollow: bulge("The hollow."),
    }),
  ),
  move(
    "back",
    "A tap on a bulge moved: it goes back to its side.",
    bulge("The bulge, by its number."),
  ),
  move(
    "shift",
    "A dividing point moved to another whole place between its neighbours.",
    members("The point and its place.", {
      dot: { description: "The point, by its part.", type: "string", pattern: dotPattern },
      to: whole("The place, from the left.", 1, maxHalvesLength - 1),
    }),
  ),
  move(
    "arc",
    "A half circle's length written, or let go where the same is written there.",
    members("The half circle and its length.", {
      at: arc("The half circle, by its part."),
      pi: whole("Its length, in π: a number of the box.", 0, 10_000),
    }),
  ),
];

export const roundsState: Schema = {
  fitted: list(
    "On a scene that plays fit, for each hollow in order the number of the bulge that fills it, or null.",
    {
      description: "What fills the hollow.",
      anyOf: [bulge("A bulge."), { description: "None.", type: "null" }],
    },
    1,
    maxHalfCircles,
    false,
  ),
  dots: members(
    "On a scene that plays shift, where the dividing points stand, of each side that has half circles.",
    { above: dots("The points above."), below: dots("The points below.") },
    [],
  ),
  arcs: list(
    "On a scene that plays arc, the lengths written, in the picture's order; empty where none is.",
    members("A half circle and its length.", {
      at: arc("The half circle, by its part."),
      pi: whole("Its length, in π.", 0, 10_000),
    }),
    0,
    2 * (maxDividing + 1),
  ),
};

const taken = (description: string): Schema =>
  list(
    description,
    {
      description: `A length in π, whole or of halves, at most ${maxTaken}: "4", "3/2".`,
      type: "string",
      pattern: "^([1-9][0-9]?|[1-9]?[13579]/2)$",
    },
    1,
    maxDividing + 1,
    false,
  );

export const roundsSupposed: Schema = {
  counted: members(
    "The half circles an option counts on a figure, each tinted: its bulges are added to the figure's own area, its hollows taken away, and the sum is written.",
    {
      bulges: list("The bulges.", bulge("A bulge."), 0, maxHalfCircles),
      hollows: list("The hollows.", bulge("A hollow."), 0, maxHalfCircles),
    },
  ),
  taken: {
    ...members(
      "The length an option takes each half circle of a side for, from the left: each is written there, and their sum.",
      { above: taken("The half circles above."), below: taken("Those below.") },
      [],
    ),
    minProperties: 1,
  },
};

/** The key of a goal that asks which is more. */
export const comparedKey: Schema = {
  description: "Which is more, the one word of the key.",
  type: "array",
  items: { description: "The word.", enum: [...compared] },
  minItems: 1,
  maxItems: 1,
};
