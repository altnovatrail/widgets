// The queue of a line's names as a problem of the core of constraints: a variable for each name,
// whose values are places, a constraint for each clue, for each name given on a place and for each
// pair of names, which never stand on one place, so that a step of a derivation names the clue it
// follows from. It is apart from the clues' reading, which a module of show handles reaches through
// the line, so that such a module reaches no solver.

import type { Constraint, Problem } from "../../cores/constraints.js";
import { type Clue, type Frame, GIVEN, namesOf, ONE_EACH, queueFault } from "./clues.js";
import { ASKED } from "./things.js";

/** A queue of names as the core of constraints solves it. */
export interface Queue {
  /** The names, by their things' IDs, in the order of the variables: given in place order, then hidden in the box's. */
  readonly names: readonly string[];
  /** The places of the names given, the first variables, in their order. */
  readonly given: readonly number[];
  /** The places of the "?", where the hidden names stand. */
  readonly asked: readonly number[];
  /** The places of the queue: the "?" and the places of the names given, ascending. */
  readonly places: readonly number[];
  readonly problem: Problem;
  /** The clue each constraint of the problem stands for, by its index: an ID of the scene's clues, GIVEN or ONE_EACH. */
  readonly clues: readonly string[];
}

/** The queue of a line's names, or why it has none, as queueFault says. */
export function queueOf(frame: Frame, clues: readonly Clue[]): Queue | string {
  const fault = queueFault(frame);
  if (fault !== undefined) return fault;
  const { given, hidden } = namesOf(frame);
  const asked = (frame.holds ?? []).flatMap((held, i) => (held === ASKED ? [frame.first + i] : []));
  const names = [...given.map(([id]) => id), ...hidden];
  const places = [...asked, ...given.map(([, place]) => place)].sort((a, b) => a - b);
  const index = new Map(names.map((id, i) => [id, i]));
  const at = (id: string) => index.get(id) as number;
  const constraints: Constraint[] = [];
  const ids: string[] = [];
  given.forEach(([id, place]) => {
    constraints.push({ kind: "in", variable: at(id), values: [place] });
    ids.push(GIVEN);
  });
  for (const clue of clues) {
    if ("name" in clue) {
      const kind = clue.form === "at" ? "in" : "out";
      constraints.push({ kind, variable: at(clue.name), values: clue.places });
    } else {
      const kind = clue.form === "before" ? "less" : "next";
      constraints.push({ kind, a: at(clue.front), b: at(clue.back) });
    }
    ids.push(clue.id);
  }
  // Two names never on one place, a constraint for each pair: a step then reads as a child's, a
  // name off a place another holds, and a chain stalls where a child's does, for a try to pass.
  names.forEach((_, i) => {
    for (let j = i + 1; j < names.length; j++) {
      constraints.push({ kind: "distinct", variables: [i, j] });
      ids.push(ONE_EACH);
    }
  });
  return {
    names,
    given: given.map(([, place]) => place),
    asked,
    places,
    problem: {
      domains: names.map((_, i) => (i < given.length ? places : asked)),
      constraints,
    },
    clues: ids,
  };
}
