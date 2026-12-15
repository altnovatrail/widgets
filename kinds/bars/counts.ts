// The counts of a state of bars: how many of each kind of thing each group holds now, heads by
// their kinds, which the state carries where the scene plays add, grow or move; and the things as they
// then stand, each seen, behind a fence or a head over it, with the cells of the bar of the whole
// it fills.
import { isObject } from "../../cores/json.js";
import type { Json } from "../../cores/kind.js";
import { type Group, hides, maxItems, type Scene, thingPart } from "./scene.js";

/** A group's count of each kind it holds or the scene lets join it, in the order of their IDs. */
export type Kinds = readonly (readonly [thing: string, count: number])[];

/** Each group's kinds with their counts, in the scene's order of groups. */
export type Counts = readonly (readonly [group: string, kinds: Kinds])[];

/** One thing as it stands now. */
export interface Standing {
  /** Its part: its group and its place there from 1. */
  readonly part: string;
  /** Its group, by its ID. */
  readonly group: string;
  /** Its kind, by the thing's ID. */
  readonly thing: string;
  /** Whether a fence hides it: one the scene gives behind a fence, not one added. */
  readonly hidden: boolean;
  /** Whether it is a head over a fence, its kind told by its parts alone. */
  readonly head: boolean;
  /**
   * The cells of the bar of the whole it fills, its first and its last from 1, the things filling
   * it from its left group by group as they stand, past its end where they make more; null where
   * the scene lays no bar or the thing has no parts.
   */
  readonly cells: readonly [first: number, last: number] | null;
}

const byCodeUnits = (a: string, b: string): number => Number(a > b) - Number(a < b);

/** The kinds a group holds or the scene lets join it by add. */
function heldOrAdded(scene: Scene, id: string): string[] {
  const group = scene.groups.find((one) => one.id === id);
  return [
    ...(group?.items ?? []).map(([thing]) => thing),
    ...scene.adds.filter((add) => add.to === id).map((add) => add.thing),
  ];
}

/**
 * The kinds a group holds, shows heads of or the scene lets join it, by add or from the group a
 * way of move comes from, in the order of their IDs.
 */
function kindsOf(scene: Scene, group: Group): string[] {
  const heads = group.heads === null ? [] : [group.heads.plain, group.heads.grown];
  const moving = scene.ways
    .filter((way) => way.to === group.id)
    .flatMap((way) => heldOrAdded(scene, way.from));
  const kinds = [...heldOrAdded(scene, group.id), ...heads, ...moving];
  return [...new Set(kinds)].sort(byCodeUnits);
}

/** A count a state holds from outside, or undefined where it is no whole number from 0 to most. */
function countIn(kinds: unknown, id: string, most: number): number | undefined {
  const value: unknown = isObject(kinds) ? kinds[id] : undefined;
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= most
    ? value
    : undefined;
}

/**
 * The counts a state holds. A scene that plays none of add, grow and move holds the counts it
 * gives; from outside, a count that is no whole number from 0 to maxItems, or past what the scene
 * gives and the most of a pair of add that names one, counts as the scene gives it. A group's heads are read by the grown kind's count, from 0 to the heads, the rest plain, on a
 * scene that plays grow; none grown on another.
 */
export function countsOf(scene: Scene, state: unknown): Counts {
  const played = scene.adds.length > 0 || scene.grow || scene.ways.length > 0;
  const held: unknown = played && isObject(state) ? state.counts : undefined;
  return scene.groups.map((group) => {
    const given = new Map(group.items);
    const kinds: unknown = isObject(held) ? held[group.id] : undefined;
    const { heads } = group;
    if (heads !== null) {
      const grown = (scene.grow ? countIn(kinds, heads.grown, heads.count) : undefined) ?? 0;
      given.set(heads.grown, grown);
      given.set(heads.plain, heads.count - grown);
      return [group.id, kindsOf(scene, group).map((id) => [id, given.get(id) ?? 0] as const)];
    }
    const counts = kindsOf(scene, group).map((id): readonly [string, number] => {
      const most = scene.adds.find((add) => add.to === group.id && add.thing === id)?.most;
      const cap = most == null ? maxItems : (given.get(id) ?? 0) + most;
      return [id, countIn(kinds, id, cap) ?? given.get(id) ?? 0];
    });
    return [group.id, counts];
  });
}

/** The counts as JSON, a group's kinds by their IDs. */
export const countsJson = (counts: Counts): { readonly [group: string]: Json } =>
  Object.fromEntries(counts.map(([group, kinds]) => [group, Object.fromEntries(kinds)]));

/** How many things the groups hold in all. */
export const thingsIn = (counts: Counts): number =>
  counts.reduce((sum, [, kinds]) => kinds.reduce((n, [, count]) => n + count, sum), 0);

/** The counts with more of a kind in a group. */
export const added = (counts: Counts, to: string, thing: string, count: number): Counts =>
  counts.map(([group, kinds]) => [
    group,
    group === to ? kinds.map(([id, n]) => [id, id === thing ? n + count : n] as const) : kinds,
  ]);

/** The counts with as many more heads of a group grown: a plain one fewer for each. */
export function grownBy(counts: Counts, group: Group, count: number): Counts {
  const { heads } = group;
  if (heads === null) return counts;
  return added(added(counts, group.id, heads.grown, count), group.id, heads.plain, -count);
}

/**
 * The counts with as many things gone from a group to another: of the kind where one is named, or
 * else the last of the group's row, its kinds in the order of their IDs, so that the last kind
 * goes first; a kind the other group lacks joins it in that order. Null where the group holds
 * fewer.
 */
export function moved(
  counts: Counts,
  from: string,
  to: string,
  count: number,
  thing: string | null,
): Counts | null {
  const leaving = new Map<string, number>();
  let left = count;
  for (const [id, n] of [...(counts.find(([group]) => group === from)?.[1] ?? [])].reverse()) {
    if (thing !== null && id !== thing) continue;
    const taken = Math.min(n, left);
    if (taken > 0) leaving.set(id, taken);
    left -= taken;
  }
  if (left > 0) return null;
  return counts.map(([group, kinds]): readonly [string, Kinds] => {
    if (group === from) {
      return [group, kinds.map(([id, n]) => [id, n - (leaving.get(id) ?? 0)] as const)];
    }
    if (group !== to) return [group, kinds];
    const joined = new Map(kinds);
    for (const [id, n] of leaving) joined.set(id, (joined.get(id) ?? 0) + n);
    return [group, [...joined].sort(([a], [b]) => byCodeUnits(a, b))];
  });
}

/** How many things a group holds at the counts, of every kind. */
export const totalOf = (counts: Counts, group: string): number =>
  counts.find(([id]) => id === group)?.[1].reduce((n, [, count]) => n + count, 0) ?? 0;

/** How many of a kind a group holds at the counts. */
export const countIs = (counts: Counts, group: string, thing: string): number =>
  counts.find(([id]) => id === group)?.[1].find(([id]) => id === thing)?.[1] ?? 0;

/** Whether two counts are the same. */
export const sameCounts = (a: Counts, b: Counts): boolean =>
  JSON.stringify(countsJson(a)) === JSON.stringify(countsJson(b));

/**
 * Each thing as it stands at the counts: group by group, a group's kinds in the order of their
 * IDs; a group's heads grown first, from its left, then those still plain, so that a head that
 * grows keeps its place.
 */
export function standing(scene: Scene, counts: Counts): Standing[] {
  const things: Standing[] = [];
  let cell = 0;
  for (const [id, kinds] of counts) {
    const group = scene.groups.find((one) => one.id === id);
    const given = new Map(group?.items ?? []);
    const heads = group?.heads ?? null;
    const order =
      heads === null
        ? kinds
        : [heads.grown, heads.plain].map((thing) => [thing, countIs(counts, id, thing)] as const);
    let n = 0;
    for (const [thing, count] of order) {
      const parts = scene.things.get(thing)?.parts ?? null;
      for (let i = 1; i <= count; i++) {
        n += 1;
        const head = heads !== null;
        const hidden = !head && group !== undefined && hides(group) && i <= (given.get(thing) ?? 0);
        let cells: Standing["cells"] = null;
        if (scene.whole !== null && parts !== null) {
          cells = [cell + 1, cell + parts];
          cell += parts;
        }
        things.push({ part: thingPart(id, n), group: id, thing, hidden, head, cells });
      }
    }
  }
  return things;
}
