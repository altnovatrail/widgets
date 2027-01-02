// The operation zero: a row of numbers that begins below zero and runs through it, each the same
// step on from the last. A number and the one as far on the other side make 0, so a pair is put out
// together and the row's sum is what stands past the partner of its first number: the tail. The row
// is led on a number at a time, so "from −3 on, the sum 15" ends at 6. The key is counted by the
// tail, never by adding the row up. A long row is drawn with its middle left out, and all its pairs
// go out at once: one by one they would be a state for each way of choosing them.
import { divideWithRemainder } from "../../cores/arith.js";
import { integer, object, pointer, string } from "../../cores/json.js";
import type { Ask, Json, SceneError } from "../../cores/kind.js";
import {
  aloneRules,
  askedOf,
  isWhole,
  kept,
  oneMember,
  readSwitch,
  refuse,
  sumOf,
  switchSchema,
} from "./alone.js";
import type { Line, State } from "./line.js";
import type { Goal, Operation } from "./operation.js";

/** The name of the operation and of the member of the state it keeps. */
export const ZERO = "zero";

/** The least number a row begins with, the longest step, and the most numbers a row has. */
export const leastFirst = -50;
export const mostBy = 10;
export const mostRow = 60;
/** The most numbers of a row drawn whole, and the most a longer one has past the partner of its first. */
export const mostWhole = 12;
export const mostTail = 3;

/** How a fork's option counts the row's numbers: each, each but the zero, or the tail alone. */
export const counts = ["all", "no-zero", "tail"] as const;
export type Counted = (typeof counts)[number];

export interface ZeroOptions {
  /** The first number, below zero. */
  readonly first: number;
  /** How much each number is more than the last. */
  readonly by: number;
  /** How many numbers the row has at the start, and how many it has room for. */
  readonly places: number;
  readonly room: number;
  /** Whether the panel writes the row's sum. */
  readonly write: boolean;
}

/** The row at a state: how many numbers it has, which pairs are out, each by its number above zero. */
export interface Row {
  readonly places: number;
  readonly out: readonly number[];
  readonly counted?: Counted;
}

/** The numbers of a row of so many places. */
export const numbersOf = ({ first, by }: ZeroOptions, places: number): readonly number[] =>
  Array.from({ length: places }, (_, i) => first + i * by);

/** How many numbers the row has up to the partner of its first, which every row of the kind reaches. */
const paired = ({ first, by }: Pick<ZeroOptions, "first" | "by">): number =>
  divideWithRemainder(-2 * first, by).quotient + 1;

/** The numbers above zero that have a partner below it, the nearest to zero first. */
export const partners = (options: ZeroOptions): readonly number[] =>
  numbersOf(options, paired(options)).filter((n) => n > 0);

/** The numbers of a row past the partner of its first, which no number below zero cancels. */
export const tailOf = (options: ZeroOptions, places: number): readonly number[] =>
  numbersOf(options, places).slice(paired(options));

/** Whether the row leaves its middle out of the picture, and its pairs go out all at once. */
export const isLong = ({ room }: ZeroOptions): boolean => room > mostWhole;

/** The row at a state, or undefined where its member is none of the scene's. */
export function rowOf(options: ZeroOptions, state: State): Row | undefined {
  const o = state[ZERO] as Partial<Row> | undefined;
  if (o === undefined || o === null || !isWhole(o.places, options.places, options.room)) {
    return undefined;
  }
  const all = partners(options);
  const out = Array.isArray(o.out) ? all.filter((n) => o.out?.includes(n)) : [];
  const counted = counts.find((name) => name === o.counted);
  return { places: o.places, out, ...(counted === undefined ? {} : { counted }) };
}

const written = ({ places, out, counted }: Row): Json => ({
  places,
  out: [...out],
  ...(counted === undefined ? {} : { counted }),
});

const wholeNumber = (description: string, minimum: number, maximum: number) => ({
  description,
  type: "integer",
  minimum,
  maximum,
});

const rowPlaces = (description: string) => wholeNumber(description, 3, mostRow);

export const zero: Operation<ZeroOptions> = {
  name: ZERO,
  schema: {
    options: {
      description: `A row of numbers that begins below zero and reaches at least the partner of its first number, as far on the other side. A row with room for more than ${mostWhole} numbers is drawn with its middle left out and has at most ${mostTail} past that partner.`,
      type: "object",
      properties: {
        first: wholeNumber("The first number.", leastFirst, -1),
        by: wholeNumber(
          "How much each number is more than the last, a step that lands on the partner of the first; 1 where left out.",
          1,
          mostBy,
        ),
        places: rowPlaces("How many numbers the row has at the start."),
        room: rowPlaces(
          "How many numbers the row may be led on to, the start's where left out: then it is not led on.",
        ),
        write: switchSchema(
          "Whether the panel writes the row's sum, in place of a question left open.",
        ),
      },
      required: ["first", "places"],
      unevaluatedProperties: false,
    },
    move: {
      description:
        "One of four: a pair put out or brought back, by its number above zero; all the pairs of a long row at once; the row led on by a number or its last taken off; or a row as a fork's option counts it.",
      type: "object",
      properties: {
        pair: wholeNumber("The number above zero of the pair.", 1, -leastFirst),
        pairs: { description: "All the pairs, of a long row.", enum: ["out", "back"] },
        end: { description: "One number more, or the last one less.", enum: ["more", "less"] },
        suppose: {
          description: "The row of so many numbers, and which of them the option counts.",
          type: "object",
          properties: {
            places: rowPlaces("How many numbers the row has."),
            count: {
              description:
                "Which numbers are counted: all; each but the zero, no-zero; or those no number below zero cancels, tail, the pairs put out.",
              enum: [...counts],
            },
          },
          required: ["places", "count"],
          unevaluatedProperties: false,
        },
      },
      minProperties: 1,
      maxProperties: 1,
      unevaluatedProperties: false,
    },
    state: {
      member: ZERO,
      schema: {
        description: "The row now.",
        type: "object",
        properties: {
          places: rowPlaces("How many numbers the row has."),
          out: {
            description: "The pairs put out, each by its number above zero, in ascending order.",
            type: "array",
            items: wholeNumber("The number above zero.", 1, -leastFirst),
            maxItems: -leastFirst,
            uniqueItems: true,
          },
          counted: {
            description: "Which numbers a fork's option counts, where one is supposed.",
            enum: [...counts],
          },
        },
        required: ["places", "out"],
        unevaluatedProperties: false,
      },
    },
  },
  scene: aloneRules(ZERO),

  read(value: unknown, _line: Line, path: string, errors: SceneError[]) {
    const before = errors.length;
    const o = object(value, path, errors, ["first", "places"], ["by", "room", "write"]);
    if (o === undefined) return undefined;
    const first = integer(o.first, pointer(path, "first"), errors, leastFirst, -1);
    const by = o.by === undefined ? 1 : integer(o.by, pointer(path, "by"), errors, 1, mostBy);
    const places = integer(o.places, pointer(path, "places"), errors, 3, mostRow);
    const room =
      o.room === undefined ? places : integer(o.room, pointer(path, "room"), errors, 3, mostRow);
    const write = readSwitch(o.write, pointer(path, "write"), errors);
    if (first === undefined || by === undefined || places === undefined || room === undefined) {
      return undefined;
    }
    if (divideWithRemainder(-2 * first, by).remainder !== 0) {
      errors.push({
        path: pointer(path, "by"),
        message: `a step that lands on ${-first}, the partner of ${first}`,
      });
      return undefined;
    }
    const partner = paired({ first, by });
    if (places < partner) {
      errors.push({
        path: pointer(path, "places"),
        message: `at least ${partner} numbers, as far as ${-first}, the partner of the first`,
      });
    }
    if (room < places) {
      errors.push({ path: pointer(path, "room"), message: `room for its ${places} numbers` });
    }
    if (room > mostWhole && room > partner + mostTail) {
      errors.push({
        path: pointer(path, o.room === undefined ? "places" : "room"),
        message: `at most ${partner + mostTail} numbers of a row drawn with its middle left out, ${mostTail} past ${-first}`,
      });
    }
    return errors.length > before ? undefined : { first, by, places, room, write };
  },

  start: (_line: Line, { places }: ZeroOptions): Json => written({ places, out: [] }),

  play(_line: Line, options: ZeroOptions, state: State, move: Json) {
    const [name, held] = oneMember(move) ?? [];
    const row = rowOf(options, state);
    if (row === undefined) return refuse("no-row");
    const { places, out } = row;
    const all = partners(options);
    const keep = (next: Row) => kept(state, ZERO, written(next));
    if (name === "pair" && typeof held === "number") {
      if (!all.includes(held)) return refuse("no-partner");
      if (isLong(options)) return refuse("all-at-once");
      const now = out.includes(held)
        ? out.filter((n) => n !== held)
        : all.filter((n) => n === held || out.includes(n));
      return keep({ places, out: now });
    }
    if (name === "pairs" && (held === "out" || held === "back")) {
      if (!isLong(options)) return refuse("one-by-one");
      if (out.length > 0 === (held === "out")) return refuse(`pairs-${held}`);
      return keep({ places, out: held === "out" ? all : [] });
    }
    if (name === "end" && (held === "more" || held === "less")) {
      if (options.room === options.places) return refuse("no-end");
      const next = held === "more" ? places + 1 : places - 1;
      if (next > options.room) return refuse("row-full");
      return next < options.places ? refuse("row-given") : keep({ places: next, out });
    }
    if (name === "suppose") {
      const o = object(held, "", [], ["places", "count"]);
      const counted = counts.find((one) => one === o?.count);
      if (counted === undefined || Object.keys(o ?? {}).length !== 2) return refuse("not-a-move");
      const rows = o?.places;
      if (!isWhole(rows, options.places, options.room)) return refuse("no-row");
      return keep({ places: rows, out: counted === "tail" ? all : [], counted });
    }
    return refuse("not-a-move");
  },

  // A supposition is a fork's, no step of the learner's own way, so the search tries none.
  moves(_line: Line, options: ZeroOptions, state: State): readonly Json[] {
    const row = rowOf(options, state);
    if (row === undefined) return [];
    return [
      ...(isLong(options)
        ? [{ pairs: row.out.length > 0 ? "back" : "out" }]
        : partners(options).map((pair) => ({ pair }))),
      ...(row.places < options.room ? [{ end: "more" }] : []),
      ...(row.places > options.places ? [{ end: "less" }] : []),
    ];
  },
};

const asked = ["sum", "last", "count"] as const;

export interface ZeroValueOptions {
  readonly of: (typeof asked)[number];
  /** How many numbers the row has in the end, and what they make. */
  readonly places: number;
  readonly sum: number;
  readonly row: ZeroOptions;
}

/** How many numbers a row has whose sum is told: what the tail past the partners makes, one more at a time. */
function placesFor(row: ZeroOptions, sum: number): number | undefined {
  for (let places = row.places + 1; places <= row.room; places++) {
    if (sumOf(tailOf(row, places)) === sum) return places;
  }
  return undefined;
}

/** The sum of a row through zero, or its last number or how many it has where its sum is told. */
export const zeroValue: Goal<ZeroValueOptions> = {
  name: "zero_value",
  schema: {
    description:
      "What the row comes to, a whole number: its sum, met once every pair is out; or, the sum told, its last number or how many numbers it has, met by the row led on so far. The scene allows the operation zero.",
    type: "object",
    properties: {
      of: { description: "What is asked of the row.", enum: [...asked] },
      sum: wholeNumber("The sum told, where last or count is asked.", 0, 10_000),
    },
    required: ["of"],
    unevaluatedProperties: false,
  },
  read(value, _line, path, errors, _counters, operations) {
    const before = errors.length;
    const o = object(value, path, errors, ["of"], ["sum"]);
    const row = askedOf<ZeroOptions>(ZERO, operations, path, errors);
    if (o === undefined) return undefined;
    const ofPath = pointer(path, "of");
    const of = string(o.of, ofPath, errors, asked, `one of ${asked.join(", ")}`);
    const sumPath = pointer(path, "sum");
    const sum = o.sum === undefined ? undefined : integer(o.sum, sumPath, errors, 0, 10_000);
    if (errors.length > before || row === undefined) return undefined;
    if ((of === "sum") !== (o.sum === undefined)) {
      errors.push({ path: sumPath, message: "told where last or count is asked, and only there" });
      return undefined;
    }
    if (sum === undefined) {
      if (row.room === row.places) {
        return { of: "sum", places: row.places, sum: sumOf(tailOf(row, row.places)), row };
      }
      errors.push({ path: ofPath, message: "the sum only of a row that is not led on" });
      return undefined;
    }
    const places = placesFor(row, sum);
    if (places === undefined) {
      errors.push({
        path: sumPath,
        message: `a sum the row makes once it is led on, with ${row.room} numbers from ${row.first} at most`,
      });
      return undefined;
    }
    return { of: of as ZeroValueOptions["of"], places, sum, row };
  },
  meets(_line, { of, places, row }, state) {
    const now = rowOf(row, state);
    // A fork's option may lay the right row and count it wrong.
    if (now === undefined || (now.counted ?? "all") !== "all") return false;
    return of === "sum" ? now.out.length === partners(row).length : now.places === places;
  },
  asks(_line, { of, places, sum, row }): Ask<State> {
    const last = row.first + (places - 1) * row.by;
    return {
      key: "value",
      value: { sum, last, count: places }[of],
      witness: { pairs: partners(row).length, tail: [...tailOf(row, places)], sum, last, places },
    };
  },
};
