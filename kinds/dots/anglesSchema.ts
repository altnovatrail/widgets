// The part of the kind's JSON Schema that is of a picture of angles: the member of a scene that
// draws it, its operations, its goals, its moves and what a state holds of them, and how an option
// of a fork reads it. schema.ts puts each in its place, and says what each needs of a scene.
import type { Json } from "../../cores/kind.js";
import {
  anglePointPattern,
  cornerPattern,
  letterPattern,
  lineWalkPattern,
  maxAlike,
  maxAngleLines,
  maxAnglePoints,
  maxCorners,
  maxDegrees,
  maxEqual,
  maxParallel,
  maxPlace,
  maxRegular,
  maxSideLength,
  maxTimes,
  minAngleLines,
  minAnglePoints,
  minApart,
  minDegrees,
  regularPattern,
  sidePattern,
} from "./angles.js";
import { type AngleOperation, maxLaid } from "./anglesPlay.js";
import { sheetUnit } from "./sheet.js";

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

const side = (description: string): Schema => text(description, sidePattern);
const corner = (description: string): Schema => text(description, cornerPattern);

const degrees = (description: string): Schema => whole(description, 0, 10_000);

/** The member of a scene that draws points, lines and the angles marked at them. */
export const anglesMember: Schema = {
  description: `Points and the straight lines between them, with angles marked at the points, in place of every other way to draw. A point is the part "point:<name>"; each two points of a line are its side "seg:<from>-<to>", the two in the line's order; and each angle marked "angle:<at>", as the scene spells it. The points draw what the scene says: an angle as wide as its degrees, sides said equal of one length, lengths to one scale. Nothing is read off the drawing: what an angle or a side comes to is worked out from what is told, by the sums of a triangle's angles and of those along a line and at parallel lines, by two equal sides of a triangle and the angles across from them, and by the sides of a path that comes back to where it began; an angle or a side worked out is drawn near to what it comes to too. What is told holds together, or the scene is refused.`,
  type: "object",
  properties: {
    points: {
      description: `The points by their names, a capital letter each, [x, y] in units of the scene's own, from the left and from the top; the picture is laid as large as the panel holds. Two stand at least ${minApart} apart.`,
      type: "object",
      propertyNames: text("A point's name.", anglePointPattern),
      additionalProperties: {
        description: "Where the point stands.",
        type: "array",
        items: whole("How far it is from the left, or from the top.", 0, maxPlace),
        minItems: 2,
        maxItems: 2,
      },
      minProperties: minAnglePoints,
      maxProperties: maxAnglePoints,
    },
    lines: list(
      'The lines, each by its points in order, as "AEC"; every point is on one, and two share one point at the most.',
      text("A line.", lineWalkPattern),
      maxAngleLines,
      minAngleLines,
    ),
    ahead: list(
      "The stretches not drawn yet, each the first or the last of a line, with the point at its far end: a tap on the line leads it on along them. The scene plays prolong.",
      side("A stretch."),
      maxAngleLines,
    ),
    corners: list(
      "The angles marked with an arc, each between two lines. An angle with no number and no letter is marked and left open, and the one a goal asks wears a question mark.",
      {
        description:
          "An angle by its three points, its corner in the middle, with its degrees or a letter.",
        type: "object",
        properties: {
          at: corner("The angle."),
          degrees: whole("How many degrees it is.", minDegrees, maxDegrees),
          letter: text("The letter it is called by.", letterPattern),
          times: whole("How many times the letter it is; once where left out.", 2, maxTimes),
        },
        required: ["at"],
        dependentRequired: { times: ["letter"] },
        unevaluatedProperties: false,
      },
      maxCorners,
    ),
    alike: list(
      "Angles marked that are equal, group by group, drawn with as many arcs.",
      list("Equal angles.", corner("An angle marked."), maxCorners, 2),
      maxAlike,
    ),
    equal: list(
      "Sides that are equal, group by group, drawn with as many ticks.",
      list("Equal sides.", side("A side, by two points of one line."), maxCorners, 2),
      maxEqual,
    ),
    parallel: list(
      "Lines that are parallel, group by group, drawn with as many arrowheads.",
      list("Parallel lines.", side("A line, by two points of it."), maxCorners, 2),
      maxParallel,
    ),
    lengths: list(
      "The lengths written beside the sides.",
      {
        description: "A side and its length.",
        type: "object",
        properties: {
          side: side("The side, by two points of one line."),
          length: whole("Its length.", 1, maxSideLength),
        },
        required: ["side", "length"],
        unevaluatedProperties: false,
      },
      maxCorners,
    ),
    unit: text(
      "The unit written after each length, one to four letters; none where left out.",
      sheetUnit,
    ),
    regular: list(
      "Regular figures, each tinted: all its sides are equal and all its angles too, as a square's or those of a triangle of equal sides.",
      text("A figure by its points all round, 3, 4, 5, 6 or 8 of them.", regularPattern),
      maxRegular,
    ),
  },
  required: ["points", "lines"],
  unevaluatedProperties: false,
};

export const anglesOperations: Readonly<Record<AngleOperation, string>> = {
  prolong:
    "A tap on a side leads its line on along the stretches ahead of it, which are then drawn, with their points and the angles there, and stay; the scene has a picture of angles with a stretch ahead, and plays no tick; no parameters.",
  carry:
    "A tap on an angle that is known and then on one that is not, or the other way round, writes the first on the second, where the two are equal whatever the number is: across a point, at two parallel lines, across from two equal sides, or as the scene marks them; the same two again takes it away; the scene has a picture of angles with two such; no parameters.",
  tick: "A tap on a stretch of a line ticks it as equal to the others ticked, and on one ticked takes the tick away; the scene has a picture of angles; no parameters.",
  fill: "A tap on an angle whose degrees are not told and then on a number of the box writes it there, in place of the one written, and the very number written there again lets it go; the scene has a picture of angles and a box, and plays no choose; no parameters.",
};

export const anglesGoals: Schema = {
  angle: corner(
    "An angle marked whose degrees are not told, by its three points: how many degrees it is, a whole number that what the scene tells settles. A state meets it where the number chosen is it, or the one written on the angle by fill.",
  ),
  side: side(
    "A side whose length is not told, by two points of one line: how long it is, a whole number that what the scene tells settles. A state meets it where the number chosen is it.",
  ),
  "equal-sides": corner(
    "Which two sides of a triangle are equal, the triangle by its three points, as its angles tell: just two are, each of one stretch. The key is the two, by their parts, and a state meets it where those two are ticked and no other side. The scene plays tick.",
  ),
  prolong: side(
    "A side to lead on, by two points of its line: a state meets it once every stretch ahead of it is drawn. The key is one move. The scene plays prolong.",
  ),
  carry: corner(
    "An angle marked with no number and no letter that is equal to one told whatever the number is: a state meets it once that one is carried to it. The key is the fewest moves. The scene plays carry.",
  ),
};

/** How an option of a fork reads the picture, by one of two members. */
export const anglesSupposed: Schema = {
  laid: {
    description:
      "Angles laid one after another from the first side of an angle marked, to see whether they fill it, with what they add up to.",
    type: "object",
    properties: {
      in: corner("The angle they are laid in."),
      degrees: {
        description: "The angles in order; they go no more than once round.",
        type: "array",
        items: whole("How many degrees.", 1, 179),
        minItems: 1,
        maxItems: maxLaid,
      },
    },
    required: ["in", "degrees"],
    unevaluatedProperties: false,
  },
  equal: {
    description:
      "Two sides of a triangle taken for equal, ticked, with the two angles across from them, which the scene settles: they are equal only where the sides are. In a state in the order of their letters.",
    type: "array",
    items: side("A side."),
    minItems: 2,
    maxItems: 2,
    uniqueItems: true,
  },
};

const move = (name: AngleOperation, description: string, value: Schema): Schema => ({
  description,
  type: "object",
  properties: { [name]: value },
  required: [name],
});

const pair = (description: string, properties: Schema): Schema => ({
  description,
  type: "object",
  properties,
  required: Object.keys(properties),
  unevaluatedProperties: false,
});

export const anglesMoves: readonly Schema[] = [
  move(
    "prolong",
    "A tap on a side: its line is led on.",
    side("The side, by two points of its line."),
  ),
  move(
    "carry",
    "A tap on an angle and then on one equal to it: the number of the one known is written on the other, or taken away.",
    pair("The two angles.", {
      from: corner("An angle marked."),
      to: corner("The other."),
    }),
  ),
  move(
    "tick",
    "A tap on a stretch of a line: it is ticked, or its tick taken away.",
    side("The stretch, by its two points."),
  ),
  move(
    "fill",
    "A tap on an angle and then on a number of the box: the number is written there, or let go.",
    pair("The angle and the number.", {
      at: corner("The angle."),
      degrees: degrees("The number."),
    }),
  ),
];

export const anglesState: Schema = {
  led: list(
    "On a scene that plays prolong, the stretches led on, in the scene's order; empty where none is.",
    side("A stretch."),
    maxAngleLines,
    0,
  ),
  carried: list(
    "On a scene that plays carry, each angle an equal one was carried to, with that one, in the scene's order; empty where none was.",
    pair("An angle carried.", {
      from: corner("The angle carried, which is known."),
      to: corner("The one it was carried to."),
    }),
    maxCorners,
    0,
  ),
  ticked: list(
    "On a scene that plays tick, the stretches ticked, in the lines' order; empty where none is.",
    side("A stretch."),
    maxAngleLines * (maxAnglePoints - 1),
    0,
  ),
  filled: {
    description:
      "On a scene that plays fill, the number written on each angle marked, in the scene's order, or null where none is.",
    type: "array",
    items: {
      description: "A number, or none.",
      anyOf: [degrees("The number."), { description: "None.", type: "null" }],
    },
    maxItems: maxCorners,
  },
};
