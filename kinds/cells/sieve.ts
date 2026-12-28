// The sieve of a table of numbers: the numbers counted out by a width the scene gives, each number
// that leaves another remainder than the one given crossed out, as a statement counts things out
// in twos or in threes with one left over; or, where the scene sieves primes, each number a width
// goes into crossed out but the width itself, and 1 from the start. What a state keeps is which
// widths were counted out, since the numbers crossed out follow from them; the goal asks the least
// number left.
import { array, integer, isObject, object, pointer } from "../../cores/json.js";
import type { Json, Played } from "../../cores/kind.js";
import type { Goal, Operation } from "./operation.js";
import { maxNumber, readTable, type Sheet, type State } from "./sheet.js";

export interface SieveOptions {
  /** The widths the numbers may be counted out by, in the scene's order. */
  readonly by: readonly number[];
  /** The remainder a number left keeps, less than every width. */
  readonly left: number;
  /** Whether primes are sieved: a width stays itself, though it goes into itself. */
  readonly primes?: true;
}

const member = "sieve";

function refuse(reason: string): Played<State> {
  return { ok: false, reason };
}

/**
 * The widths the state has counted out by, ascending, or undefined where its member is no such
 * list of the scene's widths: a state reported from outside the kind may hold one.
 */
export function countedOf(options: SieveOptions, state: State): readonly number[] | undefined {
  const value = state[member];
  if (!Array.isArray(value)) {
    return undefined;
  }
  const widths = value as readonly unknown[];
  const ok = widths.every(
    (width, i) =>
      typeof width === "number" &&
      options.by.includes(width) &&
      (i === 0 || (widths[i - 1] as number) < width),
  );
  return ok ? (widths as readonly number[]) : undefined;
}

/** Whether a number is left, not crossed out by any width counted out. */
export function isLeft(options: SieveOptions, counted: readonly number[], number: number): boolean {
  if (options.primes === true) {
    return number > 1 && counted.every((width) => number === width || number % width !== 0);
  }
  return counted.every((width) => number % width === options.left);
}

export const sieve: Operation<SieveOptions> = {
  name: "sieve",
  schema: {
    options: {
      description:
        "The numbers of a table of numbers counted out by a width, as things are counted out in twos or threes: each number whose remainder by the width is not left is crossed out, or, of a sieve of primes, each the width goes into but itself.",
      type: "object",
      properties: {
        by: {
          description:
            "The widths the numbers may be counted out by, each a number of the table on no hole, which a tap counts out by, or, of a sieve of primes, one below the table's first, which has no cell to tap; none given twice.",
          type: "array",
          items: {
            description: "A width, a count of numbers.",
            type: "integer",
            minimum: 2,
            maximum: maxNumber,
          },
          minItems: 1,
          uniqueItems: true,
        },
        left: {
          description:
            "The remainder a number keeps, by each width counted out, to be left; 0 by default, and less than every width.",
          type: "integer",
          minimum: 0,
          maximum: maxNumber,
        },
        primes: {
          description:
            "Whether primes are sieved: a number a width counted out goes into is crossed out but the width itself, and 1 from the start; with no left.",
          const: true,
        },
      },
      required: ["by"],
      not: {
        properties: {
          left: { description: "The remainder left." },
          primes: { description: "Whether primes are sieved." },
        },
        required: ["left", "primes"],
      },
      unevaluatedProperties: false,
    },
    move: {
      description: "The numbers counted out by one of the widths.",
      type: "object",
      properties: {
        by: {
          description: "The width.",
          type: "integer",
          minimum: 2,
          maximum: maxNumber,
        },
      },
      required: ["by"],
      unevaluatedProperties: false,
    },
    state: {
      member,
      schema: {
        description: "The widths the numbers have been counted out by, ascending.",
        type: "array",
        items: { description: "A width.", type: "integer", minimum: 2, maximum: maxNumber },
        uniqueItems: true,
      },
    },
  },

  read(value, sheet, path, errors): SieveOptions | undefined {
    const before = errors.length;
    const o = object(value, path, errors, ["by"], ["left", "primes"]);
    if (o === undefined) {
      return undefined;
    }
    const first = readTable(sheet, path, errors, "a sieve counts them out");
    const byPath = pointer(path, "by");
    const by: number[] = [];
    // The learner counts out by a width by a tap on its number, so the table holds it. The primes
    // that sieve a table begun late, as 91 to 99, lie before it: such a table is read, not tapped.
    const onTable = (width: number) =>
      first === undefined ||
      (o.primes === true && width < first) ||
      (width >= first &&
        width < first + sheet.rows * sheet.cols &&
        !sheet.holes.has(width - first));
    array(o.by, byPath, errors, 1)?.forEach((item, i) => {
      const width = integer(item, pointer(byPath, i), errors, 2, maxNumber);
      if (width !== undefined && by.includes(width)) {
        errors.push({ path: pointer(byPath, i), message: "a width given twice" });
      } else if (width !== undefined && !onTable(width)) {
        errors.push({
          path: pointer(byPath, i),
          message: "a number of the table, no hole: a tap on it counts out by it",
        });
      } else if (width !== undefined) {
        by.push(width);
      }
    });
    const leftPath = pointer(path, "left");
    const left = o.left === undefined ? 0 : integer(o.left, leftPath, errors, 0, maxNumber);
    if (left !== undefined && by.some((width) => left >= width)) {
      errors.push({ path: leftPath, message: "less than every width: no remainder reaches it" });
    }
    const primesPath = pointer(path, "primes");
    const primes = o.primes === true;
    if (o.primes !== undefined && !primes) {
      errors.push({ path: primesPath, message: "true, or left out" });
    } else if (primes && o.left !== undefined) {
      errors.push({
        path: primesPath,
        message: "no primes beside left: a prime leaves any remainder",
      });
    }
    if (errors.length > before || left === undefined) return undefined;
    return { by, left, ...(primes ? { primes } : {}) };
  },

  start: (): Json => [],

  play(_sheet: Sheet, options: SieveOptions, state: State, move: Json): Played<State> {
    const width = isObject(move) && Object.keys(move).length === 1 ? move.by : undefined;
    if (typeof width !== "number" || !options.by.includes(width)) {
      return refuse("no-width");
    }
    const counted = countedOf(options, state);
    if (counted === undefined) {
      return refuse("no-sieve");
    }
    if (counted.includes(width)) {
      return refuse("counted");
    }
    return {
      ok: true,
      state: { ...state, [member]: [...counted, width].sort((a, b) => a - b) },
    };
  },

  moves(_sheet: Sheet, options: SieveOptions, state: State): readonly Json[] {
    const counted = countedOf(options, state);
    return counted === undefined
      ? []
      : options.by.filter((width) => !counted.includes(width)).map((width) => ({ by: width }));
  },
};

export interface SieveLeastOptions {
  readonly sieve: SieveOptions;
  /** The number the numbers counted lie above; -1 where any number counts. */
  readonly above: number;
}

/** The least number of the table left above the goal's, none on a hole; undefined where none is. */
function leastLeft(sheet: Sheet, goal: SieveLeastOptions, state: State): number | undefined {
  const counted = countedOf(goal.sieve, state);
  if (counted === undefined) {
    return undefined;
  }
  const first = sheet.first as number;
  for (let cell = Math.max(0, goal.above + 1 - first); cell < sheet.rows * sheet.cols; cell++) {
    if (!sheet.holes.has(cell) && isLeft(goal.sieve, counted, first + cell)) {
      return first + cell;
    }
  }
  return undefined;
}

/**
 * A number of the table above the goal's is left; the key is the greatest of the least such
 * number, which each width counted out raises or leaves as it was.
 */
export const sieveLeast: Goal<SieveLeastOptions> = {
  name: "sieve_least",
  schema: {
    description:
      "A number of the table above the given one is left, none on a hole; the key is the greatest the least such number grows to as the widths are counted out. The scene allows the operation sieve, and a number of the table is left once every width is counted out.",
    type: "object",
    properties: {
      above: {
        description: "The number the numbers left lie above; any number of the table by default.",
        type: "integer",
        minimum: 0,
        maximum: maxNumber,
      },
    },
    unevaluatedProperties: false,
  },
  read(value, sheet, path, errors, operations) {
    const before = errors.length;
    const o = object(value, path, errors, [], ["above"]);
    const above =
      o?.above === undefined ? -1 : integer(o.above, pointer(path, "above"), errors, 0, maxNumber);
    if (!operations.has(sieve.name)) {
      errors.push({ path, message: "the scene allows no operation sieve, so nothing is left" });
    }
    // Where the sieve's own parameters do not read, the scene is refused for them alone.
    const options = (operations.get(sieve.name) as SieveOptions | undefined) ?? { by: [], left: 0 };
    if (errors.length > before || above === undefined) {
      return undefined;
    }
    const goal = { sieve: options, above };
    // Each width counted out leaves the least number as it was or raises it, so the key is the
    // least number left once every width is: on the table, or the key would be another.
    const all = { marks: {}, [member]: [...options.by].sort((a, b) => a - b) };
    // A sheet with no numbers is the sieve's own error.
    if (sheet.first !== undefined && leastLeft(sheet, goal, all) === undefined) {
      errors.push({
        path,
        message: "no number of the table above it is left once every width is counted out",
      });
      return undefined;
    }
    return goal;
  },
  meets: (sheet: Sheet, goal: SieveLeastOptions, state: State) =>
    leastLeft(sheet, goal, state) !== undefined,
  asks: (sheet: Sheet, goal: SieveLeastOptions) => ({
    key: "max",
    measure: (state: State) => leastLeft(sheet, goal, state) as number,
  }),
};
