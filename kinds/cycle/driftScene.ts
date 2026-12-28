// A scene of the kind cycle in its mode of two clocks that part: the clocks; the operations it
// plays — hop, an hour on or back for both at once, and suppose, the wrong clock's hands turned to
// a time some hours on, or two wrong clocks said so many minutes apart then, a fork's option —; and
// the goal — wrong-at, what the wrong clock shows at a time of the right one; right-at, the right
// time when the wrong clock, or the two wrong ones, show theirs; gap, how far apart the two are
// after so many hours; apart, after how many hours they are so many minutes apart; or hours-gone,
// after how many the two wrong ones show their times. The reading finds the hours the goal counts,
// and refuses a scene where no hour, or more than one, answers it.
import { divideWithRemainder } from "../../cores/arith.js";
import { array, integer, isObject, object, pointer } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import { hourMinutes, maxTurn, minutesOn, readTime, sameTime, type Time } from "./dial.js";
import {
  type Drift,
  driftTime,
  type Going,
  isPair,
  maxDrift,
  maxDriftHours,
  readDrift,
} from "./drift.js";

/** The operations two clocks that part may play. */
export const driftOperationNames = ["hop", "suppose"] as const;

/** The goals they may ask, one at most. */
export const driftGoalNames = ["wrong-at", "right-at", "apart", "gap", "hours-gone"] as const;

/**
 * The most minutes the two are ever apart: one gains the most and the other loses it; a wrong clock
 * and a right one are half of them apart.
 */
export const maxApart = 2 * maxDrift * maxDriftHours;

/**
 * The goal: a time of one clock, whose other's is asked; the times two wrong clocks show at once,
 * where the true time or the hours are asked; the minutes the two are apart; or the hours after
 * which they are.
 */
export type DriftGoal =
  | { readonly asks: "wrong-at" | "right-at"; readonly time: Time }
  | { readonly asks: "right-at" | "hours-gone"; readonly times: readonly [Time, Time] }
  | { readonly asks: "apart"; readonly minutes: number }
  | { readonly asks: "gap"; readonly hours: number };

export interface DriftScene {
  readonly drift: Drift;
  /** Whether both clocks hop an hour. */
  readonly hops: boolean;
  /** Whether the wrong clock may be supposed to show a time, or two wrong ones to be apart. */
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

function readGoal(value: unknown, pair: boolean, errors: SceneError[]): DriftGoal | undefined {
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
    const most = pair ? maxApart : maxApart / 2;
    const minutes = readCount(members[asks], at, "minutes", most, errors);
    return minutes === undefined ? undefined : { asks, minutes };
  }
  if (asks === "gap") {
    const hours = readCount(members[asks], at, "hours", maxDriftHours, errors);
    return hours === undefined ? undefined : { asks, hours };
  }
  const its = members[asks];
  if (asks === "hours-gone" || (asks === "right-at" && isObject(its) && "times" in its)) {
    const times = readTimes(its, at, errors);
    return times === undefined ? undefined : { asks, times };
  }
  const asked = object(its, at, errors, ["time"]);
  if (asked === undefined) return undefined;
  const time = readTime(asked.time, pointer(at, "time"), errors);
  return time === undefined ? undefined : { asks, time };
}

/** The one member of a goal, a whole number from 1. */
function readCount(
  value: unknown,
  at: string,
  name: string,
  most: number,
  errors: SceneError[],
): number | undefined {
  const asked = object(value, at, errors, [name]);
  return asked && integer(asked[name], pointer(at, name), errors, 1, most);
}

/** The times two wrong clocks show at once, the first's before the second's. */
function readTimes(
  value: unknown,
  at: string,
  errors: SceneError[],
): readonly [Time, Time] | undefined {
  const asked = object(value, at, errors, ["times"]);
  const path = pointer(at, "times");
  const items = asked && array(asked.times, path, errors, 2, 2);
  const [first, second] = (items ?? []).map((time, i) => readTime(time, pointer(path, i), errors));
  return first === undefined || second === undefined ? undefined : [first, second];
}

/**
 * Whether a goal is of the clocks the scene lays: the times two show at once and the hours gone by
 * them of two wrong ones, a time of one clock of a wrong one beside a right one. The true time
 * asked is not told beside it.
 */
function refuseClocks(drift: Drift, goal: DriftGoal, errors: SceneError[]): boolean {
  if (goal.asks === "right-at" && drift.told) {
    errors.push({ path: "/drift/told", message: "no true time told where the goal asks it" });
    return true;
  }
  if (isPair(drift) ? !("time" in goal) : !("times" in goal)) return false;
  const message = isPair(drift) ? "the times both wrong clocks show" : "one wrong clock's time";
  errors.push({ path: pointer("/goal", goal.asks), message });
  return true;
}

/**
 * The hours from the start a goal counts, or in words what its time or its minutes must be where
 * they come to none. A time of the start itself is none: it is no hour on and a whole turn on alike.
 */
function hoursAsked(drift: Drift, goal: DriftGoal): number | string {
  const { by, start, within } = drift;
  if (goal.asks === "gap") {
    return goal.hours <= within ? goal.hours : `${within} hours at most, as far as the clocks go`;
  }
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
  const faces = "times" in goal ? goal.times : [null, goal.time];
  const showing = Array.from({ length: within + 1 }, (_, hours) => hours).filter((hours) =>
    faces.every(
      (time, i) =>
        time === null || sameTime(driftTime(drift, (drift.clocks[i] as Going).id, hours), time),
    ),
  );
  const [hours, more] = showing;
  // Twelve hours on the time asked would be the start's, but their count is a count.
  const most = goal.asks === "hours-gone" ? maxTurn : maxTurn - 1;
  if (hours !== undefined && more === undefined && hours >= 1 && hours <= most) return hours;
  return "times" in goal
    ? "times the two clocks show at one whole hour after the start, and no more"
    : "a time the wrong clock shows at one whole hour after the start, and no more";
}

/**
 * A scene of two clocks that part, read by the kind's schema, and refused where the schema cannot
 * say it: a time asked that is no whole hour on from the start within the hours the clocks go; a
 * time the wrong clock shows at no such hour, or at more than one; and minutes the two never come
 * to be apart. A goal of the other clocks than the scene lays, two wrong ones or one, and hours
 * past the clocks' own are refused too. A supposition with no hop beside it is refused as the
 * schema refuses it.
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
  const pair = isObject(root.drift) && root.drift.clocks !== undefined;
  const goal = root.goal === undefined ? null : readGoal(root.goal, pair, errors);
  if (drift === undefined || operations === undefined || goal === undefined || errors.length > 0) {
    return { ok: false, errors };
  }
  if (goal !== null && refuseClocks(drift, goal, errors)) return { ok: false, errors };
  const hours = goal === null ? null : hoursAsked(drift, goal);
  if (goal !== null && typeof hours === "string") {
    const member = Object.keys(goal).find((name) => name !== "asks") as string;
    return { ok: false, errors: [{ path: `/goal/${goal.asks}/${member}`, message: hours }] };
  }
  return { ok: true, scene: { drift, ...operations, goal, hours: hours as number | null } };
}
