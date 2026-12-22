// The supposition of a count of cuts, the form `{cuts}` of the move suppose: how many cuts a fork's
// option gives a log — a cut for each piece, a cut for each line, one fewer —, on a line drawn as a
// log or a pole, which stands open and bare. The cuts are laid on the inner places one after
// another from the line's first end, so a cut too few leaves a line whole and one too many falls on
// the line's last end, where nothing is left to cut off. It counts nothing: the pieces and the
// minutes stay the learner's to say.
import { isObject } from "../../cores/json.js";
import type { Line, State } from "./line.js";
import { lastPlace, maxPlaces, placesOf } from "./line.js";

/** The most cuts a supposition lays. */
export const maxCuts = maxPlaces;

/** Whether a line takes a count of cuts supposed: a log or a pole. */
export const takesCuts = (line: Line): boolean => line.body !== null;

/** The cuts a move or a state names, 1 to the most, or why it names none. */
export function cutsNamed(value: unknown): number | "no-cuts" {
  if (!isObject(value) || Object.keys(value).some((name) => name !== "cuts")) return "no-cuts";
  const cuts = value.cuts;
  return Number.isInteger(cuts) && (cuts as number) >= 1 && (cuts as number) <= maxCuts
    ? (cuts as number)
    : "no-cuts";
}

/** The cuts a state keeps under "supposed", or null where it names none the line takes. */
export function supposedCutsOf(line: Line, state: State): number | null {
  const cuts = takesCuts(line) ? cutsNamed(state.supposed) : "no-cuts";
  return typeof cuts === "string" ? null : cuts;
}

/** What supposed cuts give along the line. */
export interface CutsSupposition {
  /** The inner places the cuts lie on, forward from the line's first end. */
  readonly laid: readonly number[];
  /** The first inner place left whole, where the cuts are fewer than the inner places. */
  readonly whole: number | null;
  /** The line's last place, where they are more: the next cut falls on the end. */
  readonly past: number | null;
}

/**
 * Cuts laid on a line's inner places, one after another from its first end, so many in all: a place
 * the state has sawn already takes its cut with nothing to lay, and is never left whole.
 */
export function cutsSupposition(line: Line, state: State, cuts: number): CutsSupposition {
  const inner = Array.from({ length: line.places - 2 }, (_, i) => line.first + 1 + i);
  const cut = placesOf(line, state, "cuts");
  const whole = (place: number) => !cut.includes(place);
  return {
    laid: inner.slice(0, cuts).filter(whole),
    whole: inner.slice(cuts).find(whole) ?? null,
    past: cuts > inner.length ? lastPlace(line) : null,
  };
}
