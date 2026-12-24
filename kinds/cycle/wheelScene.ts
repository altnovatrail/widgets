// A scene of the kind cycle in its mode the wheel: the seven days round a circle with the peg, or
// the twelve months, of which all said here of a day holds but the sheet asked and the week; the
// operations it plays — hop, the peg round the wheel by whole days, and choose, a tap on a day —;
// and the goal — after or before, the day so many days after today or before it, counted from
// today wherever the peg starts. The days are the goal's own or, where a sheet is asked, those
// from today's date to the date on it. The reading finds the day asked and the count from the
// peg's start that reaches it; a scene whose peg hops is refused where the peg cannot make it.
import { integer, object, pointer } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import {
  dayAfter,
  givesMonths,
  maxHops,
  monthHops,
  nearHops,
  reachOf,
  readWheel,
  todayDate,
  toToday,
  type Wheel,
} from "./wheel.js";

/** The operations a wheel may play, in the order the solver tries their moves. */
export const wheelOperationNames = ["hop", "choose"] as const;

/** The goals a wheel may ask, one at most. */
export const wheelGoalNames = ["after", "before"] as const;
export type WheelGoalName = (typeof wheelGoalNames)[number];

/**
 * The goal, with the days it counts from today: its own, or those to the date of the sheet asked;
 * on a wheel of the months, the months.
 */
export interface WheelGoal {
  readonly asks: WheelGoalName;
  readonly days: number;
}

export interface WheelScene {
  readonly wheel: Wheel;
  /** The hop, with whether a week is hopped at once; null where the scene plays no hop. */
  readonly hop: { readonly week: boolean } | null;
  /** Whether a tap chooses a day. */
  readonly choose: boolean;
  readonly goal: WheelGoal | null;
  /**
   * The days from the peg's start to the day asked, as the goal counts them, on above 0 and back
   * below: those to today and the goal's own. Null with no goal.
   */
  readonly by: number | null;
  /** The most days the peg stands hopped from its start, either way: 20, 31 or 365, by its count. */
  readonly reach: number;
  /** The day asked, by its ID; null with no goal. */
  readonly answer: string | null;
}

type Operations = Pick<WheelScene, "hop" | "choose">;

/**
 * The hop of a peg read at its place, with whether a week is hopped at once, false where left out:
 * a wheel's, and that of a month's page or a strip of dates. Months have no week to hop.
 */
export function readHop(
  value: unknown,
  errors: SceneError[],
  months = false,
): { readonly week: boolean } | undefined {
  const at = "/operations/hop";
  const given = object(value, at, errors, [], months ? [] : ["week"]);
  const week = given?.week === undefined ? false : given.week;
  if (typeof week !== "boolean") {
    errors.push({ path: pointer(at, "week"), message: "true or false" });
    return undefined;
  }
  return given === undefined ? undefined : { week };
}

function readOperations(
  value: unknown,
  errors: SceneError[],
  months: boolean,
): Operations | undefined {
  const members = object(value, "/operations", errors, [], wheelOperationNames);
  if (members === undefined) return undefined;
  const hop = members.hop === undefined ? null : readHop(members.hop, errors, months);
  const choose = members.choose !== undefined;
  // The choice has no member: every day of the wheel is one to tap.
  const whole = !choose || object(members.choose, "/operations/choose", errors, []) !== undefined;
  return hop === undefined || !whole ? undefined : { hop, choose };
}

/** The days the goal counts from today, read at its place: its own, or those to the sheet asked. */
function readGoal(
  value: unknown,
  errors: SceneError[],
  wheel: Wheel | undefined,
  months: boolean,
): WheelGoal | undefined {
  const path = "/goal";
  const members = object(value, path, errors, [], wheelGoalNames);
  if (members === undefined) return undefined;
  const given = wheelGoalNames.filter((name) => Object.hasOwn(members, name));
  const asks = given[0];
  if (given.length !== 1 || asks === undefined) {
    errors.push({ path, message: `one goal, of ${wheelGoalNames.join(", ")}` });
    return undefined;
  }
  const at = pointer(path, asks);
  if (months) {
    const given = object(members[asks], at, errors, ["months"]);
    if (given === undefined) return undefined;
    const count = integer(given.months, pointer(at, "months"), errors, 1, nearHops);
    return count === undefined ? undefined : { asks, days: count };
  }
  const counted = object(members[asks], at, errors, [], ["days"]);
  if (counted === undefined) return undefined;
  const own =
    counted.days === undefined
      ? null
      : integer(counted.days, pointer(at, "days"), errors, 1, maxHops);
  if (own === undefined || wheel === undefined) return undefined;
  const asked = wheel.sheets.findIndex((sheet) => sheet.at === null);
  const date = wheel.sheets[asked]?.day ?? null;
  const today = todayDate(wheel);
  if (date === null || today === null) {
    if (own === null) {
      errors.push({ path: at, message: "the days, or a sheet asked whose date counts them" });
      return undefined;
    }
    return { asks, days: own };
  }
  // The date asked counts the days, so a scene says them once.
  if (own !== null) {
    errors.push({
      path: pointer(at, "days"),
      message: "no days beside a sheet asked, whose date counts them",
    });
    return undefined;
  }
  // The wheel holds the date asked within the peg's reach of today's; the goal says which way.
  const days = asks === "after" ? date - today : today - date;
  if (days < 1) {
    errors.push({
      path: pointer(pointer("/wheel/sheets", asked), "day"),
      message: `a date ${asks} today's`,
    });
    return undefined;
  }
  return { asks, days };
}

/**
 * The day a goal asks and the count from the peg's start to it. Where the peg hops, a count it
 * cannot make is refused: none, the day asked being the one it stands on, and one past its reach.
 * A wheel whose peg stands still keeps its goal either way: a tap or the sheet answers it.
 */
function readAsked(
  wheel: Wheel,
  goal: WheelGoal,
  hops: boolean,
  errors: SceneError[],
): Pick<WheelScene, "by" | "answer" | "reach"> | undefined {
  const days = goal.asks === "after" ? goal.days : -goal.days;
  const by = toToday(wheel) + days;
  const answer = dayAfter(wheel, wheel.today, days);
  const { unit } = wheel;
  const reach = reachOf(unit, goal.days, by);
  if (!hops) return { by, answer, reach };
  if (by === 0) {
    // No state of hops would meet it: the peg at its start is met by a day chosen alone.
    errors.push({
      path: "/wheel/start",
      message: `a start other than the ${unit} the goal counts to`,
    });
    return undefined;
  }
  if (by > reach || by < -reach) {
    errors.push({
      path: pointer("/goal", goal.asks),
      message: `a ${unit} within ${reach} ${unit}s of the peg's start`,
    });
    return undefined;
  }
  return { by, answer, reach };
}

/**
 * A wheel's scene read by the kind's schema, and refused where the schema cannot say it: what the
 * wheel refuses, as kinds/cycle/wheel.ts lists it; a goal with no days and no sheet asked to count
 * them, or with both; a sheet asked whose date is not after today's for after, or before it for
 * before; and, where the peg hops, a goal whose day it cannot hop to — its own start, or one more
 * than 365 days from it, or than 20 months —, and a day to choose beside a peg that hops past a
 * month, whose states with each day chosen would pass the kind's limit.
 */
export function readWheelScene(input: unknown): Read<WheelScene> {
  const errors: SceneError[] = [];
  const root = object(input, "", errors, ["wheel"], ["operations", "goal"]);
  if (root === undefined) return { ok: false, errors };
  const months = givesMonths(root.wheel);
  const wheel = readWheel(root.wheel, errors);
  const operations: Operations | undefined =
    root.operations === undefined
      ? { hop: null, choose: false }
      : readOperations(root.operations, errors, months);
  const goal = root.goal === undefined ? null : readGoal(root.goal, errors, wheel, months);
  if (wheel === undefined || operations === undefined || goal === undefined || errors.length > 0) {
    return { ok: false, errors };
  }
  const asked =
    goal === null
      ? { by: null, answer: null, reach: nearHops }
      : readAsked(wheel, goal, operations.hop !== null, errors);
  if (asked === undefined) return { ok: false, errors };
  if (operations.hop !== null && operations.choose && asked.reach > monthHops) {
    const path = "/operations/choose";
    const message = `no day to choose beside a peg that hops further than ${monthHops} days`;
    return { ok: false, errors: [{ path, message }] };
  }
  return { ok: true, scene: { wheel, ...operations, goal, ...asked } };
}
