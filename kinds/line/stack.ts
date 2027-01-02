// The operation stack: a strip of squares cut again and again, every piece at one blow, since the
// pieces are laid on each other first; and the same with numbers in place of squares, where a
// question with yes or no leaves the larger half of those that may be meant. One cut makes at most
// two pieces of each, so there are at most 2, 4, 8, 16 of them, whatever the learner does: that
// counts the fewest cuts, and halving as near as may be reaches it. The key is that count, never a
// search over the ways of cutting.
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
import type { Goal, Operation, Schema } from "./operation.js";

/** The name of the operation and of the member of the state it keeps. */
export const STACK = "stack";

/** The squares of a strip, and the most of one the learner cuts where they say. */
export const leastStrip = 4;
export const mostStrip = 64;
export const mostPlaced = 12;

export interface StackOptions {
  /** How many squares the strip has, or numbers may be meant. */
  readonly length: number;
  /** Whether the learner says where the stack is cut, in place of every piece halved. */
  readonly place: boolean;
  /** Whether each cut is a question with yes or no, which leaves the larger half. */
  readonly ask: boolean;
  /** Whether the panel writes the most pieces there can be after each cut. */
  readonly write: boolean;
}

/** So many pieces of a length. */
export type Pieces = readonly [length: number, count: number];

/** The strip at a state: how many cuts were made, and the pieces, the longest first. */
export interface Cut {
  readonly cuts: number;
  readonly pieces: readonly Pieces[];
}

const half = (n: number): number => divideWithRemainder(n, 2).quotient;

/** The most pieces there can be after so many cuts of one strip, whatever its length. */
export function mostAfter(cuts: number): number {
  let most = 1;
  for (let i = 0; i < cuts; i++) most *= 2;
  return most;
}

/** The fewest cuts after which a strip may lie in single squares. */
export function fewestCuts(length: number): number {
  let cuts = 0;
  while (mostAfter(cuts) < length) cuts++;
  return cuts;
}

/** Pieces counted by their lengths, the longest first. */
function gathered(all: readonly Pieces[]): readonly Pieces[] {
  const counts = new Map<number, number>();
  for (const [length, count] of all) counts.set(length, (counts.get(length) ?? 0) + count);
  return [...counts].sort(([a], [b]) => b - a);
}

export const pieceCount = ({ pieces }: Cut): number => sumOf(pieces.map(([, count]) => count));
export const longest = ({ pieces }: Cut): number => pieces[0]?.[0] ?? 1;
/** The places a stack may be cut at, from its even end: to the middle of its longest piece. */
export const mostPlace = (cut: Cut): number => half(longest(cut));

/** The stack after one blow: each piece halved as near as it comes, or parted after so many squares. */
export function cutOnce({ cuts, pieces }: Cut, at: number | "halves", ask: boolean): Cut {
  const parted = pieces.flatMap(([length, count]): Pieces[] => {
    const less = at === "halves" ? half(length) : at;
    if (ask) return [[length - less, count]];
    return less < 1 || less >= length
      ? [[length, count]]
      : [
          [length - less, count],
          [less, count],
        ];
  });
  return { cuts: cuts + 1, pieces: gathered(parted) };
}

const whole = ({ length }: StackOptions): Cut => ({ cuts: 0, pieces: [[length, 1]] });

/** The strip after so many cuts, each halving every piece, or taking one square off. */
function supposedCut(options: StackOptions, cuts: number, each: "half" | "one"): Cut | undefined {
  const { length, ask } = options;
  if (each === "one") {
    if (cuts >= length) return undefined;
    const rest: Pieces = [length - cuts, 1];
    return { cuts, pieces: ask || cuts === 0 ? [rest] : gathered([rest, [1, cuts]]) };
  }
  let now = whole(options);
  for (let i = 0; i < cuts; i++) {
    if (longest(now) === 1) return undefined;
    now = cutOnce(now, "halves", ask);
  }
  return now;
}

/** The strip at a state, or undefined where its member is none of the scene's. */
export function cutOf({ length, ask }: StackOptions, state: State): Cut | undefined {
  const o = state[STACK] as { readonly cuts?: unknown; readonly pieces?: unknown } | undefined;
  if (o === undefined || o === null || !isWhole(o.cuts, 0, mostStrip)) return undefined;
  if (!Array.isArray(o.pieces)) return undefined;
  const pieces = (o.pieces as readonly unknown[]).flatMap((piece): Pieces[] => {
    const [size, count] = Array.isArray(piece) ? (piece as readonly unknown[]) : [];
    return isWhole(size, 1, length) && isWhole(count, 1, length) ? [[size, count]] : [];
  });
  const squares = sumOf(pieces.map(([size, count]) => size * count));
  const holds = ask ? pieces.length === 1 && pieces[0]?.[1] === 1 : squares === length;
  return holds && pieces.length === o.pieces.length
    ? { cuts: o.cuts, pieces: gathered(pieces) }
    : undefined;
}

const written = ({ cuts, pieces }: Cut): Json => ({
  cuts,
  pieces: pieces.map(([length, count]) => [length, count]),
});

const number = (description: string, minimum: number, maximum: number): Schema => ({
  description,
  type: "integer",
  minimum,
  maximum,
});

export const stack: Operation<StackOptions> = {
  name: STACK,
  schema: {
    options: {
      description:
        "A strip of squares cut again and again, every piece at one blow, the pieces laid on each other; or, with ask, numbers from 1 of which a question leaves the larger half.",
      type: "object",
      properties: {
        length: number(
          `How many squares the strip has, or numbers may be meant; at most ${mostPlaced} where the learner says the place.`,
          leastStrip,
          mostStrip,
        ),
        place: switchSchema(
          "Whether the learner says after which square the stack is cut, in place of every piece halved.",
        ),
        ask: switchSchema(
          "Whether each cut is a question with yes or no about the numbers left, the larger half of which stays.",
        ),
        write: switchSchema(
          "Whether the panel writes the most pieces there can be after each cut, in place of a question left open.",
        ),
      },
      required: ["length"],
      allOf: [
        {
          description: "A question leaves a half: no place is said.",
          not: {
            properties: {
              place: { description: "The learner's place.", const: true },
              ask: { description: "Questions.", const: true },
            },
            required: ["place", "ask"],
          },
        },
        {
          description: `A place said on a strip of at most ${mostPlaced}.`,
          not: {
            properties: {
              place: { description: "The learner's place.", const: true },
              length: { description: "A longer strip.", minimum: mostPlaced + 1 },
            },
            required: ["place", "length"],
          },
        },
      ],
      unevaluatedProperties: false,
    },
    move: {
      description:
        "One of three: every piece halved at one blow, as near as it comes, or a question asked; where the learner says the place, the whole stack cut after so many squares from its even end, which leaves a shorter piece whole; or the cuts a fork's option supposes.",
      type: "object",
      properties: {
        cut: { description: "Every piece halved.", const: "halves" },
        at: number(
          "After how many squares the stack is cut, at most half the longest piece.",
          1,
          half(mostPlaced),
        ),
        suppose: {
          description: "So many cuts made from the whole strip, and what each does.",
          type: "object",
          properties: {
            cuts: number("How many.", 1, mostStrip - 1),
            each: {
              description:
                "Each halving every piece, half, or taking one square, or one number, off: one.",
              enum: ["half", "one"],
            },
          },
          required: ["cuts", "each"],
          unevaluatedProperties: false,
        },
      },
      minProperties: 1,
      maxProperties: 1,
      unevaluatedProperties: false,
    },
    state: {
      member: STACK,
      schema: {
        description: "The strip now.",
        type: "object",
        properties: {
          cuts: number("How many cuts were made, or questions asked.", 0, mostStrip),
          pieces: {
            description:
              "The pieces, each length with how many there are, the longest first; of numbers asked about, those left as one piece.",
            type: "array",
            items: {
              description: "A length, then how many pieces have it.",
              type: "array",
              items: number("A whole number.", 1, mostStrip),
              minItems: 2,
              maxItems: 2,
            },
            minItems: 1,
            maxItems: mostStrip,
          },
        },
        required: ["cuts", "pieces"],
        unevaluatedProperties: false,
      },
    },
  },
  scene: aloneRules(STACK),

  read(value: unknown, _line: Line, path: string, errors: SceneError[]) {
    const before = errors.length;
    const o = object(value, path, errors, ["length"], ["place", "ask", "write"]);
    if (o === undefined) return undefined;
    const lengthPath = pointer(path, "length");
    const length = integer(o.length, lengthPath, errors, leastStrip, mostStrip);
    const place = readSwitch(o.place, pointer(path, "place"), errors);
    const ask = readSwitch(o.ask, pointer(path, "ask"), errors);
    const write = readSwitch(o.write, pointer(path, "write"), errors);
    if (place && ask) {
      errors.push({ path: pointer(path, "place"), message: "no place said to a question" });
    }
    if (place && length !== undefined && length > mostPlaced) {
      errors.push({
        path: lengthPath,
        message: `a strip of at most ${mostPlaced} squares where the learner says the place`,
      });
    }
    if (errors.length > before || length === undefined) return undefined;
    return { length, place, ask, write };
  },

  start: (_line: Line, options: StackOptions): Json => written(whole(options)),

  play(_line: Line, options: StackOptions, state: State, move: Json) {
    const [name, held] = oneMember(move) ?? [];
    const now = cutOf(options, state);
    if (now === undefined) return refuse("no-strip");
    if (name === "suppose") {
      const o = object(held, "", [], ["cuts", "each"]);
      const each = (["half", "one"] as const).find((one) => one === o?.each);
      const cuts = o?.cuts;
      if (each === undefined || Object.keys(o ?? {}).length !== 2 || !isWhole(cuts, 1, mostStrip)) {
        return refuse("not-a-move");
      }
      const supposed = supposedCut(options, cuts, each);
      return supposed === undefined ? refuse("all-single") : kept(state, STACK, written(supposed));
    }
    const at = name === "cut" && held === "halves" ? "halves" : name === "at" ? held : undefined;
    if (at !== "halves" && !isWhole(at, 1, half(mostPlaced))) return refuse("not-a-move");
    if (options.place !== (at !== "halves"))
      return refuse(options.place ? "say-where" : "in-halves");
    if (longest(now) === 1) return refuse("all-single");
    if (at !== "halves" && at > mostPlace(now)) return refuse("past-the-middle");
    return kept(state, STACK, written(cutOnce(now, at, options.ask)));
  },

  // A supposition is a fork's, no step of the learner's own way, so the search tries none.
  moves(_line: Line, options: StackOptions, state: State) {
    const now = cutOf(options, state);
    if (now === undefined || longest(now) === 1) return [];
    return options.place
      ? Array.from({ length: mostPlace(now) }, (_, i) => ({ at: i + 1 }))
      : [{ cut: "halves" }];
  },
};

const asked = ["cuts", "pieces"] as const;

export interface StackValueOptions {
  readonly of: (typeof asked)[number];
  /** After how many cuts the goal is met, and the pieces there are then. */
  readonly cuts: number;
  readonly pieces: number;
  readonly strip: StackOptions;
}

/** The fewest cuts to single squares, or the most pieces after so many. */
export const stackValue: Goal<StackValueOptions> = {
  name: "stack_value",
  schema: {
    description:
      "The fewest cuts after which the strip lies in single squares, or questions after which one number is left; or the most pieces there can be after so many cuts. Both by doubling, a whole number, met by that many cuts that leave as many pieces. The scene allows the operation stack.",
    type: "object",
    properties: {
      of: { description: "What is asked of the strip.", enum: [...asked] },
      after: number("After how many cuts, where the pieces are asked.", 1, mostStrip),
    },
    required: ["of"],
    unevaluatedProperties: false,
  },
  read(value, _line, path, errors, _counters, operations) {
    const before = errors.length;
    const o = object(value, path, errors, ["of"], ["after"]);
    const strip = askedOf<StackOptions>(STACK, operations, path, errors);
    if (o === undefined) return undefined;
    const ofPath = pointer(path, "of");
    const of = string(o.of, ofPath, errors, asked, `one of ${asked.join(", ")}`);
    const afterPath = pointer(path, "after");
    const after =
      o.after === undefined ? undefined : integer(o.after, afterPath, errors, 1, mostStrip);
    if (errors.length > before || strip === undefined) return undefined;
    if ((of === "pieces") !== (o.after !== undefined)) {
      errors.push({ path: afterPath, message: "told where pieces are asked, and only there" });
      return undefined;
    }
    const fewest = fewestCuts(strip.length);
    if (after === undefined) return { of: "cuts", cuts: fewest, pieces: strip.length, strip };
    if (strip.ask) {
      errors.push({ path: ofPath, message: "pieces only of a strip that is cut" });
      return undefined;
    }
    if (after > fewest) {
      errors.push({
        path: afterPath,
        message: `at most ${fewest} cuts, after which a strip of ${strip.length} may lie in single squares`,
      });
      return undefined;
    }
    // One strip of 12 has no 16 squares to part.
    return { of: "pieces", cuts: after, pieces: Math.min(mostAfter(after), strip.length), strip };
  },
  meets(_line, { of, cuts, pieces, strip }, state) {
    const now = cutOf(strip, state);
    if (now?.cuts !== cuts) return false;
    return of === "cuts" ? longest(now) === 1 : pieceCount(now) === pieces;
  },
  asks(_line, { of, cuts, pieces }): Ask<State> {
    return {
      key: "value",
      value: of === "cuts" ? cuts : pieces,
      witness: { most: Array.from({ length: cuts }, (_, i) => mostAfter(i + 1)), cuts, pieces },
    };
  },
};
