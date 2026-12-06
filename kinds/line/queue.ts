// The queue of a line's names as a problem of the core of constraints: a variable for each name,
// whose values are places, a constraint for each clue, for each name given on a place and for each
// pair of names, which never stand on one place, so that a step of a derivation names the clue it
// follows from. It is apart from the clues' reading, which a module of show handles reaches through
// the line, so that such a module reaches no solver. The kind logic makes its match the same
// problem, by cluesProblem.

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

/** The constraint of the core a clue is, its names' variables by `variable`. */
export function clueConstraint(clue: Clue, variable: (name: string) => number): Constraint {
  switch (clue.form) {
    case "at":
    case "not":
      return {
        kind: clue.form === "at" ? "in" : "out",
        variable: variable(clue.name),
        values: clue.places,
      };
    case "before":
    case "just-before":
      return {
        kind: clue.form === "before" ? "less" : "next",
        a: variable(clue.front),
        b: variable(clue.back),
      };
    default:
      return {
        kind: clue.form === "next-to" ? "adjacent" : "apart",
        a: variable(clue.name),
        b: variable(clue.other),
      };
  }
}

/**
 * Names on places by clues as a problem of the core: a variable for each name, in the order of
 * `names`, with its domain; each name given `in` its place, the clue GIVEN; each clue in its order;
 * and two names never on one place, a `distinct` of each pair, the clue ONE_EACH. A pair, not one
 * `distinct` of every name: a step then reads as a child's, a name off a place another holds, and a
 * chain stalls where a child's does, for a try to pass.
 */
export function cluesProblem(
  names: readonly string[],
  domains: readonly (readonly number[])[],
  given: readonly (readonly [string, number])[],
  clues: readonly Clue[],
): { problem: Problem; clues: string[] } {
  const index = new Map(names.map((id, i) => [id, i]));
  const variable = (id: string) => index.get(id) as number;
  const constraints: Constraint[] = [];
  const ids: string[] = [];
  for (const [id, place] of given) {
    constraints.push({ kind: "in", variable: variable(id), values: [place] });
    ids.push(GIVEN);
  }
  for (const clue of clues) {
    constraints.push(clueConstraint(clue, variable));
    ids.push(clue.id);
  }
  names.forEach((_, i) => {
    for (let j = i + 1; j < names.length; j++) {
      constraints.push({ kind: "distinct", variables: [i, j] });
      ids.push(ONE_EACH);
    }
  });
  return { problem: { domains, constraints }, clues: ids };
}

/** The queue of a line's names, or why it has none, as queueFault says. */
export function queueOf(frame: Frame, clues: readonly Clue[]): Queue | string {
  const fault = queueFault(frame);
  if (fault !== undefined) return fault;
  const { given, hidden } = namesOf(frame);
  const asked = (frame.holds ?? []).flatMap((held, i) => (held === ASKED ? [frame.first + i] : []));
  const names = [...given.map(([id]) => id), ...hidden];
  const places = [...asked, ...given.map(([, place]) => place)].sort((a, b) => a - b);
  const domains = names.map((_, i) => (i < given.length ? places : asked));
  const { problem, clues: ids } = cluesProblem(names, domains, given, clues);
  return {
    names,
    given: given.map(([, place]) => place),
    asked,
    places,
    problem,
    clues: ids,
  };
}
