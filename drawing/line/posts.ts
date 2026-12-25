// What the stage lays of a line's posts, worked out with no DOM: each post a bare post out from its
// place, or its picture standing on it; the rails between neighbouring posts, where the line draws
// them; the rails a supposition lays, faded, with a ring round the first gap it leaves bare or lays
// twice, or round the last post of an open line, past which a rail has no post to go to; and the
// spacing with its unit, written over the gap between the first two places.

import {
  beside,
  between,
  LABEL,
  type Layout,
  midway,
  type Point,
  TARGET,
  UNIT_OFF,
} from "./layout.js";
import { indexOf, type Picture } from "./picture.js";
import { BREAK_OUT } from "./suppose.js";

/** A post as the stage lays it: a bare post from a point to another, or a picture on a point. */
export type PostLaid =
  { readonly from: Point; readonly to: Point } | { readonly at: Point; readonly side: number };

export interface PostsLaid {
  readonly posts: readonly PostLaid[];
  /** The rails between neighbouring posts, as SVG paths' data; none where the line draws none. */
  readonly rails: readonly string[];
  /** The rails supposed, faded, as SVG paths' data. */
  readonly supposed: readonly string[];
  /** The rings round the first gap the rails supposed leave bare or lay twice, or the post passed. */
  readonly rings: readonly { readonly at: Point; readonly r: number }[];
  /** The spacing and its unit, over the first gap, where the line names a unit. */
  readonly unit?: { readonly at: Point; readonly text: string };
}

/** A ring round a gap between posts: a share of the pitch, between its least and greatest radius. */
export const GAP_RING = { share: 0.4, least: 10, most: 20 } as const;

/** The radius of a ring round a gap between neighbouring places a pitch apart. */
export const gapRing = (pitch: number): number =>
  Math.min(GAP_RING.most, Math.max(GAP_RING.least, pitch * GAP_RING.share));

/** What the stage lays of the posts of a picture on a layout. */
export function postsLaid(shown: Picture, l: Layout): PostsLaid {
  const line = shown.line;
  const at = (place: number) => indexOf(line, place);
  const posts = shown.posts.flatMap((place): PostLaid[] => {
    const spot = l.spots[at(place)];
    if (spot === undefined) return [];
    if (l.picture > 0) {
      return [{ at: beside(spot, l.out + l.post - l.picture / 2), side: l.picture }];
    }
    return [{ from: beside(spot, 2 + l.out), to: beside(spot, l.post + l.out) }];
  });
  const path = (gap: readonly [number, number]) => between(l, at(gap[0]), at(gap[1]));
  const rails = line.rails ? shown.gaps.map(path) : [];
  const railed = shown.railed;
  const supposed = railed === null ? [] : railed.laid.map(path);
  const rings: { at: Point; r: number }[] = [];
  const gap = railed?.bare ?? railed?.twice ?? null;
  if (gap !== null) rings.push({ at: midway(l, at(gap[0]), at(gap[1])).at, r: gapRing(l.pitch) });
  const past = railed?.past ?? null;
  const spot = past === null ? undefined : l.spots[at(past)];
  if (spot !== undefined) {
    rings.push({ at: beside(spot, l.out + l.post / 2), r: l.post / 2 + BREAK_OUT });
  }
  const [first, second] = l.spots;
  // Over a row of things with pictured posts the words would reach past the stage's top edge.
  const over = (point: Point): Point => ({ x: point.x, y: Math.max(LABEL / 2 + 1, point.y) });
  // Where a learner hops over the gaps, the words stand over the hop.
  const hopsTop = line.hops ? Math.max(TARGET, l.post) + l.pitch / 2 : l.post;
  const unit =
    line.unit === null || first === undefined || second === undefined
      ? undefined
      : {
          at: over(beside(midway(l, 0, 1), l.out + hopsTop + UNIT_OFF)),
          text: `${line.spacing} ${line.unit}`,
        };
  return { posts, rails, supposed, rings, ...(unit === undefined ? {} : { unit }) };
}
