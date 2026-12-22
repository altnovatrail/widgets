// A long row of things laid in lines, as a child writes a long row in a notebook: so many places a
// line — a copy of the part that repeats, or ten —, each line's last place numbered, and the lines
// between those that tell the row left out, so that a row of 27 or 62 places fits a sheet. Each
// line is a part a tap rings, "line-25-27", by its first place and its last. It changes no rule: a
// place left out holds the thing the scene gives, which a goal reads as any other.
import { integer, object, pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import type { Schema } from "./operation.js";
import { ASKED, type Held } from "./things.js";

/** The fewest and the most places a line of the row holds. */
export const leastEach = 2;
export const mostEach = 10;

/** A row laid in lines: the places each line holds, and the places left out between lines shown. */
export interface Lines {
  /** The places each line holds, the last line those that are left. */
  readonly each: number;
  /** The places left out, by their numbers, a line's first to a line's last; null where none are. */
  readonly omit: { readonly from: number; readonly to: number } | null;
}

/** The line of a row as the scene reads it, for the lines: its places, their numbers and what they hold. */
export interface RowFrame {
  readonly places: number;
  readonly first: number;
  readonly closed: boolean;
  readonly vertical: boolean;
  readonly holds: readonly Held[] | null;
}

/** A line of a row laid in lines, as a part: its first place and its last, by their numbers. */
export const linePart = (from: number, to: number): string => `line-${from}-${to}`;

/** Every line of a row laid in lines, each by its first place and its last, by their numbers. */
export function linesOf(
  line: Pick<RowFrame, "places" | "first">,
  lines: Lines,
): readonly (readonly [number, number])[] {
  const out: [number, number][] = [];
  for (let i = 0; i < line.places; i += lines.each) {
    out.push([line.first + i, line.first + Math.min(line.places, i + lines.each) - 1]);
  }
  return out;
}

/** Whether a place, by its number, is one a row laid in lines leaves out. */
export const omitted = (lines: Lines | null, place: number): boolean =>
  lines?.omit != null && place >= lines.omit.from && place <= lines.omit.to;

/**
 * The lines of an open row of things, or undefined with their errors added: `line` is the row as
 * the scene gives it. The row passes one line, its lines left out lie between the first and the
 * last, start and end with lines, and hold the things the scene gives, never a place to fill.
 */
export function readLines(
  value: unknown,
  line: RowFrame,
  path: string,
  errors: SceneError[],
): Lines | undefined {
  const before = errors.length;
  const o = object(value, path, errors, ["each"], ["omit"]);
  if (o === undefined) return undefined;
  if (line.closed || line.vertical || line.holds === null) {
    errors.push({
      path,
      message: "lines only of an open row of things, neither upright nor a ring",
    });
    return undefined;
  }
  const each = integer(o.each, pointer(path, "each"), errors, leastEach, mostEach);
  if (each === undefined) return undefined;
  if (line.places <= each) {
    errors.push({
      path: pointer(path, "each"),
      message: `fewer places a line than the row's, ${line.places}, so that it takes two lines`,
    });
    return undefined;
  }
  if (o.omit === undefined) return { each, omit: null };
  const at = pointer(path, "omit");
  const left = object(o.omit, at, errors, ["from", "to"]);
  if (left === undefined) return undefined;
  const all = linesOf(line, { each, omit: null });
  const firsts = all.slice(1, -1).map(([from]) => from);
  const lasts = all.slice(1, -1).map(([, to]) => to);
  const from = integer(left.from, pointer(at, "from"), errors, 0, Number.MAX_SAFE_INTEGER);
  const to = integer(left.to, pointer(at, "to"), errors, 0, Number.MAX_SAFE_INTEGER);
  if (from !== undefined && !firsts.includes(from)) {
    errors.push({
      path: pointer(at, "from"),
      message: "the first place of a line between the row's first line and its last",
    });
  }
  if (to !== undefined && !lasts.includes(to)) {
    errors.push({
      path: pointer(at, "to"),
      message: "the last place of a line between the row's first line and its last",
    });
  }
  if (errors.length > before || from === undefined || to === undefined) return undefined;
  if (to < from) {
    errors.push({ path: at, message: "a first place no later than the last" });
    return undefined;
  }
  for (let place = from; place <= to; place++) {
    const held = line.holds[place - line.first] ?? null;
    if (held === null || held === ASKED) {
      errors.push({
        path: at,
        message: `places that hold the things the scene gives, never a place to fill, as ${place}`,
      });
      return undefined;
    }
  }
  return { each, omit: { from, to } };
}

/** The member of the line's schema this module reads. */
export function linesSchema(): Schema {
  const place = (description: string): Schema => ({ description, $ref: "#/$defs/place" });
  return {
    description: `A long open row of things laid in lines, as a notebook lays it: each line ${leastEach} to ${mostEach} places — a copy of the part that repeats, or ten —, the last line those that are left, each line's last place numbered, each line a part "line-<first>-<last>" by its places' numbers. The row has more places than a line, and is neither upright nor a ring, nor plays posts, cuts, a jumper, a queue or gears; it writes no notebook's letters and keeps no room. It changes no rule. Laid in one line where left out.`,
    type: "object",
    properties: {
      each: {
        description: "How many places a line holds.",
        type: "integer",
        minimum: leastEach,
        maximum: mostEach,
      },
      omit: {
        description:
          "The lines left out between the first line and the last, which the panel lays as one mark, by their places: from a line's first place to a line's last, each place holding a thing the scene gives. Their places and the gaps beside them are no parts. None left out where left out.",
        type: "object",
        properties: {
          from: place("The first place left out, a line's first."),
          to: place("The last place left out, a line's last."),
        },
        required: ["from", "to"],
        unevaluatedProperties: false,
      },
    },
    required: ["each"],
    unevaluatedProperties: false,
  };
}
