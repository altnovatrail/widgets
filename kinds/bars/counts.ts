// The counts of a state of bars: how many of each kind of thing each group holds now, which the
// state carries where the scene plays add; and the things as they then stand, each seen or behind
// a fence, with the cells of the bar of the whole it fills.
import { isObject } from "../../cores/json.js";
import type { Json } from "../../cores/kind.js";
import { type Group, hides, maxItems, type Scene, thingPart } from "./scene.js";

/** A group's count of each kind it holds or the scene lets join it, in the order of their IDs. */
export type Kinds = readonly (readonly [thing: string, count: number])[];

/** Each group's kinds with their counts, in the scene's order of groups. */
export type Counts = readonly (readonly [group: string, kinds: Kinds])[];

/** One thing as it stands now. */
export interface Standing {
  /** Its part: its group and its place there from 1, its kinds in the order of their IDs. */
  readonly part: string;
  /** Its kind, by the thing's ID. */
  readonly thing: string;
  /** Whether a fence hides it: one the scene gives behind a fence, not one added. */
  readonly hidden: boolean;
  /**
   * The cells of the bar of the whole it fills, its first and its last from 1, the things filling
   * it from its left group by group as they stand, past its end where they make more; null where
   * the scene lays no bar or the thing has no parts.
   */
  readonly cells: readonly [first: number, last: number] | null;
}

const byCodeUnits = (a: string, b: string): number => Number(a > b) - Number(a < b);

/** The kinds a group holds or the scene lets join it, in the order of their IDs. */
function kindsOf(scene: Scene, group: Group): string[] {
  const joining = scene.adds.filter((add) => add.to === group.id).map((add) => add.thing);
  return [...new Set([...group.items.map(([id]) => id), ...joining])].sort(byCodeUnits);
}

/**
 * The counts a state holds. A scene that plays no add holds the counts it gives; from outside, a
 * count that is no whole number from 0 to maxItems counts as the scene gives it.
 */
export function countsOf(scene: Scene, state: unknown): Counts {
  const held: unknown = scene.adds.length > 0 && isObject(state) ? state.counts : undefined;
  return scene.groups.map((group) => {
    const given = new Map(group.items);
    const kinds: unknown = isObject(held) ? held[group.id] : undefined;
    const counts = kindsOf(scene, group).map((id): readonly [string, number] => {
      const value: unknown = isObject(kinds) ? kinds[id] : undefined;
      const ok = typeof value === "number" && Number.isInteger(value) && value >= 0;
      return [id, ok && value <= maxItems ? value : (given.get(id) ?? 0)];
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

/** Whether two counts are the same. */
export const sameCounts = (a: Counts, b: Counts): boolean =>
  JSON.stringify(countsJson(a)) === JSON.stringify(countsJson(b));

/** Each thing as it stands at the counts: group by group, a group's kinds in the order of IDs. */
export function standing(scene: Scene, counts: Counts): Standing[] {
  const things: Standing[] = [];
  let cell = 0;
  for (const [id, kinds] of counts) {
    const group = scene.groups.find((one) => one.id === id);
    const given = new Map(group?.items ?? []);
    let n = 0;
    for (const [thing, count] of kinds) {
      const parts = scene.things.get(thing)?.parts ?? null;
      for (let i = 1; i <= count; i++) {
        n += 1;
        const hidden = group !== undefined && hides(group) && i <= (given.get(thing) ?? 0);
        let cells: Standing["cells"] = null;
        if (scene.whole !== null && parts !== null) {
          cells = [cell + 1, cell + parts];
          cell += parts;
        }
        things.push({ part: thingPart(id, n), thing, hidden, cells });
      }
    }
  }
  return things;
}
