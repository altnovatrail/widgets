// What a check lays on the panel of dots, worked out with no DOM from the layout and what the kind
// says the bands checked lay: each side's steps from peg to peg in its place outside the band, on a
// pill that the pegs and the other bands do not show through; a small square in each corner that
// is square, its sides along the band's; and the ring round the first side, or the first corner,
// that breaks a square. Each band checked is laid in the scene's order, and nothing moves: the
// layout kept the room of each.

import type { Laid } from "../../kinds/dots/bands.js";
import type { Point } from "../frame.js";
import { circle, type Drawn, path, rect, words } from "../line/shapes.js";
import { CHECK_SIZES, type LaidBand, LEADING } from "./lattice.js";
import { type Layout, pathOf } from "./layout.js";

/** A line of a side's steps: its words, centred on a point, kept to the room of their pill. */
export interface Steps {
  readonly words: Drawn;
  readonly room: number;
}

export interface ChecksLaid {
  /** The pills under the steps, the squares in square corners and the rings, back to front. */
  readonly figures: readonly Drawn[];
  /** The steps of each side, over their pills. */
  readonly steps: readonly Steps[];
}

/** A unit step from one point towards another. */
function toward(from: Point, to: Point): Point {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  return { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
}

/** The small square in a corner of a band, its two sides along the band's sides there. */
function cornerSquare(b: LaidBand, corner: number, side: number): Drawn {
  const n = b.corners.length;
  const at = b.corners[corner - 1] as Point;
  const u = toward(at, b.corners[corner % n] as Point);
  const v = toward(at, b.corners[(corner - 2 + n) % n] as Point);
  const square = [
    at,
    { x: at.x + u.x * side, y: at.y + u.y * side },
    { x: at.x + (u.x + v.x) * side, y: at.y + (u.y + v.y) * side },
    { x: at.x + v.x * side, y: at.y + v.y * side },
  ];
  return path("square-corner", pathOf(square, true));
}

/** A ring round a side: two half circles about its ends, joined along it. */
function sideRing(from: Point, to: Point, r: number): Drawn {
  const u = toward(from, to);
  const n = { x: -u.y * r, y: u.x * r };
  const p = (q: Point) => `${Math.round(q.x * 100) / 100} ${Math.round(q.y * 100) / 100}`;
  const a1 = { x: from.x + n.x, y: from.y + n.y };
  const b1 = { x: to.x + n.x, y: to.y + n.y };
  const b2 = { x: to.x - n.x, y: to.y - n.y };
  const a2 = { x: from.x - n.x, y: from.y - n.y };
  return path(
    "breaks",
    `M${p(a1)} L${p(b1)} A${r} ${r} 0 0 0 ${p(b2)} L${p(a2)} A${r} ${r} 0 0 0 ${p(a1)} Z`,
  );
}

/** What the bands checked lay, as the kind gives them, over the layout; nothing on a scene with no lattice. */
export function checksLaid(l: Layout, checks: readonly Laid[]): ChecksLaid {
  const c = CHECK_SIZES[l.device];
  const bands = new Map((l.lattice?.bands ?? []).map((b) => [b.id, b] as const));
  const figures: Drawn[] = [];
  const pills: Drawn[] = [];
  const steps: Steps[] = [];
  for (const check of checks) {
    const b = bands.get(check.band);
    if (b === undefined) continue;
    figures.push(...check.square.map((corner) => cornerSquare(b, corner, c.corner)));
    const breaks = check.breaks;
    if (breaks !== null && "side" in breaks) {
      const side = b.sides[breaks.side - 1];
      if (side !== undefined) figures.push(sideRing(side.from, side.to, c.sideRing));
    } else if (breaks !== null) {
      const at = b.corners[breaks.corner - 1] as Point;
      figures.push(circle("breaks", at.x, at.y, c.ring));
    }
    for (const side of b.sides) {
      if (side.steps === null) continue;
      const { pill, at, lines, size } = side.steps;
      pills.push(rect("steps-pill", pill.x, pill.y, pill.width, pill.height, pill.height / 2));
      lines.forEach((line, i) => {
        const y = at.y + (i - (lines.length - 1) / 2) * size * LEADING;
        steps.push({ words: words("steps", at.x, y, size, line), room: pill.width });
      });
    }
  }
  return { figures: [...pills, ...figures], steps };
}
