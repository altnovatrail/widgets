// A board that hides a ship, or on which pots stand apart: how few shots are sure to hit the ship,
// how many pots fit? The learner marks squares, shots or pots, or lays boxes that do not overlap,
// each of which asks for a shot of its own or holds one pot alone. The goal's number is proved by
// the boxes and by a set that reaches it, and a state is judged by itself: any set that leaves the
// ship no place, any pots that keep apart.
import { array, integer, object, pointer, string } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import { aloneApart, bindAlone, checkAloneSheet, kept, oneMember, refuse } from "./alone.js";
import {
  byFirst,
  cellSchema,
  cellsSchema,
  isJson,
  namesOf,
  onWay,
  ordered,
  rightJson,
  type Way,
  wayOf,
} from "./boards.js";
import {
  aparts,
  boardOfField,
  boxedOf,
  boxesAt,
  type Cells,
  colsRange,
  type Field,
  rowsRange,
  ships,
  survivor,
  touching,
} from "./boxes.js";
import type { Goal, Operation } from "./operation.js";
import { cellAt, type State } from "./sheet.js";

/** The name of the operation and of the member of the state it keeps. */
export const SHOTS = "shots";

/** The most cells of a board on which the search tries every set of marks: 2 to the 10th states. */
const everySet = 10;
const mostCells = rowsRange[1] * colsRange[1];

export const taps = ["mark", "box"] as const;

export interface ShotsOptions extends Field {
  /** What a tap does: marks a square, a shot or a pot, or lays a box. */
  readonly tap: (typeof taps)[number];
  /** The boxes that lie there from the start and stay. */
  readonly laid: readonly Cells[];
  /** Whether the panel shows a ship that still fits, once as many shots stand as are enough or an option supposes some. */
  readonly fits?: true;
}

/** What a state shows: the squares marked and the boxes the learner laid, each by its cells. */
export interface Shots {
  readonly marks: Cells;
  readonly boxes: readonly Cells[];
  /** Whether the marks are an option's, only supposed. */
  readonly supposed?: true;
}

/** The cells a list of names names, in order, each once; undefined where one is none of them. */
function readCells(field: Field, value: unknown): Cells | undefined {
  if (!Array.isArray(value)) return undefined;
  const board = boardOfField(field);
  const cells = value.map((name) => (typeof name === "string" ? cellAt(board, name) : undefined));
  return cells.every((cell) => cell !== undefined) && new Set(cells).size === cells.length
    ? ordered(cells as number[])
    : undefined;
}

/** Whether cells are a box of the board. */
const isBox = (field: Field, cells: Cells): boolean =>
  cells.length > 0 &&
  boxesAt(field, cells[0] as number).some((box) => String(box) === String(cells));

const apartFrom = (box: Cells, others: readonly Cells[]): boolean =>
  !others.some((other) => other.some((cell) => box.includes(cell)));

const json = (
  field: Field,
  { marks, boxes, supposed }: Shots,
): { readonly [member: string]: Json } => {
  const board = boardOfField(field);
  return {
    marks: namesOf(board, ordered(marks)),
    boxes: byFirst(boxes).map((box) => namesOf(board, box)),
    ...(supposed === true ? { supposed } : {}),
  };
};

/** What a state shows, or undefined where its member is none of the scene's. */
export function shotsOf(options: ShotsOptions, state: State): Shots | undefined {
  const o = object(state[SHOTS], "", [], ["marks", "boxes"], ["supposed"]);
  const marks = readCells(options, o?.marks);
  if (o === undefined || marks === undefined || !Array.isArray(o.boxes)) return undefined;
  const boxes = o.boxes.map((box) => readCells(options, box) ?? []);
  const own = (options.tap === "mark" ? boxes : marks).length === 0;
  const fit = boxes.every((box, i) => isBox(options, box) && apartFrom(box, boxes.slice(0, i)));
  const shown: Shots = { marks, boxes, ...(o.supposed === true ? { supposed: true } : {}) };
  return own && fit && isJson(o, json(options, shown)) ? shown : undefined;
}

/** A square marked, or its mark taken off. */
function mark(options: ShotsOptions, state: State, now: Shots, cell: number): Played<State> {
  if (options.tap !== "mark") return refuse("no-marks");
  const marks = now.marks.includes(cell)
    ? now.marks.filter((other) => other !== cell)
    : [...now.marks, cell];
  return kept(state, SHOTS, json(options, { ...now, marks }));
}

/**
 * A tap on a square for a box: a bare one lays a box from it, across where there is room, else down;
 * one under a box turns the box about its first square, and where it has lain every way takes it off.
 */
function box(options: ShotsOptions, state: State, now: Shots, cell: number): Played<State> {
  if (options.tap !== "box") return refuse("no-boxes");
  const over = now.boxes.find((laid) => laid.includes(cell));
  const others = now.boxes.filter((laid) => laid !== over);
  const ways = boxesAt(options, over?.[0] ?? cell);
  const at = ways.findIndex((way) => String(way) === String(over));
  const next = ways.slice(at + 1).find((way) => apartFrom(way, others));
  if (over === undefined && next === undefined) return refuse("no-room");
  return kept(
    state,
    SHOTS,
    json(options, { ...now, boxes: next === undefined ? others : [...others, next] }),
  );
}

function playShots(options: ShotsOptions, state: State, move: Json): Played<State> {
  const [name, value] = oneMember(move) ?? [];
  if (name === "suppose") {
    const marks = readCells(options, value);
    if (marks === undefined || marks.length === 0) return refuse("not-a-move");
    if (options.tap !== "mark") return refuse("no-marks");
    return kept(state, SHOTS, json(options, { marks, boxes: [], supposed: true }));
  }
  const shown = shotsOf(options, state);
  if (shown === undefined) return refuse("no-board");
  // The learner's own tap makes the marks supposed theirs.
  const now = { marks: shown.marks, boxes: shown.boxes };
  const [cell] = readCells(options, [value]) ?? [];
  if (cell === undefined || (name !== "mark" && name !== "box")) return refuse("not-a-move");
  return name === "mark" ? mark(options, state, now, cell) : box(options, state, now, cell);
}

const wayByOptions = new WeakMap<ShotsOptions, Way>();

/** The solver's own set or laying, tap by tap: a box that lies down takes a second tap to turn. */
function shotsWay(options: ShotsOptions): Way {
  let way = wayByOptions.get(options);
  if (way === undefined) {
    const boxed = boxedOf(options);
    const board = boardOfField(options);
    const named = (cells: Cells): string => namesOf(board, cells)[0] as string;
    const laid: Cells[] = [];
    const boxTaps = (one: Cells): readonly Json[] => {
      const first = one[0] as number;
      const ways = boxesAt(options, first).filter((each) => apartFrom(each, laid));
      laid.push(one);
      const turns = ways.findIndex((each) => String(each) === String(one)) + 1;
      return Array.from({ length: turns }, () => ({ box: named(one) }));
    };
    const moves =
      options.tap === "mark"
        ? (boxed?.sets.found[0] ?? []).map((cell) => ({ mark: named([cell]) }))
        : (boxed?.boxes.found[0] ?? []).flatMap(boxTaps);
    way = wayOf(SHOTS, json(options, { marks: [], boxes: [] }), moves, (state, move) =>
      playShots(options, state, move),
    );
    wayByOptions.set(options, way);
  }
  return way;
}

/** The boxes there from the start, each a box of the board and none over another. */
function readLaid(
  value: unknown,
  field: Field,
  path: string,
  errors: SceneError[],
): readonly Cells[] {
  const laid: Cells[] = [];
  array(value, path, errors, 1, mostCells)?.forEach((one, i) => {
    const cells = readCells(field, one);
    if (cells === undefined || !isBox(field, cells)) {
      errors.push({ path: pointer(path, i), message: "the squares of a box of this board" });
    } else if (!apartFrom(cells, laid)) {
      errors.push({ path: pointer(path, i), message: "a box over another" });
    } else laid.push(cells);
  });
  return byFirst(laid);
}

const squares = (description: string, min: number) =>
  cellsSchema(description, "A square by its name, its row's letter and its column's number.", [
    min,
    mostCells,
  ]);

export const shots: Operation<ShotsOptions> = {
  name: SHOTS,
  schema: {
    options: {
      description:
        "A board of squares that hides a ship, or on which pots stand apart: the learner marks squares, shots or pots, or lays boxes that do not overlap. A box is a line as long as the ship, across or down, or 2 by 2 for a ship round a corner; for pots two squares side by side, or 2 by 2 where they touch not even at a corner, cut off at the board's edge. The sheet is one cell with nothing on it.",
      type: "object",
      properties: {
        rows: {
          description: "How many rows the board has.",
          type: "integer",
          minimum: rowsRange[0],
          maximum: rowsRange[1],
        },
        cols: {
          description: "How many columns it has.",
          type: "integer",
          minimum: colsRange[0],
          maximum: colsRange[1],
        },
        ship: {
          description:
            "The ship hidden: so many squares in a line, across or down, or corner, three squares round a corner.",
          enum: [...ships],
        },
        apart: {
          description:
            "How pots keep apart: sides, no two share a side; corners, they touch not even at a corner.",
          enum: [...aparts],
        },
        tap: {
          description: "What a tap on a square does: mark, a shot or a pot; box, a box from it.",
          enum: [...taps],
        },
        laid: {
          description: "The boxes that lie there from the start and stay; beside marks alone.",
          type: "array",
          items: squares("A box, by its squares.", 1),
          minItems: 1,
          maxItems: mostCells,
        },
        fits: {
          description:
            "Whether the panel shows a ship that still fits, dashed, once as many shots stand as are enough, or an option supposes some.",
          const: true,
        },
      },
      required: ["rows", "cols", "tap"],
      oneOf: [
        {
          description: "A ship hidden on the board.",
          properties: { ship: { description: "The ship." } },
          required: ["ship"],
        },
        {
          description: "Pots that keep apart.",
          properties: { apart: { description: "How they keep apart." } },
          required: ["apart"],
        },
      ],
      not: {
        description: "What a tap that lays boxes, or a board of pots, has no place for.",
        anyOf: [
          {
            description: "Boxes given, or the ship still missed, where the learner lays boxes.",
            properties: { tap: { description: "A tap lays a box.", const: "box" } },
            required: ["tap"],
            anyOf: [
              {
                description: "Boxes given.",
                properties: { laid: { description: "The boxes." } },
                required: ["laid"],
              },
              {
                description: "The ship still missed.",
                properties: { fits: { description: "Whether it is shown." } },
                required: ["fits"],
              },
            ],
          },
          {
            description: "The ship still missed on a board of pots.",
            properties: {
              apart: { description: "How pots keep apart." },
              fits: { description: "Whether it is shown." },
            },
            required: ["apart", "fits"],
          },
        ],
      },
      unevaluatedProperties: false,
    },
    move: {
      description:
        "One of three: a square marked, a shot or a pot, or its mark taken off; a box, laid from a bare square, turned about its first square, or taken off once it has lain every way; or the marks an option supposes, all at once in place of those there.",
      type: "object",
      properties: {
        mark: cellSchema("The square tapped for a shot or a pot."),
        box: cellSchema("The square tapped for a box."),
        suppose: squares("The squares an option marks.", 1),
      },
      minProperties: 1,
      maxProperties: 1,
      unevaluatedProperties: false,
    },
    state: {
      member: SHOTS,
      schema: {
        description:
          "The squares marked and the boxes the learner laid, those of the scene left out.",
        type: "object",
        properties: {
          marks: squares("The squares marked, in reading order.", 0),
          boxes: {
            description: "The boxes laid, by their first squares in reading order.",
            type: "array",
            items: squares("The squares of a box, in reading order.", 1),
            maxItems: mostCells,
          },
          supposed: { description: "The marks are an option's, only supposed.", const: true },
        },
        required: ["marks", "boxes"],
        unevaluatedProperties: false,
      },
    },
  },

  flat: true,
  flatApart: aloneApart(SHOTS),

  read(value, sheet, path, errors) {
    const before = errors.length;
    const o = object(
      value,
      path,
      errors,
      ["rows", "cols", "tap"],
      ["ship", "apart", "laid", "fits"],
    );
    checkAloneSheet(sheet, path, errors);
    if (o === undefined) return undefined;
    const at = (name: string): string => pointer(path, name);
    const rows = integer(o.rows, at("rows"), errors, ...rowsRange);
    const cols = integer(o.cols, at("cols"), errors, ...colsRange);
    const tap = string(o.tap, at("tap"), errors, taps, `one of ${taps.join(", ")}`);
    const ship = ships.find((one) => one === o.ship);
    const apart = aparts.find((one) => one === o.apart);
    if (o.ship !== undefined && ship === undefined) {
      errors.push({ path: at("ship"), message: `one of ${ships.join(", ")}` });
    }
    if (o.apart !== undefined && apart === undefined) {
      errors.push({ path: at("apart"), message: `one of ${aparts.join(", ")}` });
    }
    if ((o.ship === undefined) === (o.apart === undefined)) {
      errors.push({ path, message: "a ship, or how pots keep apart, one of them" });
    }
    if (o.fits !== undefined && (o.fits !== true || ship === undefined || tap === "box")) {
      errors.push({ path: at("fits"), message: "true beside a ship and its shots, or left out" });
    }
    if (o.laid !== undefined && tap === "box") {
      errors.push({
        path: at("laid"),
        message: "beside boxes the learner lays: none are laid first",
      });
    }
    if (errors.length > before || rows === undefined || cols === undefined) return undefined;
    const field: Field = {
      rows,
      cols,
      ...(ship === undefined ? {} : { ship }),
      ...(apart === undefined ? {} : { apart }),
    };
    const laid = o.laid === undefined ? [] : readLaid(o.laid, field, at("laid"), errors);
    const options: ShotsOptions = {
      ...field,
      tap: tap as ShotsOptions["tap"],
      laid,
      ...(o.fits === true ? { fits: true } : {}),
    };
    if (options.fits === true && boxedOf(options) === undefined) {
      errors.push({ path: at("fits"), message: unproved(options) });
    }
    return errors.length > before ? undefined : options;
  },

  bind: bindAlone,

  start: (_sheet, options) => json(options, { marks: [], boxes: [] }),

  play: (_sheet, options, state, move) => playShots(options, state, move),

  // A supposition is no step of the learner's own way, so the search tries none.
  moves(_sheet, options, state): readonly Json[] {
    const now = shotsOf(options, state);
    if (now === undefined) return [];
    const cells = options.rows * options.cols;
    if (options.tap === "box" || cells > everySet) {
      return onWay(shotsWay(options), json(options, now));
    }
    const bare = Array.from({ length: cells }, (_, cell) => cell).filter(
      (cell) => !now.marks.includes(cell),
    );
    return namesOf(boardOfField(options), bare).map((name) => ({ mark: name }));
  },
};

/** Why a board has no number: no ship fits, or its boxes do not settle it. */
const unproved = (field: Field): string =>
  Array.from({ length: field.rows * field.cols }, (_, at) => boxesAt(field, at)).flat().length === 0
    ? "no ship of this length fits on the board"
    : "the boxes that fit on this board ask for fewer shots than any set that is sure, so they prove no number";

const asked = ["fewest", "boxes", "most"] as const;

export interface ShotsValueOptions {
  readonly shots?: ShotsOptions;
  readonly of: (typeof asked)[number];
}

/** The fewest shots sure to hit the ship, the most pots, or how many boxes prove it. */
export const shotsValue: Goal<ShotsValueOptions> = {
  name: "shots_value",
  schema: {
    description:
      "The fewest shots that are sure to hit the ship, the most pots that stand apart, or how many boxes prove it: the most that fit on a ship's board with none over another, the fewest that cover a board of pots. The key is proved by the boxes and by a set that reaches it, and refused where no set does. A state meets it by any such set or boxes, of so many; the witness lists every one where a lesson's step may, 64 at most. The scene allows the operation shots.",
    type: "object",
    properties: {
      of: {
        description:
          "What is asked: fewest, the shots on a ship's board; most, the pots; boxes, those that prove either.",
        enum: [...asked],
      },
    },
    required: ["of"],
    unevaluatedProperties: false,
  },
  read(value, _sheet, path, errors, operations) {
    const before = errors.length;
    const o = object(value, path, errors, ["of"]);
    if (!operations.has(SHOTS)) {
      errors.push({ path, message: "the scene allows no operation shots, so it has no board" });
    }
    if (o === undefined) return undefined;
    const at = pointer(path, "of");
    const of = string(o.of, at, errors, asked, `one of ${asked.join(", ")}`);
    const options = operations.get(SHOTS) as ShotsOptions | undefined;
    if (options !== undefined && of !== undefined) {
      if (of === (options.ship === undefined ? "fewest" : "most")) {
        errors.push({ path: at, message: "fewest is asked of shots, and most of pots" });
      } else if ((of === "boxes") !== (options.tap === "box")) {
        errors.push({
          path: at,
          message: "boxes are asked where a tap lays them, shots and pots where it marks a square",
        });
      } else if (boxedOf(options) === undefined)
        errors.push({ path: at, message: unproved(options) });
    }
    if (errors.length > before || of === undefined) return undefined;
    const read = { of: of as ShotsValueOptions["of"] };
    return options === undefined ? read : { ...read, shots: options };
  },
  meets(_sheet, { shots: options, of }, state) {
    const shown = options === undefined ? undefined : shotsOf(options, state);
    const boxed = options === undefined ? undefined : boxedOf(options);
    if (options === undefined || shown === undefined || boxed === undefined) return false;
    const { marks, boxes } = shown;
    if (of === "boxes") {
      const covers =
        options.ship !== undefined || boxes.flat().length === options.rows * options.cols;
      return covers && boxes.length * boxed.each === boxed.key;
    }
    return (
      marks.length === boxed.key &&
      (options.ship === undefined
        ? touching(options, marks).length === 0
        : survivor(options, new Set(marks)) === undefined)
    );
  },
  asks(_sheet, { shots: options, of }) {
    const field = options as ShotsOptions;
    const { key, each, boxes, sets } = boxedOf(field) as NonNullable<ReturnType<typeof boxedOf>>;
    const board = boardOfField(field);
    const laying = (one: readonly Cells[]): Json => one.map((cells) => namesOf(board, cells));
    const set = (one: Cells): Json => namesOf(board, one);
    const [first] = boxes.found as readonly [readonly Cells[]];
    const witness = { each, boxes: laying(first), set: set(sets.found[0] as Cells) };
    return of === "boxes"
      ? { key: "value", value: key / each, witness: { ...witness, ...rightJson(boxes, laying) } }
      : { key: "value", value: key, witness: { ...witness, ...rightJson(sets, set) } };
  },
};
