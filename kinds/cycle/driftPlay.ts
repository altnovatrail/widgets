// The moves of the kind cycle on two clocks that part, and what their goal asks. A learner hops
// both clocks at once by whole hours, on from the start to the last line of the table and back to
// the start, never before it. A fork's option may suppose the wrong clock to show a time some hours
// on, or two wrong ones to be so many minutes apart, suppose: it stands there whatever the hours
// give, no goal is met, and the next move takes it away. The goal's answer is read off the scene,
// whatever a move reaches: a time, the minutes apart, or the hours. A state meets the goal where
// the clocks have gone the very hours it counts.
import { isObject } from "../../cores/json.js";
import type { Ask, Json, Played } from "../../cores/kind.js";
import { parseTime, sameTime, type Time, timeText } from "./dial.js";
import { driftApart, driftLines, driftTime, isPair } from "./drift.js";
import { type DriftScene, maxApart } from "./driftScene.js";
import { maxHops } from "./wheel.js";

/**
 * A member for each operation the scene plays: the hours gone from the start, and the time the
 * wrong clock is supposed to show then, or the minutes two wrong ones are supposed apart, or null.
 */
export type DriftState = {
  readonly hops?: number;
  readonly supposed?: string | number | null;
};

/**
 * A hop of both clocks by whole hours; the wrong clock supposed to show a time so many hours on; or
 * two wrong ones supposed so many minutes apart then.
 */
export type DriftMove =
  | { readonly hop: { readonly by: number } }
  | { readonly suppose: { readonly by: number; readonly time: string } }
  | { readonly suppose: { readonly by: number; readonly apart: number } };

const refuse = (reason: string): Played<DriftState> => ({ ok: false, reason });

const isWhole = (value: unknown, most: number): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= -most && value <= most;

/** The hours a state holds the clocks gone; what is no whole hours of the table counts as none. */
export function driftHours(scene: DriftScene, state: unknown): number {
  const value: unknown = isObject(state) ? state.hops : undefined;
  return scene.hops && isWhole(value, scene.drift.within) && value >= 0 ? value : 0;
}

/** The time a state holds the wrong clock supposed to show; what is no time counts as none. */
export function driftSupposed(scene: DriftScene, state: unknown): Time | null {
  const value: unknown = isObject(state) ? state.supposed : undefined;
  return scene.supposes && !isPair(scene.drift) ? (parseTime(value) ?? null) : null;
}

const isApart = (value: unknown): value is number => isWhole(value, maxApart) && value >= 0;

/** The minutes apart a state supposes of two wrong clocks; what is no such number counts as none. */
export function apartSupposed(scene: DriftScene, state: unknown): number | null {
  const value: unknown = isObject(state) ? state.supposed : undefined;
  return scene.supposes && isPair(scene.drift) && isApart(value) ? value : null;
}

/** Whether minutes supposed apart are those of the hours a state holds. */
export const apartFits = (scene: DriftScene, state: unknown, minutes: number): boolean =>
  driftApart(scene.drift, driftHours(scene, state)) === minutes;

/** Whether a time supposed is the one the wrong clock shows after the hours a state holds. */
export const driftFits = (scene: DriftScene, state: unknown, time: Time): boolean =>
  sameTime(driftTime(scene.drift, "wrong", driftHours(scene, state)), time);

const isTime = (value: Time | number | null): value is Time =>
  typeof value === "object" && value !== null;

/** A state of the scene: a member for each operation it plays, so that one position is one JSON. */
const stateOf = (
  scene: DriftScene,
  hops: number,
  supposed: Time | number | null = null,
): DriftState => ({
  ...(scene.hops ? { hops } : {}),
  ...(scene.supposes ? { supposed: isTime(supposed) ? timeText(supposed) : supposed } : {}),
});

export const driftStart = (scene: DriftScene): DriftState => stateOf(scene, 0);

/** The state with no supposition, which the scene's graph holds in its place. */
export const driftGraphState = (scene: DriftScene, state: unknown): DriftState =>
  stateOf(scene, driftHours(scene, state));

/**
 * A move on two clocks that part. It refuses what is no move, not-a-move; a move of an operation
 * the scene does not play, op-not-in-scene; hours before the start, before-start; and hours past
 * the table's last line, too-far.
 */
export function driftPlay(scene: DriftScene, state: unknown, move: unknown): Played<DriftState> {
  if (!isObject(move) || Object.keys(move).length !== 1) return refuse("not-a-move");
  if (Object.hasOwn(move, "choose")) return refuse("op-not-in-scene");
  const supposes = Object.hasOwn(move, "suppose");
  if (!supposes && !Object.hasOwn(move, "hop")) return refuse("not-a-move");
  if (!(supposes ? scene.supposes : scene.hops)) return refuse("op-not-in-scene");
  const value = supposes ? move.suppose : move.hop;
  const members = supposes ? 2 : 1;
  if (!isObject(value) || Object.keys(value).length !== members) return refuse("not-a-move");
  const claim = supposes ? claimIn(scene, value) : null;
  if (claim === undefined || !isWhole(value.by, maxHops) || value.by === 0) {
    return refuse("not-a-move");
  }
  // A supposition counts its hours from the start, wherever the clocks stand.
  const hours = (supposes ? 0 : driftHours(scene, state)) + value.by;
  if (hours < 0) return refuse("before-start");
  if (hours > scene.drift.within) return refuse("too-far");
  return { ok: true, state: stateOf(scene, hours, claim) };
}

/** What a supposition says of the scene's clocks: a wrong one's time, or two wrong ones' minutes. */
function claimIn(scene: DriftScene, value: { readonly [name: string]: unknown }) {
  if (!isPair(scene.drift)) return parseTime(value.time);
  return isApart(value.apart) ? value.apart : undefined;
}

/** The moves the solver tries, as the buttons hop: an hour on and an hour back. */
export const driftMoves = (scene: DriftScene): readonly DriftMove[] =>
  (scene.hops ? [1, -1] : []).map((by) => ({ hop: { by } }));

/** Whether a state meets the goal: the clocks have gone the hours it counts, with no supposition. */
export const driftMeets = (scene: DriftScene, state: unknown): boolean =>
  scene.hours !== null &&
  driftSupposed(scene, state) === null &&
  apartSupposed(scene, state) === null &&
  driftHours(scene, state) === scene.hours;

/**
 * What a goal of two clocks that part asks: the time of the clock asked, its hour and its minutes;
 * the minutes apart; or the hours, a number; with the witness of the count, the table — the start,
 * the minutes the second clock goes ahead of the first in an hour, below 0 where it falls behind,
 * the hours, and each line down to the last.
 */
export function driftAsks(scene: DriftScene): Ask<DriftState> {
  const { drift, goal, hours } = scene;
  if (goal === null || hours === null) return { key: "fewest" };
  const witness: { readonly [member: string]: Json } = {
    start: drift.start,
    each: drift.by,
    hours,
    table: driftLines(drift, hours),
  };
  if (goal.asks === "gap") return { key: "value", value: driftApart(drift, hours), witness };
  if (goal.asks === "apart" || goal.asks === "hours-gone") {
    return { key: "value", value: hours, witness };
  }
  const asked = goal.asks === "wrong-at" ? "wrong" : "right";
  return { key: "values", values: driftTime(drift, asked, hours), witness };
}
