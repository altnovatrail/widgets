// How a mark keeps clear of the words under the things of line: a queue writes each name straight
// under its picture, and a row may write "front" and "back" under its ends, so a ring as far out
// below a thing as it is above would run through the word. Where a line writes any, every ring and
// every outline of a run keeps its top and stops above them, on each place alike, so the marks of a
// line look one way; elsewhere it stays round its thing. Nothing here names the DOM.
import type { Point } from "../frame.js";
import { beside, type Layout, loop } from "./layout.js";

/** A ring on the stage: its middle and its radius. */
export interface Ring {
  readonly at: Point;
  readonly r: number;
}

/** A ring round a thing of a side at a point, its bottom no lower than the thing's, its top kept. */
export function aboveName(at: Point, side: number, r: number): Ring {
  const lift = Math.max(0, r - side / 2) / 2;
  return { at: { x: at.x, y: at.y - lift }, r: r - lift };
}

/** A ring round the thing on a place, by its point: above the words, where the line writes any under its things. */
export const placeRingAt = (l: Layout, at: Point, r: number): Ring =>
  l.names === undefined ? { at, r } : aboveName(at, l.thing, r);

/**
 * The outline round a run of places as `loop` gives it, out from them by `across`; on a row that
 * writes words under its things, down no farther than the things' bottoms.
 */
export function runOutline(
  l: Layout,
  from: number,
  to: number,
  across: number,
  beyond: number,
  corner: number,
): string | undefined {
  const lift =
    l.names !== undefined && l.shape === "row" ? Math.max(0, across - l.thing / 2) / 2 : 0;
  if (lift === 0) return loop(l, from, to, across, beyond, corner);
  const spots = l.spots.map((spot) => ({ ...spot, at: beside(spot, lift) }));
  return loop({ ...l, spots }, from, to, across - lift, beyond, corner);
}
