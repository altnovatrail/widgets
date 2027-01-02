// A rectangle with a strip along two of its sides, as a bed with a path: what the bed and the path
// cover together is told, and the little square at the corner, which neither covers, is put on, so
// that the whole is a rectangle again, a product to split into two factors. The strips come off then
// and leave the bed. So "a product and both its factors together make 14" is read off 3 by 5. The
// whole is the number told and the corner's square, and every count is of whole numbers.
import { integer, object, pointer, string } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import {
  aloneApart,
  bindAlone,
  checkAloneSheet,
  kept,
  oneMember,
  refuse,
  switches,
  twoWholes,
} from "./alone.js";
import type { Goal, Operation, Schema } from "./operation.js";
import type { State } from "./sheet.js";

/** The name of the operation and of the member of the state it keeps. */
export const STRIPS = "strips";

/** The widest strip, the most the bed and the strips cover, and the most pairs laid as buttons. */
export const maxStrip = 3;
export const maxCovers = 10_000;
export const maxPairButtons = 8;

export type Pair = readonly [number, number];

export interface StripsOptions {
  /** How wide the strips are, so how wide the corner is. */
  readonly width: number;
  /** What the rectangle inside and the two strips cover together, the corner left out. */
  readonly covers: number;
  /** Whether the pairs of factors of the whole stand under the picture, to choose one. */
  readonly pairs?: true;
  /** Whether the panel writes what the whole covers, in place of a sum left to the learner. */
  readonly count?: true;
}

/** What a state shows: the corner, the sides of the whole, the strips off, or a bed supposed. */
export interface Strips {
  readonly corner: boolean;
  /** The sides of the whole, the shorter first, once they are chosen. */
  readonly sides?: Pair;
  /** Whether the strips are taken off. */
  readonly off: boolean;
  /** The sides of a rectangle inside that is only supposed, whatever it makes the whole. */
  readonly suppose?: Pair;
}

/** What the whole covers with its corner. */
export const wholeOf = ({ width, covers }: StripsOptions): number => covers + width * width;

/** Every pair of whole sides a rectangle of so many squares has, the shorter first, 1 by it first. */
export function sidePairs(whole: number): readonly Pair[] {
  const pairs: Pair[] = [];
  for (let side = 1; side * side <= whole; side += 1) {
    if (whole % side === 0) pairs.push([side, whole / side]);
  }
  return pairs;
}

/** The sides left once the strips are off, or undefined where a side would be nothing. */
export const insideOf = (width: number, [a, b]: Pair): Pair | undefined =>
  a > width && b > width ? [a - width, b - width] : undefined;

/** What a rectangle of two sides and its two strips cover, the corner left out. */
export const coveredBy = (width: number, [a, b]: Pair): number => a * b + width * a + width * b;

/** What a state shows, or undefined where its member is none of the scene's. */
export function stripsOf(options: StripsOptions, state: State): Strips | undefined {
  const o = object(state[STRIPS], "", [], ["corner", "off"], ["sides", "suppose"]);
  if (typeof o?.corner !== "boolean" || typeof o.off !== "boolean") return undefined;
  const sides = twoWholes(o.sides, 1, maxCovers + maxStrip * maxStrip);
  const suppose = twoWholes(o.suppose, 1, maxCovers);
  const [short, long] = sides ?? [0, 0];
  const whole = o.sides === undefined || (o.corner && short * long === wholeOf(options));
  const rest = !o.off || (sides !== undefined && insideOf(options.width, sides) !== undefined);
  if (!whole || !rest || short > long) return undefined;
  if (o.suppose !== undefined && (suppose === undefined || o.corner)) return undefined;
  return {
    corner: o.corner,
    off: o.off,
    ...(sides === undefined ? {} : { sides }),
    ...(suppose === undefined ? {} : { suppose }),
  };
}

const json = (shown: Strips): Json => ({
  corner: shown.corner,
  ...(shown.sides === undefined ? {} : { sides: [...shown.sides] }),
  off: shown.off,
  ...(shown.suppose === undefined ? {} : { suppose: [...shown.suppose] }),
});

const pairSchema = (description: string, item: string, maximum: number): Schema => ({
  description,
  type: "array",
  items: { description: item, type: "integer", minimum: 1, maximum },
  minItems: 2,
  maxItems: 2,
});

const wholeMost = maxCovers + maxStrip * maxStrip;

/** A rectangle inside supposed, the shorter side first, where what it covers can be written. */
function suppose(options: StripsOptions, state: State, value: unknown): Played<State> {
  const pair = twoWholes(value, 1, maxCovers);
  if (pair === undefined) return refuse("not-a-move");
  const [a, b] = pair;
  const inside: Pair = a <= b ? [a, b] : [b, a];
  if (coveredBy(options.width, inside) > maxCovers) return refuse("too-large");
  return kept(state, STRIPS, json({ corner: false, off: false, suppose: inside }));
}

/** The corner put on or taken off, and with it the sides of the whole. */
function turnCorner(state: State, shown: Strips, value: unknown): Played<State> {
  if (value !== "on" && value !== "off") return refuse("not-a-move");
  if (shown.off) return refuse("strips-off");
  const corner = value === "on";
  return corner === shown.corner
    ? refuse(corner ? "corner-on" : "corner-off")
    : kept(state, STRIPS, json({ corner, off: false }));
}

/** The sides of the whole chosen, in either order. */
function chooseSides(
  options: StripsOptions,
  state: State,
  shown: Strips,
  value: unknown,
): Played<State> {
  const pair = twoWholes(value, 1, wholeMost);
  if (pair === undefined) return refuse("not-a-move");
  if (!shown.corner) return refuse("no-corner");
  if (shown.off) return refuse("strips-off");
  const [a, b] = pair;
  return a * b === wholeOf(options)
    ? kept(state, STRIPS, json({ ...shown, sides: a <= b ? [a, b] : [b, a] }))
    : refuse("not-the-whole");
}

/** The strips taken off, both with the corner, or put back. */
function turnStrip(
  options: StripsOptions,
  state: State,
  shown: Strips,
  value: unknown,
): Played<State> {
  if (value !== "on" && value !== "off") return refuse("not-a-move");
  const off = value === "off";
  if (shown.sides === undefined) return refuse(shown.corner ? "no-sides" : "no-corner");
  if (off === shown.off) return refuse(off ? "strips-off" : "strips-on");
  return off && insideOf(options.width, shown.sides) === undefined
    ? refuse("no-rest")
    : kept(state, STRIPS, json({ ...shown, off }));
}

export const strips: Operation<StripsOptions> = {
  name: STRIPS,
  schema: {
    options: {
      description:
        "A rectangle with a strip along two of its sides, and the little square at their corner left out: the corner is put on, the whole taken as a product of two sides, and the strips taken off. Not drawn to scale. The sheet is one cell with nothing on it.",
      type: "object",
      properties: {
        width: {
          description: "How wide the strips are.",
          type: "integer",
          minimum: 1,
          maximum: maxStrip,
        },
        covers: {
          description:
            "What the rectangle inside and the two strips cover together, the corner left out.",
          type: "integer",
          minimum: 3,
          maximum: maxCovers,
        },
        pairs: {
          description: `Whether the pairs of factors of the whole stand under the picture once the corner is on, to choose its sides by a tap; ${maxPairButtons} pairs at most.`,
          const: true,
        },
        count: {
          description:
            "Whether the panel writes what the whole covers once the corner is on, in place of a sum left open.",
          const: true,
        },
      },
      required: ["width", "covers"],
      unevaluatedProperties: false,
    },
    move: {
      description:
        "One of four: the corner put on or taken off; the sides of the whole chosen, a pair of its factors; the strips taken off or put back; or a rectangle inside supposed, as a fork's option is tried, whatever it covers.",
      type: "object",
      properties: {
        corner: {
          description: "The little square at the corner, put on or taken off with the sides.",
          enum: [...switches],
        },
        sides: pairSchema(
          "The sides of the whole with its corner, in either order.",
          "A side.",
          wholeMost,
        ),
        strip: {
          description: "Both strips, taken off with the corner, or put back on.",
          enum: [...switches],
        },
        suppose: pairSchema(
          "The sides of a rectangle inside, tried against what is told.",
          "A side.",
          maxCovers,
        ),
      },
      minProperties: 1,
      maxProperties: 1,
      unevaluatedProperties: false,
    },
    state: {
      member: STRIPS,
      schema: {
        description:
          "Whether the corner is on, the sides of the whole once chosen, whether the strips are off, and a rectangle inside only supposed.",
        type: "object",
        properties: {
          corner: { description: "Whether the corner is on.", type: "boolean" },
          sides: pairSchema("The sides of the whole, the shorter first.", "A side.", wholeMost),
          off: { description: "Whether the strips are off.", type: "boolean" },
          suppose: pairSchema(
            "The sides of the rectangle supposed, the shorter first.",
            "A side.",
            maxCovers,
          ),
        },
        required: ["corner", "off"],
        unevaluatedProperties: false,
      },
    },
  },

  flat: true,
  flatApart: aloneApart(STRIPS),

  read(value, sheet, path, errors) {
    const before = errors.length;
    const o = object(value, path, errors, ["width", "covers"], ["pairs", "count"]);
    checkAloneSheet(sheet, path, errors);
    if (o === undefined) return undefined;
    const width = integer(o.width, pointer(path, "width"), errors, 1, maxStrip);
    const covers = integer(o.covers, pointer(path, "covers"), errors, 3, maxCovers);
    for (const flag of ["pairs", "count"]) {
      if (o[flag] !== undefined && o[flag] !== true) {
        errors.push({ path: pointer(path, flag), message: "true, or left out" });
      }
    }
    if (errors.length > before || width === undefined || covers === undefined) return undefined;
    const options: StripsOptions = {
      width,
      covers,
      ...(o.pairs === true ? { pairs: true } : {}),
      ...(o.count === true ? { count: true } : {}),
    };
    const pairs = sidePairs(wholeOf(options)).length;
    if (options.pairs === true && pairs > maxPairButtons) {
      errors.push({
        path: pointer(path, "pairs"),
        message: `${pairs} pairs of factors of ${wholeOf(options)}: the panel lays ${maxPairButtons} at most`,
      });
      return undefined;
    }
    return options;
  },

  bind: bindAlone,

  start: () => json({ corner: false, off: false }),

  play(_sheet, options, state, move) {
    const [name, value] = oneMember(move) ?? [];
    if (name === "suppose") return suppose(options, state, value);
    const shown = stripsOf(options, state);
    if (shown === undefined) return refuse("no-strips");
    // A rectangle supposed is let go by any other move.
    const { suppose: _, ...now } = shown;
    if (name === "corner") return turnCorner(state, now, value);
    if (name === "sides") return chooseSides(options, state, now, value);
    if (name === "strip") return turnStrip(options, state, now, value);
    return refuse("not-a-move");
  },

  // A supposition is no step of the learner's own way, so the search tries none.
  moves(_sheet, options, state): readonly Json[] {
    const shown = stripsOf(options, state);
    if (shown === undefined) return [];
    if (shown.off) return [{ strip: "on" }];
    if (!shown.corner) return [{ corner: "on" }];
    const { sides } = shown;
    return [
      { corner: "off" },
      ...sidePairs(wholeOf(options))
        .filter(([a]) => a !== sides?.[0])
        .map((pair) => ({ sides: [...pair] })),
      ...(sides === undefined || insideOf(options.width, sides) === undefined
        ? []
        : [{ strip: "off" }]),
    ];
  },
};

const asked = ["whole", "sides", "inside", "area"] as const;

export interface StripsValueOptions {
  readonly strips?: StripsOptions;
  readonly of: (typeof asked)[number];
  /** The one pair of sides of the whole, where the goal asks more than the whole. */
  readonly sides?: Pair;
}

/** The one pair of sides that leaves a rectangle inside, or undefined with an error. */
function onlySides(options: StripsOptions, path: string, errors: SceneError[]): Pair | undefined {
  const pairs = sidePairs(wholeOf(options)).filter(
    (pair) => insideOf(options.width, pair) !== undefined,
  );
  if (pairs.length === 1) return pairs[0];
  const said = pairs
    .slice(0, 3)
    .map((pair) => pair.join(" by "))
    .join(", ");
  errors.push({
    path,
    message:
      pairs.length === 0
        ? `no two sides above ${options.width} make ${wholeOf(options)}, so nothing is left inside`
        : `more than one pair of sides makes ${wholeOf(options)}: ${said}${pairs.length > 3 ? ", …" : ""}`,
  });
  return undefined;
}

/** What the whole covers, its sides, those of the rectangle inside or what that one covers. */
export const stripsValue: Goal<StripsValueOptions> = {
  name: "strips_value",
  schema: {
    description:
      "What the whole covers with its corner, its two sides, the two sides of the rectangle inside, or what that one covers; the key is read off the factors of the whole. But for the whole, one pair of its factors alone may have both sides wider than the strips. A state meets it that shows what is asked: the corner on, the sides chosen, or the strips off or the right rectangle supposed. The scene allows the operation strips.",
    type: "object",
    properties: {
      of: {
        description:
          "What is asked: whole, what the rectangle with its strips and corner covers; sides, its two sides; inside, the sides of the rectangle inside; area, what that one covers.",
        enum: [...asked],
      },
    },
    required: ["of"],
    unevaluatedProperties: false,
  },
  key: pairSchema("The two sides asked, the shorter first.", "A side.", wholeMost),
  read(value, _sheet, path, errors, operations) {
    const before = errors.length;
    const o = object(value, path, errors, ["of"]);
    if (!operations.has(STRIPS)) {
      errors.push({ path, message: "the scene allows no operation strips, so it has no strips" });
    }
    if (o === undefined) return undefined;
    const of = string(o.of, pointer(path, "of"), errors, asked, `one of ${asked.join(", ")}`);
    if (errors.length > before || of === undefined) return undefined;
    const read = { of: of as StripsValueOptions["of"] };
    const options = operations.get(STRIPS) as StripsOptions | undefined;
    // Strips that do not read have their own errors alone.
    if (options === undefined) return read;
    if (of === "whole") return { ...read, strips: options };
    const sides = onlySides(options, path, errors);
    return sides === undefined ? undefined : { ...read, strips: options, sides };
  },
  meets(_sheet, goal, state) {
    const shown = goal.strips === undefined ? undefined : stripsOf(goal.strips, state);
    if (goal.strips === undefined || shown === undefined) return false;
    if (goal.of === "whole") return shown.corner;
    const sides = goal.sides as Pair;
    const right = shown.sides?.[0] === sides[0];
    if (goal.of === "sides") return right;
    return shown.suppose === undefined
      ? right && shown.off
      : shown.suppose[0] + goal.strips.width === sides[0] &&
          shown.suppose[1] + goal.strips.width === sides[1];
  },
  asks(_sheet, { strips: options, of, sides }) {
    const { width, covers } = options as StripsOptions;
    const whole = covers + width * width;
    if (of === "whole") {
      return { key: "value", value: whole, witness: { covers, corner: width * width } };
    }
    const pair = sides as Pair;
    const inside = insideOf(width, pair) as Pair;
    const witness = { whole, sides: [...pair], inside: [...inside] };
    return of === "area"
      ? { key: "value", value: inside[0] * inside[1], witness }
      : { key: "values", values: of === "sides" ? pair : inside, witness };
  },
};
