// Two blocks of small cubes beside each other, in place of a building: each a whole box a learner
// takes apart into its layers, laid beside one another as seen from above, and puts together; or a
// brick and a box, which a learner fills with bricks a layer at a time. A goal asks how many small
// cubes one of them holds, or how many of the first fill the second. A supposition lays so many of
// the first in the second, from its floor up, as a fork's option counts them. The first fills the
// second as it stands, never turned: each side of the second is a side of the first so many times.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { maxHigh, maxLong, maxWide } from "./block.js";
import { type Card, cardOf } from "./count.js";
import { type Mode, refuse, upTo } from "./mode.js";
import { readWords } from "./read.js";
import type { Scene } from "./scene.js";

/** The most small cubes in two blocks that come apart, each of which is then in sight. */
export const maxPair = 80;

export const pairNames = ["first", "second"] as const;
export type PairName = (typeof pairNames)[number];

/** The part of a block of the two, and the buttons that lay a layer of bricks and take it off. */
export const pairPart = (name: PairName): string => `block-${name}`;
export const layPart = "lay";
export const layOffPart = "lay-off";

/** Three lengths in small cubes: along, from the back to the front, and up. */
export interface Solid {
  readonly long: number;
  readonly wide: number;
  readonly high: number;
  readonly label: string | null;
}

export interface Pair {
  readonly first: Solid;
  readonly second: Solid;
  /** Whether the first is a brick that a learner lays in the second, a layer at a time. */
  readonly brick: boolean;
}

/** The cubes of a block, how many of the first fill the second; and, for a step, what is played. */
export type PairGoal =
  | { readonly cubes: PairName }
  | { readonly fits: true }
  | { readonly apart: readonly PairName[] }
  | { readonly laid: number };
export const pairGoals = ["cubes", "fits", "apart", "laid"] as const;

/** So many of the first supposed in the second. */
export type CopiesSupposed = { readonly copies: number };
export const isCopiesSuppose = (value: unknown): value is CopiesSupposed =>
  isObject(value) && Object.keys(value).length === 1 && Number.isSafeInteger(value.copies);

const cubesOf = ({ long, wide, high }: Solid): number => long * wide * high;

/** How many of the first stand along, across and up the second; null where they leave room. */
export function fitOf({ first, second }: Pair): readonly [number, number, number] | null {
  const along = second.long / first.long;
  const across = second.wide / first.wide;
  const up = second.high / first.high;
  return [along, across, up].every(Number.isInteger) ? [along, across, up] : null;
}

/** How many layers of bricks fill the second; none where the first is no brick. */
export const layersOf = (pair: Pair): number => (pair.brick ? (fitOf(pair)?.[2] ?? 0) : 0);

function readSolid(value: unknown, path: string, errors: SceneError[]): Solid | undefined {
  const o = object(value, path, errors, ["size"], ["label"]);
  if (o === undefined) return undefined;
  const at = pointer(path, "size");
  const items = array(o.size, at, errors, 3, 3) ?? [];
  const [long, wide, high] = items.map((n, i) =>
    integer(n, pointer(at, i), errors, 1, [maxLong, maxWide, maxHigh][i] as number),
  );
  const label =
    o.label === undefined ? null : (readWords(o.label, pointer(path, "label"), errors) ?? null);
  return long === undefined || wide === undefined || high === undefined
    ? undefined
    : { long, wide, high, label };
}

/** The two blocks, or undefined with every error they name. */
export function readPair(value: unknown, errors: SceneError[]): Pair | undefined {
  const path = "/pair";
  const before = errors.length;
  const o = object(value, path, errors, pairNames, ["brick"]);
  if (o === undefined) return undefined;
  const first = readSolid(o.first, pointer(path, "first"), errors);
  const second = readSolid(o.second, pointer(path, "second"), errors);
  if (o.brick !== undefined && o.brick !== true) {
    errors.push({ path: pointer(path, "brick"), message: "true" });
  }
  if (first === undefined || second === undefined || errors.length > before) return undefined;
  const pair = { first, second, brick: o.brick === true };
  if (!pair.brick && cubesOf(first) + cubesOf(second) > maxPair) {
    errors.push({ path, message: `${maxPair} small cubes at most in the two` });
  }
  if (pair.brick && fitOf(pair) === null) errors.push({ path, message: noRoom });
  return errors.length > before ? undefined : pair;
}

const noRoom = "a first block that fills the second as it stands, with no room left";

/** What a scene of two blocks lacks to suppose copies of the first in the second, or null. */
export const copiesError = (pair: Pair): SceneError | null =>
  fitOf(pair) === null ? { path: "/pair", message: noRoom } : null;

export interface Paired {
  readonly thing: string;
  readonly value: number;
  /** The small cubes of a layer and the layers; or the first along, across and up the second. */
  readonly witness:
    | { readonly layer: number; readonly layers: number }
    | { readonly along: number; readonly across: number; readonly up: number };
}

/** The card of a goal of a number of two blocks, or what the scene lacks. */
export function pairedOf(
  goal: { readonly cubes: PairName } | { readonly fits: true },
  pair: Pair,
  cards: readonly Card[],
): Paired | SceneError {
  if ("cubes" in goal) {
    const block = pair[goal.cubes];
    const card = cardOf(cards, cubesOf(block), `the cubes of the ${goal.cubes} block`);
    if ("path" in card) return card;
    const witness = { layer: block.long * block.wide, layers: block.high };
    return { thing: card.id, value: cubesOf(block), witness };
  }
  const fit = fitOf(pair);
  if (fit === null) return { path: "/pair", message: noRoom };
  const [along, across, up] = fit;
  const value = along * across * up;
  const card = cardOf(cards, value, "the first blocks that fill the second");
  return "path" in card ? card : { thing: card.id, value, witness: { along, across, up } };
}

/** The goals of a step, as a scene gives them. */
export function readApart(value: unknown, errors: SceneError[]): PairGoal | undefined {
  const path = "/goal/apart";
  const read = (array(value, path, errors, 1, pairNames.length) ?? []).map((item, i) =>
    string(item, pointer(path, i), errors, pairNames, "first or second"),
  );
  if (read.length === 0 || read.includes(undefined)) return undefined;
  const apart = pairNames.filter((name) => read.includes(name));
  if (apart.length === read.length && read[0] === apart[0]) return { apart };
  errors.push({ path, message: "each block once, the first before the second" });
  return undefined;
}

/** What a step's goal lacks in the two blocks, or null. */
export function pairStepError(goal: PairGoal, pair: Pair): SceneError | null {
  if ("apart" in goal && pair.brick) {
    return { path: "/goal/apart", message: "no brick, which is laid and comes not apart" };
  }
  if ("laid" in goal && goal.laid > layersOf(pair)) {
    return { path: "/goal/laid", message: "layers of a brick that the second block holds" };
  }
  return null;
}

const comesApart = ({ pair }: Scene): boolean => pair !== null && !pair.brick;
const layers = ({ pair }: Scene): number => (pair === null ? 0 : layersOf(pair));

/** A block taken apart into its layers or put together, and a layer of bricks laid or taken off. */
export const pairing: Mode = {
  start: (scene) => (scene.pair === null ? {} : scene.pair.brick ? { laid: 0 } : { apart: [] }),
  holds(scene, { apart, laid }) {
    if (scene.pair === null) return true;
    if (scene.pair.brick) return [0, ...upTo(layers(scene))].some((n) => n === laid);
    return (
      Array.isArray(apart) &&
      JSON.stringify(apart) === JSON.stringify(pairNames.filter((name) => apart.includes(name)))
    );
  },
  acts: {
    apart: {
      form: (value) => typeof value === "string",
      play(scene, state, value) {
        if (!comesApart(scene)) return refuse("op-not-in-scene");
        if (!pairNames.some((name) => name === value)) return refuse("no-block");
        const now = state.apart ?? [];
        const apart = pairNames.filter((name) => now.includes(name) !== (name === value));
        return { ok: true, state: { ...state, apart } };
      },
    },
    lay: {
      form: (value) => Number.isSafeInteger(value),
      play(scene, state, value) {
        const most = layers(scene);
        if (most === 0) return refuse("op-not-in-scene");
        const to = value as number;
        if (to < 0 || to > most) return refuse("no-layer");
        if (Math.abs(to - (state.laid ?? 0)) !== 1) return refuse("not-next");
        return { ok: true, state: { ...state, laid: to } };
      },
    },
  },
  moves: (scene, state) => {
    if (comesApart(scene)) return pairNames.map((name) => ({ apart: name }));
    const now = state.laid ?? 0;
    return [now - 1, now + 1].filter((n) => n >= 0 && n <= layers(scene)).map((n) => ({ lay: n }));
  },
  meets({ goal }, state) {
    if (goal === null) return null;
    if ("apart" in goal) return JSON.stringify(state.apart) === JSON.stringify(goal.apart);
    return "laid" in goal ? state.laid === goal.laid : null;
  },
};
