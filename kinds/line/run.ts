// The supposition of a run of places, the form `{run}` of the move suppose: the first and the last
// place of those a fork's option counts — "fifteen less five", "both of them in" — on an open line
// that gives things on its places. It is held against the things with names on the run: a name is
// one the statement counts from an end, so where the question is who stands between, a run that
// takes one in counts too many.
import { isObject } from "../../cores/json.js";
import type { Json } from "../../cores/kind.js";
import { givenAt } from "./box.js";
import { isPlace, type Line, type State } from "./line.js";
import { omitted } from "./lines.js";

/** A run of places, by the numbers of its first and its last; one place where both are one. */
export type Span = readonly [number, number];

/** Why a move names no run the line takes: no pair, a place off the line, or an end left out. */
export type NoRun = "no-run" | "no-place" | "left-out";

/** The run a move or a state names on a line that gives things, or why it names none. */
export function runNamed(line: Line, value: unknown): Span | NoRun {
  if (!isObject(value) || Object.keys(value).some((name) => name !== "run")) return "no-run";
  const run = value.run;
  if (line.closed || !Array.isArray(run) || run.length !== 2) return "no-run";
  const [from, to] = run as readonly Json[];
  if (!isPlace(line, from) || !isPlace(line, to)) return "no-place";
  if (from > to) return "no-run";
  return omitted(line.lines, from) || omitted(line.lines, to) ? "left-out" : [from, to];
}

/** What a run supposed takes in. */
export interface RunSupposition {
  readonly from: number;
  readonly to: number;
  /** The places on the run whose given thing has a name, in order. */
  readonly named: readonly number[];
}

/** A run laid along the line, with the places on it that hold a thing with a name. */
export function runSupposition(line: Line, [from, to]: Span): RunSupposition {
  const named: number[] = [];
  for (let place = from; place <= to; place++) {
    const thing = line.things.get(givenAt(line, place) ?? "");
    if (thing !== undefined && "name" in thing && thing.name !== undefined) named.push(place);
  }
  return { from, to, named };
}

/** The run a state keeps under "supposed", or null where it names none the line takes. */
export function runIn(line: Line, state: State): Span | null {
  const run = runNamed(line, state.supposed);
  return typeof run === "string" ? null : run;
}
