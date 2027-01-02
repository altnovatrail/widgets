// What a finger taps of the picture of angles: a target for each angle and each stretch of a side,
// clear of the others wherever the picture leaves the room.
import type { Scene } from "../../kinds/dots/kind.js";
import { inside } from "../../kinds/dots/pieces.js";
import type { Box, Point } from "../frame.js";
import {
  ALONG,
  arcPoints,
  between,
  type LaidCorner,
  type LaidSide,
  long,
  off,
} from "./anglesForm.js";
import { boxAt } from "./clear.js";

/** The least side of what a finger taps. */
export const LEAST = 24;
/** The furthest from an angle's corner that a finger taps it. */
const FURTHEST = 64;
/** Whether two targets lie apart, so that a finger tells one from the other. */
const clearOf = (a: Box, b: Box): boolean =>
  Math.abs(a.x - b.x) >= LEAST - 0.01 || Math.abs(a.y - b.y) >= LEAST - 0.01;

/**
 * What a finger taps of each angle and each stretch, each clear of the others where there is room:
 * an angle further out along the line that halves it where a neighbour lies near its corner, the
 * narrower first, so that one within another is reached; a stretch at another place along it where
 * an angle takes its middle.
 */
export function targetsOf(
  scene: Scene,
  sides: readonly LaidSide[],
  corners: readonly LaidCorner[],
  reach: (one: LaidCorner) => number,
): { readonly sides: LaidSide[]; readonly corners: LaidCorner[] } {
  const size = { width: LEAST, height: LEAST };
  const taken: Box[] = [];
  const held: (readonly Point[])[] = [];
  const free = (at: Point) => taken.every((one) => clearOf(one, boxAt(at, size)));
  const played = scene.plays.has("carry") || scene.plays.has("fill");
  const laid = new Map<LaidCorner, Pick<LaidCorner, "shape" | "target">>();
  const narrow = [...corners].sort((a, b) => Math.abs(a.turn) - Math.abs(b.turn));
  for (const one of narrow.filter(({ marked }) => marked && played)) {
    const most = Math.max(LEAST / 2, Math.min(reach(one) * 0.8, FURTHEST));
    const ways = [0.5, 0.35, 0.65].map((part) => one.from + one.turn * part);
    const places: { readonly at: Point; readonly by: number }[] = [];
    for (let by = LEAST / 2; by <= most; by += 2) {
      for (const way of ways) places.push({ at: off(one.vertex, way, by), by });
    }
    if (one.size.width > 0) places.push({ at: one.label, by: 0 });
    const place =
      places.find(({ at }) => free(at) && !held.some((shape) => inside(at, shape))) ??
      (places[0] as (typeof places)[number]);
    const past = long(one.vertex, one.sector[1] as Point);
    const wide = Math.max(past, place.by === 0 ? 0 : Math.min(place.by + LEAST / 2, reach(one)));
    const shape = [one.vertex, ...arcPoints(one.vertex, one.from, one.turn, wide)];
    const target = boxAt(place.at, size);
    laid.set(one, { shape, target });
    taken.push(target);
    held.push(shape);
  }
  return {
    corners: corners.map((one) => ({ ...one, ...laid.get(one) })),
    sides: sides.map((side) => {
      if (!side.stretch) return side;
      const places = ALONG.map((t) => between(side.from, side.to, t));
      const at =
        places.find((place) => free(place) && !held.some((shape) => inside(place, shape))) ??
        (places[0] as Point);
      const target = boxAt(at, size);
      taken.push(target);
      return { ...side, target };
    }),
  };
}

/** The targets a finger tells apart: no two lie over one another. */
export const apart = (targets: readonly Box[]): boolean =>
  targets.every((a, i) => targets.slice(i + 1).every((b) => clearOf(a, b)));
