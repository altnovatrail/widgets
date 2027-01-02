// The JSON Schema 2020-12 of the kind sums: its root a scene, and under $defs a brick, a move, a
// state and the form of a scene's key. It follows the conventions of the module format's schemas,
// so that a validator in Go reads it as one in JavaScript does; a scene that the kind refuses for
// a reason a schema cannot say — a second "?", a given brick that is not the sum of the two under
// it, a line all given that misses its sum, a goal the figure does not answer or the box cannot
// meet — may still match it.
import type { Json } from "../../cores/kind.js";
import {
  columnPattern,
  factorCells,
  letterPattern,
  maxOperandCells,
  maxOperands,
  maxResultCells,
  maxTimesCells,
  maxUnknowns,
  minOperands,
  STAR,
  signs,
  TIMES,
} from "./column.js";
import { columnGoalNames, maxFillings } from "./columnGoals.js";
import { equalGoal } from "./goals.js";
import {
  arms,
  cross,
  grid,
  gridSides,
  lineNames,
  linePattern,
  maxSlots,
  type Outline,
  points,
  shapeNames,
  sides,
  star,
  triangle,
} from "./magic.js";
import {
  ALTERNATING,
  DIGIT_SUM,
  digitGoal,
  maxPlaces as maxDigits,
  maxTests,
  minPlaces,
  numberGoalNames,
  parities,
  testNumbers,
} from "./number.js";
import { goalsAlone, type PictureName, pictureNames, schemaAlone } from "./pictures.js";
import {
  apartGoal,
  factorPart,
  factors,
  maxFactorCells,
  maxProductCells,
  RESULT,
  SMALLER,
  WORKING,
} from "./product.js";
import { maxBox, maxSum } from "./scene.js";
import { mostPlaces } from "./tally.js";
import {
  boardPattern,
  maxBoards,
  maxDarts,
  maxLabel,
  maxOptions,
  maxRing,
  maxRings,
  maxScore,
  minOptions,
  minRings,
  targetGoalNames,
} from "./targets.js";
import { commonNumber, largeNumber, maxNumber, maxRows, minRows } from "./wall.js";
import { mostNumbers } from "./weights.js";
import { mostCells } from "./window.js";

/** The version of the kind's schema: a new member a scene may give is its next minor version. */
export const version = "1.12";

/** The $id of the kind's schema at a version: a name, which need not resolve. */
export function schemaId(at: string): string {
  return `https://altnovatrail.github.io/widgets/kinds/sums/${at}/sums.schema.json`;
}

type Schema = { readonly [keyword: string]: Json };

const ref = (description: string, name: string): Schema => ({
  description,
  $ref: `#/$defs/${name}`,
});

/**
 * A place's part: a brick, by its row from the bottom and its place from the left; a circle; a
 * column's cell, by its row from the top and its column from the right, or a carry place, by its
 * column; a product's cell, by its number, the result's last, and its column from the right; or a
 * place of a number, by its column from the right.
 */
const slotNumbers = `([1-9]|1[0-${maxSlots - 10}])`;
const placePattern = `^(brick-[1-${maxRows}]-[1-${maxRows}]|slot-${slotNumbers}|cell-[1-${maxOperands + 1}]-[1-${maxResultCells}]|carry-[2-${maxResultCells}]|place-[1-${maxDigits}])$`;

/** The most places a figure fills: a column's carries and every cell. */
const maxPlaces = maxResultCells - 1 + maxOperands * maxOperandCells + maxResultCells;

/** The largest whole number a key is: a figure's, past a number of four digits. */
const maxKey = maxNumber;
const placeId = (description: string): Schema => ({
  description,
  type: "string",
  pattern: placePattern,
});

const number = (description: string): Schema => ({
  description,
  type: "integer",
  minimum: 0,
  maximum: maxNumber,
});

const lineSum = (description: string): Schema => ({
  description,
  type: "integer",
  minimum: 0,
  maximum: maxSum,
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

/** The member sums of a shape at its size: each of its lines by its name, every one required. */
const sumsOf = ({ lines }: Outline): Schema => {
  const names = lines.map(([name]) => name);
  return {
    description: `Each of its lines, ${names.join(", ")}, with its sum.`,
    properties: Object.fromEntries(
      names.map((name) => [name, { description: `The line ${name}.` }]),
    ),
    required: names,
    unevaluatedProperties: false,
  };
};

/** What sizes each shape of circles: its member, the circles it counts, its least, and the shape. */
const sizing = {
  triangle: {
    member: "side",
    counts: "The circles on each side.",
    least: sides.least,
    of: triangle,
  },
  cross: { member: "arm", counts: "The circles of each arm.", least: arms.least, of: cross },
  star: { member: "points", counts: "Its points.", least: points.least, of: star },
} as const;

/**
 * A triangle of a side, a cross of an arm or a star of points: its circles, as many as it has, and
 * the member that gives its size, which the least size may leave out.
 */
const sizedOf = (shape: keyof typeof sizing, size: number, description: string): Schema => {
  const { member, counts, least, of } = sizing[shape];
  const outline = of(size);
  return {
    description,
    properties: {
      shape: { description: "The shape.", const: shape },
      [member]: {
        description: counts,
        const: size,
      },
      slots: {
        description: `Its ${outline.slots} circles.`,
        items: ref("A circle.", "brick"),
        minItems: outline.slots,
        maxItems: outline.slots,
      },
      sums: sumsOf(outline),
    },
    ...(size === least ? {} : { required: [member] }),
  };
};

/**
 * A grid of rows and columns: its boxes as rows of the columns' count, and, where it is square,
 * whether it asks its diagonals, the lines of sums following.
 */
const gridOf = (rows: number, columns: number, diagonals: boolean): Schema => ({
  description: `A grid of ${rows} rows of ${columns}${diagonals ? ", its diagonals asked" : ""}.`,
  properties: {
    shape: { description: "The shape.", const: "grid" },
    diagonals: {
      description: diagonals
        ? "Its two diagonals are lines."
        : "Its diagonals are no lines, as where the member is left out.",
      const: diagonals,
    },
    slots: {
      description: `Its ${rows} rows from the top.`,
      items: {
        description: `A row of ${columns} boxes, from the left.`,
        type: "array",
        items: ref("A box.", "brick"),
        minItems: columns,
        maxItems: columns,
      },
      minItems: rows,
      maxItems: rows,
    },
    sums: sumsOf(grid(rows, columns, diagonals)),
  },
  ...(diagonals ? { required: ["diagonals"] } : {}),
});

/** Every shape at every size, each grid with and without diagonals where it is square. */
function shapesOf(): Schema[] {
  const span = (least: number, most: number) =>
    Array.from({ length: most - least + 1 }, (_, i) => least + i);
  const grids = span(gridSides.least, gridSides.most).flatMap((rows) =>
    span(gridSides.least, gridSides.most).flatMap((columns) => [
      gridOf(rows, columns, false),
      ...(rows === columns ? [gridOf(rows, columns, true)] : []),
    ]),
  );
  return [
    ...span(sides.least, sides.most).map((side) =>
      sizedOf("triangle", side, `A triangle of ${side} circles on each side.`),
    ),
    ...span(arms.least, arms.most).map((arm) =>
      sizedOf("cross", arm, `A cross of arms of ${arm}.`),
    ),
    ...span(points.least, points.most).map((count) =>
      sizedOf("star", count, `A star of ${count} points.`),
    ),
    ...grids,
  ];
}

/** The magic figure. */
const magic: Schema = {
  description:
    'A magic figure: a triangle of 3 or 4 circles on each side, clockwise from the top corner, each corner on two sides — the lines right, bottom and left —; a cross of arms of 1 or 2 circles round its middle, its circles row by row from the top — the lines row and column, sharing the middle —; a star of 5 or 6 points, clockwise along its outline from the top point, a point, then the corner between it and the next, each circle on two lines — the lines star-1, star-2 and so on, each of four circles, star-<n> from the point n to the next point but one —; or a grid of 2 or 3 rows of 2 or 3 boxes, row by row from the top, each from the left — the lines row-<n> from the top, column-<n> from the left, and, on a square grid that asks them, diagonal-1 from the top left corner and diagonal-2 from the top right one. A circle or a box is the part "slot-<n>", a line "line-<name>", the band along its circles, and its tag, where sums gives it, "sum-<name>". A line all given adds up to its sum; lines that are equal and all given past what they share come to the same.',
  type: "object",
  properties: {
    shape: { description: "The figure's shape.", enum: [...shapeNames] },
    slots: {
      description:
        "Its circles in their order, each a brick's form: a number given, null, or the \"?\", at most one; a grid's as its rows.",
      type: "array",
      minItems: gridSides.least,
      maxItems: maxSlots,
    },
    sum: lineSum("One sum for every line, as the statement gives it: no line has a tag."),
    sums: {
      description: "Each line's own sum, by its name, each drawn as the line's tag.",
      type: "object",
      properties: Object.fromEntries(
        lineNames.map((name) => [name, lineSum(`The sum of the line ${name}.`)]),
      ),
      minProperties: 2,
      unevaluatedProperties: false,
    },
    equal: {
      description:
        "true, its one value, in place of a sum, of a triangle, a cross, a star, or a grid of three by three alone: every line makes one sum, which nobody tells. Off a grid a line whose circles are all filled writes what it comes to beside its end, judging nothing. A number is told by two lines, each less the places both hold.",
      const: true,
    },
  },
  required: ["shape", "slots"],
  allOf: [
    {
      description:
        "The shape and its size fix the circles and the lines; a side is a triangle's alone, an arm a cross's, points a star's, diagonals a square grid's.",
      oneOf: shapesOf(),
    },
    {
      description: "One sum for every line, each line's own, or one nobody tells.",
      oneOf: [
        {
          description: "One sum.",
          properties: { sum: { description: "The sum." } },
          required: ["sum"],
        },
        {
          description: "Each line's sum.",
          properties: { sums: { description: "The sums." } },
          required: ["sums"],
        },
        {
          description: "Equal lines, of a grid one of three by three.",
          properties: { equal: { description: "The lines are equal." } },
          required: ["equal"],
          if: {
            description: "A grid.",
            properties: { shape: { description: "The shape.", const: "grid" } },
          },
          // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
          then: {
            description: "Of three by three.",
            properties: {
              slots: {
                description: "Three rows of three.",
                items: {
                  description: "A row.",
                  type: "array",
                  minItems: gridSides.most,
                  maxItems: gridSides.most,
                },
                minItems: gridSides.most,
              },
            },
          },
        },
      ],
    },
  ],
  unevaluatedProperties: false,
};

/** A row of a column, of up to a count of cells. */
const columnRow = (most: number, description: string): Schema => ({
  description,
  type: "array",
  items: ref("A cell, from the left.", "cell"),
  minItems: 1,
  maxItems: most,
});

/** A sum, a difference or a product in columns. */
const column: Schema = {
  description: `A sum, a difference or a product in columns, the ones lined up on the right: ${minOperands} or ${maxOperands} operands over the rule on a sum, ${minOperands} on a difference, each of 1 to ${maxOperandCells} cells, on a product a number of 1 to ${maxTimesCells} cells over the one digit that multiplies it, and the result under it, of 1 to ${maxResultCells}, each row from the left. A cell is the part "cell-<row>-<column>", its row from the top, the result's last, and its column from the right, the ones 1; over each column but the ones a carry place, "carry-<column>", which a scene never gives; a column "column-<n>", the band from its carry place to its result's cell. A row of two cells or more starts with no 0; at most ${maxUnknowns} cells hidden and letters together; a column whose every cell is given holds.`,
  type: "object",
  properties: {
    sign: { description: "+, a sum, -, a difference, or ×, a product.", enum: [...signs] },
    operands: {
      description: "The operands from the top.",
      type: "array",
      items: columnRow(maxOperandCells, "An operand."),
      minItems: minOperands,
      maxItems: maxOperands,
    },
    result: columnRow(maxResultCells, "The result."),
  },
  required: ["sign", "operands", "result"],
  allOf: [
    {
      if: {
        description: "A difference.",
        properties: { sign: { description: "The sign.", const: "-" } },
      },
      // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
      then: {
        description: `Of ${minOperands} operands.`,
        properties: { operands: { description: "The operands.", maxItems: minOperands } },
      },
    },
    {
      if: {
        description: "A product.",
        properties: { sign: { description: "The sign.", const: TIMES } },
      },
      // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
      then: {
        description: "Of a number over one digit.",
        properties: {
          operands: {
            description: "The operands.",
            prefixItems: [
              { description: "The number multiplied.", type: "array", maxItems: maxTimesCells },
              { description: "The digit under it.", type: "array", maxItems: factorCells },
            ],
            minItems: minOperands,
            maxItems: minOperands,
          },
        },
      },
    },
  ],
  unevaluatedProperties: false,
};

/** A product in one line. */
const product: Schema = {
  description: `A product in one line, digits of both factors hidden: two factors of 1 to ${maxFactorCells} cells and what they make, of 1 to ${maxProductCells}, each from the left, a cell as a column's. A cell is the part "cell-<row>-<column>", the factors' rows 1 and 2, the result's ${factors + 1}, its column from the right, the ones 1; a factor is "${factorPart(1)}" or "${factorPart(2)}", the result "${RESULT}", each the band along its cells. A number of two cells or more starts with no 0; at most ${maxUnknowns} cells hidden and letters together; a product whose every cell is given holds. Beside the box, a product with apart or with its result given whole keeps a line under it, "${WORKING}": the result taken apart, or shared by the factor a fork supposes, with what is left over.`,
  type: "object",
  properties: {
    factors: {
      description: "The two factors.",
      type: "array",
      items: columnRow(maxFactorCells, "A factor."),
      minItems: factors,
      maxItems: factors,
    },
    result: columnRow(maxProductCells, "The result."),
    apart: {
      description:
        "true, its one value, of a result of three cells that hold one letter, or one digit given: the move take-apart, and a tap on the line under the product, write it as 3 × 37 × the digit. Only beside the box.",
      const: true,
    },
    [SMALLER]: {
      description: `Which factor is the smaller of the two, 1 or 2: said on a line under the product, the part "${SMALLER}", for two factors that could else change places have no one answer.`,
      type: "integer",
      minimum: 1,
      maximum: factors,
    },
  },
  required: ["factors", RESULT],
  if: {
    description: "A result that may be taken apart.",
    properties: { apart: { description: "It may." } },
    required: ["apart"],
  },
  // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
  then: {
    description: "A result of three cells.",
    properties: {
      result: { description: "The result.", type: "array", minItems: 3, maxItems: 3 },
    },
  },
  unevaluatedProperties: false,
};

/** A number laid of digits. */
const digitNumber: Schema = {
  description: `A number laid of digits: its places side by side, each the part "place-<n>", by its column from the right, the ones 1. Given as a count, each place is empty, to fill from the box, a pool of cards each to use once, at least one for each place; given one by one, some hold their digits and the box is the digits, each as often as asked. No 0 goes into the first place. by names what the number can be shared by with none left over, each a test, the part "test-<n>"; digit_sum has the sum of its digits written under it, the part "${DIGIT_SUM}"; alternating has the sums of its digits taken by turns written there, the part "${ALTERNATING}".`,
  type: "object",
  properties: {
    places: {
      description: `How many places it has, ${minPlaces} to ${maxDigits}, or its places from the first.`,
      anyOf: [
        {
          description: "How many, each empty.",
          type: "integer",
          minimum: minPlaces,
          maximum: maxDigits,
        },
        {
          description:
            'Its places from the first: a digit given, null, or the "?", at most one; no 0 first.',
          type: "array",
          items: ref("A place.", "digit"),
          minItems: minPlaces,
          maxItems: maxDigits,
        },
      ],
    },
    by: {
      description: `Its tests, 1 or ${maxTests}, each once: numbers it can be shared by with none left over. A fork's supposition says of each yes or no once every place is laid, of 4 and 25 by the last two digits, of 8 by the last three.`,
      type: "array",
      items: { description: "A test.", enum: [...testNumbers] },
      minItems: 1,
      maxItems: maxTests,
      uniqueItems: true,
    },
    digit_sum: {
      description:
        "true: the digits laid are written added under the number, with what they come to once every place is laid.",
      type: "boolean",
    },
    [ALTERNATING]: {
      description:
        "true: the digits laid are written added under the number by turns, the first, the third and so on in one row and the others in another, each with what it comes to, and, once every place is laid, the gap between the two, by which the test of 11 goes.",
      type: "boolean",
    },
  },
  required: ["places"],
  unevaluatedProperties: false,
};

/** The largest or the smallest number the cards make, or sum of a line. */
const extreme = (name: string): Schema => ({
  description: `The ${name} number the box makes, with no 0 first, each card once where it is a pool, that passes its tests: true, or "even" or "odd", the ${name} such number. Of a magic figure of equal lines, true alone: the ${name} sum of a line.`,
  enum: [true, ...parities],
});

/** A board of a target. */
const board: Schema = {
  description:
    'A board of a target: its rings scoring from the centre out and its darts given. It is the part "board-<id>", its rings "board-<id>-ring-<n>" from the centre, its darts "board-<id>-dart-<n>" and its total "board-<id>-total".',
  type: "object",
  properties: {
    id: {
      description: `Its ID: small letters and digits from a letter, at most 12, each board's its own.`,
      type: "string",
      pattern: boardPattern.source,
    },
    label: {
      description:
        "The name under it, in the lesson's language, as the statement names it: required where boards are compared.",
      type: "string",
      minLength: 1,
      maxLength: maxLabel,
    },
    rings: {
      description: `Each ring's score from the centre out, ${minRings} or ${maxRings} rings.`,
      type: "array",
      items: { description: "A ring's score.", type: "integer", minimum: 1, maximum: maxRing },
      minItems: minRings,
      maxItems: maxRings,
    },
    hits: {
      description: `The darts given, each by its ring from 1, the centre, 1 to ${maxDarts}; absent where none hit it.`,
      type: "array",
      items: { description: "A dart's ring.", type: "integer", minimum: 1, maximum: maxRings },
      minItems: 1,
      maxItems: maxDarts,
    },
  },
  required: ["id", "rings"],
  unevaluatedProperties: false,
};

/** A whole number a key may be: a column's row or count, a digit, a score or a total. */
const keyNumber = (description: string): Schema => ({
  description,
  type: "integer",
  minimum: 0,
  maximum: maxKey,
});

/** A whole number a board's darts may score: a score, a total, an option. */
const score = (description: string): Schema => ({
  description,
  type: "integer",
  minimum: 0,
  maximum: maxScore,
});

/** The number of a card or an option chosen. */
const choice = (description: string): Schema => ({
  description,
  type: "integer",
  minimum: 0,
  maximum: Math.max(maxNumber, maxScore),
});

/** The goals a figure's scene may ask, by their names, and the others refused. */
const goalsOf = (names: readonly string[], description: string): Schema => ({
  description,
  propertyNames: { description: "A goal's name.", enum: [...names] },
});

/** A member named in a condition by its description alone, as Ajv's strict mode asks. */
const optionsNamed = { options: { description: "The options." } };
const boxNamed = { box: { description: "The row of options." } };
const impossibleNamed = { impossible: { description: "The darts thrown." } };
const onceNamed = { once: { description: "A pool." } };
const testsNamed = {
  by: { description: "Its tests." },
  digit_sum: { description: "The sum of its digits." },
  [ALTERNATING]: { description: "Its digits taken by turns." },
};

/** What a picture of its own asks, by its name, beside the goals it shares with a figure. */
const aloneGoals: { readonly [goal: string]: Schema } = {
  worth: {
    description:
      "Of weights, where the scene offers them: a letter, its weight; or true, every letter's.",
    anyOf: [
      { description: "A letter.", type: "string", pattern: letterPattern.source },
      { description: "Every letter.", const: true },
    ],
  },
  cell: {
    description: "An empty cell of a window, from 1: its number.",
    type: "integer",
    minimum: 1,
    maximum: mostCells,
  },
  total: {
    description:
      "Of a tally, what its numbers add up to: all the sums together, shared by how many of them each number stands in.",
    const: true,
  },
  possible: {
    description:
      "Of a tally, whether whole numbers from 0 can make its sums; sums by twos in whatever order they stand.",
    const: true,
  },
  card: {
    description: "A number of a tally, by its place from 1.",
    type: "integer",
    minimum: 1,
    maximum: mostPlaces,
  },
};

/** The branch of a scene of a picture of its own, which stands beside its goal alone. */
const aloneScene = (name: PictureName, description: string): Schema => ({
  description,
  properties: {
    [name]: { description: "The picture." },
    goal: goalsOf(goalsAlone(name), "A goal of it."),
  },
  required: [name],
  not: {
    description: "No box, no pool, no choice and no options.",
    anyOf: [
      { description: "A box.", properties: boxNamed, required: ["box"] },
      { description: "Options.", properties: optionsNamed, required: ["options"] },
    ],
  },
});

/** What a state holds of each picture of its own, by its name. */
const aloneStates: { readonly [name: string]: Schema } = Object.fromEntries(
  pictureNames.map((name) => [name, schemaAlone(name).state]),
);

/** The kind's scene schema. */
export function sumsSchema(): Schema {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: schemaId(version),
    title: "A scene of the widget kind sums",
    description:
      'The number figure: a wall of number bricks, every brick above the bottom row the sum of the two under it, or a magic triangle, cross, star or grid of circles or boxes, each line\'s numbers adding up to its sum or each its own, or all to one that nobody tells; its places some given, some empty and at most one the "?", the place a task asks; the row of options of number cards under it, whose number a tap puts into a place to fill or chooses, perhaps a pool of cards each to use once; and at most one goal, the number on the "?" or the figure filled. Or a sum, a difference or a product by one digit in columns, its digits hidden — empty, the "?", a star or a letter —, the box its digits 0 to 9, its goals also a letter\'s digit, a row\'s number, what the hidden digits add up to and how many fillings hold. Or two factors and their product in one line, digits of both hidden, with the same goals, the product perhaps to be taken apart. Or a number laid from a pool of digit cards, its goals the largest and the smallest, perhaps even or odd, or one with some of its digits given, its goal also the digit on its "?", either perhaps to be shared by one number or two. A brick is the part "brick-<row>-<place>", its row from the bottom and its place from the left, the top of a wall of three "brick-3-1"; a circle or a box "slot-<n>"; the row of options "box", a card "box-5", a second card of one number "box-5-2". Or a target of darts: one to four boards, each two or three rings scoring from the centre out and its darts, with the options a task offers, each the part "option-<n>". Or a picture of its own, beside its goal alone: weights, numbers written with letters, a digit laid for each letter or its weight written over it, weight by weight; window, a row of cells along which a frame slides, every frame of one sum; or tally, the sums of numbers nobody tells, counted to see in how many of them each stands. Under $defs, a brick, a move and a state of the kind, and the form of a scene\'s key.',
    type: "object",
    properties: {
      wall: {
        description: `The wall, its rows from the top, ${minRows} to ${maxRows}: the top one brick, each row one brick longer than the one above, each brick half over the two under it. A brick given above two given ones is their sum; at most one brick is the "?".`,
        type: "array",
        oneOf: Array.from({ length: maxRows - minRows + 1 }, (_, i) => wallOf(minRows + i)),
      },
      magic,
      column,
      product,
      number: digitNumber,
      targets: {
        description: `A target of darts: 1 to ${maxBoards} boards, in two lines of two where four, each by an ID of its own.`,
        type: "array",
        items: board,
        minItems: 1,
        maxItems: maxBoards,
      },
      ...Object.fromEntries(pictureNames.map((name) => [name, schemaAlone(name).options])),
      options: {
        description: `The numbers a task offers, ${minOptions} to ${maxOptions}, each once, in the order it shows them, only beside a target: a tap chooses one, and the goals score and impossible read them.`,
        type: "array",
        items: score("An option."),
        minItems: minOptions,
        maxItems: maxOptions,
        uniqueItems: true,
      },
      box: {
        description: `Options: 1 to ${maxBox} number cards in the order it shows them, each a number to put into a place as often as asked, or, in a pool, into one place; a number may stand twice.`,
        type: "array",
        items: number(`A card's number, 0 to ${maxNumber}.`),
        minItems: 1,
        maxItems: maxBox,
      },
      once: {
        description:
          "true where the box is a pool of cards, each to go into one place: a card put into a second place leaves the first, and a card in a place is chosen or supposed nowhere else; only beside the box.",
        type: "boolean",
      },
      choose: {
        description:
          'false: a tap on a card with no place chosen chooses none, and the move choose is refused op-not-in-scene, so a state holds the fills alone and the goal value is met by a fill of the "?"; a lesson\'s step that compares the whole state then meets no card chosen by a tap before a place. Only beside the box. Where left out, a card is chosen.',
        const: false,
      },
      goal: {
        description: `The goal, one: beside a wall, a magic figure or a column value or fill, only beside the row of options; beside a column or a product letter, number, hidden-sum or fillings too, and beside a product apart, only beside its box of digits; beside a number largest or smallest, and value where its places are given one by one; beside a target score, impossible, most or fewest. value, the number on the "?", the place the member names: its key is the number, read off the figure by the core of constraints, and the box holds it; a state meets it where the "?" holds that number, or, with nothing put there, where its card is chosen. A place takes the numbers from 0 to ${commonNumber}, to ${largeNumber} where the figure or the box gives a number past ${commonNumber}, or to ${maxNumber} where one passes ${largeNumber}. A figure that leaves the "?" two numbers or none is refused. fill, every place to fill filled: true, to the figure's one filling; or the places tried, each with a number of the box, and every other place filled by the rules, the bricks above given left as they are. Its key is the number of each place to fill, in the order of their parts, read off the figure by the core of constraints, and the box holds each; a state meets it where every place to fill holds its number. A figure with no one filling, or a try that leaves a place unfilled or passes the numbers a place holds, is refused. Beside a magic figure fill also names one of its lines by its part, "line-row-2" a grid's second row, and beside a column one of its columns, "column-1" the ones: each place to fill of it — of a column its cells, the carry over it and the carry it sends over the next column —, the same on every filling, whatever the other lines or columns leave open. In a pool a place takes only the box's cards, each once. score, a board with darts by its ID: its key is what its darts score, read off them, and options beside it hold it. impossible, the darts thrown at the target's one board, which has none given: its key is the one option no throw of them makes, two darts in one ring allowed, each dart a variable of the core of constraints and the option the total of a constraint sum; options that leave no such option or two are refused. A state meets either where its option is chosen. most and fewest, true: the board whose darts score the most or the fewest, two boards at least, each with its label, by which a task's option names it; its key is the board's part, no options beside it; a tie is refused. letter, a capital letter the column holds: its key is the digit it stands for, read off the column by the core of constraints, and the box holds it; a state meets it where each of its cells holds that digit, or, with none filled, where its card is chosen. number, "result" or an operand by its row from the top, a row that holds a cell hidden or a letter: its key is the row's whole number, the same on every filling, and the box holds each of its digits; a state meets it where each of its cells to fill holds its digit. hidden-sum, true: what the empty cells and the stars add up to, the same on every filling. fillings, true: how many fillings make the column hold, at most ${maxFillings}. No state meets hidden-sum or fillings. Of a product each is as of a column, "result", 1 or 2 its numbers; fill names no part of it. apart, true, of a product whose result may be taken apart: its key is the one move it takes, and a state meets it once the result is. sum, true, of a figure of equal lines: what each line comes to, the same on every filling, which no state meets. A column that tells a goal two answers, or that no digits fill, is refused. largest and smallest, true, "even" or "odd": the largest or the smallest number the box makes in the places, each card once where it is a pool, no 0 first, that passes the number's tests; its key is that number, and a state meets it where each place to fill holds its digit; a box that makes no such number is refused. Beside a magic figure of equal lines, in a pool with a card for each place to fill, largest and smallest, true alone, ask the largest or the smallest sum every line can make: its key is that sum, and a state meets it where every place is filled and every line makes it, whichever filling it is. value of a number: the one digit of 0 to 9 on the "?" with which the number passes its tests; two such digits or none are refused. Of weights, letter, number and hidden-sum ask what every laying of digits that makes the sum gives alike, largest and smallest the sum its cards make, and worth the weights, among those offered; a state meets each by the digits or the weights it holds. Of a window, cell asks one cell's number and fill every empty cell's. Of a tally, total is met once every sum is counted, possible by the answer said, its key can or never, card and fill by the numbers put in their places.`,
        type: "object",
        properties: {
          value: placeId('The "?", by its part.'),
          sum: {
            description: "The sum every line of a figure of equal lines makes; no state meets it.",
            const: true,
          },
          fill: {
            description:
              "true, or the places tried, by their parts, each with its number; or one line of a magic figure or one column of a column, by its part.",
            anyOf: [
              { description: "The figure's one filling.", const: true },
              {
                description: "The places tried.",
                type: "object",
                propertyNames: placeId("A place to fill, by its part."),
                additionalProperties: number("The number tried in it."),
                minProperties: 1,
              },
              {
                description: "One column of a column, by its part, column-1 the ones.",
                type: "string",
                pattern: columnPattern.source,
              },
              {
                description: "One line of a magic figure, by its part.",
                type: "string",
                pattern: linePattern.source,
              },
            ],
          },
          score: {
            description: "A board with darts, by its ID.",
            type: "string",
            pattern: boardPattern.source,
          },
          impossible: {
            description: "The darts thrown at the board.",
            type: "integer",
            minimum: 1,
            maximum: maxDarts,
          },
          letter: {
            description: "A letter of a column or a product, by itself: the digit it stands for.",
            type: "string",
            pattern: letterPattern.source,
          },
          number: {
            description:
              'A row of a column, "result" or an operand by its row from the top, from 1, or a number of a product, "result" or a factor, 1 or 2, that holds a cell hidden or a letter: its whole number, the same on every filling; or one of the numbers of weights, from 1.',
            anyOf: [
              { description: "The result.", const: "result" },
              {
                description: "An operand.",
                type: "integer",
                minimum: 1,
                maximum: Math.max(maxOperands, mostNumbers),
              },
            ],
          },
          "hidden-sum": {
            description:
              "What the digits of a column's or a product's empty cells and stars add up to, or the digits of the letters of weights, the same on every filling.",
            const: true,
          },
          fillings: {
            description: `How many fillings make a column or a product hold, at most ${maxFillings}; no state meets it.`,
            const: true,
          },
          [apartGoal]: {
            description:
              "A product's result, one digit three times, taken apart; a step asks it alone.",
            const: true,
          },
          largest: extreme("largest"),
          smallest: extreme("smallest"),
          ...aloneGoals,
          most: { description: "The board whose darts score the most.", const: true },
          fewest: { description: "The board whose darts score the fewest.", const: true },
        },
        minProperties: 1,
        maxProperties: 1,
        unevaluatedProperties: false,
      },
    },
    oneOf: [
      {
        description: "A wall, with no options.",
        properties: {
          wall: { description: "The wall." },
          goal: goalsOf(["value", "fill"], "A goal of a figure."),
        },
        required: ["wall"],
        dependentRequired: { goal: ["box"] },
        not: { description: "No options.", properties: optionsNamed, required: ["options"] },
      },
      {
        description: "A magic figure, with no options.",
        properties: {
          magic: { description: "The figure." },
          goal: goalsOf(
            ["value", "fill", equalGoal, ...numberGoalNames],
            "A goal of a figure, the last three of equal lines alone.",
          ),
        },
        required: ["magic"],
        dependentRequired: { goal: ["box"] },
        not: { description: "No options.", properties: optionsNamed, required: ["options"] },
      },
      {
        description: "A product, with no options and no pool, its box of digits from 0 to 9.",
        properties: {
          product: { description: "The product." },
          goal: goalsOf(["value", "fill", ...columnGoalNames, apartGoal], "A goal of a product."),
          box: {
            description: "The box of digits.",
            items: { description: "A digit.", maximum: 9 },
          },
        },
        required: ["product"],
        dependentRequired: { goal: ["box"] },
        not: {
          description: "No options and no pool, and no result to take apart without the box.",
          anyOf: [
            { description: "Options.", properties: optionsNamed, required: ["options"] },
            { description: "A pool.", properties: onceNamed, required: ["once"] },
            {
              description: "A result to take apart, and no box.",
              properties: {
                product: {
                  description: "The product.",
                  type: "object",
                  properties: {
                    factors: { description: "Its factors." },
                    [RESULT]: { description: "Its result." },
                    apart: { description: "It may be." },
                    [SMALLER]: { description: "Its smaller factor." },
                  },
                  required: ["apart"],
                  unevaluatedProperties: false,
                },
              },
              not: { description: "The box.", properties: boxNamed, required: ["box"] },
            },
          ],
        },
      },
      {
        description: "A column, with no options and no pool, its box of digits from 0 to 9.",
        properties: {
          column: { description: "The column." },
          goal: {
            ...goalsOf(["value", "fill", ...columnGoalNames], "A goal of a column."),
            properties: Object.fromEntries(
              ["value", "fill", ...columnGoalNames].map((name): [string, Json] => [
                name,
                name === "number"
                  ? { description: "One of its rows.", maximum: maxOperands }
                  : { description: "The goal." },
              ]),
            ),
            unevaluatedProperties: false,
          },
          box: {
            description: "The box of digits.",
            items: { description: "A digit.", maximum: 9 },
          },
        },
        required: ["column"],
        dependentRequired: { goal: ["box"] },
        not: {
          description: "No options and no pool.",
          anyOf: [
            { description: "Options.", properties: optionsNamed, required: ["options"] },
            { description: "A pool.", properties: onceNamed, required: ["once"] },
          ],
        },
      },
      {
        description:
          "A number, its box digit cards from 0 to 9, one at least for each place, always a pool, with no options.",
        properties: {
          number: { description: "The number." },
          goal: goalsOf([...numberGoalNames], "A goal of a number."),
          box: {
            description: "The digit cards.",
            items: { description: "A digit.", maximum: 9 },
          },
        },
        required: ["number", "box"],
        oneOf: Array.from({ length: maxDigits - minPlaces + 1 }, (_, i) => ({
          description: `${minPlaces + i} places.`,
          properties: {
            number: {
              description: "The number.",
              properties: {
                places: { description: "Its places.", const: minPlaces + i },
                ...testsNamed,
              },
              unevaluatedProperties: false,
            },
            box: { description: "A card for each place.", minItems: minPlaces + i },
          },
        })),
        not: {
          description: "No options and no pool named.",
          anyOf: [
            { description: "Options.", properties: optionsNamed, required: ["options"] },
            { description: "A pool.", properties: onceNamed, required: ["once"] },
          ],
        },
      },
      {
        description:
          "A number whose places are given one by one, its box the digits from 0 to 9, with no options and no pool.",
        properties: {
          number: {
            description: "The number.",
            properties: { places: { description: "Its places.", type: "array" }, ...testsNamed },
            unevaluatedProperties: false,
          },
          goal: goalsOf([digitGoal, ...numberGoalNames], "A goal of a number."),
          box: {
            description: "The box of digits.",
            items: { description: "A digit.", maximum: 9 },
          },
        },
        required: ["number"],
        dependentRequired: { goal: ["box"] },
        not: {
          description: "No options and no pool.",
          anyOf: [
            { description: "Options.", properties: optionsNamed, required: ["options"] },
            { description: "A pool.", properties: onceNamed, required: ["once"] },
          ],
        },
      },
      {
        description: "A target, with no box; the darts the goal impossible throws need options.",
        properties: {
          targets: { description: "The target." },
          goal: goalsOf([...targetGoalNames], "A goal of a target."),
        },
        required: ["targets"],
        not: { description: "No box.", properties: boxNamed, required: ["box"] },
        if: {
          description: "The goal impossible.",
          properties: {
            goal: {
              description: "The goal.",
              required: ["impossible"],
              properties: impossibleNamed,
              unevaluatedProperties: false,
            },
          },
          required: ["goal"],
        },
        // biome-ignore lint/suspicious/noThenProperty: the keyword of JSON Schema beside "if".
        then: {
          description: "Options beside it.",
          required: ["options"],
          properties: optionsNamed,
        },
      },
      aloneScene("weights", "Digits with their weights, beside their goal alone."),
      aloneScene("window", "A frame along a row, beside its goal alone."),
      aloneScene("tally", "A tally of sums, beside its goal alone."),
    ],
    dependentRequired: { once: ["box"], choose: ["box"] },
    unevaluatedProperties: false,
    $defs: {
      digit: {
        description:
          'A place of a number: a digit given; null, empty; or "?", the digit a task asks, at most one.',
        anyOf: [
          { description: "A digit given.", type: "integer", minimum: 0, maximum: 9 },
          { description: "An empty place.", type: "null" },
          { description: "The digit asked.", const: "?" },
        ],
      },
      cell: {
        description:
          'A cell of a column or a product: a digit given; null, an empty box; "?", the digit a task asks, at most one; "*", a star, a digit hidden on its own; or a capital letter, one digit wherever it stands, two letters two.',
        anyOf: [
          { description: "A digit given.", type: "integer", minimum: 0, maximum: 9 },
          { description: "An empty box.", type: "null" },
          { description: "The digit asked.", const: "?" },
          { description: "A star.", const: STAR },
          { description: "A letter.", type: "string", pattern: letterPattern.source },
        ],
      },
      brick: {
        description: `A brick, a circle or a box: a number from 0 to ${maxNumber}, given; null, empty, a place to fill; or "?", the place a task asks, to fill too.`,
        anyOf: [
          number("A number given."),
          { description: "An empty place.", type: "null" },
          { description: "The place asked.", const: "?" },
        ],
      },
      move: {
        description:
          "A number of the box put into a place to fill or taken out of it, a card of the box chosen by its number, a number supposed in a place, or a product's result taken apart.",
        oneOf: [
          {
            description:
              "A tap on a place to fill, then on a card: its number goes there, in place of one put there before, a digit into every cell of a column's or a product's letter at once; in a pool, a card whose every copy is in a place leaves the first place that holds it. A 0 goes into no first place of a number.",
            type: "object",
            properties: {
              fill: {
                description: "The place and the number.",
                type: "object",
                properties: {
                  at: placeId('The place, by its part: empty, or the "?".'),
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
              "A tap on a filled place, then on the card of the number it holds: the number comes out, and the place is empty, every cell of a column's or a product's letter at once.",
            type: "object",
            properties: {
              take: {
                description: "The place and the number it holds.",
                type: "object",
                properties: {
                  at: placeId('The place, by its part: filled, the "?" too.'),
                  number: number("The number the place holds."),
                },
                required: ["at", "number"],
                unevaluatedProperties: false,
              },
            },
            required: ["take"],
          },
          {
            description:
              "A tap on a card with no place chosen, or on an option of a target: it is chosen, another moves the choice, the one chosen again lets it go.",
            type: "object",
            properties: { choose: choice("The card or the option, by its number.") },
            required: ["choose"],
          },
          {
            description:
              "A tap on a ring of the board the goal impossible throws at: a dart lands there, up to the darts it names.",
            type: "object",
            properties: {
              throw: {
                description: "The board and the ring.",
                type: "object",
                properties: {
                  board: {
                    description: "The board, by its ID.",
                    type: "string",
                    pattern: boardPattern.source,
                  },
                  ring: {
                    description: "The ring, from 1, the centre.",
                    type: "integer",
                    minimum: 1,
                    maximum: maxRings,
                  },
                },
                required: ["board", "ring"],
                unevaluatedProperties: false,
              },
            },
            required: ["throw"],
          },
          {
            description:
              "A fork's option, which no tap makes: the number is laid faded in the place, with what the rules then force and the ring of the first line or brick that breaks, or of the first place no card can fill, until the next move. In a number, the rest of the largest or the smallest one the goal asks is laid round the digit supposed, and the ring is of a 0 in the first place or of ones of the other parity, and of each test it fails. In a grid of equal lines two of them are written out, what each comes to, and ringed both where they differ. In another figure of equal lines with a pool the cards left are laid too, or the number itself is ringed where no laying of them makes the lines equal. In a product the ring is of the ones of the result where the last digits miss, or of the line under it, where the result is shared by the factor laid, with what is left over; or of the line that says which factor is the smaller, where the two only stand the other way round.",
            type: "object",
            properties: {
              suppose: {
                description: "The place and the number.",
                type: "object",
                properties: {
                  at: placeId('The place, by its part: empty, or the "?".'),
                  number: number("A number of the box."),
                },
                required: ["at", "number"],
                unevaluatedProperties: false,
              },
            },
            required: ["suppose"],
          },
          ...pictureNames.map((name) => ({
            description: `A move of ${name}, on a scene of it alone.`,
            type: "object",
            properties: { [name]: schemaAlone(name).move },
            required: [name],
          })),
          {
            description:
              "A tap on the line under a product whose result, one digit three times, may be taken apart: it is written as 3 × 37 × the digit, once.",
            type: "object",
            properties: { "take-apart": { description: "Its one value.", const: true } },
            required: ["take-apart"],
          },
        ],
      },
      state: {
        description:
          "On a scene with the row of options, the places filled, the card chosen, of a product whose result may be taken apart whether it is, and, while a supposition stands, the number supposed; on a target, the darts thrown where the scene throws any, and the option chosen where it has options; {} on a scene that plays nothing; of a picture of its own, what it holds, under its name alone.",
        type: "object",
        properties: {
          filled: {
            description:
              "The number put into each place to fill, by the place's part, in the order of the parts, a place with none left out, so that two orders of the same fills give one JSON.",
            type: "object",
            propertyNames: placeId("A place, by its part."),
            additionalProperties: number("Its number."),
          },
          darts: {
            description:
              "The rings of the darts thrown, by the board's ID, ascending, so that two orders of the same throws give one JSON; a board none hit yet left out.",
            type: "object",
            propertyNames: {
              description: "A board, by its ID.",
              type: "string",
              pattern: boardPattern.source,
            },
            additionalProperties: {
              description: "Its darts' rings.",
              type: "array",
              items: {
                description: "A ring, from 1, the centre.",
                type: "integer",
                minimum: 1,
                maximum: maxRings,
              },
              minItems: 1,
              maxItems: maxDarts,
            },
          },
          chosen: {
            description: "The card or the option chosen, by its number, or null where none is.",
            anyOf: [choice("Its number."), { description: "None.", type: "null" }],
          },
          ...aloneStates,
          apart: {
            description:
              "Whether a product's result is taken apart; only on a scene that lets it be.",
            type: "boolean",
          },
          supposed: {
            description: "The number supposed and its place; absent where none is.",
            type: "object",
            properties: {
              at: placeId("The place, by its part."),
              number: number("The number."),
            },
            required: ["at", "number"],
            unevaluatedProperties: false,
          },
        },
      },
      key: {
        description:
          "The key of a scene, the form of the kind solver's proof, read off the figure by the core of constraints, or off a target's boards: the number on the \"?\" the goal value asks, a letter's digit, a row's number, what a column's hidden digits add up to or its count of fillings, the sum of equal lines, the largest or the smallest of theirs or number of the box, the one move that takes a product's result apart, a board's score, or the total its darts cannot make; the number of each place to fill the goal fill asks, in the order of their parts; or the board that scores the most or the fewest.",
        oneOf: [
          keyNumber(
            "The number on the \"?\", a letter's digit, a row's number, what hidden digits add up to, a count of fillings, the sum of equal lines, a number of the box, the one move of a result taken apart, a score or a total.",
          ),
          {
            description: "The board that scores the most or the fewest, by its part.",
            type: "array",
            items: {
              description: "A board's part.",
              type: "string",
              pattern: `^board-${boardPattern.source.slice(1)}`,
            },
            minItems: 1,
            maxItems: 1,
          },
          {
            description: "Whether the sums of a tally can be, by the button that says so.",
            type: "array",
            items: { description: "The button's part.", enum: ["can", "never"] },
            minItems: 1,
            maxItems: 1,
          },
          {
            description: "The number of each place to fill, in the order of their parts.",
            type: "array",
            items: number("A place's number."),
            minItems: 1,
            maxItems: Math.max((maxRows * (maxRows + 1)) / 2, maxSlots, maxPlaces),
          },
        ],
      },
    },
  };
}
