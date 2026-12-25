// A scene of the kind cycle in its mode of two clocks that part: the clocks; the operations it plays
// — hop, an hour on or back for both at once, and suppose, the wrong clock's hands turned to a time
// some hours on, a fork's option —; and the goal — wrong-at, what the wrong clock shows at a time of
// the right one; right-at, the right time when the wrong clock shows one; or apart, after how many
// hours the two are so many minutes apart. The reading finds the hours the goal counts, and refuses
// a scene where no hour, or more than one, answers it.
import { divideWithRemainder } from "../../cores/arith.js";
import { integer, object, pointer } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import { hourMinutes, maxTurn, minutesOn, readTime, sameTime, type Time } from "./dial.js";
import { type Drift, driftTime, maxDrift, maxDriftHours, readDrift } from "./drift.js";

/** The operations two clocks that part may play. */
export const driftOperationNames = ["hop", "suppose"] as const;

/** The goals they may ask, one at most. */
export const driftGoalNames = ["wrong-at", "right-at", "apart"] as const;

/** The most minutes the two are ever apart. */
export const maxApart = maxDrift * maxDriftHours;

/** The goal: a time of one clock, whose other's is asked, or the minutes the two are apart. */
export type DriftGoal =
  | { readonly asks: "wrong-at" | "right-at"; readonly time: Time }
  | { readonly asks: "apart"; readonly minutes: number };

export interface DriftScene {
  readonly drift: Drift;
  /** Whether both clocks hop an hour. */
  readonly hops: boolean;
  /** Whether the wrong clock may be supposed to show a time. */
  readonly supposes: boolean;
  readonly goal: DriftGoal | null;
  /** The hours from the start the goal counts, from 1; null with no goal. */
  readonly hours: number | null;
}

type Operations = Pick<DriftScene, "hops" | "supposes">;

function readOperations(value: unknown, errors: SceneError[]): Operations | undefined {
  const path = "/operations";
  const members = object(value, path, errors, [], driftOperationNames);
  if (members === undefined) return undefined;
  let whole = true;
  for (const name of driftOperationNames) {
    if (members[name] === undefined) continue;
    if (object(members[name], pointer(path, name), errors, []) === undefined) whole = false;
  }
  const hops = members.hop !== undefined;
  const supposes = members.suppose !== undefined;
  if (supposes && !hops) {
    // A supposition lays the clocks some hours on, which the next move goes on from.
    errors.push({ path: pointer(path, "suppose"), message: "the operation hop beside it" });
    return undefined;
  }
  return whole ? { hops, supposes } : undefined;
}

function readGoal(value: unknown, errors: SceneError[]): DriftGoal | undefined {
  const path = "/goal";
  const members = object(value, path, errors, [], driftGoalNames);
  if (members === undefined) return undefined;
  const given = driftGoalNames.filter((name) => Object.hasOwn(members, name));
  const asks = given[0];
  if (given.length !== 1 || asks === undefined) {
    errors.push({ path, message: `one goal, of ${driftGoalNames.join(", ")}` });
    return undefined;
  }
  const at = pointer(path, asks);
  if (asks === "apart") {
    const asked = object(members[asks], at, errors, ["minutes"]);
    if (asked === undefined) return undefined;
    const minutes = integer(asked.minutes, pointer(at, "minutes"), errors, 1, maxApart);
    return minutes === undefined ? undefined : { asks, minutes };
  }
  const asked = object(members[asks], at, errors, ["time"]);
  if (asked === undefined) return undefined;
  const time = readTime(asked.time, pointer(at, "time"), errors);
  return time === undefined ? undefined : { asks, time };
}

/**
 * The hours from the start a goal counts, or in words what its time or its minutes must be where
 * they come to none. A time of the start itself is none: it is no hour on and a whole turn on alike.
 */
function hoursAsked(drift: Drift, goal: DriftGoal): number | string {
  const { by, start, within } = drift;
  if (goal.asks === "apart") {
    const { quotient, remainder } = divideWithRemainder(goal.minutes, Math.abs(by));
    if (remainder === 0 && quotient <= within) return quotient;
    return `minutes the clocks come to be apart at a whole hour of their ${within}`;
  }
  if (goal.asks === "wrong-at") {
    const { quotient, remainder } = divideWithRemainder(minutesOn(start, goal.time), hourMinutes);
    if (remainder === 0 && quotient >= 1 && quotient <= within) return quotient;
    return `a time 1 to ${Math.min(within, maxTurn - 1)} whole hours on from the start`;
  }
  // A clock that gains 20 minutes comes round to its start's time after nine hours.
  const showing = Array.from({ length: within + 1 }, (_, hours) => hours).filter((hours) =>
    sameTime(driftTime(drift, "wrong", hours), goal.time),
  );
  const [hours, more] = showing;
  if (hours !== undefined && more === undefined && hours >= 1 && hours < maxTurn) return hours;
  return "a time the wrong clock shows at one whole hour after the start, and no more";
}

/**
 * A scene of two clocks that part, read by the kind's schema, and refused where the schema cannot
 * say it: a time asked that is no whole hour on from the start within the hours the clocks go; a
 * time the wrong clock shows at no such hour, or at more than one; and minutes the two never come
 * to be apart. A supposition with no hop beside it is refused as the schema refuses it.
 */
export function readDriftScene(input: unknown): Read<DriftScene> {
  const errors: SceneError[] = [];
  const root = object(input, "", errors, ["drift"], ["operations", "goal"]);
  if (root === undefined) return { ok: false, errors };
  const drift = readDrift(root.drift, errors);
  const operations =
    root.operations === undefined
      ? { hops: false, supposes: false }
      : readOperations(root.operations, errors);
  const goal = root.goal === undefined ? null : readGoal(root.goal, errors);
  if (drift === undefined || operations === undefined || goal === undefined || errors.length > 0) {
    return { ok: false, errors };
  }
  const hours = goal === null ? null : hoursAsked(drift, goal);
  if (typeof hours === "string") {
    const asks = goal?.asks ?? "apart";
    const member = asks === "apart" ? "minutes" : "time";
    return { ok: false, errors: [{ path: `/goal/${asks}/${member}`, message: hours }] };
  }
  return { ok: true, scene: { drift, ...operations, goal, hours } };
}
