// The braces of a line: what several of its gaps come to at once, as a statement tells it — from
// the first tree to the fifth is 36 metres —, each a brace over a run of gaps with its worth beside
// it, given or a "?". The gaps of a line are equal, so the worths given tell one gap, and the goal
// asks what another run of them comes to: the trap is to count the trees, not the gaps. Round a
// ring a run goes clockwise and past the first place, so that the two ways between two posts are
// two runs.
import { divideWithRemainder } from "../../cores/arith.js";
import { array, integer, object, pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { type Line, maxSpacing, readPlace } from "./line.js";
import { maxUnit, readUnit } from "./look.js";
import { holding, type Schema } from "./operation.js";
import { ASKED } from "./things.js";

/** The most braces a line has, each on a level of its own where all of them overlap. */
export const maxBraces = 4;

/** The most braces of a ring, which lie inside it, one within the other where their runs overlap. */
export const maxRingBraces = 2;

/** A run of a line's gaps, from a place forward to another; round a ring one place is the whole way. */
export interface Run {
  readonly from: number;
  readonly to: number;
}

export interface Brace extends Run {
  /** What the run's gaps come to together, or null where the brace shows a "?". */
  readonly worth: number | null;
}

export interface Braces {
  /** The unit's words, written after each worth; none where null. */
  readonly unit: string | null;
  readonly runs: readonly Brace[];
}

/** The part of a brace, by its run. */
export const bracePart = (run: Run): string => `brace-${run.from}-${run.to}`;

/** How many gaps a run has. */
export function gapsOf(line: Pick<Line, "places" | "closed">, run: Run): number {
  const gaps = run.to - run.from;
  return line.closed && gaps <= 0 ? gaps + line.places : gaps;
}

/** What one gap comes to by the braces given, or null where none gives a worth. */
export function gapWorth(line: Line): number | null {
  const given = line.braces?.runs.find((run) => run.worth !== null);
  if (given === undefined) return null;
  return divideWithRemainder(given.worth as number, gapsOf(line, given)).quotient;
}

/** A run of an object's `from` and `to`, or undefined with its errors added. */
export function readRun(
  o: { readonly [member: string]: unknown },
  line: Line,
  path: string,
  errors: SceneError[],
): Run | undefined {
  const from = readPlace(line, o.from, pointer(path, "from"), errors);
  const to = readPlace(line, o.to, pointer(path, "to"), errors);
  if (from === undefined || to === undefined) return undefined;
  if (line.closed || from < to) return { from, to };
  errors.push({ path, message: "a run forward along an open line, its last place past its first" });
  return undefined;
}

/** Whether two runs go over the same gaps. */
export const same = (one: Run, other: Run) => one.from === other.from && one.to === other.to;

/**
 * The members of a line beside which it has no braces: what would tell one gap, and what lies where
 * a brace does or takes a gap out of the drawing.
 */
export const besideBraces = [
  ...["spacing", "unit", "each"],
  ...["sides", "lines", "gears", "body", "clues", "story", "unseen", "after"],
] as const;

/** The line's member braces, or undefined with its errors added: `o` is the line's object. */
export function readBraces(
  o: { readonly [member: string]: unknown },
  line: Line,
  path: string,
  errors: SceneError[],
): Braces | undefined {
  const before = errors.length;
  const at = pointer(path, "braces");
  if (line.vertical || besideBraces.some((member) => o[member] !== undefined)) {
    errors.push({
      path: at,
      message: `braces only of a row lying flat or a round ring, with none of ${besideBraces.join(", ")}`,
    });
  }
  const inner = object(o.braces, at, errors, ["runs"], ["unit"]);
  if (inner === undefined) return undefined;
  const unit = inner.unit === undefined ? null : readUnit(inner.unit, pointer(at, "unit"), errors);
  const runs: Brace[] = [];
  const list = pointer(at, "runs");
  array(inner.runs, list, errors, 1, line.closed ? maxRingBraces : maxBraces)?.forEach(
    (item, i) => {
      const here = pointer(list, i);
      const one = object(item, here, errors, ["from", "to", "worth"]);
      if (one === undefined) return;
      const run = readRun(one, line, here, errors);
      const worth =
        one.worth === ASKED
          ? null
          : integer(one.worth, pointer(here, "worth"), errors, 1, maxSpacing);
      if (run === undefined || worth === undefined) return;
      if (runs.some((other) => same(run, other))) {
        errors.push({ path: here, message: "a run of gaps named twice" });
      } else runs.push({ ...run, worth });
    },
  );
  if (errors.length > before || unit === undefined) return undefined;
  if (runs.filter((run) => run.worth === null).length > 1) {
    errors.push({ path: list, message: 'one "?" at most' });
  }
  let each: number | null = null;
  runs.forEach((run, i) => {
    if (run.worth === null) return;
    const { quotient, remainder } = divideWithRemainder(run.worth, gapsOf(line, run));
    if (remainder !== 0 || (each !== null && each !== quotient)) {
      errors.push({
        path: pointer(pointer(list, i), "worth"),
        message: `a whole number for each of the run's gaps, ${gapsOf(line, run)}, the same for every brace`,
      });
    }
    each ??= quotient;
  });
  return errors.length > before ? undefined : { unit, runs };
}

/** The members of a run in a schema, named for what goes over it. */
export const runMembers = (what: string): Record<string, Schema> => ({
  from: { description: `The place ${what} starts at, by its number.`, $ref: "#/$defs/place" },
  to: {
    description: `The place ${what} goes on to, past the first along an open line; round a ring clockwise, past the ring's first place where it comes to it, and the whole way round where it is the place it starts at.`,
    $ref: "#/$defs/place",
  },
});

/** The line's member braces in the kind's schema. */
export function bracesSchema(): Schema {
  return {
    description: `What several gaps of the line come to at once, as a statement tells it — 36 metres from the first tree to the fifth —: braces over runs of gaps, each with its worth beside it. The gaps are equal, so every worth given is a whole number for each gap, and all agree on it; the drawing never tells it. Of a row lying flat, or of a round ring, where a run goes clockwise and there are at most ${maxRingBraces}; with none of ${besideBraces.join(", ")}. Only post, fill, choose and suppose play beside braces.`,
    type: "object",
    properties: {
      unit: {
        description: `The unit's words in the lesson's language, as "m" or "min", 1 to ${maxUnit} characters, not only spaces, written after every worth; none where left out.`,
        type: "string",
        minLength: 1,
        maxLength: maxUnit,
        pattern: "\\S",
      },
      runs: {
        description: 'The braces, no run twice, at most one with a "?".',
        type: "array",
        items: {
          description: 'A brace over a run of gaps, its part "brace-<from>-<to>".',
          type: "object",
          properties: {
            ...runMembers("the brace"),
            worth: {
              description: 'What the gaps under the brace come to together, or "?".',
              oneOf: [
                {
                  description: "The worth.",
                  type: "integer",
                  minimum: 1,
                  maximum: maxSpacing,
                },
                { description: "The worth asked.", const: ASKED },
              ],
            },
          },
          required: ["from", "to", "worth"],
          unevaluatedProperties: false,
        },
        minItems: 1,
        maxItems: maxBraces,
        uniqueItems: true,
      },
    },
    required: ["runs"],
    unevaluatedProperties: false,
  };
}

/** What the line's schema refuses beside braces, for its allOf. */
export const bracesRules = (): Schema[] => [
  {
    description: `At most ${maxRingBraces} braces of a ring.`,
    not: {
      properties: {
        closed: { description: "A ring.", const: true },
        braces: holding("Too many braces.", "runs", {
          description: "Too many.",
          type: "array",
          minItems: maxRingBraces + 1,
        }),
      },
      required: ["closed", "braces"],
    },
  },
  ...["vertical", ...besideBraces].map((member): Schema => {
    const given: Schema =
      member === "vertical" ? { description: "Upright.", const: true } : { description: "Given." };
    return {
      description: "Braces of a row lying flat or a round ring, beside nothing that tells one gap.",
      not: {
        properties: { [member]: given, braces: { description: "Braces." } },
        required: [member, "braces"],
      },
    };
  }),
];
