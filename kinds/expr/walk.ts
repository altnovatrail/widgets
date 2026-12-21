// A walk along arrows: states, each a thing with one arrow out to another, round a ring or with a
// tail into it, and a start; the walker hops along the arrow, the hops counted on it. The goal asks
// where the walk stops after so many hops, read off the scene with no search, the key its thing's
// part of the row of options.
import { isObject, object, pointer } from "../../cores/json.js";
import type { Ask, Json, SceneError } from "../../cores/kind.js";
import { type Box, boxPart, readId, type Thing } from "./things.js";

/** The fewest and the most states; the most hops a walker makes. */
export const minStates = 2;
export const maxStates = 8;
export const maxHops = 20;

/** A state of a walk: its thing, and the thing its arrow points to. */
export interface WalkState {
  readonly thing: string;
  readonly to: string;
}

export interface WalkScene {
  readonly mode: "walk";
  readonly things: ReadonlyMap<string, Thing>;
  /** The states in the order the walk is drawn round, each with its arrow. */
  readonly states: readonly WalkState[];
  readonly start: string;
  readonly box: Box;
  /** What choose takes: the IDs of the box's things. */
  readonly choices: readonly string[];
  /** The goal: where the walk stops after so many hops. */
  readonly goal: { readonly after: number } | null;
}

/** The hops made, and the thing of the box chosen. */
export type HopState = { readonly hops: number; readonly chosen: string | null };

/** The things the walk passes from the start, the start first, one for each hop and the start. */
export function walkOf(scene: WalkScene, hops: number): string[] {
  const to = new Map(scene.states.map((state) => [state.thing, state.to]));
  const passed = [scene.start];
  for (let i = 0; i < hops; i++) passed.push(to.get(passed[i] as string) as string);
  return passed;
}

function readStates(things: ReadonlyMap<string, Thing>, value: unknown, errors: SceneError[]) {
  const before = errors.length;
  if (!Array.isArray(value) || value.length < minStates || value.length > maxStates) {
    errors.push({
      path: "/walk/states",
      message: `an array of ${minStates} to ${maxStates} items`,
    });
    return undefined;
  }
  const states: WalkState[] = [];
  for (const [i, item] of value.entries()) {
    const at = pointer("/walk/states", i);
    const o = object(item, at, errors, ["thing", "to"]);
    if (o === undefined) continue;
    const thing = readId(things, o.thing, pointer(at, "thing"), errors);
    const to = readId(things, o.to, pointer(at, "to"), errors);
    if (thing === undefined || to === undefined) continue;
    if (states.some((state) => state.thing === thing)) {
      errors.push({ path: pointer(at, "thing"), message: "a thing no other state is" });
      continue;
    }
    states.push({ thing, to });
  }
  if (errors.length > before) return undefined;
  for (const [i, state] of states.entries()) {
    if (state.to === state.thing || !states.some((other) => other.thing === state.to)) {
      errors.push({ path: pointer(pointer("/walk/states", i), "to"), message: "another state" });
      return undefined;
    }
  }
  return states;
}

/**
 * A walk as a scene gives it, beside its things, box and goal, or undefined with its errors
 * added: a state named twice, an arrow to itself or to no state, a start that is no state, a state
 * the walk from the start never reaches, and a goal whose stop the box lacks.
 */
export function readWalk(
  value: unknown,
  root: { readonly [member: string]: unknown },
  things: ReadonlyMap<string, Thing>,
  box: Box | null,
  errors: SceneError[],
): WalkScene | undefined {
  const before = errors.length;
  const o = object(value, "/walk", errors, ["states", "start"]);
  if (o === undefined) return undefined;
  const states = readStates(things, o.states, errors);
  let goal: { after: number } | null = null;
  if (root.goal !== undefined) {
    const g = object(root.goal, "/goal", errors, ["after"]);
    const after = g?.after;
    if (typeof after === "number" && Number.isInteger(after) && after >= 1 && after <= maxHops) {
      goal = { after };
    } else if (g !== undefined) {
      errors.push({ path: "/goal/after", message: `a whole number of hops from 1 to ${maxHops}` });
    }
  }
  if (states === undefined || errors.length > before) return undefined;
  if (!states.some((state) => state.thing === o.start)) {
    errors.push({ path: "/walk/start", message: "a state of the walk" });
    return undefined;
  }
  const items = box ?? { items: [], things: [], strips: [], names: [] };
  const scene: WalkScene = {
    mode: "walk",
    things,
    states,
    start: o.start as string,
    box: items,
    choices: items.names,
    goal,
  };
  const reached = new Set(walkOf(scene, states.length));
  const lost = states.findIndex((state) => !reached.has(state.thing));
  if (lost >= 0) {
    errors.push({ path: pointer("/walk/states", lost), message: "a state the walk reaches" });
    return undefined;
  }
  const answer = walkAnswer(scene);
  if (answer !== null && !items.things.includes(answer)) {
    errors.push({ path: "/box", message: "a box that holds the thing the walk stops at" });
    return undefined;
  }
  return scene;
}

/** The thing the walk stops at after the goal's hops; null where the scene asks none. */
export function walkAnswer(scene: WalkScene): string | null {
  return scene.goal === null ? null : (walkOf(scene, scene.goal.after).at(-1) as string);
}

/** The hops a state holds; one from outside that is no count of hops counts as none. */
export function hopsOf(state: HopState): number {
  const hops: unknown = isObject(state) ? state.hops : 0;
  return typeof hops === "number" && Number.isInteger(hops) && hops >= 0 && hops <= maxHops
    ? hops
    : 0;
}

/**
 * Whether a state meets the goal: the thing chosen is where the walk stops or, with nothing chosen,
 * the walker has made the goal's hops.
 */
export function walkMeets(scene: WalkScene, state: HopState, chosen: string | null): boolean {
  if (scene.goal === null) return false;
  return chosen === null ? hopsOf(state) === scene.goal.after : chosen === walkAnswer(scene);
}

/**
 * What the goal of a scene that has one asks: the part of the thing the walk stops at, with the
 * things it passes.
 */
export function walkAsks(scene: WalkScene): Ask<Json> {
  const walk = walkOf(scene, (scene.goal as { readonly after: number }).after);
  return { key: "parts", parts: [boxPart(walk.at(-1) as string)], witness: { walk } };
}
