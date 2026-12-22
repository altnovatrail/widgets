// The pairs of a scene of bars that plays pair: two rows of groups, the upper the scene's first
// group, a thing of one joined to a thing of the other by a line, one to one. A pair is the places
// of its two things in their rows, and no two pairs' lines cross: a pair whose line would cross
// another's is refused, so that the pairings a learner can make are as many as the ways of
// choosing as many things of each row, in order, which keeps every scene of the lesson within the
// kind's limit of states. Where the scene pairs by place, a thing pairs only with the one in its
// place in the other row, so that the pairings are as many as the choices of the shorter row's
// things, and rows of fourteen and six stay within that limit. A state names each pair under the
// part of its lower thing, its upper's part the value, the pairs in the order of the lower row, so
// that one pairing is one JSON whatever order the taps came in.
import { isObject } from "../../cores/json.js";
import type { Group, Scene } from "./scene.js";
import { thingPart } from "./scene.js";

/** What the pairs of a scene are read off. */
type Rows = Pick<Scene, "pair" | "byPlace" | "groups">;

/** A pair, by the places from 1 of its two things: the upper row's and the lower row's. */
export interface Pair {
  readonly upper: number;
  readonly lower: number;
}

/** The two rows of a scene that plays pair, top down; null where it plays none. */
export function pairRows(
  scene: Pick<Scene, "pair" | "groups">,
): { readonly upper: Group; readonly lower: Group } | null {
  const [upper, lower] = scene.groups;
  return scene.pair && upper !== undefined && lower !== undefined ? { upper, lower } : null;
}

/** How many things a group holds, as the scene gives them: no move changes it beside pair. */
const sizeOf = (group: Group): number => group.items.reduce((n, [, count]) => n + count, 0);

/** The place of a thing of a group by its part, "guests-5" 5, or null where it is no such thing. */
export function placeIn(group: Group, part: unknown): number | null {
  if (typeof part !== "string" || !part.startsWith(`${group.id}-`)) return null;
  const tail = part.slice(group.id.length + 1);
  if (!/^[1-9][0-9]*$/.test(tail)) return null;
  const n = Number(tail);
  return n <= sizeOf(group) ? n : null;
}

/** Whether two pairs' lines cross: one's upper thing left of the other's and its lower right. */
export const crosses = (a: Pair, b: Pair): boolean => (a.upper - b.upper) * (a.lower - b.lower) < 0;

/** The pairs in the order of the lower row. */
const ordered = (pairs: readonly Pair[]): Pair[] => [...pairs].sort((a, b) => a.lower - b.lower);

/**
 * The pairs a state holds. From outside, an entry that is no pair of the two rows, or whose upper
 * thing an entry before it took, whose line crosses one before it, or, by place, of two places,
 * counts as none, the entries read in the order of the lower row. None where the scene plays no
 * pair.
 */
export function pairsOf(scene: Rows, state: unknown): readonly Pair[] {
  const rows = pairRows(scene);
  const held: unknown = isObject(state) ? state.pairs : undefined;
  if (rows === null || !isObject(held)) return [];
  const read: Pair[] = [];
  for (const [part, value] of Object.entries(held)) {
    const lower = placeIn(rows.lower, part);
    const upper = placeIn(rows.upper, value);
    if (lower === null || upper === null || (scene.byPlace && lower !== upper)) continue;
    read.push({ upper, lower });
  }
  const kept: Pair[] = [];
  for (const pair of ordered(read)) {
    if (kept.some((one) => one.upper === pair.upper || crosses(one, pair))) continue;
    kept.push(pair);
  }
  return kept;
}

/** The pairs as a state writes them: the lower thing's part, then its upper's, by the lower row. */
export function pairsJson(
  scene: Pick<Scene, "pair" | "groups">,
  pairs: readonly Pair[],
): { readonly [lower: string]: string } {
  const rows = pairRows(scene);
  if (rows === null) return {};
  return Object.fromEntries(
    ordered(pairs).map((pair) => [
      thingPart(rows.lower.id, pair.lower),
      thingPart(rows.upper.id, pair.upper),
    ]),
  );
}

/**
 * The pairs once two things are joined, in either order: the same two again part them; a thing
 * already paired leaves its pair for the new one. Refused for a thing the scene lacks,
 * not-in-scene; two of one row, same-row; two of two places where the scene pairs by place, place;
 * and a new pair whose line would cross another's, crossing.
 */
export function joined(
  scene: Rows,
  pairs: readonly Pair[],
  things: readonly [unknown, unknown],
):
  | { readonly ok: true; readonly pairs: readonly Pair[] }
  | { readonly ok: false; readonly reason: string } {
  const rows = pairRows(scene);
  if (rows === null) return { ok: false, reason: "op-not-in-scene" };
  const [x, y] = things;
  const upper = placeIn(rows.upper, x) ?? placeIn(rows.upper, y);
  const lower = placeIn(rows.lower, x) ?? placeIn(rows.lower, y);
  const inScene = [x, y].every(
    (part) => placeIn(rows.upper, part) !== null || placeIn(rows.lower, part) !== null,
  );
  if (!inScene) return { ok: false, reason: "not-in-scene" };
  if (upper === null || lower === null) return { ok: false, reason: "same-row" };
  if (pairs.some((one) => one.upper === upper && one.lower === lower)) {
    return { ok: true, pairs: pairs.filter((one) => one.upper !== upper || one.lower !== lower) };
  }
  if (scene.byPlace && upper !== lower) return { ok: false, reason: "place" };
  const pair = { upper, lower };
  const rest = pairs.filter((one) => one.upper !== upper && one.lower !== lower);
  if (rest.some((one) => crosses(one, pair))) return { ok: false, reason: "crossing" };
  return { ok: true, pairs: ordered([...rest, pair]) };
}

/**
 * The pairs the goal paired asks of two rows: the first thing of each with the first of the other,
 * the second with the second and on, as far as the shorter row goes; and the things of the longer
 * row left with no pair, by their parts in their order.
 */
export function columnPairs(scene: Pick<Scene, "pair" | "groups">): {
  readonly pairs: readonly Pair[];
  readonly over: readonly string[];
} {
  const rows = pairRows(scene);
  if (rows === null) return { pairs: [], over: [] };
  const up = sizeOf(rows.upper);
  const down = sizeOf(rows.lower);
  const n = Math.min(up, down);
  const pairs = Array.from({ length: n }, (_, i) => ({ upper: i + 1, lower: i + 1 }));
  const longer = up > down ? rows.upper : rows.lower;
  const over = Array.from({ length: Math.abs(up - down) }, (_, i) =>
    thingPart(longer.id, n + i + 1),
  );
  return { pairs, over };
}

/** Whether the pairs are exactly those of columnPairs. */
export function inColumns(scene: Pick<Scene, "pair" | "groups">, pairs: readonly Pair[]): boolean {
  const asked = columnPairs(scene).pairs;
  return (
    pairs.length === asked.length &&
    ordered(pairs).every(
      (pair, i) => pair.upper === asked[i]?.upper && pair.lower === asked[i]?.lower,
    )
  );
}

/**
 * Every pair move a learner can make from the pairs, the upper thing's part first: for each thing
 * of the lower row, each of the upper, but those whose line would cross another's once the two
 * leave their pairs, or, by place, that of its place alone.
 */
export function pairMoves(
  scene: Rows,
  pairs: readonly Pair[],
): readonly (readonly [string, string])[] {
  const rows = pairRows(scene);
  if (rows === null) return [];
  const moves: (readonly [string, string])[] = [];
  for (let lower = 1; lower <= sizeOf(rows.lower); lower++) {
    for (let upper = 1; upper <= sizeOf(rows.upper); upper++) {
      if (scene.byPlace && upper !== lower) continue;
      const pair = { upper, lower };
      const rest = pairs.filter((one) => one.upper !== upper && one.lower !== lower);
      const same = pairs.some((one) => one.upper === upper && one.lower === lower);
      if (same || !rest.some((one) => crosses(one, pair))) {
        moves.push([thingPart(rows.upper.id, upper), thingPart(rows.lower.id, lower)]);
      }
    }
  }
  return moves;
}
