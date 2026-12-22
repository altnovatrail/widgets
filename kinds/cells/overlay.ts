// Clear cards laid one on another, edges matching: the scene's sheet is the card at the bottom, and
// the operation lays the others on it in the statement's order, each as the statement lays it — as
// drawn, or turned over, its left and right changed, or turned by quarters first. A card is clear
// but its colours and its shapes are not, so where two colour one place the upper is seen; a half
// of a square is two quarters of its cell; a shape in a square shares it with nothing but the same
// shape, as the course draws it. The goal asks what is seen through every card, and beside a task's
// options, each a picture of a card, the option that shows it is the key.
import { array, integer, object, pointer } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import { type Lie, laidMark, laidSide, upright } from "./card.js";
import type { Goal, Operation, Schema } from "./operation.js";
import { quarterColor, quarterName, quartersSchema } from "./quarter.js";
import {
  type CellSign,
  type Color,
  cellName,
  colors,
  readSheet,
  type Sheet,
  type State,
  signShown,
  signs,
} from "./sheet.js";

/** The member of the state the operation keeps, and its name. */
export const OVERLAY = "overlay";

/** The most cards laid on the scene's sheet, as a task lays at most five together. */
export const maxCards = 4;

export interface OverlayOptions {
  /** The cards laid on the scene's sheet, the lowest first: card 2 of the statement, then 3. */
  readonly cards: readonly Sheet[];
  /** How each card is laid, in the cards' order: as drawn, turned over, turned, or both. */
  readonly lies: readonly Lie[];
}

/** What is seen, or what a card shows laid: each quarter's colour, each square's shape. */
export interface Seen {
  readonly quarters: ReadonlyMap<number, Color>;
  readonly signs: ReadonlyMap<number, CellSign>;
}

/** Why a sheet is no clear card, which shows colours and shapes alone; undefined where it is one. */
export function colorsOnly(sheet: Sheet): string | undefined {
  const other =
    sheet.holes.size > 0
      ? "holes"
      : sheet.walls.size > 0
        ? "walls"
        : sheet.things !== undefined
          ? "things"
          : sheet.first !== undefined
            ? "a table of numbers"
            : sheet.nodeMarks !== undefined || sheet.sideMarks !== undefined
              ? "marks of nodes or sides"
              : sheet.quarterHoles !== undefined
                ? "quarters cut out"
                : sheet.punches !== undefined
                  ? "holes punched"
                  : [...sheet.marks.values()].some((mark) => mark.number !== undefined)
                    ? "numbers"
                    : undefined;
  return other === undefined ? undefined : `${other}: a clear card shows colours and shapes alone`;
}

/** The number of the top card, from 1, the scene's sheet, or undefined where the member is none. */
export function topOf(options: OverlayOptions, state: State): number | undefined {
  const top = state[OVERLAY];
  return typeof top === "number" &&
    Number.isInteger(top) &&
    top >= 1 &&
    top <= options.cards.length + 1
    ? top
    : undefined;
}

/**
 * Where a cell of a card of rows × cols lies once the card is laid, by its index: its column
 * mirrored where the card is turned over, then the card turned clockwise by quarters, which keeps
 * its edges on the sheet's only where it is square or turned by a half.
 */
export function laidAt(rows: number, cols: number, lie: Lie, cell: number): number {
  let [r, c] = [Math.floor(cell / cols), cell % cols];
  if (lie.mirrored) c = cols - 1 - c;
  let height = rows;
  for (let i = 0; i < lie.turn; i++) {
    [r, c] = [c, height - 1 - r];
    height = height === rows ? cols : rows;
  }
  return r * cols + c;
}

/** What a card shows once laid as it lies: its quarters' colours and its shapes, where they fall. */
export function shownBy(sheet: Sheet, lie: Lie): Seen {
  const quarters = new Map<number, Color>();
  for (let q = 0; q < sheet.rows * sheet.cols * 4; q++) {
    const color = quarterColor(sheet, q);
    const at = laidAt(sheet.rows, sheet.cols, lie, Math.floor(q / 4));
    if (color !== undefined) quarters.set(at * 4 + laidSide(lie, q % 4), color);
  }
  const laid = new Map<number, CellSign>();
  for (const [cell, sign] of sheet.signs ?? []) {
    laid.set(laidAt(sheet.rows, sheet.cols, lie, cell), laidMark(lie, sign));
  }
  return { quarters, signs: laid };
}

/** What is seen through the cards up to the top one, by the number of the top card from 1. */
export function seenThrough(sheet: Sheet, options: OverlayOptions, top: number): Seen {
  const quarters = new Map<number, Color>();
  const shapes = new Map<number, CellSign>();
  const laid = [
    shownBy(sheet, upright),
    ...options.cards.slice(0, top - 1).map((card, i) => shownBy(card, options.lies[i] ?? upright)),
  ];
  for (const card of laid) {
    for (const [q, color] of card.quarters) quarters.set(q, color);
    for (const [cell, sign] of card.signs) shapes.set(cell, sign);
  }
  return { quarters, signs: shapes };
}

/** A shape as a child sees it: its colour and how it lies, two ways that look alike as one. */
const signKey = (sign: CellSign | undefined): string =>
  sign === undefined ? "" : `${sign.color}|${signShown(sign)}`;

/** Whether a card laid colours a quarter of the cell. */
const colours = (seen: Seen, cell: number): boolean =>
  [0, 1, 2, 3].some((side) => seen.quarters.has(cell * 4 + side));

/**
 * Why a card, laid over the cards under it, hides a shape or lays one on what is no same shape;
 * undefined where it does neither.
 */
function hides(upper: Seen, lower: Seen): string | undefined {
  for (const [cell, sign] of upper.signs) {
    const under = lower.signs.get(cell);
    if (colours(lower, cell) || (under !== undefined && signKey(under) !== signKey(sign))) {
      return "a shape laid on a colour or on another shape";
    }
  }
  for (const cell of lower.signs.keys()) {
    if (colours(upper, cell)) return "a colour laid on a shape, which it would hide";
  }
  return undefined;
}

/**
 * The places where two pictures of a sheet differ: each cell whose four quarters all differ, else
 * each quarter that does, and each cell whose shape differs that no place names yet, in reading
 * order.
 */
function differences(sheet: Sheet, a: Seen, b: Seen) {
  const found: string[] = [];
  for (let cell = 0; cell < sheet.rows * sheet.cols; cell++) {
    const apart = [0, 1, 2, 3].filter(
      (side) => a.quarters.get(cell * 4 + side) !== b.quarters.get(cell * 4 + side),
    );
    if (apart.length === 4) found.push(cellName(sheet, cell));
    else found.push(...apart.map((side) => quarterName(sheet, cell * 4 + side)));
    if (apart.length < 4 && signKey(a.signs.get(cell)) !== signKey(b.signs.get(cell))) {
      found.push(cellName(sheet, cell));
    }
  }
  return found;
}

/** The shapes in squares a sheet or a card shows, each by its cell's name, as the sheet has them. */
export const cellSignsSchema = (): Schema => ({
  description:
    "The shapes in the middle of squares, each by the cell's name, none on a hole nor in a square with a colour of its own: what a clear card and its picture show.",
  type: "object",
  propertyNames: { $ref: "#/$defs/cell" },
  additionalProperties: {
    description: "A shape of a colour, upright where it is neither turned nor mirrored.",
    type: "object",
    properties: {
      sign: { description: "The shape, a sign.", enum: [...signs] },
      color: { description: "Its colour, by its name.", enum: [...colors] },
      turned: {
        description: "Quarter turns clockwise of the shape, after its mirror.",
        type: "integer",
        minimum: 0,
        maximum: 3,
      },
      mirrored: {
        description: "Whether the shape is mirrored, its left and right changed, before its turn.",
        type: "boolean",
      },
    },
    required: ["sign", "color"],
    unevaluatedProperties: false,
  },
});

const cardSchema: Schema = {
  description:
    "A clear card of the scene's sheet's size, by the colours and the shapes it shows as drawn: of whole cells, of quarters, a half of a square two of them, and shapes in squares; laid as drawn, or turned over, or turned, or both.",
  type: "object",
  properties: {
    marks: {
      description: "The colours of cells, each by the cell's name; a cell with none is left out.",
      type: "object",
      propertyNames: { $ref: "#/$defs/cell" },
      additionalProperties: {
        description: "The colour of the cell.",
        type: "object",
        properties: { color: { description: "A colour, by its name.", enum: [...colors] } },
        required: ["color"],
        unevaluatedProperties: false,
      },
    },
    quarter_colors: quartersSchema(colors).members.quarter_colors as Schema,
    signs: cellSignsSchema(),
    mirrored: {
      description:
        "Whether the card is turned over before it is laid, its left and right changed, before its turn.",
      type: "boolean",
    },
    turned: {
      description:
        "Quarter turns clockwise of the card before it is laid, after it is turned over: one or three on a square card alone, whose edges then match the sheet's.",
      type: "integer",
      minimum: 0,
      maximum: 3,
    },
  },
  minProperties: 1,
  unevaluatedProperties: false,
};

/** A card's lie as the scene gives it, or undefined with its errors added. */
function readLie(
  sheet: Sheet,
  own: Readonly<Record<string, unknown>>,
  at: string,
  errors: SceneError[],
): Lie | undefined {
  const before = errors.length;
  const turn =
    own.turned === undefined ? 0 : integer(own.turned, pointer(at, "turned"), errors, 0, 3);
  if (own.mirrored !== undefined && typeof own.mirrored !== "boolean") {
    errors.push({ path: pointer(at, "mirrored"), message: "true or false" });
  }
  if (turn !== undefined && turn % 2 === 1 && sheet.rows !== sheet.cols) {
    errors.push({
      path: pointer(at, "turned"),
      message: `a quarter turn of a card of ${sheet.rows} × ${sheet.cols}: its edges would not match the sheet's`,
    });
  }
  return errors.length > before || turn === undefined
    ? undefined
    : { turn, mirrored: own.mirrored === true };
}

export const overlay: Operation<OverlayOptions> = {
  name: OVERLAY,
  schema: {
    options: {
      description:
        "Clear cards laid one on another, edges matching: the scene's sheet is card 1, at the bottom, and the cards here are laid on it in their order, card 2 first, each as the statement lays it; where two colour one place, the upper is seen, and a shape in a square shares it with nothing but the same shape. The sheet and each card show colours and shapes alone.",
      type: "object",
      properties: {
        cards: {
          description: `The cards laid on the sheet, 1 to ${maxCards}, the lowest first.`,
          type: "array",
          items: cardSchema,
          minItems: 1,
          maxItems: maxCards,
        },
      },
      required: ["cards"],
      unevaluatedProperties: false,
    },
    move: {
      description: "The next card laid on the top one.",
      type: "object",
      properties: {
        card: {
          description: "The card's number, 2 the first laid on the sheet, card 1.",
          type: "integer",
          minimum: 2,
          maximum: maxCards + 1,
        },
      },
      required: ["card"],
      unevaluatedProperties: false,
    },
    state: {
      member: OVERLAY,
      schema: {
        description: "The number of the top card: 1 where only the sheet, card 1, lies.",
        type: "integer",
        minimum: 1,
        maximum: maxCards + 1,
      },
    },
  },

  apart: ["fold", "paint"].map((name) => ({
    name,
    why: "it colours the sheet, card 1, while the cards are seen as the scene gives them",
  })),

  flat: true,
  // What is seen lies on the sheet's cells and the cards under it: the flat panel lays them alone.
  flatApart: [
    ...["choose", "step", "path", "cut", "paper", "polyomino", "strip", "card"],
    ...["fill", "candidates", "count_from", "lay_on"],
  ].map((name) => ({
    name,
    why: "what is seen through the cards lies on the cells and the cards under the sheet, and the flat panel lays them alone",
  })),

  read(value, sheet, path, errors) {
    const before = errors.length;
    const not = colorsOnly(sheet);
    if (not !== undefined) errors.push({ path, message: `card 1, the sheet, with ${not}` });
    const o = object(value, path, errors, ["cards"]);
    const cardsPath = pointer(path, "cards");
    const list = o === undefined ? undefined : array(o.cards, cardsPath, errors, 1, maxCards);
    const cards: Sheet[] = [];
    const lies: Lie[] = [];
    list?.forEach((item, i) => {
      const at = pointer(cardsPath, i);
      const own = object(
        item,
        at,
        errors,
        [],
        [...["marks", "quarter_colors", "signs", "turned", "mirrored"]],
      );
      if (own === undefined) return;
      const { turned: _t, mirrored: _m, ...shown } = own;
      const card = readSheet({ ...shown, rows: sheet.rows, cols: sheet.cols }, at, errors);
      const lie = readLie(sheet, own, at, errors);
      if (card === undefined || lie === undefined) return;
      const cardNot = colorsOnly(card);
      const drawn = shownBy(card, lie);
      if (cardNot !== undefined) errors.push({ path: at, message: `a card with ${cardNot}` });
      else if (drawn.quarters.size === 0 && drawn.signs.size === 0) {
        errors.push({ path: at, message: "a card with no colour, which changes nothing seen" });
      } else {
        cards.push(card);
        lies.push(lie);
      }
    });
    if (errors.length > before) return undefined;
    // A shape shares its square with nothing but the same shape, on whichever card it lies.
    const laid = [
      shownBy(sheet, upright),
      ...cards.map((card, i) => shownBy(card, lies[i] ?? upright)),
    ];
    laid.forEach((upper, i) => {
      const why = laid
        .slice(0, i)
        .map((lower) => hides(upper, lower))
        .find((w) => w !== undefined);
      if (i > 0 && why !== undefined)
        errors.push({ path: pointer(cardsPath, i - 1), message: why });
    });
    return errors.length > before ? undefined : { cards, lies };
  },

  start: (): Json => 1,

  play(_sheet, options, state, move): Played<State> {
    const errors: SceneError[] = [];
    const o = object(move, "", errors, ["card"]);
    const card = o === undefined ? undefined : integer(o.card, "/card", errors, 2, maxCards + 1);
    if (card === undefined) return { ok: false, reason: "not-a-move" };
    const top = topOf(options, state);
    if (top === undefined) return { ok: false, reason: "no-overlay" };
    if (card > options.cards.length + 1) return { ok: false, reason: "no-card" };
    if (card <= top) return { ok: false, reason: "laid" };
    if (card > top + 1) return { ok: false, reason: "not-next" };
    return { ok: true, state: { ...state, [OVERLAY]: card } };
  },

  moves(_sheet, options, state) {
    const top = topOf(options, state);
    return top === undefined || top > options.cards.length ? [] : [{ card: top + 1 }];
  },
};

export const overlaySeen: Goal<OverlayOptions> = {
  name: "overlay_seen",
  schema: {
    description:
      "Every clear card is laid. Beside a task's options, each a picture of a card by the sheet it shows, the option that shows what is seen through every card laid together is the key. The scene allows the operation overlay.",
    type: "object",
    unevaluatedProperties: false,
  },

  read(value, _sheet, path, errors, operations) {
    const before = errors.length;
    object(value, path, errors, []);
    const options = operations.get(OVERLAY) as OverlayOptions | undefined;
    if (!operations.has(OVERLAY)) {
      errors.push({ path, message: "the scene allows no operation overlay, so no card is laid" });
    }
    return errors.length > before || options === undefined ? undefined : options;
  },

  meets: (_sheet, goal, state) => topOf(goal, state) === goal.cards.length + 1,

  fitsSheet(sheet, goal, shown) {
    const not = colorsOnly(shown);
    if (not !== undefined) return { refused: `a picture with ${not}` };
    const differs = differences(
      sheet,
      seenThrough(sheet, goal, goal.cards.length + 1),
      shownBy(shown, upright),
    );
    return { fits: differs.length === 0, witness: { differs } };
  },
};
