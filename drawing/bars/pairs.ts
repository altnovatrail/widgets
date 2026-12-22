// The rows of a scene of the mode of rows as the tutor's showings read them, with no DOM, at the
// counts of a state: the row an ID names — a group's, or a kind's where the rows are by kind —; the
// two rows a goal compares; the pairs of two rows, the first thing of one with the first of the
// other and on in the order they stand, and the things of the longer left over; and of the goal
// same, the things its fewest moves still put into a row, laid faded at its end, and those they
// still take from the end of another.

import { type Counts, countIs, countsOf, standing, totalOf } from "../../kinds/bars/counts.js";
import type { Scene } from "../../kinds/bars/kind.js";
import type { Selection } from "../../kinds/bars/scene.js";
import type { Spare } from "./layout.js";

/** Things of a kind the solver lays faded in a group, past those it holds. */
export interface Faded extends Spare {
  readonly thing: string;
}

/**
 * The IDs of the rows the panel lays, top down: its groups', or where the rows are by kind the kinds
 * the groups hold or may be given, in the order of their IDs.
 */
export function rowIds(scene: Scene): string[] {
  if (scene.by !== "kind") return scene.groups.map((group) => group.id);
  const kinds = countsOf(scene, {}).flatMap(([, held]) => held.map(([thing]) => thing));
  return [...new Set(kinds)].sort((a, b) => Number(a > b) - Number(a < b));
}

/** The row an ID names, as a selection: a group's, or a kind's where the rows are by kind. */
export function rowNamed(scene: Scene, id: string): Selection | null {
  if (!rowIds(scene).includes(id)) return null;
  return scene.by === "kind" ? { of: id, in: null } : { of: null, in: id };
}

/** The things a selection takes at counts, by their parts, in the order they stand. */
export const thingsOf = (scene: Scene, counts: Counts, selection: Selection): string[] =>
  standing(scene, counts)
    .filter(
      (one) =>
        (selection.of === null || selection.of === one.thing) &&
        (selection.in === null || selection.in === one.group),
    )
    .map((one) => one.part);

/**
 * The two rows a goal compares: the selections of difference, the groups of same or of age-gap;
 * under any other goal, or none, the panel's two rows where it lays two. Null where it lays another
 * number: of three or four, which two to pair is the tutor's to say.
 */
export function comparedOf(scene: Scene): readonly [Selection, Selection] | null {
  const { goal } = scene;
  if (goal?.asks === "difference") return [goal.a, goal.b];
  if (goal?.asks === "same" || goal?.asks === "age-gap") {
    return [
      { of: null, in: goal.a },
      { of: null, in: goal.b },
    ];
  }
  const ids = rowIds(scene);
  const [a, b] = ids.map((id) => rowNamed(scene, id));
  return a != null && b != null && ids.length === 2 ? [a, b] : null;
}

/** The pairs of two lists of things, one by one from their first, and the longer's left over. */
export function pairsOf(
  a: readonly string[],
  b: readonly string[],
): { readonly pairs: readonly (readonly [string, string])[]; readonly over: readonly string[] } {
  const n = Math.min(a.length, b.length);
  const pairs = a.slice(0, n).map((part, i) => [part, b[i] as string] as const);
  return { pairs, over: [...a.slice(n), ...b.slice(n)] };
}

/**
 * What the fewest moves of the goal same still make at counts, against the counts they make: each
 * group that holds fewer things than they leave it gets as many more faded, of the kinds it lacks,
 * in the order of their IDs; each that holds more gives the last of its row, as a move takes them.
 * Only the goal's two groups, whatever moved in a third. Nothing where the two hold as many
 * already, the goal is no same, or the rows are by kind, whose groups keep no places of their own.
 */
export function sameAnswer(
  scene: Scene,
  counts: Counts,
): { readonly faded: readonly Faded[]; readonly leaving: readonly string[] } {
  const { goal, made } = scene;
  const faded: Faded[] = [];
  const leaving: string[] = [];
  if (goal?.asks !== "same" || made === null || scene.by === "kind") return { faded, leaving };
  if (totalOf(counts, goal.a) === totalOf(counts, goal.b)) return { faded, leaving };
  for (const [group, kinds] of made.filter(([id]) => id === goal.a || id === goal.b)) {
    const now = totalOf(counts, group);
    let lacks = totalOf(made, group) - now;
    for (const [thing, n] of kinds) {
      const count = Math.min(lacks, n - countIs(counts, group, thing));
      if (count <= 0) continue;
      faded.push({ group, thing, count });
      lacks -= count;
    }
    if (lacks < 0) {
      const own = standing(scene, counts).filter((one) => one.group === group);
      leaving.push(...own.slice(lacks).map((one) => one.part));
    }
  }
  return { faded, leaving };
}
