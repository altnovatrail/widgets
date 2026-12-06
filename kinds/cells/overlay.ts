// Clear cards laid one on another, edges matching: the scene's sheet is the card at the bottom, and
// the operation lays the others on it in the statement's order. A card is clear but its colours
// are not, so where two colour one place the upper is seen; a half of a square is two quarters of
// its cell. The goal asks what is seen through every card, and beside a task's options, each a
// picture of a card, the option that shows it is the key.
import { array, integer, object, pointer } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import type { Goal, Operation, Schema } from "./operation.js";
import { quarterColor, quarterName, quartersSchema } from "./quarter.js";
import { type Color, cellName, colors, readSheet, type Sheet, type State } from "./sheet.js";

/** The member of the state the operation keeps, and its name. */
export const OVERLAY = "overlay";

/** The most cards laid on the scene's sheet, as a task lays at most five together. */
export const maxCards = 4;

export interface OverlayOptions {
  /** The cards laid on the scene's sheet, the lowest first: card 2 of the statement, then 3. */
  readonly cards: readonly Sheet[];
}

/** Why a sheet is no clear card, which shows colours alone; undefined where it is one. */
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
  return other === undefined ? undefined : `${other}: a clear card shows colours alone`;
}

/** The number of the top card, from 1, the scene's sheet, or undefined where the member is none. */
function topOf(options: OverlayOptions, state: State): number | undefined {
  const top = state[OVERLAY];
  return typeof top === "number" &&
    Number.isInteger(top) &&
    top >= 1 &&
    top <= options.cards.length + 1
    ? top
    : undefined;
}

/** The colour seen at each quarter through the cards up to the top one, by the quarter's index. */
function seen(sheet: Sheet, cards: readonly Sheet[], top: number): Map<number, Color> {
  const shown = new Map<number, Color>();
  for (const card of [sheet, ...cards.slice(0, top - 1)]) {
    for (let q = 0; q < sheet.rows * sheet.cols * 4; q++) {
      const color = quarterColor(card, q);
      if (color !== undefined) shown.set(q, color);
    }
  }
  return shown;
}

/** The colour of each quarter a picture shows, by the quarter's index. */
function pictured(sheet: Sheet): Map<number, Color> {
  return seen(sheet, [], 1);
}

/**
 * The places where two pictures of a sheet differ: each cell whose four quarters all differ, else
 * each quarter that does, in reading order.
 */
function differences(sheet: Sheet, a: ReadonlyMap<number, Color>, b: ReadonlyMap<number, Color>) {
  const found: string[] = [];
  for (let cell = 0; cell < sheet.rows * sheet.cols; cell++) {
    const apart = [0, 1, 2, 3].filter((side) => a.get(cell * 4 + side) !== b.get(cell * 4 + side));
    if (apart.length === 4) found.push(cellName(sheet, cell));
    else found.push(...apart.map((side) => quarterName(sheet, cell * 4 + side)));
  }
  return found;
}

const cardSchema: Schema = {
  description:
    "A clear card of the scene's sheet's size, by the colours it shows: of whole cells, and of quarters, a half of a square two of them.",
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
  },
  minProperties: 1,
  unevaluatedProperties: false,
};

export const overlay: Operation<OverlayOptions> = {
  name: OVERLAY,
  schema: {
    options: {
      description:
        "Clear cards laid one on another, edges matching: the scene's sheet is card 1, at the bottom, and the cards here are laid on it in their order, card 2 first; where two colour one place, the upper is seen. The sheet and each card show colours alone.",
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

  read(value, sheet, path, errors) {
    const before = errors.length;
    const not = colorsOnly(sheet);
    if (not !== undefined) errors.push({ path, message: `card 1, the sheet, with ${not}` });
    const o = object(value, path, errors, ["cards"]);
    const cardsPath = pointer(path, "cards");
    const list = o === undefined ? undefined : array(o.cards, cardsPath, errors, 1, maxCards);
    const cards: Sheet[] = [];
    list?.forEach((item, i) => {
      const at = pointer(cardsPath, i);
      const own = object(item, at, errors, [], ["marks", "quarter_colors"]);
      if (own === undefined) return;
      const card = readSheet({ ...own, rows: sheet.rows, cols: sheet.cols }, at, errors);
      if (card === undefined) return;
      const cardNot = colorsOnly(card);
      if (cardNot !== undefined) errors.push({ path: at, message: `a card with ${cardNot}` });
      else if (pictured(card).size === 0) {
        errors.push({ path: at, message: "a card with no colour, which changes nothing seen" });
      } else cards.push(card);
    });
    return errors.length > before ? undefined : { cards };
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
      seen(sheet, goal.cards, goal.cards.length + 1),
      pictured(shown),
    );
    return { fits: differs.length === 0, witness: { differs } };
  },
};
