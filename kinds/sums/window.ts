// A row of cells with a frame of three or four that slides along it, every frame adding up to one
// sum, or multiplying to one product. Move the frame on by a cell and one cell leaves it while
// another comes: the two hold one number. So the cells a frame apart are one class, and the key is
// found by the classes: a number known in one cell of a class is in them all, and the frame's sum
// gives the class left. The learner slides the frame, carries a number a frame along, and puts a
// number of the tray where no cell of its class has one. On a ring the frame goes round.
import { integer, isObject, object, pointer } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import {
  closed,
  exactly,
  isWhole,
  type LaidNumber,
  oneMember,
  oneOfMoves,
  type Picture,
  type PictureGoal,
  readTray,
  refuse,
  sumOf,
  traySchema,
  wholeSchema,
} from "./alone.js";
import { maxNumber } from "./wall.js";

export const WINDOW = "window";

export const fewestCells = 4;
export const mostCells = 12;
const trayHeld = { least: 1, most: 10, largest: 999 } as const;

export interface WindowOptions {
  /** What each cell holds as given; null where it is empty. */
  readonly cells: readonly (number | null)[];
  /** How many cells the frame holds. */
  readonly frame: number;
  /** What every frame comes to, a sum or a product; null where the scene only says it is one. */
  readonly each: { readonly by: "sum" | "product"; readonly makes: number } | null;
  /** What the whole row comes to, or null where the scene does not say. */
  readonly total: number | null;
  /** Whether the last cell stands beside the first. */
  readonly ring: boolean;
  /** The numbers the learner may write, or null where they only carry. */
  readonly numbers: readonly number[] | null;
  /** How many classes of cells of one number there are; a cell's class is its index by it. */
  readonly classes: number;
  /** Each class's number, where the clues give it, and whether a cell of the class is given. */
  readonly values: readonly (number | undefined)[];
  readonly clues: readonly (number | undefined)[];
}

export interface WindowGoal extends PictureGoal {
  readonly asks: "cell" | "fill";
}

/** What a state holds: where the frame is, what is written, and a fork's number. */
export interface Slid {
  /** The frame's first cell, from 1. */
  readonly at: number;
  /** What each cell that was empty holds now; undefined for none, and for a cell given. */
  readonly written: readonly (number | undefined)[];
  readonly supposed: { readonly cell: number; readonly number: number } | null;
}

export const cellPart = (cell: number): string => `cell-${cell}`;

/** How many places the frame can stand at: every cell of a ring, and of a row those it fits. */
export const standsOf = ({
  cells,
  frame,
  ring,
}: Pick<WindowOptions, "cells" | "frame" | "ring">): number =>
  ring ? cells.length : cells.length - frame + 1;

/** The cells, from 1, that the frame holds where it stands. */
export const framed = (
  { cells, frame }: Pick<WindowOptions, "cells" | "frame">,
  at: number,
): readonly number[] => Array.from({ length: frame }, (_, i) => ((at - 1 + i) % cells.length) + 1);

/** What a cell shows: what is given, else what is written. */
export const cellHolds = (
  { cells }: WindowOptions,
  { written }: Pick<Slid, "written">,
  cell: number,
): number | undefined => cells[cell - 1] ?? written[cell - 1];

/** What the numbers of a frame make, or undefined while one of them is not there. */
export function frameMakes(
  { each }: WindowOptions,
  numbers: readonly (number | undefined)[],
): number | undefined {
  let made = each?.by === "product" ? 1 : 0;
  for (const number of numbers) {
    if (number === undefined) return undefined;
    made = each?.by === "product" ? made * number : made + number;
  }
  return made;
}

const divisor = (a: number, b: number): number => (b === 0 ? a : divisor(b, a % b));

/** The cells a frame's length from a cell, where a number may be carried to. */
const aFrameFrom = ({ cells, frame, ring }: WindowOptions, cell: number): readonly number[] => {
  const n = cells.length;
  const all = ring
    ? [((cell - 1 + frame) % n) + 1, ((cell - 1 - frame + n) % n) + 1]
    : [cell + frame, cell - frame];
  return all.filter((to, i) => to >= 1 && to <= n && to !== cell && all.indexOf(to) === i);
};

/** Classes that together make a known number, by a sum or a product. */
interface Known {
  readonly classes: readonly number[];
  readonly makes: number;
  readonly by: "sum" | "product";
}

/** What the clues say of whole classes together; undefined where they say what cannot be. */
function saidOf(
  {
    cells,
    frame,
    each,
    total,
    ring,
  }: Pick<WindowOptions, "cells" | "frame" | "each" | "total" | "ring">,
  classes: number,
): readonly Known[] | undefined {
  if (each === null) return [];
  const all = Array.from({ length: classes }, (_, c) => c);
  if (each.by === "product") return [{ classes: all, makes: each.makes, by: "product" }];
  // A ring's frame may hold each class more than once.
  const makes = each.makes / (frame / classes);
  if (!Number.isInteger(makes)) return undefined;
  if (total === null || ring) return [{ classes: all, makes, by: "sum" }];
  const whole = Math.floor(cells.length / frame);
  const over = all.slice(0, cells.length % frame);
  const rest = total - whole * makes;
  return [
    { classes: over, makes: rest, by: "sum" },
    { classes: all.slice(over.length), makes: makes - rest, by: "sum" },
  ];
}

/** The number left for the classes of a group that no clue gives, or undefined where none fits. */
function leftOf(
  { classes, makes, by }: Known,
  clues: readonly (number | undefined)[],
): number | undefined {
  const given = classes.flatMap((c) => clues[c] ?? []);
  if (by === "sum") {
    const left = makes - sumOf(given);
    return left < 0 ? undefined : left;
  }
  const made = given.reduce((product, number) => product * number, 1);
  return made > 0 && makes % made === 0 ? makes / made : undefined;
}

/** Each class's number by the clues and by what they say together, or undefined where they clash. */
function valuesOf(
  clues: readonly (number | undefined)[],
  known: readonly Known[],
): (number | undefined)[] | undefined {
  const values = [...clues];
  for (const group of known) {
    const left = leftOf(group, clues);
    const open = group.classes.filter((c) => clues[c] === undefined);
    const nothing = group.by === "sum" ? 0 : 1;
    if (left === undefined || (open.length === 0 && left !== nothing)) return undefined;
    // One class takes all that is left; where nothing is, every one of them is the same.
    if (open.length === 1 || left === nothing) for (const c of open) values[c] = left;
  }
  return values;
}

/** Where a class's number is first known, and how it is carried from there to a cell. */
function carriesTo(
  options: WindowOptions,
  cell: number,
  from: readonly number[],
): readonly number[] {
  const before = new Map<number, number>(from.map((one) => [one, one]));
  const queue = [...from];
  for (let at = queue.shift(); at !== undefined; at = queue.shift()) {
    if (at === cell) break;
    for (const to of aFrameFrom(options, at)) {
      if (before.has(to)) continue;
      before.set(to, at);
      queue.push(to);
    }
  }
  const way: number[] = [];
  for (let at = cell; before.get(at) !== at; at = before.get(at) as number) way.unshift(at);
  return way;
}

const classOf = ({ classes }: Pick<WindowOptions, "classes">, cell: number): number =>
  (cell - 1) % classes;

/** The cells of a class that are given. */
const givenOf = (options: WindowOptions, c: number): readonly number[] =>
  options.cells.flatMap((holds, i) =>
    holds !== null && classOf(options, i + 1) === c ? [i + 1] : [],
  );

/** The steps of a goal that asks one cell: its number carried, or found by a frame it stands in. */
function stepsTo(options: WindowOptions, cell: number): readonly LaidNumber[] {
  const { values } = options;
  const numberOf = (at: number): number => values[classOf(options, at)] as number;
  const laid = (at: number): LaidNumber => ({ at: cellPart(at), number: numberOf(at) });
  const given = givenOf(options, classOf(options, cell));
  if (given.length > 0) return carriesTo(options, cell, given).map(laid);
  const stands = Array.from({ length: standsOf(options) }, (_, i) => framed(options, i + 1));
  const ways = stands
    .filter((cells) => cells.includes(cell))
    .map((cells) =>
      cells.flatMap((at) => {
        const from = givenOf(options, classOf(options, at));
        return from.length === 0 ? [] : carriesTo(options, at, from);
      }),
    );
  const shortest = ways.reduce((a, b) => (b.length < a.length ? b : a), ways[0] as number[]);
  return [...new Set(shortest), cell].map(laid);
}

/** The steps that fill the row: the classes that are given carried both ways, then the others. */
function stepsOfAll(options: WindowOptions): readonly LaidNumber[] {
  const { cells, classes, values } = options;
  const order: number[] = [];
  const all = Array.from({ length: classes }, (_, c) => c);
  const givenFirst = [
    ...all.filter((c) => givenOf(options, c).length > 0),
    ...all.filter((c) => givenOf(options, c).length === 0),
  ];
  for (const c of givenFirst) {
    const given = givenOf(options, c);
    const from = given.length > 0 ? given : [c + 1];
    for (let cell = c + 1; cell <= cells.length; cell += classes) {
      for (const at of [...(given.length > 0 ? [] : from), ...carriesTo(options, cell, from)]) {
        if (!order.includes(at)) order.push(at);
      }
    }
  }
  return order.map((at) => ({ at: cellPart(at), number: values[classOf(options, at)] as number }));
}

/** What a state holds of a row, each value no move could write left out. */
export function slidOf(options: WindowOptions, state: Json): Slid {
  const o = isObject(state) ? state : {};
  const writtenIn = isObject(o.written) ? o.written : {};
  const written = options.cells.map((holds, i) => {
    const number = writtenIn[cellPart(i + 1)];
    return holds === null && isWhole(number, 0, maxNumber) ? number : undefined;
  });
  const supposed = exactly(o.supposed, ["cell", "number"]);
  return {
    at: isWhole(o.at, 1, standsOf(options)) ? o.at : 1,
    written,
    supposed:
      supposed !== undefined &&
      isWhole(supposed.cell, 1, options.cells.length) &&
      options.cells[supposed.cell - 1] === null &&
      isWhole(supposed.number, 0, maxNumber)
        ? { cell: supposed.cell, number: supposed.number }
        : null,
  };
}

const stateOf = ({ at, written, supposed }: Slid): Json => ({
  at,
  written: Object.fromEntries(
    written.flatMap((number, i) => (number === undefined ? [] : [[cellPart(i + 1), number]])),
  ),
  ...(supposed === null ? {} : { supposed: { ...supposed } }),
});

/**
 * What the row shows while a fork's option supposes a number: the given numbers, the supposed one
 * alone in its cell, and every other cell its class's number, so that the last frame holding the
 * cell reads what it comes to.
 */
export function supposedRow(
  options: WindowOptions,
  { cell, number }: NonNullable<Slid["supposed"]>,
): readonly (number | undefined)[] {
  return options.cells.map((_, i) =>
    i + 1 === cell ? number : options.values[classOf(options, i + 1)],
  );
}

/** Where the frame goes for a number supposed: the last place at which it holds the cell. */
const lastHolding = (options: WindowOptions, cell: number): number => {
  const stands = standsOf(options);
  for (let at = stands; at > 1; at--) if (framed(options, at).includes(cell)) return at;
  return 1;
};

const cellNumber = (description: string) => wholeSchema(description, 1, mostCells);

const schema = {
  options: closed(
    "A row of cells with a frame that slides along it: whatever cells the frame holds, they come to one number, a whole number from 0 in each cell. So two cells a frame's length apart hold the same number.",
    {
      cells: {
        description:
          "The cells in their order, each with the number given in it, or null for an empty one.",
        type: "array",
        items: {
          description: "A cell.",
          anyOf: [
            wholeSchema("The number given.", 0, maxNumber),
            { description: "An empty cell.", type: "null" },
          ],
        },
        minItems: fewestCells,
        maxItems: mostCells,
      },
      frame: wholeSchema("How many cells the frame holds, fewer than the row.", 3, 4),
      sum: wholeSchema("What every frame adds up to; not beside product.", 0, maxNumber),
      product: wholeSchema("What every frame multiplies to; not beside sum.", 1, maxNumber),
      total: wholeSchema("What the whole row adds up to, beside sum; not on a ring.", 0, maxNumber),
      ring: {
        description:
          "true where the last cell stands beside the first; not beside product or total.",
        const: true,
      },
      numbers: traySchema(
        "The numbers the learner may write into a cell; left out, they only carry numbers.",
        trayHeld,
      ),
    },
    ["sum", "product", "total", "ring", "numbers"],
  ),
  move: oneOfMoves(
    "One of five: the frame moved on by a cell or back; a number carried to a cell a frame's length away; a number of the tray written into a cell; the number written in a cell taken away; or the number a fork's option supposes in a cell.",
    {
      slide: {
        description: "Which way the frame goes, by one cell.",
        type: "string",
        enum: ["on", "back"],
      },
      carry: closed("The cell whose number is carried, and the cell it goes to.", {
        from: cellNumber("The cell it is carried from, from 1."),
        to: cellNumber("The cell it goes to, from 1."),
      }),
      write: closed("The cell and the number written in it.", {
        cell: cellNumber("The cell, from 1."),
        number: wholeSchema("A number of the tray.", 0, trayHeld.largest),
      }),
      take: cellNumber("The cell whose number goes, from 1."),
      suppose: closed("The cell and the number supposed in it.", {
        cell: cellNumber("The cell, from 1."),
        number: wholeSchema("The number.", 0, maxNumber),
      }),
    },
  ),
  state: closed(
    "Where the frame stands and what is written.",
    {
      at: cellNumber("The frame's first cell, from 1."),
      written: {
        description:
          "The number in each cell that was empty and holds one now, by the cell's part.",
        type: "object",
        propertyNames: {
          description: "A cell's part.",
          type: "string",
          pattern: "^cell-([1-9]|1[0-2])$",
        },
        additionalProperties: wholeSchema("Its number.", 0, maxNumber),
      },
      supposed: closed("The number a fork's option supposes.", {
        cell: cellNumber("Its cell, from 1."),
        number: wholeSchema("The number.", 0, maxNumber),
      }),
    },
    ["supposed"],
  ),
};

function readCells(
  value: unknown,
  path: string,
  errors: SceneError[],
): (number | null)[] | undefined {
  const ok =
    Array.isArray(value) &&
    value.length >= fewestCells &&
    value.length <= mostCells &&
    value.every((one) => one === null || isWhole(one, 0, maxNumber));
  if (ok) return value as (number | null)[];
  errors.push({
    path,
    message: `${fewestCells} to ${mostCells} cells, each null or a whole number from 0 to ${maxNumber}`,
  });
  return undefined;
}

/** What every frame comes to, or undefined with its errors added. */
function readEach(
  o: Readonly<Record<string, unknown>>,
  path: string,
  errors: SceneError[],
): WindowOptions["each"] | undefined {
  if (o.sum !== undefined && o.product !== undefined) {
    errors.push({ path: pointer(path, "product"), message: "a sum or a product, not both" });
    return undefined;
  }
  for (const by of ["sum", "product"] as const) {
    if (o[by] === undefined) continue;
    const makes = integer(o[by], pointer(path, by), errors, by === "sum" ? 0 : 1, maxNumber);
    return makes === undefined ? undefined : { by, makes };
  }
  return null;
}

function readTotal(
  o: Readonly<Record<string, unknown>>,
  path: string,
  errors: SceneError[],
): number | null | undefined {
  if (o.total === undefined) return null;
  const at = pointer(path, "total");
  if (o.sum === undefined || o.ring !== undefined) {
    errors.push({ path: at, message: "a total only beside sum, and not on a ring" });
    return undefined;
  }
  return integer(o.total, at, errors, 0, maxNumber);
}

/** Each class's number given, or undefined with the error that two of its cells differ. */
function readClues(
  cells: readonly (number | null)[],
  classes: number,
  path: string,
  errors: SceneError[],
): (number | undefined)[] | undefined {
  const clues: (number | undefined)[] = Array.from({ length: classes }, () => undefined);
  for (const [i, holds] of cells.entries()) {
    if (holds === null) continue;
    const c = i % classes;
    if (clues[c] !== undefined && clues[c] !== holds) {
      errors.push({
        path: pointer(pointer(path, "cells"), i),
        message: `${clues[c]}, as in the cell a frame away`,
      });
      return undefined;
    }
    clues[c] = holds;
  }
  return clues;
}

export const window: Picture<WindowOptions, WindowGoal> = {
  schema,
  goals: ["cell", "fill"],

  read(value, path, errors) {
    const before = errors.length;
    const optional = ["sum", "product", "total", "ring", "numbers"];
    const o = object(value, path, errors, ["cells", "frame"], optional);
    if (o === undefined) return undefined;
    const cells = readCells(o.cells, pointer(path, "cells"), errors);
    const most = Math.min(4, (cells?.length ?? mostCells) - 1);
    const frame = integer(o.frame, pointer(path, "frame"), errors, 3, most);
    const each = readEach(o, path, errors);
    const total = readTotal(o, path, errors);
    if (o.ring !== undefined && (o.ring !== true || o.product !== undefined)) {
      errors.push({ path: pointer(path, "ring"), message: "true, and not beside product" });
    }
    const numbers =
      o.numbers === undefined
        ? null
        : readTray(o.numbers, pointer(path, "numbers"), errors, trayHeld);
    if (errors.length > before || cells === undefined || frame === undefined) return undefined;
    const ring = o.ring === true;
    const classes = ring ? divisor(cells.length, frame) : frame;
    const clues = readClues(cells, classes, path, errors);
    if (clues === undefined) return undefined;
    const row = { cells, frame, each: each ?? null, total: total ?? null, ring };
    const said = saidOf(row, classes);
    const values = said === undefined ? undefined : valuesOf(clues, said);
    if (values === undefined) {
      errors.push({ path, message: "numbers that every frame can hold" });
      return undefined;
    }
    return { ...row, numbers: numbers ?? null, classes, values, clues };
  },

  readGoal(name, value, options, errors) {
    const path = `/goal/${name}`;
    const { cells, classes, values, clues, numbers } = options;
    const asked =
      name === "cell"
        ? integer(value, path, errors, 1, cells.length)
        : value === true
          ? 0
          : undefined;
    if (asked === undefined) {
      if (name === "fill") errors.push({ path, message: "true" });
      return undefined;
    }
    const open = cells.flatMap((holds, i) => (holds === null ? [i + 1] : []));
    if (asked === 0 ? open.length === 0 : !open.includes(asked)) {
      errors.push({ path, message: "an empty cell" });
      return undefined;
    }
    const wanted = (asked === 0 ? open : [asked]).map((cell) => classOf(options, cell));
    if (wanted.some((c) => values[c] === undefined)) {
      errors.push({ path, message: "clues that leave one number for what is asked" });
      return undefined;
    }
    const lacks = wanted.find(
      (c) => clues[c] === undefined && !(numbers ?? []).includes(values[c] as number),
    );
    if (lacks !== undefined && (numbers !== null || asked === 0)) {
      errors.push({
        path: pointer("/window", "numbers"),
        message: `the number ${values[lacks]} among them, which no cell gives to carry`,
      });
      return undefined;
    }
    const numberOf = (cell: number): number => values[classOf(options, cell)] as number;
    const steps = asked === 0 ? stepsOfAll(options) : stepsTo(options, asked);
    const witness = {
      classes: Array.from(
        { length: classes },
        (_, c): Json => ({
          cells: cells.flatMap((_, i) => (i % classes === c ? [i + 1] : [])),
          number: values[c] ?? null,
        }),
      ),
      steps: steps.map(({ at, number }): Json => ({ at, number })),
    };
    return {
      asks: asked === 0 ? "fill" : "cell",
      of: asked === 0 ? null : asked,
      ask:
        asked === 0
          ? { key: "values", values: open.map(numberOf), witness }
          : { key: "value", value: numberOf(asked), witness },
      steps,
      asked: asked === 0 ? null : cellPart(asked),
    };
  },

  start: (options) =>
    stateOf({ at: 1, written: options.cells.map(() => undefined), supposed: null }),

  play(options, _goal, state, move): Played<Json> {
    const [name, held] = oneMember(move) ?? [];
    const now = slidOf(options, state);
    const count = options.cells.length;
    const keep = (next: Partial<Slid>): Played<Json> => ({
      ok: true,
      state: stateOf({ ...now, supposed: null, ...next }),
    });
    const put = (cell: number, number: number | undefined): Played<Json> =>
      options.cells[cell - 1] === null
        ? keep({ written: now.written.map((one, i) => (i === cell - 1 ? number : one)) })
        : refuse("given");
    if (name === "slide" && (held === "on" || held === "back")) {
      const stands = standsOf(options);
      const at = now.at + (held === "on" ? 1 : -1);
      if (options.ring) return keep({ at: ((at - 1 + stands) % stands) + 1 });
      return at < 1 || at > stands ? refuse("no-further") : keep({ at });
    }
    if (name === "carry") {
      const o = exactly(held, ["from", "to"]);
      if (!isWhole(o?.from, 1, count) || !isWhole(o?.to, 1, count)) return refuse("not-a-move");
      const number = cellHolds(options, now, o.from);
      if (number === undefined) return refuse("nothing-there");
      return aFrameFrom(options, o.from).includes(o.to)
        ? put(o.to, number)
        : refuse("not-a-frame-away");
    }
    if (name === "write") {
      const o = exactly(held, ["cell", "number"]);
      if (!isWhole(o?.cell, 1, count) || typeof o?.number !== "number") return refuse("not-a-move");
      if (options.numbers === null) return refuse("op-not-in-scene");
      return options.numbers.includes(o.number) ? put(o.cell, o.number) : refuse("not-in-box");
    }
    if (name === "take" && isWhole(held, 1, count)) {
      return now.written[held - 1] === undefined ? refuse("not-there") : put(held, undefined);
    }
    if (name === "suppose") {
      const o = exactly(held, ["cell", "number"]);
      if (!isWhole(o?.cell, 1, count) || !isWhole(o?.number, 0, maxNumber)) {
        return refuse("not-a-move");
      }
      if (options.cells[o.cell - 1] !== null) return refuse("given");
      return keep({
        at: lastHolding(options, o.cell),
        supposed: { cell: o.cell, number: o.number },
      });
    }
    return refuse("not-a-move");
  },

  // The one next step of the solver's own way, whatever stands elsewhere: a class's numbers written
  // in any order would count the states by the product of its cells.
  moves(options, goal, state) {
    const now = slidOf(options, state);
    const cellOf = ({ at }: LaidNumber): number => Number(at.slice("cell-".length));
    const next = (goal?.steps ?? []).find((step) => now.written[cellOf(step) - 1] !== step.number);
    if (next === undefined) return [];
    const to = cellOf(next);
    const from = aFrameFrom(options, to).find((at) => cellHolds(options, now, at) === next.number);
    if (from !== undefined) return [{ carry: { from, to } }];
    return options.numbers?.includes(next.number) === true
      ? [{ write: { cell: to, number: next.number } }]
      : [];
  },

  meets(options, goal, state) {
    const now = slidOf(options, state);
    const cells = goal.asks === "cell" ? [goal.of as number] : options.cells.map((_, i) => i + 1);
    return cells.every(
      (cell) => cellHolds(options, now, cell) === options.values[classOf(options, cell)],
    );
  },

  graph: (options, _goal, state) =>
    stateOf({ at: 1, written: slidOf(options, state).written, supposed: null }),

  parts: ({ cells, each, total }) =>
    [
      ...cells.map((_, i) => cellPart(i + 1)),
      "frame",
      ...(each === null ? [] : ["sum"]),
      ...(total === null ? [] : ["total"]),
    ]
      .map((id): { id: string; of: "picture" | "button" } => ({ id, of: "picture" }))
      .concat(["back", "on"].map((id) => ({ id, of: "button" as const }))),

  tray: ({ numbers }) => numbers,

  offered: ({ numbers }) => (numbers === null ? [] : ["box"]),
};
