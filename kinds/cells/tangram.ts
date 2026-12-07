// The pieces of a tangram laid on the quarters of cells: a square, triangles small, middling and
// large, a parallelogram, each the quarters it covers, joined across their sides, so that it lies
// along the cells' lines and diagonals and turns by a quarter. A task's set names each piece by an
// ID and lays it at most once, no two of one shape as the scene turns them, so the quarters a piece
// covers tell which it is. A piece covers quarters of paper, never a hole or a quarter cut out, nor
// another piece, and lies over a colour, which it knows nothing of; the state keeps the pieces laid.
// The goal of the pieces that fill the quarters no colour holds is the set's goal of figures that
// fill, read over quarters.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import { idPattern, maxIdLength } from "../line/things.js";
import type { Operation, Schema } from "./operation.js";
import { maxSet, minSet } from "./polyomino.js";
import {
  isQuarterHole,
  type Quarter,
  quarterAt,
  quarterColor,
  quarterName,
  quarterNeighbours,
  quarterOf,
  quarterPattern,
} from "./quarter.js";
import { fillGoal } from "./set.js";
import type { Sheet, State } from "./sheet.js";

/** A piece of the set: its ID, and every way it may lie, each at its grid's corner. */
export interface Piece {
  readonly id: string;
  readonly forms: readonly (readonly Quarter[])[];
}

export interface TangramOptions {
  /** The pieces of the set, in the scene's order, each laid once. */
  readonly set: readonly Piece[];
  /** How many pieces may lie on the sheet at once. */
  readonly pieces: number;
  /** How many places on the sheet's quarters of paper the pieces lie on: the first state's moves. */
  readonly fits: number;
}

/** Every place of the scene's pieces, made the first time a state needs them. */
interface Places {
  /** Every place a piece may lie, its quarters by index in order, ordered by those quarters. */
  readonly placings: readonly (readonly number[])[];
  /** The index of each place among placings, by its quarters' indices joined by commas. */
  readonly placed: ReadonlyMap<string, number>;
  /** The piece of the set each place lays, by its index in the set. */
  readonly members: readonly number[];
}

/** The pieces a state has laid, by their places, and the quarters they cover. */
interface Laid {
  readonly pieces: readonly number[];
  readonly covered: ReadonlySet<number>;
}

/** The quarters moved to the grid's corner and in order, so that one way of lying has one form. */
function normal(quarters: readonly Quarter[]): Quarter[] {
  const top = Math.min(...quarters.map(([r]) => r));
  const left = Math.min(...quarters.map(([, c]) => c));
  return quarters
    .map(([r, c, side]): Quarter => [r - top, c - left, side])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
}

const formKey = (quarters: readonly Quarter[]): string =>
  quarters.map((q) => q.join(":")).join(",");

/** Whether the quarters are joined across their sides into one piece. */
function joined(quarters: readonly Quarter[]): boolean {
  const keys = new Set(quarters.map((q) => q.join(":")));
  const seen = new Set([(quarters[0] as Quarter).join(":")]);
  for (const queue = quarters.slice(0, 1); queue.length > 0; ) {
    for (const next of quarterNeighbours(queue.pop() as Quarter)) {
      const key = next.join(":");
      if (keys.has(key) && !seen.has(key)) {
        seen.add(key);
        queue.push(next);
      }
    }
  }
  return seen.size === keys.size;
}

/**
 * The forms of a piece as it may lie: as given; turned by each quarter clockwise where it may turn,
 * each quarter's side the next; turned over, its left and right changed, where it may be turned
 * over, and turned so too where both.
 */
function forms(piece: readonly Quarter[], turn: boolean, flip: boolean): Quarter[][] {
  const turns = (q: readonly Quarter[]): Quarter[][] => {
    const all = [normal(q)];
    for (let i = 1; turn && i < 4; i++) {
      const last = all[i - 1] as Quarter[];
      all.push(normal(last.map(([r, c, side]): Quarter => [c, -r, (side + 1) % 4])));
    }
    return all;
  };
  const mirrored = piece.map(([r, c, side]): Quarter => [r, -c, side % 2 === 1 ? 4 - side : side]);
  const all = [...turns(piece), ...(flip ? turns(mirrored) : [])];
  return [...new Map(all.map((form) => [formKey(form), form])).values()];
}

/** The quarters of the sheet where a form lies with its corner at a cell's row and column. */
function lay(
  sheet: Sheet,
  form: readonly Quarter[],
  top: number,
  left: number,
): number[] | undefined {
  const quarters: number[] = [];
  for (const [r, c, side] of form) {
    if (top + r < 0 || top + r >= sheet.rows || left + c < 0 || left + c >= sheet.cols) {
      return undefined;
    }
    const quarter = ((top + r) * sheet.cols + left + c) * 4 + side;
    if (isQuarterHole(sheet, quarter)) return undefined;
    quarters.push(quarter);
  }
  return quarters;
}

/** The rows and the columns a form spans. */
const spans = (form: readonly Quarter[]): [number, number] => [
  Math.max(...form.map(([r]) => r)) + 1,
  Math.max(...form.map(([, c]) => c)) + 1,
];

/**
 * How many places on the quarters of paper the pieces lie on, without making them: two pieces are
 * of two shapes and two forms of a piece apart, so no two places are one.
 */
function fitsOf(sheet: Sheet, set: readonly Piece[]): number {
  let fits = 0;
  const holes = sheet.holes.size > 0 || sheet.quarterHoles !== undefined;
  for (const form of set.flatMap((piece) => piece.forms)) {
    const [height, width] = spans(form);
    const across = Math.max(0, sheet.rows - height + 1) * Math.max(0, sheet.cols - width + 1);
    if (!holes) {
      fits += across;
      continue;
    }
    for (let top = 0; top + height <= sheet.rows; top++) {
      for (let left = 0; left + width <= sheet.cols; left++) {
        const on = (r: number, c: number, side: number) =>
          isQuarterHole(sheet, ((top + r) * sheet.cols + left + c) * 4 + side);
        if (!form.some(([r, c, side]) => on(r, c, side))) fits++;
      }
    }
  }
  return fits;
}

// The places of each scene's pieces, by its parameters, made the first time a state needs them:
// a large sheet's first state counts them and stops past the limit of work before they are made.
const placesByOptions = new WeakMap<TangramOptions, Places>();

/** The places of the scene's pieces. The sheet is the one the options were read by. */
function placesOf(sheet: Sheet, options: TangramOptions): Places {
  let places = placesByOptions.get(options);
  if (places === undefined) {
    const found = new Map<string, { readonly quarters: number[]; readonly member: number }>();
    options.set.forEach((piece, member) => {
      for (const form of piece.forms) {
        for (let top = 0; top < sheet.rows; top++) {
          for (let left = 0; left < sheet.cols; left++) {
            const quarters = lay(sheet, form, top, left);
            if (quarters !== undefined) found.set(quarters.join(","), { quarters, member });
          }
        }
      }
    });
    const sorted = [...found.values()].sort((a, b) => {
      for (let i = 0; i < Math.min(a.quarters.length, b.quarters.length); i++) {
        if (a.quarters[i] !== b.quarters[i]) {
          return (a.quarters[i] as number) - (b.quarters[i] as number);
        }
      }
      return a.quarters.length - b.quarters.length;
    });
    places = {
      placings: sorted.map((p) => p.quarters),
      placed: new Map(sorted.map((p, i) => [p.quarters.join(","), i])),
      members: sorted.map((p) => p.member),
    };
    placesByOptions.set(options, places);
  }
  return places;
}

// The pieces of each state read so far, by the array of its member "tangram", for each scene's
// parameters: null for a member the rules never make.
const laidByOptions = new WeakMap<TangramOptions, WeakMap<object, Laid | null>>();

/**
 * The pieces of the state, or undefined where its member "tangram" is no list of places of the
 * set's pieces, apart, each piece once, each its quarters in order, ordered by their first
 * quarters, no more than the pieces at once — a state reported from outside the kind may hold one.
 */
function laidOf(sheet: Sheet, options: TangramOptions, state: State): Laid | undefined {
  const value = state.tangram;
  if (!Array.isArray(value)) return undefined;
  let byOptions = laidByOptions.get(options);
  if (byOptions === undefined) {
    byOptions = new WeakMap();
    laidByOptions.set(options, byOptions);
  }
  let laid = byOptions.get(value);
  if (laid === undefined) {
    laid = readLaid(sheet, options, value);
    byOptions.set(value, laid);
  }
  return laid ?? undefined;
}

function readLaid(sheet: Sheet, options: TangramOptions, value: readonly Json[]): Laid | null {
  if (value.length > options.pieces) return null;
  const places = placesOf(sheet, options);
  const pieces: number[] = [];
  const covered = new Set<number>();
  const used = new Set<number>();
  let last = -1;
  for (const piece of value) {
    if (!Array.isArray(piece)) return null;
    const quarters = piece.map((name) =>
      typeof name === "string" ? quarterAt(sheet, name) : undefined,
    );
    const placing = places.placed.get(quarters.join(","));
    const first = quarters[0];
    if (placing === undefined || first === undefined || first <= last) return null;
    const member = places.members[placing] as number;
    if (used.has(member) || quarters.some((q) => covered.has(q as number))) return null;
    for (const q of quarters as number[]) covered.add(q);
    used.add(member);
    pieces.push(placing);
    last = first;
  }
  return { pieces, covered };
}

/** The member of the state with the pieces given, by their places. */
function laidJson(sheet: Sheet, options: TangramOptions, pieces: readonly number[]): Json {
  const { placings } = placesOf(sheet, options);
  return [...pieces]
    .sort((a, b) => a - b)
    .map((placing) => (placings[placing] as readonly number[]).map((q) => quarterName(sheet, q)));
}

/** The places of the set's pieces not laid that no piece laid covers a quarter of. */
function freeOf(sheet: Sheet, options: TangramOptions, laid: Laid): number[] {
  const places = placesOf(sheet, options);
  const used = new Set(laid.pieces.map((placing) => places.members[placing]));
  const free: number[] = [];
  places.placings.forEach((placing, i) => {
    if (used.has(places.members[i])) return;
    if (placing.every((q) => !laid.covered.has(q))) free.push(i);
  });
  return free;
}

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

const quarterList = (description: string, item: string, least: number): Schema => ({
  description,
  type: "array",
  items: { description: item, $ref: "#/$defs/quarter" },
  minItems: least,
  uniqueItems: true,
});

/** A piece by its quarters' names on a grid of its own, or undefined with its errors added. */
function readPiece(item: unknown, here: string, errors: SceneError[]): Quarter[] | undefined {
  const names: string[] = [];
  array(item, here, errors, 1)?.forEach((name, j) => {
    const read = string(
      name,
      pointer(here, j),
      errors,
      quarterPattern,
      "a quarter's name, as A1:top",
    );
    if (read !== undefined && names.includes(read)) {
      errors.push({ path: pointer(here, j), message: "a quarter named twice" });
    } else if (read !== undefined) names.push(read);
  });
  if (names.length === 0 || names.length !== (item as unknown[]).length) return undefined;
  const quarters = names.map((name) => quarterOf(name) as Quarter);
  if (!joined(quarters)) {
    errors.push({ path: here, message: "quarters not joined across their sides into one piece" });
    return undefined;
  }
  return quarters;
}

/**
 * The pieces of the set, each its forms as the scene lets it turn and turn over, or undefined with
 * their errors added: an ID that is none or named twice, a piece that is none, two of one shape.
 */
function readSet(
  value: unknown,
  at: string,
  errors: SceneError[],
  turn: boolean,
  flip: boolean,
): Piece[] | undefined {
  const before = errors.length;
  const set: Piece[] = [];
  const byForm = new Map<string, string>();
  array(value, at, errors, minSet, maxSet)?.forEach((item, i) => {
    const here = pointer(at, i);
    const o = object(item, here, errors, ["id", "quarters"]);
    if (o === undefined) return;
    const id =
      typeof o.id === "string" && o.id.search(idPattern) !== -1 && o.id.length <= maxIdLength
        ? o.id
        : undefined;
    if (id === undefined) {
      errors.push({
        path: pointer(here, "id"),
        message: `an ID in kebab-case, at most ${maxIdLength} characters`,
      });
    } else if (set.some((piece) => piece.id === id)) {
      errors.push({ path: pointer(here, "id"), message: "a piece named twice" });
    }
    const piece = readPiece(o.quarters, pointer(here, "quarters"), errors);
    if (piece === undefined || id === undefined) return;
    const all = forms(piece, turn, flip);
    const same = byForm.get(formKey(all[0] as Quarter[]));
    if (same !== undefined) {
      errors.push({
        path: pointer(here, "quarters"),
        message: `the pieces ${same} and ${id} are one shape, so a piece laid would not tell which`,
      });
      return;
    }
    for (const form of all) byForm.set(formKey(form), id);
    set.push({ id, forms: all });
  });
  return errors.length > before ? undefined : set;
}

/** The quarters a move names, by index, or undefined where a name is no quarter of the sheet. */
function namedQuarters(sheet: Sheet, value: unknown): number[] | undefined {
  if (!Array.isArray(value) || value.length === 0) return undefined;
  const quarters = value.map((name) =>
    typeof name === "string" ? quarterAt(sheet, name) : undefined,
  );
  return quarters.every((q) => q !== undefined) ? (quarters as number[]) : undefined;
}

/** The move's one member and what it holds, or none. */
function moveOf(move: Json): { readonly part: string; readonly inner: Record<string, unknown> } {
  const o = isObject(move) ? move : {};
  const parts = Object.keys(o);
  const part = parts.length === 1 ? (parts[0] as string) : "";
  const inner = isObject(o[part]) ? (o[part] as Record<string, unknown>) : {};
  return { part, inner };
}

export const tangram: Operation<TangramOptions> = {
  name: "tangram",
  schema: {
    options: {
      description:
        "A task's set of tangram pieces laid on the quarters of cells and lifted off them, each piece the quarters it covers, laid at most once. A piece covers quarters of paper, never a hole, a quarter cut out or another piece; it lies over a colour.",
      type: "object",
      properties: {
        set: {
          description: `The pieces, ${minSet} to ${maxSet}, each by an ID and laid at most once, so that a goal asks which of them fill the quarters: no two of one shape, turned and turned over as the scene allows.`,
          type: "array",
          items: {
            description: 'A piece of the set, its part "figure-<id>".',
            type: "object",
            properties: {
              id: {
                description: `The piece's ID, kebab-case, at most ${maxIdLength} characters, each once in the set.`,
                type: "string",
                pattern: idPattern.source,
                maxLength: maxIdLength,
              },
              quarters: quarterList(
                "The piece, by the quarters it covers on a grid of its own, as A1:top and A1:right for a small triangle; where on that grid does not matter. Its quarters are joined across their sides.",
                "A quarter of the piece.",
                1,
              ),
            },
            required: ["id", "quarters"],
            unevaluatedProperties: false,
          },
          minItems: minSet,
          maxItems: maxSet,
        },
        turn: {
          description:
            "Whether a piece may be turned by a quarter, a half or three quarters; true where left out.",
          type: "boolean",
        },
        flip: {
          description:
            "Whether a piece may be turned over, its left and right changed; true where left out.",
          type: "boolean",
        },
        pieces: {
          description: "How many pieces may lie on the sheet at once; every piece where left out.",
          type: "integer",
          minimum: 1,
          maximum: maxSet,
        },
      },
      required: ["set"],
      unevaluatedProperties: false,
    },
    move: {
      description: "A piece laid, or a piece lifted.",
      type: "object",
      properties: {
        lay: {
          description: "A piece laid on the quarters it covers.",
          type: "object",
          properties: {
            quarters: quarterList(
              "The quarters the piece covers, in any order.",
              "A quarter the piece covers.",
              1,
            ),
          },
          required: ["quarters"],
          unevaluatedProperties: false,
        },
        lift: {
          description: "The piece lifted off a quarter it covers.",
          type: "object",
          properties: {
            quarter: { description: "A quarter the piece covers.", $ref: "#/$defs/quarter" },
          },
          required: ["quarter"],
          unevaluatedProperties: false,
        },
      },
      minProperties: 1,
      maxProperties: 1,
      unevaluatedProperties: false,
    },
    state: {
      member: "tangram",
      schema: {
        description:
          "The pieces laid, each by the quarters it covers in reading order of their cells, top, right, bottom and left in a cell, ordered by their first quarters.",
        type: "array",
        items: quarterList("A piece laid.", "A quarter the piece covers.", 1),
      },
    },
  },
  apart: [
    {
      name: "polyomino",
      why: "both lay a task's figures by the same drag, and their parts share their names",
    },
    {
      name: "rectangle",
      why: "the drag, the taps and Shift and Enter that would draw a rectangle lay a piece, so a learner could not draw one",
    },
  ],

  read(value, sheet, path, errors) {
    const before = errors.length;
    const o = object(value, path, errors, ["set"], ["turn", "flip", "pieces"]);
    if (o === undefined) return undefined;
    const flags: Record<"turn" | "flip", boolean> = { turn: true, flip: true };
    for (const flag of ["turn", "flip"] as const) {
      if (o[flag] === undefined) continue;
      if (typeof o[flag] === "boolean") flags[flag] = o[flag];
      else errors.push({ path: pointer(path, flag), message: "true or false" });
    }
    const set = readSet(o.set, pointer(path, "set"), errors, flags.turn, flags.flip);
    const pieces =
      o.pieces === undefined
        ? set?.length
        : integer(o.pieces, pointer(path, "pieces"), errors, 1, maxSet);
    if (errors.length > before || set === undefined || pieces === undefined) return undefined;
    const fits = fitsOf(sheet, set);
    if (fits === 0) {
      errors.push({ path, message: "no piece fits on the sheet's quarters of paper" });
      return undefined;
    }
    return { set, pieces, fits };
  },

  start: (): Json => [],

  play(sheet, options, state, move) {
    const { part, inner } = moveOf(move);
    const fields = Object.keys(inner);
    if (part === "lift" && fields.length === 1 && fields[0] === "quarter") {
      const quarter =
        typeof inner.quarter === "string" ? quarterAt(sheet, inner.quarter) : undefined;
      if (quarter === undefined) return refuse("no-cell");
      const laid = laidOf(sheet, options, state);
      if (laid === undefined) return refuse("no-figures");
      const { placings } = placesOf(sheet, options);
      const pieces = laid.pieces.filter(
        (p) => !(placings[p] as readonly number[]).includes(quarter),
      );
      if (pieces.length === laid.pieces.length) return refuse("not-laid");
      return { ok: true, state: { ...state, tangram: laidJson(sheet, options, pieces) } };
    }
    const quarters =
      part === "lay" && fields.length === 1 && fields[0] === "quarters"
        ? namedQuarters(sheet, inner.quarters)
        : undefined;
    if (quarters === undefined) return refuse("no-cell");
    const laid = laidOf(sheet, options, state);
    if (laid === undefined) return refuse("no-figures");
    if (laid.pieces.length >= options.pieces) return refuse("all-laid");
    if (quarters.some((q) => isQuarterHole(sheet, q))) return refuse("hole");
    const places = placesOf(sheet, options);
    const placing = places.placed.get([...quarters].sort((a, b) => a - b).join(","));
    if (placing === undefined || new Set(quarters).size !== quarters.length) {
      return refuse("not-a-shape");
    }
    const member = places.members[placing];
    if (laid.pieces.some((p) => places.members[p] === member)) return refuse("laid");
    if (quarters.some((q) => laid.covered.has(q))) return refuse("overlap");
    return {
      ok: true,
      state: { ...state, tangram: laidJson(sheet, options, [...laid.pieces, placing]) },
    };
  },

  // Only pieces laid: a piece lifted leaves a state the pieces left reach as well.
  moves(sheet, options, state) {
    const laid = laidOf(sheet, options, state);
    if (laid === undefined || laid.pieces.length >= options.pieces) return [];
    const { placings } = placesOf(sheet, options);
    return freeOf(sheet, options, laid).map((i) => ({
      lay: { quarters: (placings[i] as readonly number[]).map((q) => quarterName(sheet, q)) },
    }));
  },

  // The first state's places are counted from the forms, so that a scene whose first state passes
  // the limit of work stops before they are made.
  leastMoves(sheet, options, state) {
    const laid = laidOf(sheet, options, state);
    if (laid === undefined || laid.pieces.length >= options.pieces) return 0;
    return laid.pieces.length === 0 ? options.fits : freeOf(sheet, options, laid).length;
  },
};

/** A form of a piece laid with its first quarter on a quarter, on quarters free; or undefined. */
function placeQuarters(
  sheet: Sheet,
  form: readonly Quarter[],
  at: number,
  free: (quarter: number) => boolean,
): number[] | undefined {
  const [r0, c0, side0] = form[0] as Quarter;
  const cell = Math.floor(at / 4);
  if (at % 4 !== side0) return undefined;
  const quarters = lay(sheet, form, Math.floor(cell / sheet.cols) - r0, (cell % sheet.cols) - c0);
  return quarters?.every(free) === true ? quarters : undefined;
}

/** The pieces of the set laid cover the quarters to fill; the key is the parts of the pieces. */
export const tangramFill = fillGoal<TangramOptions, readonly Quarter[]>({
  goal: "tangram_fill",
  operation: "tangram",
  unit: ["quarter", "quarters"],
  fillable: "is no hole, cut out or of a cell that is one, and carries no colour",
  nothing: "every quarter is cut out or carries a colour, so there is no quarter to fill",
  set: (options) => options.set,
  pieces: (options) => options.pieces,
  units(sheet) {
    const quarters = new Set<number>();
    for (let q = 0; q < sheet.rows * sheet.cols * 4; q++) {
      if (!isQuarterHole(sheet, q) && quarterColor(sheet, q) === undefined) quarters.add(q);
    }
    return quarters;
  },
  size: (form) => form.length,
  place: placeQuarters,
  covered: (sheet, options, state) => laidOf(sheet, options, state)?.covered,
  name: quarterName,
});
