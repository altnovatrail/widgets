// Figures of cells joined by their sides, polyominoes, laid on the sheet and lifted off it: a
// domino, a tromino, a tile of four cells. The scene gives the shapes, or a count of cells for every
// shape of so many, and whether a figure may be turned and turned over; a figure covers whole cells,
// never a hole or another figure, and lies over a wall and over paint, which it knows nothing of —
// but where the scene says its paint is tiles, a floor round a hole, and no figure lies on one.
// The state keeps the figures laid, so a goal reads which cells they cover. A task's set of figures,
// each named by an ID, lays each figure once, and a figure's cells tell which it is.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import { idPattern, maxIdLength } from "../line/things.js";
import type { Goal, Operation, Schema } from "./operation.js";
import { isQuarterHole, quarterColor } from "./quarter.js";
import { cellAt, cellName, cellPattern, readCell, type Sheet, type State } from "./sheet.js";

/** A cell of a shape on its own grid: its row and column, counted from 0. */
export type Square = readonly [number, number];

/** The most cells of the shapes a count of cells gives: every shape of so many is listed. */
export const mostCells = 6;

/** The fewest and the most figures of a task's set; a task draws five, A to E. */
export const minSet = 2;
export const maxSet = 10;

/** A figure of a task's set: its ID, and every way it may lie, each at its grid's corner. */
export interface SetFigure {
  readonly id: string;
  readonly forms: readonly (readonly Square[])[];
}

export interface PolyominoOptions {
  /** How many figures may lie on the sheet at once. */
  readonly pieces: number;
  /** Every way a figure may lie, each once, its squares at its grid's corner in reading order. */
  readonly forms: readonly (readonly Square[])[];
  /**
   * How many places on the sheet the forms lie on, off its holes and, where the scene's paint is
   * tiles, off them: the first state's moves.
   */
  readonly fits: number;
  /**
   * The figures of a task's set, in the scene's order, each laid once; none where the scene gives
   * shapes or a count of cells. No two share a form, so a figure's cells tell which it is.
   */
  readonly set?: readonly SetFigure[];
  /**
   * How many shapes the scene gives, those that turn and turn over into one another one; none
   * where it gives a count of cells or a set.
   */
  readonly shapes?: number;
  /** The tiles, by index, where the scene says its paint is tiles: no figure lies on one. */
  readonly tiles?: ReadonlySet<number>;
}

/**
 * The cells a set's figures are to fill, by index: each that is no hole and carries no colour, nor
 * has a quarter coloured or cut out. A statement's tiles round a hole are paint, and a board's
 * outside is holes.
 */
export function bareCells(sheet: Sheet): Set<number> {
  const cells = new Set<number>();
  for (let cell = 0; cell < sheet.rows * sheet.cols; cell++) {
    const whole = [0, 1, 2, 3].every((side) => {
      const quarter = cell * 4 + side;
      return quarterColor(sheet, quarter) === undefined && !isQuarterHole(sheet, quarter);
    });
    if (!sheet.holes.has(cell) && whole) cells.add(cell);
  }
  return cells;
}

/** The tiles of a sheet whose paint is tiles, by index: each cell that is no hole and not to fill. */
function tilesOf(sheet: Sheet): Set<number> {
  const bare = bareCells(sheet);
  const tiles = new Set<number>();
  for (let cell = 0; cell < sheet.rows * sheet.cols; cell++) {
    if (!sheet.holes.has(cell) && !bare.has(cell)) tiles.add(cell);
  }
  return tiles;
}

/** Every place of the scene's figures, made the first time a state needs them. */
interface Places {
  /**
   * Every place a figure may lie, each its cells by index in reading order, ordered by those cells;
   * a move lays one of them.
   */
  readonly placings: readonly (readonly number[])[];
  /** The index of each place among placings, by its cells' indices joined by commas. */
  readonly placed: ReadonlyMap<string, number>;
  /** The figure of the set each place lays, by its index in the set; none where there is no set. */
  readonly members?: readonly number[];
}

const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** A cell's name read as a square of a shape's own grid. */
function square(name: string): Square {
  return [letters.indexOf(name[0] as string), Number(name.slice(1)) - 1];
}

/** The squares moved to the grid's corner and in reading order, so that one shape has one form. */
export function normal(squares: readonly Square[]): Square[] {
  const top = Math.min(...squares.map(([r]) => r));
  const left = Math.min(...squares.map(([, c]) => c));
  return squares
    .map(([r, c]): Square => [r - top, c - left])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

export const formKey = (squares: readonly Square[]): string =>
  squares.map((s) => s.join(":")).join(",");

/** Whether the squares are joined by their sides into one figure. */
function joined(squares: readonly Square[]): boolean {
  const keys = new Set(squares.map((s) => s.join(":")));
  const seen = new Set([formKey(squares.slice(0, 1))]);
  for (const queue = squares.slice(0, 1); queue.length > 0; ) {
    const [r, c] = queue.pop() as Square;
    for (const next of [
      [r - 1, c],
      [r + 1, c],
      [r, c - 1],
      [r, c + 1],
    ] as Square[]) {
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
 * The forms of a shape as it may lie: as given; turned by each quarter where it may turn; turned
 * over, its left and right changed, where it may be turned over, and turned so too where both.
 */
export function forms(shape: readonly Square[], turn: boolean, flip: boolean): Square[][] {
  const turns = (s: readonly Square[]): Square[][] => {
    const all = [normal(s)];
    for (let i = 1; turn && i < 4; i++) {
      all.push(normal((all[i - 1] as Square[]).map(([r, c]): Square => [c, -r])));
    }
    return all;
  };
  const all = [...turns(shape), ...(flip ? turns(shape.map(([r, c]): Square => [r, -c])) : [])];
  return [...new Map(all.map((form) => [formKey(form), form])).values()];
}

/** How many shapes the squares given are, one where they turn and turn over into one another. */
function shapesApart(shapes: readonly (readonly Square[])[], turn: boolean, flip: boolean): number {
  return new Set(
    shapes.map((shape) =>
      forms(shape, turn, flip)
        .map(formKey)
        .sort((a, b) => Number(a > b) - Number(a < b))
        .join("|"),
    ),
  ).size;
}

/** Every shape of n squares joined by their sides, in each of the ways it may lie, each once. */
function everyShape(n: number): Square[][] {
  let shapes: Square[][] = [[[0, 0]]];
  for (let size = 1; size < n; size++) {
    const grown = new Map<string, Square[]>();
    for (const shape of shapes) {
      for (const [r, c] of shape) {
        for (const next of [
          [r - 1, c],
          [r + 1, c],
          [r, c - 1],
          [r, c + 1],
        ] as Square[]) {
          if (shape.some(([a, b]) => a === next[0] && b === next[1])) continue;
          const form = normal([...shape, next]);
          grown.set(formKey(form), form);
        }
      }
    }
    shapes = [...grown.values()];
  }
  return shapes;
}

/** The rows and the columns a form spans. */
function spans(form: readonly Square[]): [number, number] {
  return [Math.max(...form.map(([r]) => r)) + 1, Math.max(...form.map(([, c]) => c)) + 1];
}

/** Each place on the sheet where a form lies, its cells by index, holes and all. */
function* placesOn(sheet: Sheet, form: readonly Square[]): Generator<number[]> {
  const [height, width] = spans(form);
  for (let top = 0; top + height <= sheet.rows; top++) {
    for (let left = 0; left + width <= sheet.cols; left++) {
      yield form.map(([r, c]) => (top + r) * sheet.cols + left + c);
    }
  }
}

/**
 * How many places on the sheet off the holes and the tiles the forms lie on, without making them:
 * two forms, each at its grid's corner, never lie on the same cells.
 */
function fitsOf(
  sheet: Sheet,
  forms: readonly (readonly Square[])[],
  tiles?: ReadonlySet<number>,
): number {
  let fits = 0;
  for (const form of forms) {
    const [height, width] = spans(form);
    if (sheet.holes.size === 0 && tiles === undefined) {
      fits += Math.max(0, sheet.rows - height + 1) * Math.max(0, sheet.cols - width + 1);
      continue;
    }
    for (let top = 0; top + height <= sheet.rows; top++) {
      for (let left = 0; left + width <= sheet.cols; left++) {
        const lies = form.every(([r, c]) => {
          const cell = (top + r) * sheet.cols + left + c;
          return !sheet.holes.has(cell) && tiles?.has(cell) !== true;
        });
        if (lies) fits++;
      }
    }
  }
  return fits;
}

/**
 * Every place on the sheet off the holes and the tiles where one of the forms lies, each once, in
 * order.
 */
function placingsOf(
  sheet: Sheet,
  all: readonly (readonly Square[])[],
  tiles?: ReadonlySet<number>,
): number[][] {
  const found = new Map<string, number[]>();
  for (const form of all) {
    for (const cells of placesOn(sheet, form)) {
      if (cells.some((cell) => sheet.holes.has(cell) || tiles?.has(cell) === true)) continue;
      found.set(cells.join(","), cells);
    }
  }
  return [...found.values()].sort((a, b) => {
    for (let i = 0; i < Math.min(a.length, b.length); i++) {
      if (a[i] !== b[i]) return (a[i] as number) - (b[i] as number);
    }
    return a.length - b.length;
  });
}

// The places of each scene's figures, by its parameters. They are made the first time a state needs
// them, not as the scene is read: on a large sheet they are a hundred thousand and more, and a scene
// whose first state's moves pass the limit of work stops on their count alone.
const placesByOptions = new WeakMap<PolyominoOptions, Places>();

/**
 * The places of the scene's figures, each its cells by index, as a state's figures name them. The
 * sheet is the one the options were read by: the places are kept by the options alone.
 */
export function placesOf(sheet: Sheet, options: PolyominoOptions): Places {
  let places = placesByOptions.get(options);
  if (places === undefined) {
    const placings = placingsOf(sheet, options.forms, options.tiles);
    places = {
      placings,
      placed: new Map(placings.map((placing, i) => [placing.join(","), i])),
      ...(options.set === undefined ? {} : { members: membersOf(sheet, options.set, placings) }),
    };
    placesByOptions.set(options, places);
  }
  return places;
}

/** The figure of the set each place lays, by its form. */
function membersOf(
  sheet: Sheet,
  set: readonly SetFigure[],
  placings: readonly (readonly number[])[],
): number[] {
  const byForm = new Map<string, number>();
  set.forEach((figure, member) => {
    for (const form of figure.forms) byForm.set(formKey(form), member);
  });
  return placings.map(
    (placing) =>
      byForm.get(
        formKey(
          normal(placing.map((cell): Square => [Math.floor(cell / sheet.cols), cell % sheet.cols])),
        ),
      ) as number,
  );
}

/** The figure of the set a place lays, by its index in the set; undefined where there is no set. */
const memberAt = (places: Places, placing: number): number | undefined => places.members?.[placing];

/**
 * The ID of the figure of the set that lies on the cells, by their indices in any order; undefined
 * where the scene has no set or the cells are no place of a figure.
 */
export function setFigureOn(
  sheet: Sheet,
  options: PolyominoOptions,
  cells: readonly number[],
): string | undefined {
  const places = placesOf(sheet, options);
  const placing = places.placed.get([...cells].sort((a, b) => a - b).join(","));
  const member = placing === undefined ? undefined : memberAt(places, placing);
  return member === undefined ? undefined : options.set?.[member]?.id;
}

/** The figures a state has laid, by their places, and the cells they cover. */
export interface Laid {
  readonly figures: readonly number[];
  readonly covered: ReadonlySet<number>;
}

// The places still free in each state, by its figures read, which the count of its moves and their
// list share.
const freeByLaid = new WeakMap<Laid, readonly number[]>();

/** The places of the state's figures that no figure laid covers a cell of, by their indices. */
function freeOf(sheet: Sheet, options: PolyominoOptions, laid: Laid): readonly number[] {
  let free = freeByLaid.get(laid);
  if (free === undefined) {
    const found: number[] = [];
    const places = placesOf(sheet, options);
    // A figure of a set lies once: its places go once it is laid.
    const used = new Set(laid.figures.map((placing) => memberAt(places, placing)));
    places.placings.forEach((placing, i) => {
      const member = memberAt(places, i);
      if (member !== undefined && used.has(member)) return;
      if (placing.every((cell) => !laid.covered.has(cell))) found.push(i);
    });
    free = found;
    freeByLaid.set(laid, free);
  }
  return free;
}

// The figures of each state read so far, by the array of its member "polyomino", for each scene's
// parameters: null for a member the rules never make.
const laidByOptions = new WeakMap<PolyominoOptions, WeakMap<object, Laid | null>>();

/**
 * The figures of the state, or undefined where its member "polyomino" is no list of places the
 * scene's figures may lie on, apart, each its cells in reading order, ordered by their first cells,
 * no more than the pieces — a state reported from outside the kind may hold one, and then no figure
 * is laid or lifted from it and no goal is met.
 */
export function laidOf(sheet: Sheet, options: PolyominoOptions, state: State): Laid | undefined {
  const value = state.polyomino;
  if (!Array.isArray(value)) {
    return undefined;
  }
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

function readLaid(sheet: Sheet, options: PolyominoOptions, value: readonly Json[]): Laid | null {
  if (value.length > options.pieces) return null;
  if (value.length === 0) return { figures: [], covered: new Set() };
  const places = placesOf(sheet, options);
  const figures: number[] = [];
  const covered = new Set<number>();
  const used = new Set<number>();
  let last = -1;
  for (const figure of value) {
    if (!Array.isArray(figure)) return null;
    const cells = figure.map((name) =>
      typeof name === "string" ? cellAt(sheet, name) : undefined,
    );
    const placing = places.placed.get(cells.join(","));
    const first = cells[0];
    if (placing === undefined || first === undefined || first <= last) return null;
    for (const cell of cells as number[]) {
      if (covered.has(cell)) return null;
      covered.add(cell);
    }
    const member = memberAt(places, placing);
    if (member !== undefined && used.has(member)) return null;
    if (member !== undefined) used.add(member);
    figures.push(placing);
    last = first;
  }
  return { figures, covered };
}

/** The member of the state with the figures given, by their places. */
function laidJson(sheet: Sheet, options: PolyominoOptions, figures: readonly number[]): Json {
  const { placings } = placesOf(sheet, options);
  return [...figures]
    .sort((a, b) => a - b)
    .map((placing) =>
      (placings[placing] as readonly number[]).map((cell) => cellName(sheet, cell)),
    );
}

function refuse(reason: string): Played<State> {
  return { ok: false, reason };
}

/** The cells a move names, by index, or undefined where a name is no cell of the sheet. */
function namedCells(sheet: Sheet, value: unknown): number[] | undefined {
  if (!Array.isArray(value) || value.length === 0) return undefined;
  const cells = value.map((name) => (typeof name === "string" ? cellAt(sheet, name) : undefined));
  return cells.every((cell) => cell !== undefined) ? (cells as number[]) : undefined;
}

const cellList = (description: string, item: string, least: number): Schema => ({
  description,
  type: "array",
  items: { description: item, $ref: "#/$defs/cell" },
  minItems: least,
  uniqueItems: true,
});

const shapeSchema = cellList(
  "A shape, by the cells it covers on a grid of its own, as A1, A2 and B2 for an L of three cells; where on that grid does not matter. Its cells are joined by their sides.",
  "A cell of the shape.",
  2,
);

/** A shape by its cells' names, or undefined with its errors added. */
function readShape(item: unknown, here: string, errors: SceneError[]): Square[] | undefined {
  const names: string[] = [];
  array(item, here, errors, 2)?.forEach((name, j) => {
    const read = string(name, pointer(here, j), errors, cellPattern, "a cell's name, as A1");
    if (read !== undefined && names.includes(read)) {
      errors.push({ path: pointer(here, j), message: "a cell named twice" });
    } else if (read !== undefined) names.push(read);
  });
  if (names.length < 2 || names.length !== (item as unknown[]).length) return undefined;
  const squares = names.map(square);
  if (!joined(squares)) {
    errors.push({ path: here, message: "cells not joined by their sides into one figure" });
    return undefined;
  }
  return squares;
}

/**
 * The figures of a task's set, each its forms as the scene lets it turn and turn over, or undefined
 * with their errors added: an ID that is none or named twice, a shape that is none, two figures of
 * one shape.
 */
function readSet(
  value: unknown,
  at: string,
  errors: SceneError[],
  turn: boolean,
  flip: boolean,
): SetFigure[] | undefined {
  const before = errors.length;
  const set: SetFigure[] = [];
  // Each form by the figure that lies so: forms of one shape are all its forms, so two figures
  // that share one are of one shape.
  const byForm = new Map<string, string>();
  array(value, at, errors, minSet, maxSet)?.forEach((item, i) => {
    const here = pointer(at, i);
    const o = object(item, here, errors, ["id", "cells"]);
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
    } else if (set.some((figure) => figure.id === id)) {
      errors.push({ path: pointer(here, "id"), message: "a figure named twice" });
    }
    const shape = readShape(o.cells, pointer(here, "cells"), errors);
    if (shape === undefined || id === undefined) return;
    const all = forms(shape, turn, flip);
    const same = byForm.get(formKey(all[0] as Square[]));
    if (same !== undefined) {
      errors.push({
        path: pointer(here, "cells"),
        message: `the figures ${same} and ${id} are one shape, so a figure laid would not tell which`,
      });
      return;
    }
    for (const form of all) byForm.set(formKey(form), id);
    set.push({ id, forms: all });
  });
  return errors.length > before ? undefined : set;
}

export const polyomino: Operation<PolyominoOptions> = {
  name: "polyomino",
  schema: {
    options: {
      description:
        "Figures of cells joined by their sides laid on the sheet and lifted off it: the shapes given, every shape of a count of cells, or a task's set of figures, one of them, the count with no turn and no flip. A figure covers whole cells, never a hole or another figure; it lies over a wall and over paint, but for tiles.",
      type: "object",
      properties: {
        set: {
          description: `A task's set of figures, ${minSet} to ${maxSet}, each by an ID and laid at most once, so that a goal asks which of them fill the cells: no two of one shape, turned and turned over as the scene allows.`,
          type: "array",
          items: {
            description: 'A figure of the set, its part "figure-<id>".',
            type: "object",
            properties: {
              id: {
                description: `The figure's ID, kebab-case, at most ${maxIdLength} characters, each once in the set.`,
                type: "string",
                pattern: idPattern.source,
                maxLength: maxIdLength,
              },
              cells: shapeSchema,
            },
            required: ["id", "cells"],
            unevaluatedProperties: false,
          },
          minItems: minSet,
          maxItems: maxSet,
        },
        shapes: {
          description: "The shapes of the figures, a domino or any other.",
          type: "array",
          items: shapeSchema,
          minItems: 1,
        },
        cells: {
          description: `Every shape of so many cells joined by their sides, from 2 to ${mostCells}, in every way it may lie.`,
          type: "integer",
          minimum: 2,
          maximum: mostCells,
        },
        turn: {
          description:
            "Whether a figure of the shapes or the set given may be turned by a quarter, a half or three quarters; true where left out.",
          type: "boolean",
        },
        flip: {
          description:
            "Whether a figure of the shapes or the set given may be turned over, its left and right changed; true where left out.",
          type: "boolean",
        },
        pieces: {
          description:
            "How many figures may lie on the sheet at once; as many as fit where left out.",
          type: "integer",
          minimum: 1,
          maximum: 676,
        },
        tiles: {
          description:
            "Whether the sheet's paint is tiles, a floor round a hole: no figure lies on a cell that carries a colour or has a quarter coloured or cut out; false where left out, and a figure lies over paint.",
          type: "boolean",
        },
      },
      // One of the three ways to give the figures, each named under properties beside required, as
      // a strict validator asks of a required member.
      oneOf: [
        ["shapes", "The shapes given."],
        ["cells", "Every shape of a count of cells."],
        ["set", "A task's set of figures."],
      ].map(
        ([name, description]): Json => ({
          description: description as string,
          properties: { [name as string]: { description: description as string } },
          required: [name as string],
        }),
      ),
      unevaluatedProperties: false,
    },
    move: {
      description: "A figure laid, or a figure lifted.",
      type: "object",
      properties: {
        lay: {
          description: "A figure laid on the cells it covers.",
          type: "object",
          properties: {
            cells: cellList(
              "The cells the figure covers, in any order.",
              "A cell the figure covers.",
              1,
            ),
          },
          required: ["cells"],
          unevaluatedProperties: false,
        },
        lift: {
          description: "The figure lifted off the cell it covers.",
          type: "object",
          properties: {
            cell: { description: "A cell the figure covers.", $ref: "#/$defs/cell" },
          },
          required: ["cell"],
          unevaluatedProperties: false,
        },
      },
      minProperties: 1,
      maxProperties: 1,
      unevaluatedProperties: false,
    },
    state: {
      member: "polyomino",
      schema: {
        description:
          "The figures laid, each by the cells it covers in reading order, ordered by their first cells.",
        type: "array",
        items: cellList("A figure laid.", "A cell the figure covers.", 1),
      },
    },
  },
  flat: true,

  read(value, sheet, path, errors) {
    const before = errors.length;
    const o = object(
      value,
      path,
      errors,
      [],
      ["shapes", "cells", "set", "turn", "flip", "pieces", "tiles"],
    );
    if (o === undefined) {
      return undefined;
    }
    const shapes: Square[][] = [];
    if (o.shapes !== undefined) {
      const at = pointer(path, "shapes");
      array(o.shapes, at, errors, 1)?.forEach((item, i) => {
        const squares = readShape(item, pointer(at, i), errors);
        if (squares !== undefined) shapes.push(squares);
      });
    }
    const cells =
      o.cells === undefined
        ? undefined
        : integer(o.cells, pointer(path, "cells"), errors, 2, mostCells);
    if ([o.shapes, o.cells, o.set].filter((given) => given !== undefined).length !== 1) {
      errors.push({ path, message: "the shapes, a count of cells or a set, one of them" });
    }
    const flags: Record<"turn" | "flip", boolean> = { turn: true, flip: true };
    for (const flag of ["turn", "flip"] as const) {
      if (o[flag] === undefined) continue;
      if (typeof o[flag] !== "boolean") {
        errors.push({ path: pointer(path, flag), message: "true or false" });
      } else if (o.cells !== undefined) {
        errors.push({
          path: pointer(path, flag),
          message: "every shape of a count of cells lies every way already",
        });
      } else flags[flag] = o[flag];
    }
    const pieces =
      o.pieces === undefined ? 676 : integer(o.pieces, pointer(path, "pieces"), errors, 1, 676);
    const set =
      o.set === undefined
        ? undefined
        : readSet(o.set, pointer(path, "set"), errors, flags.turn, flags.flip);
    if (o.tiles !== undefined && typeof o.tiles !== "boolean") {
      errors.push({ path: pointer(path, "tiles"), message: "true or false" });
    }
    if (errors.length > before || pieces === undefined) {
      return undefined;
    }
    const tiles = o.tiles === true ? tilesOf(sheet) : undefined;
    const all =
      set !== undefined
        ? set.flatMap((figure) => figure.forms)
        : cells === undefined
          ? shapes.flatMap((shape) => forms(shape, flags.turn, flags.flip))
          : everyShape(cells);
    // Shapes given may turn into one another, so a form is kept once.
    const once = [...new Map(all.map((form) => [formKey(form), form])).values()];
    const fits = fitsOf(sheet, once, tiles);
    if (fits === 0) {
      errors.push({
        path,
        message: `no figure fits on the sheet off its holes${tiles === undefined ? "" : " and its tiles"}`,
      });
      return undefined;
    }
    return {
      pieces,
      forms: once,
      fits,
      ...(tiles === undefined ? {} : { tiles }),
      ...(set === undefined ? {} : { set }),
      ...(o.shapes === undefined ? {} : { shapes: shapesApart(shapes, flags.turn, flags.flip) }),
    };
  },

  start: (): Json => [],

  play(sheet, options, state, move) {
    const o = isObject(move) ? move : {};
    const parts = Object.keys(o);
    const part = parts.length === 1 ? (parts[0] as string) : "";
    const inner = isObject(o[part]) ? (o[part] as { readonly [name: string]: unknown }) : {};
    const fields = Object.keys(inner);
    if (part === "lift" && fields.length === 1 && fields[0] === "cell") {
      const cell = readCell(sheet, inner.cell, "", []);
      if (cell === undefined) return refuse("no-cell");
      const laid = laidOf(sheet, options, state);
      if (laid === undefined) return refuse("no-figures");
      const { placings } = placesOf(sheet, options);
      const figures = laid.figures.filter(
        (placing) => !(placings[placing] as readonly number[]).includes(cell),
      );
      if (figures.length === laid.figures.length) return refuse("not-laid");
      return { ok: true, state: { ...state, polyomino: laidJson(sheet, options, figures) } };
    }
    const cells =
      part === "lay" && fields.length === 1 && fields[0] === "cells"
        ? namedCells(sheet, inner.cells)
        : undefined;
    if (cells === undefined) return refuse("no-cell");
    const laid = laidOf(sheet, options, state);
    if (laid === undefined) return refuse("no-figures");
    if (laid.figures.length >= options.pieces) return refuse("all-laid");
    if (cells.some((cell) => sheet.holes.has(cell))) return refuse("hole");
    if (cells.some((cell) => options.tiles?.has(cell) === true)) return refuse("tile");
    const places = placesOf(sheet, options);
    const placing = places.placed.get([...cells].sort((a, b) => a - b).join(","));
    if (placing === undefined || new Set(cells).size !== cells.length) return refuse("not-a-shape");
    const member = memberAt(places, placing);
    if (member !== undefined && laid.figures.some((f) => memberAt(places, f) === member)) {
      return refuse("laid");
    }
    if (cells.some((cell) => laid.covered.has(cell))) return refuse("overlap");
    return {
      ok: true,
      state: { ...state, polyomino: laidJson(sheet, options, [...laid.figures, placing]) },
    };
  },

  // Only figures laid: a figure lifted leaves a state the figures left reach as well.
  moves(sheet, options, state) {
    const laid = laidOf(sheet, options, state);
    if (laid === undefined || laid.figures.length >= options.pieces) {
      return [];
    }
    const { placings } = placesOf(sheet, options);
    return freeOf(sheet, options, laid).map((i) => ({
      lay: { cells: (placings[i] as readonly number[]).map((cell) => cellName(sheet, cell)) },
    }));
  },

  // The first state's places are counted from the forms, so that a scene whose first state passes
  // the limit of work stops before they are made.
  leastMoves(sheet, options, state) {
    const laid = laidOf(sheet, options, state);
    if (laid === undefined || laid.figures.length >= options.pieces) {
      return 0;
    }
    return laid.figures.length === 0 ? options.fits : freeOf(sheet, options, laid).length;
  },
};

/** What a goal of the figures reads of the scene: the figures' own parameters, where they read. */
interface Figures {
  readonly polyomino?: PolyominoOptions;
}

/**
 * What else a goal of the figures takes beside the operation polyomino: any operation; none, a count
 * whose states are the figures; or none and pieces 1, a count of one figure, whose graph then holds
 * no state of two figures, which it never counts and which may pass the kind's limit.
 */
type Takes = "beside" | "alone" | "one";

const said: Record<Takes, string> = {
  beside: "",
  alone: " alone, so that its states are the figures",
  one: " alone with pieces 1, so that its states are the one figure's places",
};

/** The goal's figures, the polyomino's parameters given, or an error where the scene lays none. */
function readFigures(
  value: unknown,
  path: string,
  errors: SceneError[],
  operations: ReadonlyMap<string, unknown>,
  takes: Takes,
): Figures | undefined {
  const before = errors.length;
  object(value, path, errors, []);
  if (!operations.has("polyomino")) {
    errors.push({ path, message: "the scene allows no operation polyomino, so no figure is laid" });
  }
  const others = [...operations]
    .filter(([named, options]) => named !== "polyomino" && options !== undefined)
    .map(([named]) => named);
  if (takes !== "beside" && operations.get("polyomino") !== undefined && others.length > 0) {
    errors.push({
      path,
      message: `the scene allows ${others.join(", ")} beside polyomino: a count of figures counts the figures' states alone`,
    });
  }
  const options = operations.get("polyomino") as PolyominoOptions | undefined;
  if (takes === "one" && options !== undefined && options.pieces !== 1) {
    errors.push({
      path,
      message:
        "a count of one figure takes pieces 1 of the operation polyomino, so that no second figure lies at once",
    });
  }
  return errors.length > before ? undefined : options === undefined ? {} : { polyomino: options };
}

/** The figures of the state as a goal reads them, by the figures' parameters where they read. */
function figuresOf(sheet: Sheet, goal: Figures, state: State): Laid | undefined {
  return goal.polyomino === undefined ? undefined : laidOf(sheet, goal.polyomino, state);
}

/** The cells of the sheet that are no hole and, where the scene's paint is tiles, no tile. */
const free = (sheet: Sheet, goal: Figures): number =>
  sheet.rows * sheet.cols - sheet.holes.size - (goal.polyomino?.tiles?.size ?? 0);

function goalOf(
  name: string,
  description: string,
  takes: Takes,
  meets: (sheet: Sheet, laid: Laid, goal: Figures) => boolean,
  asks?: Goal<Figures>["asks"],
): Goal<Figures> {
  return {
    name,
    schema: {
      description: `${description} The scene allows the operation polyomino${said[takes]}.`,
      type: "object",
      unevaluatedProperties: false,
    },
    read: (value, _sheet, path, errors, operations) =>
      readFigures(value, path, errors, operations, takes),
    meets(sheet, goal, state) {
      const laid = figuresOf(sheet, goal, state);
      return laid !== undefined && meets(sheet, laid, goal);
    },
    ...(asks === undefined ? {} : { asks }),
  };
}

const covers = (sheet: Sheet, laid: Laid, goal: Figures): boolean =>
  laid.covered.size === free(sheet, goal);

const one = (_sheet: Sheet, laid: Laid): boolean => laid.figures.length === 1;

/** The figures cover every cell but the holes and the tiles; the key is the fewest figures. */
export const polyominoCover = goalOf(
  "polyomino_cover",
  "The figures cover every cell that is no hole and, where the polyomino's paint is tiles, no tile; the key is the fewest figures laid.",
  "beside",
  covers,
);

/** As polyomino_cover, and the key counts the ways. */
export const polyominoTilings = goalOf(
  "polyomino_tilings",
  "The figures cover every cell that is no hole and, where the polyomino's paint is tiles, no tile; the key counts the ways, two ways one where their figures cover the same cells.",
  "alone",
  covers,
  () => ({ key: "count" }),
);

/** Any figures; the key is the most figures that lie on the sheet at once. */
export const polyominoMost = goalOf(
  "polyomino_most",
  "Met by every state; the key is the most figures that lie on the sheet at once.",
  "beside",
  () => true,
  (sheet, goal) => ({
    key: "max",
    measure: (state: State) => figuresOf(sheet, goal, state)?.figures.length ?? 0,
  }),
);

/** Any figures; the key is the fewest cells left empty, no figure on them, the holes aside. */
export const polyominoEmpty = goalOf(
  "polyomino_empty",
  "Met by every state; the key is the fewest cells that are no hole, nor a tile where the polyomino's paint is tiles, and no figure covers.",
  "beside",
  () => true,
  (sheet, goal) => ({
    key: "min",
    measure: (state: State) =>
      free(sheet, goal) - (figuresOf(sheet, goal, state)?.covered.size ?? 0),
  }),
);

/** One figure on the sheet; the key counts its places. */
export const polyominoPlacings = goalOf(
  "polyomino_placings",
  "One figure lies on the sheet; the key counts the places it may lie on, two places one where they cover the same cells.",
  "one",
  one,
  () => ({ key: "count" }),
);

/** One figure on the sheet; the key counts its shapes up to a move, a turn and a turn over. */
export const polyominoShapes = goalOf(
  "polyomino_shapes",
  "One figure lies on the sheet; the key counts its shapes, two figures one shape where one moved, turned or turned over lies on the other.",
  "one",
  one,
  (sheet, goal) => ({ key: "count", images: (state: State) => sameShape(sheet, goal, state) }),
);

/**
 * Every state with one figure of the state's own figure's shape, wherever on the sheet off its
 * holes and its tiles it lies, moved, turned or turned over: the class a count of shapes counts once.
 */
function sameShape(sheet: Sheet, goal: Figures, state: State): State[] {
  const laid = figuresOf(sheet, goal, state);
  const [figure] = laid?.figures ?? [];
  if (goal.polyomino === undefined || figure === undefined) {
    return [state];
  }
  const squares = (placesOf(sheet, goal.polyomino).placings[figure] as readonly number[]).map(
    (cell): Square => [Math.floor(cell / sheet.cols), cell % sheet.cols],
  );
  return placingsOf(sheet, forms(squares, true, true), goal.polyomino.tiles).map((cells) => ({
    ...state,
    polyomino: [cells.map((cell) => cellName(sheet, cell))],
  }));
}
