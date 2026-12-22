// The queue of a line's names as a problem of the core of constraints: a variable for each name,
// whose values are places, a constraint for each clue, for each name given on a place and for each
// pair of names, which never stand on one place, so that a step of a derivation names the clue it
// follows from. It is apart from the clues' reading, which a module of show handles reaches through
// the line, so that such a module reaches no solver. The kind logic makes its match the same
// problem, by cluesProblem.

import type { Constraint, Problem } from "../../cores/constraints.js";
import {
  type Clue,
  type Frame,
  GIVEN,
  hidingPlaces,
  namesOf,
  ONE_EACH,
  queueFault,
} from "./clues.js";

/** A queue of names as the core of constraints solves it. */
export interface Queue {
  /** The names, by their things' IDs, in the order of the variables: given in place order, then hidden in the box's. */
  readonly names: readonly string[];
  /** The places of the names given, the first variables, in their order. */
  readonly given: readonly number[];
  /** The places the hidden names stand on: the "?", round a ring the empty places too. */
  readonly asked: readonly number[];
  /** The places of the queue: those of the names hidden and of the names given, ascending. */
  readonly places: readonly number[];
  readonly problem: Problem;
  /** The clue each constraint of the problem stands for, by its index: an ID of the scene's clues, GIVEN or ONE_EACH. */
  readonly clues: readonly string[];
}

/** How many places on round a ring the second name of a clue may stand from the first. */
function onwards(form: Clue["form"], ring: number): number[] {
  const every = Array.from({ length: ring }, (_, on) => on);
  const near = (on: number) => on === 1 || on === ring - 1;
  switch (form) {
    case "just-before":
      return [1 % ring];
    case "next-to":
      return every.filter(near);
    case "not-next-to":
      return every.filter((on) => !near(on));
    case "opposite":
      return every.filter((on) => 2 * on === ring);
    default:
      return every.filter((on) => 2 * on !== ring);
  }
}

/**
 * The constraint of the core a clue is, its names' variables by `variable`; `ring` is the count of
 * places of a ring, whose last is next to its first, left out for a row.
 */
export function clueConstraint(
  clue: Clue,
  variable: (name: string) => number,
  ring?: number,
): Constraint {
  if (ring !== undefined && !("places" in clue)) {
    const [a, b] = "front" in clue ? [clue.front, clue.back] : [clue.name, clue.other];
    return {
      kind: "around",
      a: variable(a),
      b: variable(b),
      places: ring,
      by: onwards(clue.form, ring),
    };
  }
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
 * chain stalls where a child's does, for a try to pass. `ring` as clueConstraint has it.
 */
export function cluesProblem(
  names: readonly string[],
  domains: readonly (readonly number[])[],
  given: readonly (readonly [string, number])[],
  clues: readonly Clue[],
  ring?: number,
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
    constraints.push(clueConstraint(clue, variable, ring));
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
  const asked = hidingPlaces(frame);
  const names = [...given.map(([id]) => id), ...hidden];
  const places = [...asked, ...given.map(([, place]) => place)].sort((a, b) => a - b);
  const domains = names.map((_, i) => (i < given.length ? places : asked));
  const { problem, clues: ids } = cluesProblem(
    names,
    domains,
    given,
    clues,
    frame.closed ? frame.places : undefined,
  );
  return {
    names,
    given: given.map(([, place]) => place),
    asked,
    places,
    problem,
    clues: ids,
  };
}
