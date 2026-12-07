// How the bar of bars fills over the time of a move, with no DOM: a move that fills more of the bar
// — a thing added, a head grown — fills each cell whose look it changes one after another, in the
// order of the cells, its tint and its count in steps laid as it is reached; the things fill the
// bar from its left group by group, so a thing added to a group before another moves the other's
// cells on, and those cells change too. A move that fills fewer, as an undo does, is laid at once.

import type { Counts } from "../../kinds/bars/counts.js";
import { standing } from "../../kinds/bars/counts.js";
import type { Scene } from "../../kinds/bars/scene.js";
import type { Layout } from "./layout.js";
import { filling, stepsOf } from "./shown.js";

/** How long one cell of the bar takes to fill, in milliseconds. */
export const CELL_MS = 120;

/** The cells a motion fills, one after another, in their order. */
export interface Fill {
  readonly cells: readonly number[];
}

/** How many cells of the bar the things fill at the counts: none where the scene keeps it plain. */
export function filledCount(scene: Scene, counts: Counts): number {
  if (!scene.fill || scene.whole === null) return 0;
  return standing(scene, counts).reduce(
    (most, { cells }) => (cells === null ? most : Math.max(most, cells[1])),
    0,
  );
}

/** What a state lays in each cell it fills: the tint of the group that fills it and its count. */
export function cellLooks(l: Layout, scene: Scene): ReadonlyMap<number, string> {
  const groups = new Map(l.groups.map((g) => [g.group.id, g.n]));
  const steps = stepsOf(l, scene);
  return new Map(
    [...filling(l, scene)].map(([n, t]) => [
      n,
      `${groups.get(t.standing.group) ?? 0} ${steps.get(n) ?? ""}`,
    ]),
  );
}

/**
 * The cells a move fills, from the layout before it to the one after: each the state after fills
 * with a look it did not have before, in their order; none where the bar fills fewer or as many.
 */
export function fillOf(before: Layout, after: Layout, scene: Scene): Fill {
  const was = cellLooks(before, scene);
  const now = cellLooks(after, scene);
  if (now.size <= was.size) return { cells: [] };
  const cells = [...now]
    .filter(([n, look]) => was.get(n) !== look)
    .map(([n]) => n)
    .sort((a, b) => a - b);
  return { cells };
}

/** How long the bar takes to fill the cells of a move. */
export const fillMs = ({ cells }: Fill): number => cells.length * CELL_MS;

/** The cells still to fill as a share of the motion's time has run, 0 to 1: laid as yet empty. */
export function unfilledAt({ cells }: Fill, share: number): ReadonlySet<number> {
  if (share >= 1) return new Set();
  return new Set(cells.slice(Math.floor(Math.max(0, share) * cells.length)));
}
