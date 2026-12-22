// The counts of a state of bars: how many of each kind of thing each group holds now, heads by
// their kinds, which the state carries where the scene plays add, grow or move, or reads off the
// rounds it has dealt, the boxes it has packed or the years it has passed; and the things as they
// then stand, each seen, behind a fence or a head over it, with the cells of the bar of the whole
// it fills.
import { isObject } from "../../cores/json.js";
import type { Json } from "../../cores/kind.js";
import {
  type Group,
  hides,
  laidCount,
  maxHeld,
  maxItems,
  maxYears,
  packOf,
  packPart,
  type Scene,
  thingPart,
} from "./scene.js";

/** A group's count of each kind it holds or the scene lets join it, in the order of their IDs. */
export type Kinds = readonly (readonly [thing: string, count: number])[];

/** Each group's kinds with their counts, in the scene's order of groups. */
export type Counts = readonly (readonly [group: string, kinds: Kinds])[];

/** One thing as it stands now. */
export interface Standing {
  /** Its part: its group and its place there from 1, or, a pack of ten, its pack's from 1. */
  readonly part: string;
  /** Its group, by its ID. */
  readonly group: string;
  /** Its kind, by the thing's ID. */
  readonly thing: string;
  /** Whether a fence hides it: one the scene gives behind a fence, not one added. */
  readonly hidden: boolean;
  /** Whether it is a head over a fence, its kind told by its parts alone. */
  readonly head: boolean;
  /** Whether it is a pack of ten things of its kind, which stands for them all. */
  readonly ten: boolean;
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
 * The kinds a group holds, shows heads of or the scene lets join it, by add, from the group a way
 * of move comes from or by deal, in the order of their IDs.
 */
export function kindsOf(scene: Scene, group: Group): string[] {
  const heads = group.heads === null ? [] : [group.heads.plain, group.heads.grown];
  const moving = scene.ways
    .filter((way) => way.to === group.id)
    .flatMap((way) => heldOrAdded(scene, way.from));
  const dealt = scene.deal?.to.includes(group.id) === true ? [scene.deal.thing] : [];
  const kinds = [...heldOrAdded(scene, group.id), ...heads, ...moving, ...dealt];
  return [...new Set(kinds)].sort(byCodeUnits);
}

/** A count a state holds from outside, or undefined where it is no whole number from 0 to most. */
function countIn(kinds: unknown, id: string, most: number): number | undefined {
  const value: unknown = isObject(kinds) ? kinds[id] : undefined;
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= most
    ? value
    : undefined;
}

/** The most of a kind a group may hold: maxItems where it lies in packs of ten, else maxHeld. */
export const capOf = (scene: Scene, thing: string): number =>
  scene.things.get(thing)?.packs === true ? maxItems : maxHeld;

/** The counts the scene gives, before a round is dealt or a box packed. */
const givenCounts = (scene: Scene): Counts => heldCounts(scene, {});

/** How many things of a kind the groups named hold at the counts. */
const heldBy = (counts: Counts, groups: readonly string[], thing: string): number =>
  groups.reduce((n, group) => n + countIs(counts, group, thing), 0);

/**
 * The most rounds deal makes, each a thing for every holder, within the things the groups it deals
 * from hold and the most a holder may hold; and the most boxes pack fills, the last with what is
 * left. 0 on a scene that plays neither.
 */
export function mostRounds(scene: Scene): number {
  const given = givenCounts(scene);
  if (scene.deal !== null) {
    const { from, to, thing } = scene.deal;
    return Math.min(Math.floor(heldBy(given, from, thing) / to.length), capOf(scene, thing));
  }
  if (scene.pack !== null) {
    const { from, thing, size } = scene.pack;
    return Math.ceil(heldBy(given, from, thing) / size);
  }
  return 0;
}

/**
 * The rounds a state has dealt, or the boxes it has packed: from outside, what is no whole number
 * from 0 to the most the scene makes counts as none.
 */
export function roundsOf(scene: Scene, state: unknown): number {
  const name = scene.deal !== null ? "dealt" : "packed";
  const value: unknown = isObject(state) ? state[name] : undefined;
  return typeof value === "number" && Number.isInteger(value) && value >= 0
    ? value <= mostRounds(scene)
      ? value
      : 0
    : 0;
}

/**
 * The counts with as many things of a kind gone from the groups named, the first's first, each
 * group's from its row's end; null where they hold fewer.
 */
export function takenFrom(
  counts: Counts,
  groups: readonly string[],
  thing: string,
  count: number,
): Counts | null {
  let left = count;
  let taken = counts;
  for (const group of groups) {
    const take = Math.min(left, countIs(taken, group, thing));
    taken = added(taken, group, thing, -take);
    left -= take;
  }
  return left > 0 ? null : taken;
}

/** The counts once a number of rounds is dealt: a thing for every holder each round. */
export function dealtBy(scene: Scene, counts: Counts, rounds: number): Counts {
  const deal = scene.deal;
  if (deal === null) return counts;
  const taken = takenFrom(counts, deal.from, deal.thing, rounds * deal.to.length) ?? counts;
  return deal.to.reduce((next, holder) => added(next, holder, deal.thing, rounds), taken);
}

/** The counts once as many boxes are packed, each a box's worth, the last what is left. */
export function packedBy(scene: Scene, counts: Counts, boxes: number): Counts {
  const pack = scene.pack;
  if (pack === null) return counts;
  const held = heldBy(counts, pack.from, pack.thing);
  return takenFrom(counts, pack.from, pack.thing, Math.min(held, boxes * pack.size)) ?? counts;
}

/**
 * The years a scene that plays year may pass, back, 0 or less, and on: back to the first year of
 * the youngest, on to its most, and within what a row and the rows in all hold, maxYears either
 * way.
 */
export function yearsRange(scene: Scene): { readonly back: number; readonly on: number } {
  const { year } = scene;
  if (year === null) return { back: 0, on: 0 };
  const ages = scene.groups.map(({ items }) => items[0] as readonly [string, number]);
  const all = ages.reduce((n, [, age]) => n + age, 0);
  return {
    back: -Math.min(maxYears, ...ages.map(([, age]) => age - 1)),
    on: Math.min(
      year.most ?? maxYears,
      Math.floor((maxItems - all) / ages.length),
      ...ages.map(([thing, age]) => capOf(scene, thing) - age),
    ),
  };
}

/**
 * The years a state has passed, on from now or back below 0: from outside, what is no whole number
 * the scene's years reach counts as now.
 */
export function yearsOf(scene: Scene, state: unknown): number {
  const value: unknown = isObject(state) ? state.years : undefined;
  const { back, on } = yearsRange(scene);
  return typeof value === "number" && Number.isInteger(value) && value >= back && value <= on
    ? value
    : 0;
}

/** The counts so many years on, or back below 0: each row's one kind more by one a year. */
export const agedBy = (counts: Counts, years: number): Counts =>
  counts.map(([group, kinds]) => [group, kinds.map(([id, n]) => [id, n + years] as const)]);

/** The things in each box packed, in turn: a box's worth each, the last what is left. */
export function boxesOf(scene: Scene, boxes: number): number[] {
  const pack = scene.pack;
  if (pack === null) return [];
  const held = heldBy(givenCounts(scene), pack.from, pack.thing);
  return Array.from({ length: boxes }, (_, i) => Math.min(pack.size, held - i * pack.size));
}

/** How many things the groups lay at the counts, each group's, a pack of ten as one. */
export const laidIn = (scene: Scene, counts: Counts, group: string): number =>
  laidCount(scene.things, counts.find(([id]) => id === group)?.[1] ?? []);

/**
 * The counts a state holds. A scene that plays none of add, grow and move holds the counts it
 * gives, or those its rounds dealt, its boxes packed or its years passed leave; from outside, a
 * count that is no whole number from 0 to the most of its kind a group holds, or past what the
 * scene gives and the most of a pair of add that names one, counts as the scene gives it. A group's
 * heads are read by the grown kind's count, from 0 to the heads, the rest plain, on a scene that
 * plays grow; none grown on another.
 */
export function countsOf(scene: Scene, state: unknown): Counts {
  if (scene.year !== null) return agedBy(givenCounts(scene), yearsOf(scene, state));
  if (scene.deal === null && scene.pack === null) return heldCounts(scene, state);
  const given = givenCounts(scene);
  const rounds = roundsOf(scene, state);
  return scene.deal !== null ? dealtBy(scene, given, rounds) : packedBy(scene, given, rounds);
}

/** The counts a state holds of a scene that plays none of deal, pack and year, or the scene gives. */
function heldCounts(scene: Scene, state: unknown): Counts {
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
      const cap = most == null ? capOf(scene, id) : (given.get(id) ?? 0) + most;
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
 * grows keeps its place; a kind in packs of ten as its packs, then its ones.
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
    let packs = 0;
    for (const [thing, count] of order) {
      const parts = scene.things.get(thing)?.parts ?? null;
      const tens = scene.things.get(thing)?.packs === true ? Math.floor(count / packOf) : 0;
      for (let k = 1; k <= tens; k++) {
        packs += 1;
        const part = packPart(id, packs);
        things.push({ part, group: id, thing, hidden: false, head: false, ten: true, cells: null });
      }
      for (let i = 1; i <= count - tens * packOf; i++) {
        n += 1;
        const head = heads !== null;
        const hidden = !head && group !== undefined && hides(group) && i <= (given.get(thing) ?? 0);
        let cells: Standing["cells"] = null;
        if (scene.whole !== null && parts !== null) {
          cells = [cell + 1, cell + parts];
          cell += parts;
        }
        things.push({ part: thingPart(id, n), group: id, thing, hidden, head, ten: false, cells });
      }
    }
  }
  return things;
}
