// The frames of a ring's gaps, as their parts report them: each turned with its gap, from a little
// inside the ring to as far out of it as a hop needs and the stage has room. A host draws a hop
// along such a frame, from the middle of its side at one place to the middle of its side at the
// next, bowed out, so the hop runs outside the ring, clear of what stands on both places and of its
// names. Nothing here names the DOM.
import { type Box, boxAround, type Point } from "../frame.js";
import { GAP_LEAST, isOmitted, type Layout, type Spot, turnedFrame } from "./layout.js";
import { NAME } from "./words.js";

/** The frame of a ring's gap: its box, and its corners, the outer side's first, from place to place. */
export interface HopFrame {
  readonly box: Box;
  readonly corners: readonly Point[];
}

/** How high a host bows a hop out of the line between its ends: a share of the frame's depth. */
export const HOP_BOW = 1 / 8;
/**
 * How far a frame reaches in from the line between its places: a share of the side of their things,
 * or, on a line of posts, in px. How far a hop keeps from a thing, a post or a name, half its own
 * stroke and a little more; from the ring's own line, at its top; and a frame from the stage's edges.
 */
export const HOP = { inside: 0.25, posts: 8, clear: 2, ring: 6, edge: 1 } as const;
/** The points of a hop held clear of what stands beside it, from one end to the other. */
const SAMPLES = 16;
/** How much shorter a hop is tried where it is not clear. */
const STEP = 1;

/** A gap: its middle, the unit vectors on along the line and out of the ring, and half its length. */
interface Gap {
  readonly mid: Point;
  readonly on: Point;
  readonly out: Point;
  readonly half: number;
  readonly ends: readonly [Spot, Spot];
  /** How much farther along the line each end's share of the ring goes, a pixel out. */
  readonly slopes: readonly [number, number];
}

function gapOf(l: Layout, index: number): Gap {
  const a = l.spots[index] as Spot;
  const b = l.spots[(index + 1) % l.spots.length] as Spot;
  const [x, y] = [b.at.x - a.at.x, b.at.y - a.at.y];
  const length = Math.hypot(x, y);
  const on = { x: x / length, y: y / length };
  // A ring's places go clockwise on the screen, so out of it lies to the left of the way on.
  const out = { x: on.y, y: -on.x };
  // Neighbouring gaps part at a place's own way out: at a corner of a figure, half its turn.
  const slope = ({ normal: n }: Spot) => (n.x * on.x + n.y * on.y) / (n.x * out.x + n.y * out.y);
  return {
    mid: { x: (a.at.x + b.at.x) / 2, y: (a.at.y + b.at.y) / 2 },
    on,
    out,
    half: length / 2,
    ends: [a, b],
    slopes: [-slope(a), slope(b)],
  };
}

/** A point of a gap's own axes, so far on from its middle and so far out, on the stage. */
const at = ({ mid, on, out }: Gap, u: number, v: number): Point => ({
  x: mid.x + u * on.x + v * out.x,
  y: mid.y + u * on.y + v * out.y,
});

/** Whether a point lies clear of what a place shows: its thing with its name, or its post. */
function isClear(l: Layout, name: number, { at: spot, normal }: Spot, p: Point): boolean {
  const [x, y] = [p.x - spot.x, p.y - spot.y];
  if (l.thing > 0) {
    if (Math.hypot(x, y) < l.out + HOP.clear) return false;
    if (l.names === undefined) return true;
    const wide = Math.min(name, l.names.room) / 2 + HOP.clear;
    return Math.abs(x) >= wide || Math.abs(y - l.names.off) >= NAME / 2 + HOP.clear;
  }
  const beside = Math.abs(x * normal.y - y * normal.x);
  const up = x * normal.x + y * normal.y;
  return beside >= Math.max(l.picture, 8) / 2 + HOP.clear || up >= l.post + HOP.clear;
}

/** How far out frames may reach whose outer sides go so far each way, on every side of a ring. */
function roomOut(l: Layout, gaps: readonly Gap[], side: number): number {
  // The ring stands as far from what lies under it as from the stage's top, where it is round.
  const under = Math.min(l.box?.box.y ?? l.height, l.shape === "round" ? 2 * l.centre.y : l.height);
  let most = Number.POSITIVE_INFINITY;
  for (const { mid, on, out } of gaps) {
    for (const u of [-side, side]) {
      for (const [from, along, away, end] of [
        [mid.x, on.x, out.x, l.width],
        [mid.y, on.y, out.y, under],
      ] as const) {
        if (Math.abs(away) < 1e-6) continue;
        const edge = away > 0 ? end - HOP.edge : HOP.edge;
        most = Math.min(most, (edge - from - u * along) / away);
      }
    }
  }
  return most;
}

/**
 * The frames of a ring's gaps, each by the index of its first place; none beside a place left out,
 * nor on a ring of two places, whose hop would go half the way round. Every frame reaches out for a
 * hop over the things, half as high as the posts, and over the ring's own line, or as far as the
 * stage has room all round; and along the ring as far as the hop keeps clear of both places, never
 * into the next gap's frame. Where a name leaves less, the frame keeps the area a gap's own frame
 * has, for the finger, and the hop may graze the name. `name` is the width of the ring's longest.
 */
export function hopFrames(l: Layout, name = 0): readonly (HopFrame | undefined)[] {
  if (l.spots.length < 3) return [];
  const gaps = l.spots.map((_, i) => gapOf(l, i));
  return gaps.map((gap, index) => {
    if (isOmitted(l, index) || isOmitted(l, (index + 1) % gaps.length)) return undefined;
    const { half, ends, slopes } = gap;
    // How far out of the line between the places the ring's own line runs: none on a figure's side.
    const chord = l.shape === "round" ? Math.sqrt(l.radius ** 2 - half ** 2) : 0;
    const ring = (u: number) =>
      l.shape === "round" ? Math.sqrt(Math.max(0, l.radius ** 2 - u ** 2)) - chord : 0;
    const inner = ring(0) / 2 - (l.thing > 0 ? HOP.inside * l.thing : HOP.posts);
    const over = l.thing > 0 ? l.out + 2 * HOP.clear : l.post / 2;
    const wanted = 2 * Math.max(over, ring(0) + 2 * HOP.clear) - inner;
    const area = (2 * half - l.thing) * l.thing;
    const least = (depth: number) => Math.max(GAP_LEAST, area / Math.max(1, 0.9 * l.thing, depth));

    // The frames of neighbouring gaps come closest at their inner sides.
    let [back, on] = slopes.map((slope) => half + inner * slope - HOP.clear) as [number, number];
    let outer = wanted;
    for (;;) {
      outer = Math.min(wanted, roomOut(l, gaps, Math.max(back, on)));
      const bow = (outer - inner) * HOP_BOW;
      const height = (outer + inner) / 2;
      let [first, next] = [true, true];
      for (let k = 0; k <= SAMPLES; k++) {
        const s = (2 * k) / SAMPLES - 1;
        const p = at(gap, (on - back + s * (on + back)) / 2, height + bow * (1 - s * s));
        first &&= isClear(l, name, ends[0], p);
        next &&= isClear(l, name, ends[1], p);
      }
      // Where the stage holds the hop too low over the ring's line, a shorter one has more room.
      const low = outer < wanted && height + bow - ring((on - back) / 2) < HOP.ring;
      const shorter = back + on - 2 * STEP;
      const lower = low && shorter >= least(wanted - inner);
      if (!lower && ((first && next) || shorter < least(outer - inner))) break;
      if (lower || !first) back -= STEP;
      if (lower || !next) on -= STEP;
    }
    const mid = at(gap, (on - back) / 2, (outer + inner) / 2);
    const { corners } = turnedFrame(mid, gap.on, back + on, outer - inner);
    // A host stands a bar upright in the middle of the box: the box reaches as far to either side of
    // the line between the places, so that the bar parts them, not the room outside the ring.
    const across = corners.map(({ x, y }) => ({ x: 2 * gap.mid.x - x, y }));
    return { box: boxAround([...corners, ...across], 0), corners };
  });
}
