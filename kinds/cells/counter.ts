// The counter of a table of numbers: a piece that counts on or back along the table's numbers by a
// step the scene gives, so a step past a row's end goes on into the next row, as the numbers do.
// It lands on no hole and counts past one, as a number cut out is still counted. Its goals count
// the numbers of a range it stands on, and ask the greatest number it never stands on.
import { array, integer, object, pointer } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import type { Goal, Operation } from "./operation.js";
import {
  cellAt,
  cellName,
  maxNumber,
  maxSide,
  readCell,
  readTable,
  type Sheet,
  type State,
} from "./sheet.js";

export interface CounterOptions {
  /** The cell the counter starts on, by its index. */
  readonly cell: number;
  /** The steps it counts by, each a whole number of cells, back where it is below 0. */
  readonly steps: readonly number[];
}

const member = "counter_at";

/** The longest step: from the first cell of the largest sheet to its last. */
const longest = maxSide * maxSide - 1;

function refuse(reason: string): Played<State> {
  return { ok: false, reason };
}

/**
 * The cell a state puts the counter on, or undefined where its member is no cell of the sheet, or a
 * hole: a state reported from outside the kind may hold one, and then the counter stands nowhere.
 */
function where(sheet: Sheet, state: State): number | undefined {
  const value = state[member];
  const cell = typeof value === "string" ? cellAt(sheet, value) : undefined;
  return cell === undefined || sheet.holes.has(cell) ? undefined : cell;
}

/** The cells one step takes the counter to, in reading order: on the sheet, and no hole. */
function next(sheet: Sheet, steps: readonly number[], from: number): number[] {
  const cells = new Set<number>();
  for (const step of steps) {
    const to = from + step;
    if (to >= 0 && to < sheet.rows * sheet.cols && !sheet.holes.has(to)) {
      cells.add(to);
    }
  }
  return [...cells].sort((a, b) => a - b);
}

export const counter: Operation<CounterOptions> = {
  name: "counter",
  schema: {
    options: {
      description:
        "A counter on a table of numbers, which counts on or back along the numbers by the steps given, past a row's end into the next row; it lands on no hole and counts past one.",
      type: "object",
      properties: {
        cell: {
          description: "The cell the counter stands on at the scene's start, not a hole.",
          $ref: "#/$defs/cell",
        },
        steps: {
          description:
            "The steps the counter counts by, each a count of numbers, on where it is above 0 and back where it is below; none given twice.",
          type: "array",
          items: {
            description: "A step: a count of numbers, on or back.",
            type: "integer",
            minimum: -longest,
            maximum: longest,
            not: { const: 0 },
          },
          minItems: 1,
          uniqueItems: true,
        },
      },
      required: ["cell", "steps"],
      unevaluatedProperties: false,
    },
    move: {
      description: "A move of the counter by one of its steps, to the cell it lands on.",
      type: "object",
      properties: { to: { description: "The cell the counter goes to.", $ref: "#/$defs/cell" } },
      required: ["to"],
      unevaluatedProperties: false,
    },
    state: {
      member,
      schema: { description: "The cell the counter stands on.", $ref: "#/$defs/cell" },
    },
  },

  read(value, sheet, path, errors): CounterOptions | undefined {
    const before = errors.length;
    const o = object(value, path, errors, ["cell", "steps"]);
    if (o === undefined) {
      return undefined;
    }
    readTable(sheet, path, errors, "a counter counts along them");
    const at = pointer(path, "cell");
    const cell = readCell(sheet, o.cell, at, errors);
    if (cell !== undefined && sheet.holes.has(cell)) {
      errors.push({ path: at, message: "a hole: the counter stands on no hole" });
    }
    const stepsPath = pointer(path, "steps");
    const steps: number[] = [];
    array(o.steps, stepsPath, errors, 1)?.forEach((item, i) => {
      const step = integer(item, pointer(stepsPath, i), errors, -longest, longest);
      if (step === 0) {
        errors.push({ path: pointer(stepsPath, i), message: "a step of no number moves nothing" });
      } else if (step !== undefined && steps.includes(step)) {
        errors.push({ path: pointer(stepsPath, i), message: "a step given twice" });
      } else if (step !== undefined) {
        steps.push(step);
      }
    });
    return errors.length > before || cell === undefined ? undefined : { cell, steps };
  },

  start: (sheet: Sheet, options: CounterOptions): Json => cellName(sheet, options.cell),

  play(sheet: Sheet, options: CounterOptions, state: State, move: Json): Played<State> {
    const errors: SceneError[] = [];
    const o = object(move, "", errors, ["to"]);
    const to = o === undefined ? undefined : readCell(sheet, o.to, "/to", errors);
    // A member besides the cell is no move of the counter: object() names it and still gives the rest.
    if (to === undefined || errors.length > 0) {
      return refuse("no-cell");
    }
    const from = where(sheet, state);
    if (from === undefined) {
      return refuse("no-piece");
    }
    if (sheet.holes.has(to)) {
      return refuse("hole");
    }
    return options.steps.includes(to - from)
      ? { ok: true, state: { ...state, [member]: cellName(sheet, to) } }
      : refuse("not-its-move");
  },

  moves(sheet: Sheet, options: CounterOptions, state: State): readonly Json[] {
    const from = where(sheet, state);
    return from === undefined
      ? []
      : next(sheet, options.steps, from).map((to) => ({ to: cellName(sheet, to) }));
  },
};

/**
 * The counter's parameters as a goal of it reads them: refused where the scene allows no counter,
 * or another operation beside it, since the goal's states are to be the counter's cells.
 */
function counterOf(
  path: string,
  errors: SceneError[],
  operations: ReadonlyMap<string, unknown>,
  what: string,
): CounterOptions | undefined {
  if (!operations.has(counter.name)) {
    errors.push({ path, message: `the scene allows no operation counter, so ${what}` });
    return undefined;
  }
  const options = operations.get(counter.name) as CounterOptions | undefined;
  // Where the counter's own parameters, or another operation's, do not read, the scene is refused
  // for them alone.
  const others = [...operations]
    .filter(([named, read]) => named !== counter.name && read !== undefined)
    .map(([named]) => named);
  if (options !== undefined && others.length > 0) {
    errors.push({
      path,
      message: `the scene allows ${others.join(", ")} beside counter: the goal's states are to be the counter's cells`,
    });
  }
  return options;
}

export interface CounterInOptions {
  readonly least: number;
  readonly most: number;
}

const bound = (description: string) => ({
  description,
  type: "integer",
  minimum: 0,
  maximum: maxNumber,
});

/** The counter stands on a number from least to most; the key counts those cells. */
export const counterIn: Goal<CounterInOptions> = {
  name: "counter_in",
  schema: {
    description:
      "The counter stands on a number from least to most; the key counts the cells of those numbers it reaches. The scene allows the operation counter alone, so that its states are the counter's cells.",
    type: "object",
    properties: {
      least: bound("The least number counted; the table's first by default."),
      most: bound("The greatest number counted; the table's last by default."),
    },
    unevaluatedProperties: false,
  },
  read(value, _sheet, path, errors, operations) {
    const before = errors.length;
    const o = object(value, path, errors, [], ["least", "most"]);
    const least =
      o?.least === undefined ? 0 : integer(o.least, pointer(path, "least"), errors, 0, maxNumber);
    const most =
      o?.most === undefined
        ? maxNumber
        : integer(o.most, pointer(path, "most"), errors, 0, maxNumber);
    if (least !== undefined && most !== undefined && least > most) {
      errors.push({ path: pointer(path, "least"), message: "no more than the greatest number" });
    }
    counterOf(path, errors, operations, "nothing stands on a number");
    return errors.length > before || least === undefined || most === undefined
      ? undefined
      : { least, most };
  },
  meets(sheet: Sheet, goal: CounterInOptions, state: State) {
    const cell = where(sheet, state);
    const number = cell === undefined ? undefined : (sheet.first as number) + cell;
    return number !== undefined && number >= goal.least && number <= goal.most;
  },
  asks: () => ({ key: "count" }),
};

export interface MissedOptions {
  /** The cells the counter ever stands on from its start, by their indices. */
  readonly reached: ReadonlySet<number>;
}

/**
 * The greatest number the counter never stands on, a sum its steps never make: a state meets the
 * goal where the counter stands on the number right after such a number, which is its measure.
 * The table has no hole, and the counter stands on its last number, so the number after the
 * greatest one missed is one it stands on; that every number past the table is a sum too, a row of
 * numbers reached whole at the width of the least step shows, as a statement's table does.
 */
export const counterMissed: Goal<MissedOptions> = {
  name: "counter_missed",
  schema: {
    description:
      "The counter stands on the number right after one it never stands on from its start; the key is the greatest number it never stands on, read before a number it does. The scene allows the operation counter alone, on a table with no hole whose last number the counter stands on.",
    type: "object",
    unevaluatedProperties: false,
  },
  read(value, sheet, path, errors, operations) {
    const before = errors.length;
    object(value, path, errors, []);
    const options = counterOf(path, errors, operations, "no number is missed");
    if (sheet.holes.size > 0) {
      errors.push({ path, message: "a table with holes: a number cut out is no sum missed" });
    }
    if (errors.length > before) {
      return undefined;
    }
    // Where the counter's own parameters do not read, the scene is refused for them alone.
    const start = options === undefined ? [] : [options.cell];
    const reached = new Set(start);
    for (let layer = start; options !== undefined && layer.length > 0; ) {
      const found: number[] = [];
      for (const from of layer) {
        for (const to of next(sheet, options.steps, from)) {
          if (!reached.has(to)) {
            reached.add(to);
            found.push(to);
          }
        }
      }
      layer = found;
    }
    // Where the counter stands on the table's last number, the number after the greatest one it
    // misses is one it stands on, so a state meets the goal with that measure.
    if (options !== undefined && !reached.has(sheet.rows * sheet.cols - 1)) {
      errors.push({
        path,
        message:
          "the counter never stands on the table's last number: the greatest missed is past it",
      });
      return undefined;
    }
    return { reached };
  },
  meets(sheet: Sheet, goal: MissedOptions, state: State) {
    const cell = where(sheet, state);
    return cell !== undefined && cell > 0 && !goal.reached.has(cell - 1);
  },
  asks: (sheet: Sheet) => ({
    key: "max",
    measure: (state: State) => (sheet.first as number) + (where(sheet, state) as number) - 1,
  }),
};
