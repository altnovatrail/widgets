// The row of the chain and the supposition of a fork, beside the options of the kind balance. The
// row is the notebook's line "drum > teddy bear > bell": its places, from 1, each holding a thing a
// tap put there, and the goal of the chain met where it holds every thing as the balances' steps
// and their chains order them, heaviest first. A supposition marks one thing as the one supposed
// the heaviest, or the lightest, by the goal, and each balance whose step puts another thing over
// it, or under it, breaks it; it changes the state alone, and the breaks are the layer's, so the
// panel, a hint and the tutor read one answer.
import { isObject } from "../../cores/json.js";
import type { Scene } from "./scene.js";
import { chainsOf, stepsOf } from "./weights.js";

/** What the row holds, by place, "1" first, a thing by its ID; a place left out is empty. */
export type Row = { readonly [place: string]: string };

/**
 * The row a state holds: each place of the scene's row that holds a thing of the scene, in the
 * order of the places. What a state from outside the kind holds besides counts as empty.
 */
export function rowOf(scene: Scene, state: unknown): Row {
  const given = isObject(state) && isObject(state.order) ? state.order : {};
  const row: Record<string, string> = {};
  for (let place = 1; place <= scene.places; place += 1) {
    const thing = given[String(place)];
    if (typeof thing === "string" && scene.things.has(thing)) row[String(place)] = thing;
  }
  return row;
}

/** The thing a state holds supposed, one of the scene's, or null for none. */
export function supposedOf(scene: Scene, state: unknown): string | null {
  const thing = isObject(state) ? state.supposed : null;
  return typeof thing === "string" && scene.things.has(thing) ? thing : null;
}

/**
 * Every thing of the scene in the order the balances' steps and their chains tell, heaviest first,
 * or undefined where they leave two things unordered, so that no one row is the chain.
 */
export function chainOf(scene: Scene): readonly string[] | undefined {
  const below = chainsOf(scene, stepsOf(scene));
  const ids = [...scene.things.keys()];
  const order = [...ids].sort((a, b) => (below.get(b)?.size ?? 0) - (below.get(a)?.size ?? 0));
  const told = order.every((id, i) => below.get(id)?.size === ids.length - 1 - i);
  return told ? order : undefined;
}

/** Whether the row holds the chain, a thing of it on each place in order. */
export function holdsChain(row: Row, chain: readonly string[]): boolean {
  return chain.every((thing, i) => row[String(i + 1)] === thing);
}

/**
 * The balances that break a thing supposed the heaviest, or the lightest, counted from 1 in the
 * scene's order: each whose step puts another thing over it, or under it. None where every balance
 * lets it be so.
 */
export function breaksOf(scene: Scene, thing: string): readonly number[] {
  const goal = scene.goal;
  const lightest = goal !== null && "which" in goal && goal.which === "lightest";
  const broken = stepsOf(scene)
    .filter((step) => (lightest ? step.heavier === thing : step.than.includes(thing)))
    .map((step) => step.balance);
  return [...new Set(broken)];
}

/** A move with one member, its parameters an object with exactly the members named. */
export function paramsOf(
  value: unknown,
  members: readonly string[],
): { readonly [member: string]: unknown } | undefined {
  if (!isObject(value)) return undefined;
  const names = Object.keys(value);
  return names.length === members.length && members.every((name) => names.includes(name))
    ? value
    : undefined;
}
