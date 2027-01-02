// A ball on a table of squares with a pocket in each corner: it starts in a corner, runs along the
// diagonals and bounces off the sides, until it meets a corner. The learner runs it side by side, or
// mirrors the table beyond the side just met, so that the way goes on straight over the next sheet.
// The straight way is the diagonal of a square of sheets, whose side is the least number both sides
// of the table go into; how many sheets lie up it and across it, odd or even, names the corner.
import { lcm } from "../../cores/arith.js";
import { integer, object, pointer, string } from "../../cores/json.js";
import type { Json, Played } from "../../cores/kind.js";
import { aloneApart, bindAlone, checkAloneSheet, kept, oneMember, refuse } from "./alone.js";
import type { Goal, Operation, Schema } from "./operation.js";
import type { State } from "./sheet.js";

/** The name of the operation and of the member of the state it keeps. */
export const BOUNCE = "bounce";

/** The rows and the columns a table has, and the most squares along the side of a mirrored field. */
export const rowsRange = [1, 4] as const;
export const colsRange = [2, 7] as const;
export const mostAcross = 15;

export const corners = ["upper-left", "upper-right", "lower-left", "lower-right"] as const;
export type Corner = (typeof corners)[number];

export interface BounceOptions {
  readonly rows: number;
  readonly cols: number;
  /** The corner the ball starts in. */
  readonly from: Corner;
  /** Whether the learner mirrors the table too. */
  readonly unfold?: true;
  /** Whether the panel counts the bounces and the squares the way has crossed. */
  readonly count?: true;
}

/** What a state shows. */
export interface Bounce {
  /** How many sides the ball has run to, the corner it ends in the last. */
  readonly legs: number;
  /** Whether the way lies straight over mirrored sheets, and not bent within the table. */
  readonly straight: boolean;
  /** The corner an option supposes, beside the whole way bent. */
  readonly suppose?: Corner;
}

/** A place on the straight way, or a count of sheets: across and up from the start. */
export interface Place {
  readonly across: number;
  readonly up: number;
}

/** The whole way of a scene's ball. */
export interface Course {
  /** The squares it crosses, which are the side of the mirrored field. */
  readonly squares: number;
  /** After how many squares it meets a side, in order, the corner it ends in the last. */
  readonly stops: readonly number[];
  /** How many sheets lie along the field's sides. */
  readonly sheets: Place;
  readonly corner: Corner;
}

const named = (upper: boolean, left: boolean): Corner =>
  `${upper ? "upper" : "lower"}-${left ? "left" : "right"}`;

export const isUpper = (corner: Corner): boolean => corner.startsWith("upper");
export const isLeft = (corner: Corner): boolean => corner.endsWith("left");

export function courseOf({ rows, cols, from }: BounceOptions): Course {
  const squares = lcm(rows, cols);
  const stops: number[] = [];
  for (let at = 1; at <= squares; at += 1) if (at % rows === 0 || at % cols === 0) stops.push(at);
  const sheets = { across: squares / cols, up: squares / rows };
  // An odd number of sheets leads to the other side, an even one back.
  const corner = named(
    isUpper(from) !== (sheets.up % 2 === 1),
    isLeft(from) !== (sheets.across % 2 === 1),
  );
  return { squares, stops, sheets, corner };
}

/** How many squares the way has crossed after so many sides. */
export const crossed = ({ stops }: Course, legs: number): number =>
  legs === 0 ? 0 : (stops[legs - 1] as number);

/** What a state shows, or undefined where its member is none of the scene's. */
export function bounceOf(options: BounceOptions, state: State): Bounce | undefined {
  const o = object(state[BOUNCE], "", [], ["legs", "straight"], ["suppose"]);
  const most = courseOf(options).stops.length;
  const { legs, straight, suppose } = o ?? {};
  if (!Number.isSafeInteger(legs) || (legs as number) < 0 || (legs as number) > most) {
    return undefined;
  }
  // One side run is the same way bent or straight, and is held bent.
  if (straight !== false && !(straight === true && options.unfold && (legs as number) > 1)) {
    return undefined;
  }
  if (suppose === undefined) return { legs: legs as number, straight };
  return corners.includes(suppose as Corner) && legs === most && !straight
    ? { legs, straight, suppose: suppose as Corner }
    : undefined;
}

const json = ({ legs, straight, suppose }: Bounce): Json => ({
  legs,
  straight,
  ...(suppose === undefined ? {} : { suppose }),
});

/** The ball run on to the next side, or a side back, along the way as it lies. */
function run(options: BounceOptions, state: State, now: Bounce, value: unknown): Played<State> {
  const { legs, straight } = now;
  if (value === "back") {
    return legs === 0
      ? refuse("at-the-start")
      : kept(state, BOUNCE, json({ legs: legs - 1, straight: straight && legs > 2 }));
  }
  if (value !== "on") return refuse("not-a-move");
  if (legs === courseOf(options).stops.length) return refuse("in-the-corner");
  return straight
    ? refuse("mirrored")
    : kept(state, BOUNCE, json({ legs: legs + 1, straight: false }));
}

/** The table mirrored beyond the side just met: the way laid straight and led on over the sheet. */
function unfold(options: BounceOptions, state: State, now: Bounce, value: unknown): Played<State> {
  if (value !== "on") return refuse("not-a-move");
  if (options.unfold !== true) return refuse("no-mirror");
  const { legs, straight } = now;
  const most = courseOf(options).stops.length;
  if (legs === 0) return refuse("no-side-met");
  // A way run to its corner is laid straight whole, unless it is one straight line already.
  if (legs === most && (straight || legs === 1)) return refuse("in-the-corner");
  return kept(state, BOUNCE, json({ legs: Math.min(legs + 1, most), straight: true }));
}

const cornerSchema = (description: string): Schema => ({ description, enum: [...corners] });

/** The most sides any ball runs to: each bounce is at a row or a column of the field but its last. */
const mostLegs = Math.max(
  ...[1, 2, 3, 4].flatMap((rows) =>
    [2, 3, 4, 5, 6, 7].map((cols) => courseOf({ rows, cols, from: "lower-left" }).stops.length),
  ),
);

export const bounce: Operation<BounceOptions> = {
  name: BOUNCE,
  schema: {
    options: {
      description:
        "A table of squares with a pocket in each corner, and a ball that starts in a corner, runs along the diagonals and bounces off the sides until it meets a corner. Drawn to scale. The sheet is one cell with nothing on it.",
      type: "object",
      properties: {
        rows: {
          description: "How many squares the table is high.",
          type: "integer",
          minimum: rowsRange[0],
          maximum: rowsRange[1],
        },
        cols: {
          description: "How many squares it is wide.",
          type: "integer",
          minimum: colsRange[0],
          maximum: colsRange[1],
        },
        from: cornerSchema("The corner the ball starts in; lower-left where left out."),
        unfold: {
          description: `Whether the learner mirrors the table beyond the side just met, so that the way goes on straight; only where the field of mirrored sheets is ${mostAcross} squares wide at most, as a phone draws no more.`,
          const: true,
        },
        count: {
          description:
            "Whether the panel counts the bounces and the squares the way has crossed so far.",
          const: true,
        },
      },
      required: ["rows", "cols"],
      unevaluatedProperties: false,
    },
    move: {
      description:
        "One of three: the ball run to the next side or taken a side back; the table mirrored beyond the side just met, and the way led on straight; or a corner supposed, as a fork's option is tried, beside the whole way.",
      type: "object",
      properties: {
        run: { description: "On to the next side, or a side back.", enum: ["on", "back"] },
        unfold: { description: "The table mirrored beyond the side just met.", enum: ["on"] },
        suppose: cornerSchema("The corner an option names."),
      },
      minProperties: 1,
      maxProperties: 1,
      unevaluatedProperties: false,
    },
    state: {
      member: BOUNCE,
      schema: {
        description:
          "How many sides the ball has run to, the corner it ends in the last, whether its way lies straight over mirrored sheets, and a corner only supposed.",
        type: "object",
        properties: {
          legs: {
            description: "The sides run to.",
            type: "integer",
            minimum: 0,
            maximum: mostLegs,
          },
          straight: {
            description: "Whether the way lies straight over mirrored sheets.",
            type: "boolean",
          },
          suppose: cornerSchema("The corner supposed."),
        },
        required: ["legs", "straight"],
        unevaluatedProperties: false,
      },
    },
  },

  flat: true,
  flatApart: aloneApart(BOUNCE),

  read(value, sheet, path, errors) {
    const before = errors.length;
    const o = object(value, path, errors, ["rows", "cols"], ["from", "unfold", "count"]);
    checkAloneSheet(sheet, path, errors);
    if (o === undefined) return undefined;
    const rows = integer(o.rows, pointer(path, "rows"), errors, ...rowsRange);
    const cols = integer(o.cols, pointer(path, "cols"), errors, ...colsRange);
    const from =
      o.from === undefined
        ? "lower-left"
        : string(o.from, pointer(path, "from"), errors, corners, `one of ${corners.join(", ")}`);
    for (const flag of ["unfold", "count"]) {
      if (o[flag] !== undefined && o[flag] !== true) {
        errors.push({ path: pointer(path, flag), message: "true, or left out" });
      }
    }
    if (errors.length > before || rows === undefined || cols === undefined) return undefined;
    const options: BounceOptions = {
      rows,
      cols,
      from: from as Corner,
      ...(o.unfold === true ? { unfold: true } : {}),
      ...(o.count === true ? { count: true } : {}),
    };
    const { squares } = courseOf(options);
    if (options.unfold === true && squares > mostAcross) {
      errors.push({
        path: pointer(path, "unfold"),
        message: `a field of ${squares} squares, and a phone draws ${mostAcross} at most: the ball runs on this table alone`,
      });
      return undefined;
    }
    return options;
  },

  bind: bindAlone,

  start: () => json({ legs: 0, straight: false }),

  play(_sheet, options, state, move) {
    const [name, value] = oneMember(move) ?? [];
    if (name === "suppose") {
      return corners.includes(value as Corner)
        ? kept(
            state,
            BOUNCE,
            json({
              legs: courseOf(options).stops.length,
              straight: false,
              suppose: value as Corner,
            }),
          )
        : refuse("not-a-move");
    }
    const shown = bounceOf(options, state);
    if (shown === undefined) return refuse("no-ball");
    // A corner supposed is let go by any other move, with the whole way laid for it.
    const now = shown.suppose === undefined ? shown : { legs: 0, straight: false };
    if (name === "run") return run(options, state, now, value);
    if (name === "unfold") return unfold(options, state, now, value);
    return refuse("not-a-move");
  },

  // A supposition is no step of the learner's own way, so the search tries none; nor a step back,
  // which leads to a state it has.
  moves: (_sheet, options, state): readonly Json[] =>
    bounceOf(options, state) === undefined
      ? []
      : [{ run: "on" }, ...(options.unfold === true ? [{ unfold: "on" }] : [])],
};

const asked = ["corner", "bounces", "squares", "sheets"] as const;

export interface BounceValueOptions {
  readonly bounce?: BounceOptions;
  readonly of: (typeof asked)[number];
}

/** The corner the ball ends in, its bounces, the squares it crosses, or the sheets of its field. */
export const bounceValue: Goal<BounceValueOptions> = {
  name: "bounce_value",
  schema: {
    description:
      "The corner the ball ends in, how many times it bounces before, how many squares it crosses, or how many mirrored sheets lie across and up the field of its straight way; the key is counted from the least number both sides of the table go into. A state meets it where the ball is in its corner, for the sheets with its way straight; or where the right corner is supposed. The scene allows the operation bounce.",
    type: "object",
    properties: {
      of: {
        description:
          "What is asked: corner, the one the ball ends in; bounces; squares, those its way crosses; sheets, how many lie across and how many up.",
        enum: [...asked],
      },
    },
    required: ["of"],
    unevaluatedProperties: false,
  },
  key: {
    description: "The corner asked, or the sheets across and up.",
    type: "array",
    items: {
      description: "The corner by its part, or a count of sheets.",
      anyOf: [cornerSchema("A corner."), { description: "Sheets.", type: "integer", minimum: 1 }],
    },
    minItems: 1,
    maxItems: 2,
  },
  read(value, _sheet, path, errors, operations) {
    const before = errors.length;
    const o = object(value, path, errors, ["of"]);
    if (!operations.has(BOUNCE)) {
      errors.push({ path, message: "the scene allows no operation bounce, so it has no ball" });
    }
    if (o === undefined) return undefined;
    const of = string(o.of, pointer(path, "of"), errors, asked, `one of ${asked.join(", ")}`);
    if (errors.length > before || of === undefined) return undefined;
    const read = { of: of as BounceValueOptions["of"] };
    const options = operations.get(BOUNCE) as BounceOptions | undefined;
    return options === undefined ? read : { ...read, bounce: options };
  },
  meets(_sheet, { bounce: options, of }, state) {
    const shown = options === undefined ? undefined : bounceOf(options, state);
    if (options === undefined || shown === undefined) return false;
    const { stops, corner } = courseOf(options);
    if (shown.legs < stops.length) return false;
    if (shown.suppose !== undefined) return of === "corner" && shown.suppose === corner;
    return of !== "sheets" || shown.straight || stops.length === 1;
  },
  asks(_sheet, { bounce: options, of }) {
    const { squares, stops, sheets, corner } = courseOf(options as BounceOptions);
    const bounces = stops.length - 1;
    const witness = { squares, across: sheets.across, up: sheets.up, bounces, corner };
    if (of === "corner") return { key: "parts", parts: [corner], witness };
    if (of === "sheets") return { key: "values", values: [sheets.across, sheets.up], witness };
    return { key: "value", value: of === "squares" ? squares : bounces, witness };
  },
};
