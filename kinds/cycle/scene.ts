// A scene of the kind cycle, in its mode the dial: clocks in rows; the operations it plays — hop,
// a clock that turns by whole hours, by five minutes or by both, choose, a tap on one of the clocks named,
// and suppose, a clock turned by minutes with its hour kept —; and the goal — read, the time a
// clock shows; later and earlier, the time some hours or minutes on from a clock's or back; which,
// the clock to choose that shows a time; how-long, the hours, or the hours and minutes, from a
// clock to another; or next, the time on the "?" that closes a row of clocks. The reading finds no
// answer: the time or the count a goal asks and the clock that shows a time are the kind's. It
// finds the one step of a row, since a row with none is refused.
import { divideWithRemainder } from "../../cores/arith.js";
import { array, integer, object, pointer } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import {
  clockOf,
  type Dial,
  five,
  type HopMinutes,
  hourMinutes,
  maxClocks,
  maxRows,
  maxTurn,
  minutesOn,
  type RowStep,
  readDial,
  readFiveTime,
  readId,
  rowStep,
  showsFive,
  type Time,
  timeShown,
  turnMinutes,
} from "./dial.js";

/** The operations a scene may play, in the order the solver tries their moves. */
export const operationNames = ["hop", "choose", "suppose"] as const;

/** The goals a scene may ask, one at most. */
export const goalNames = ["read", "later", "earlier", "which", "how-long", "next"] as const;

/** The goals that count from a clock, with the most steps of whole hours each counts. */
export const maxSteps = { later: 2, earlier: 1 } as const;
/** The most steps of minutes either counts: a warm-up, a swim and the time to dress. */
export const maxMinuteSteps = 3;
export type Counted = keyof typeof maxSteps;

/** The fewest clocks a tap chooses among. */
export const minAmong = 2;

/**
 * The most clocks of a scene that turn by whole hours: each has a state for every hour of a whole
 * turn either way, so two with the clocks to choose beside them keep within the kind's limit of
 * states. By five minutes a clock has more states than two of those, so one alone turns.
 */
export const maxTurning = 2;
export const maxByMinutes = 1;

/**
 * The whole hours a clock that turns by five minutes stands from its start at most, either way,
 * where its scene names none: two turns of the long hand, 24 hops.
 */
export const nearHours = 2;

/**
 * The minutes of the two hops of a clock that turns by both, as its scene lists them, the hours
 * first: a time of hours and minutes is taken away in those two counts.
 */
export const bothHops = [hourMinutes, five] as const;

/**
 * How far a clock that turns by both hops goes from its start: the whole hours where its scene
 * names none, and the hops of five minutes, an hour of them, as past it the other hop counts.
 */
export const bothHours = 5;
export const bothFives = hourMinutes / five;

/**
 * The goal: the time a clock shows; the time the hours or the minutes counted on from a clock's, or
 * back, come to, a step after a step; the clock to choose that shows a time; how long it is on from
 * a clock's time to another's; or the time on the "?" that closes a row — the row by its place from
 * the top, counted from 1, with how the reading found it to move on.
 */
export type Goal =
  | { readonly asks: "read"; readonly clock: string }
  | { readonly asks: Counted; readonly from: string; readonly hours: readonly number[] }
  | { readonly asks: Counted; readonly from: string; readonly minutes: readonly number[] }
  | { readonly asks: "which"; readonly time: Time }
  | { readonly asks: "how-long"; readonly from: string; readonly to: string }
  | ({ readonly asks: "next"; readonly row: number } & RowStep);

export interface Scene {
  readonly dial: Dial;
  /** The clocks that turn, in the scene's order; null where the scene plays no hop. */
  readonly turning: readonly string[] | null;
  /** The minutes a hop of a clock that turns takes: an hour's, or five; five where it has both. */
  readonly hop: HopMinutes;
  /** The most hops a clock that turns stands from its start, either way. */
  readonly reach: number;
  /**
   * The most whole hours a clock stands from its start by a hop of its own beside the one of five
   * minutes, the two counted apart; null where it turns by one hop alone.
   */
  readonly hours: number | null;
  /** The clocks a tap chooses among, in the scene's order; null where the scene plays no choice. */
  readonly among: readonly string[] | null;
  /** Whether a clock may be supposed turned with its hour kept. */
  readonly suppose: boolean;
  readonly goal: Goal | null;
}

/** What a scene plays, as its operations say. */
type Operations = Pick<Scene, "turning" | "hop" | "reach" | "hours" | "among" | "suppose">;

const NONE: Operations = {
  turning: null,
  hop: hourMinutes,
  reach: maxTurn,
  hours: null,
  among: null,
  suppose: false,
};

/** What a supposition says of the hour of a clock turned: it stays as it was. */
export const keptHour = "kept";

const inFives = "a clock of the dial that shows a time whose minutes count in fives";

/** A list of clocks of the dial, each once, read at its place. */
function readClockList(
  value: unknown,
  path: string,
  errors: SceneError[],
  dial: Dial | undefined,
  min: number,
  max: number,
): string[] | undefined {
  const items = array(value, path, errors, min, max);
  if (items === undefined) return undefined;
  const ids: string[] = [];
  let whole = true;
  for (const [i, item] of items.entries()) {
    const id = readId(item, pointer(path, i), errors);
    if (id === undefined) {
      whole = false;
    } else if (dial !== undefined && clockOf(dial, id) === undefined) {
      errors.push({ path: pointer(path, i), message: "a clock of the dial" });
      whole = false;
    } else if (ids.includes(id)) {
      errors.push({ path: pointer(path, i), message: "a clock named once" });
      whole = false;
    } else {
      ids.push(id);
    }
  }
  return whole ? ids : undefined;
}

/** The clocks to choose among, read at their place. */
function readAmong(
  value: unknown,
  errors: SceneError[],
  dial: Dial | undefined,
): string[] | null | undefined {
  if (value === undefined) return null;
  const at = "/operations/choose";
  const choose = object(value, at, errors, ["among"]);
  if (choose === undefined) return undefined;
  return readClockList(choose.among, pointer(at, "among"), errors, dial, minAmong, maxClocks);
}

/** Whether a value is the list of both hops, an hour and five minutes. */
const isBoth = (value: unknown): boolean =>
  Array.isArray(value) &&
  value.length === bothHops.length &&
  bothHops.every((minutes, i) => value[i] === minutes);

/**
 * The hop read at its place: the clocks that turn, the minutes a hop takes — an hour's where left
 * out, or both — and, by five minutes, the whole hours a clock stands from its start at most.
 */
function readHop(
  value: unknown,
  errors: SceneError[],
  dial: Dial | undefined,
): Pick<Operations, "turning" | "hop" | "reach" | "hours"> | undefined {
  if (value === undefined) return NONE;
  const at = "/operations/hop";
  const members = object(value, at, errors, ["clocks"], ["minutes", "within"]);
  if (members === undefined) return undefined;
  const byMinutes = members.minutes !== undefined;
  const most = byMinutes ? maxByMinutes : maxTurning;
  const turning = readClockList(members.clocks, pointer(at, "clocks"), errors, dial, 1, most);
  const both = isBoth(members.minutes);
  if (byMinutes && !both && members.minutes !== five) {
    errors.push({
      path: pointer(at, "minutes"),
      message: `${five}, from a number to the next, or [${bothHops.join(", ")}], an hour beside it`,
    });
    return undefined;
  }
  if (members.within !== undefined && !byMinutes) {
    errors.push({
      path: pointer(at, "within"),
      message: "a hop of minutes: a clock turned by whole hours goes a whole turn",
    });
    return undefined;
  }
  const within =
    members.within === undefined
      ? both
        ? bothHours
        : nearHours
      : integer(members.within, pointer(at, "within"), errors, 1, maxTurn);
  if (turning === undefined || within === undefined) return undefined;
  if (!byMinutes) return { turning, hop: hourMinutes, reach: maxTurn, hours: null };
  if (both) return { turning, hop: five, reach: bothFives, hours: within };
  return { turning, hop: five, reach: (within * hourMinutes) / five, hours: null };
}

function readOperations(
  value: unknown,
  errors: SceneError[],
  dial: Dial | undefined,
): Operations | undefined {
  const members = object(value, "/operations", errors, [], operationNames);
  if (members === undefined) return undefined;
  const hop = readHop(members.hop, errors, dial);
  const turning = hop?.turning;
  const among = readAmong(members.choose, errors, dial);
  // Each list that was read is checked, whatever the other holds wrong.
  let whole = true;
  for (const [i, id] of (turning ?? []).entries()) {
    if (dial !== undefined && !showsFive(clockOf(dial, id))) {
      errors.push({ path: pointer("/operations/hop/clocks", i), message: inFives });
      whole = false;
    }
  }
  // What a clock that turns shows changes with its hops, so it answers no choice.
  for (const [i, id] of (among ?? []).entries()) {
    if (turning?.includes(id) === true) {
      errors.push({
        path: pointer("/operations/choose/among", i),
        message: "a clock that does not turn",
      });
      whole = false;
    }
  }
  const suppose = members.suppose !== undefined;
  if (suppose && !readKept(members.suppose, hop, errors)) whole = false;
  if (hop === undefined || among === undefined || !whole) return undefined;
  return { ...hop, among, suppose };
}

/**
 * Whether the supposition reads at its place: the hour kept, on a scene whose clock turns by five
 * minutes, since a clock turned by whole hours has no hour to keep.
 */
function readKept(
  value: unknown,
  hop: Pick<Operations, "hop"> | undefined,
  errors: SceneError[],
): boolean {
  const at = "/operations/suppose";
  const members = object(value, at, errors, ["hour"]);
  if (members === undefined) return false;
  if (members.hour !== keptHour) {
    errors.push({ path: pointer(at, "hour"), message: `"${keptHour}"` });
    return false;
  }
  if (hop?.hop === hourMinutes) {
    errors.push({ path: at, message: "a clock that hops by minutes, whose hour is kept" });
    return false;
  }
  return true;
}

/** The goal which, read at its place. */
function readWhich(value: unknown, at: string, errors: SceneError[]): Goal | undefined {
  const which = object(value, at, errors, ["time"]);
  if (which === undefined) return undefined;
  const time = readFiveTime(which.time, pointer(at, "time"), errors);
  return time === undefined ? undefined : { asks: "which", time };
}

/** A clock a goal reads, at its place: one of the dial whose long hand points at a number. */
function readShown(
  value: unknown,
  path: string,
  errors: SceneError[],
  dial: Dial | undefined,
): string | undefined {
  const id = readId(value, path, errors);
  if (id === undefined || dial === undefined) return undefined;
  if (!showsFive(clockOf(dial, id))) {
    errors.push({ path, message: inFives });
    return undefined;
  }
  return id;
}

/** The steps of a goal that counts, read at their place: a whole turn together at most. */
function readSteps(
  value: unknown,
  path: string,
  errors: SceneError[],
  most: number,
  unit: "hours" | "minutes",
): number[] | undefined {
  const steps = array(value, path, errors, 1, most);
  if (steps === undefined) return undefined;
  const [least, whole] = unit === "hours" ? [1, maxTurn] : [five, turnMinutes];
  const read = steps.map((step, i) => {
    const at = pointer(path, i);
    const count = integer(step, at, errors, least, whole);
    if (count === undefined || divideWithRemainder(count, least).remainder === 0) return count;
    errors.push({ path: at, message: "minutes that count in fives" });
    return undefined;
  });
  if (read.includes(undefined)) return undefined;
  const counts = read as number[];
  if (counts.reduce((sum, step) => sum + step, 0) > whole) {
    errors.push({ path, message: `${unit} of ${whole} together at most, a whole turn` });
    return undefined;
  }
  return counts;
}

/**
 * The goal later or earlier, read at its place: its clock and its steps, of whole hours or of
 * minutes that count in fives.
 */
function readCounted(
  asks: Counted,
  value: unknown,
  at: string,
  errors: SceneError[],
  dial: Dial | undefined,
): Goal | undefined {
  const counted = object(value, at, errors, ["from"], ["hours", "minutes"]);
  if (counted === undefined) return undefined;
  const from = readShown(counted.from, pointer(at, "from"), errors, dial);
  if ((counted.hours === undefined) === (counted.minutes === undefined)) {
    errors.push({ path: at, message: "its steps, in hours or in minutes, one of the two" });
    return undefined;
  }
  const unit = counted.hours === undefined ? "minutes" : "hours";
  const most = unit === "hours" ? maxSteps[asks] : maxMinuteSteps;
  const steps = readSteps(counted[unit], pointer(at, unit), errors, most, unit);
  if (from === undefined || steps === undefined) return undefined;
  return unit === "hours" ? { asks, from, hours: steps } : { asks, from, minutes: steps };
}

/**
 * The goal how-long, read at its place: its two clocks, which never show one time, since such
 * clocks are no time apart and a whole turn apart alike.
 */
function readHowLong(
  value: unknown,
  at: string,
  errors: SceneError[],
  dial: Dial | undefined,
): Goal | undefined {
  const members = object(value, at, errors, ["from", "to"]);
  if (members === undefined) return undefined;
  const from = readShown(members.from, pointer(at, "from"), errors, dial);
  const to = readShown(members.to, pointer(at, "to"), errors, dial);
  if (from === undefined || to === undefined || dial === undefined) return undefined;
  if (minutesOn(timeShown(dial, from), timeShown(dial, to)) === 0) {
    errors.push({
      path: pointer(at, "to"),
      message: "a clock that shows another time than the one the count starts from",
    });
    return undefined;
  }
  return { asks: "how-long", from, to };
}

/** The goal next, read at its place: a row of the dial, counted from 1, that moves on by a step. */
function readNext(
  value: unknown,
  at: string,
  errors: SceneError[],
  dial: Dial | undefined,
): Goal | undefined {
  const members = object(value, at, errors, ["row"]);
  if (members === undefined) return undefined;
  const path = pointer(at, "row");
  const row = integer(members.row, path, errors, 1, maxRows);
  if (row === undefined || dial === undefined) return undefined;
  const clocks = dial.rows[row - 1];
  const moves = clocks === undefined ? "a row of the dial" : rowStep(dial, clocks);
  if (typeof moves === "string") {
    errors.push({ path, message: moves });
    return undefined;
  }
  return { asks: "next", row, ...moves };
}

/** The minutes a goal counts from its clock, on or back; null for a goal that counts none. */
export function countedMinutes(dial: Dial, goal: Goal): number | null {
  if (goal.asks === "read" || goal.asks === "which") return null;
  if (goal.asks === "next") return goal.step;
  if (goal.asks === "how-long") {
    return minutesOn(timeShown(dial, goal.from), timeShown(dial, goal.to));
  }
  const sum = (steps: readonly number[]) => steps.reduce((all, step) => all + step, 0);
  return "hours" in goal ? sum(goal.hours) * hourMinutes : sum(goal.minutes);
}

/**
 * What a goal counts that its clock, where it turns, cannot hop: by whole hours, minutes that make
 * no whole hours; by minutes, more than the clock goes from its start; by both, more whole hours.
 */
function refuseCount(
  goal: Goal,
  { turning, hop, reach, hours }: Operations,
  dial: Dial,
  errors: SceneError[],
): void {
  if (!("from" in goal) || turning?.includes(goal.from) !== true) return;
  const minutes = countedMinutes(dial, goal) ?? 0;
  const { quotient, remainder } = divideWithRemainder(minutes, hop);
  const path = pointer("/goal", goal.asks);
  if (hours !== null) {
    if (divideWithRemainder(minutes, hourMinutes).quotient > hours) {
      errors.push({ path, message: `${hours} whole hours at most, as far as its clock hops` });
    }
    return;
  }
  if (remainder !== 0) {
    errors.push({ path, message: "whole hours, which the clock it counts from hops by" });
  } else if (quotient > reach) {
    errors.push({ path, message: `${reach * hop} minutes at most, as far as its clock hops` });
  }
}

/**
 * What a goal that was read cannot stand beside among the operations that were read: which with
 * no clocks to choose among; how-long with clocks to choose, none of which shows a number, or
 * counted to a clock that turns; next on a row with a clock that turns; and a count its clock
 * cannot hop. What a clock that turns shows changes with its hops, so it is no end to count to and
 * keeps no step of a row.
 */
function refuseBeside(
  goal: Goal,
  operations: Operations,
  dial: Dial | undefined,
  errors: SceneError[],
): void {
  const { turning, among } = operations;
  if (dial !== undefined) refuseCount(goal, operations, dial, errors);
  if (goal.asks === "which" && among === null) {
    errors.push({
      path: "/goal/which",
      message: "the operation choose, whose clocks the goal asks among",
    });
  }
  if (goal.asks === "how-long" && among !== null) {
    errors.push({
      path: "/goal/how-long",
      message: "a scene with no operation choose: how long it is, no clock shows",
    });
  }
  if (goal.asks === "how-long" && turning?.includes(goal.to) === true) {
    errors.push({ path: "/goal/how-long/to", message: "a clock that does not turn" });
  }
  const row = goal.asks === "next" ? (dial?.rows[goal.row - 1] ?? []) : [];
  if (row.some((id) => turning?.includes(id) === true)) {
    errors.push({ path: "/goal/next/row", message: "a row none of whose clocks turns" });
  }
}

function readGoal(value: unknown, errors: SceneError[], dial: Dial | undefined): Goal | undefined {
  const path = "/goal";
  const members = object(value, path, errors, [], goalNames);
  if (members === undefined) return undefined;
  const given = goalNames.filter((name) => Object.hasOwn(members, name));
  const asks = given[0];
  if (given.length !== 1 || asks === undefined) {
    errors.push({ path, message: `one goal, of ${goalNames.join(", ")}` });
    return undefined;
  }
  const at = pointer(path, asks);
  if (asks === "which") return readWhich(members.which, at, errors);
  if (asks === "how-long") return readHowLong(members[asks], at, errors, dial);
  if (asks === "next") return readNext(members.next, at, errors, dial);
  if (asks !== "read") return readCounted(asks, members[asks], at, errors, dial);
  const read = object(members.read, at, errors, ["clock"]);
  if (read === undefined) return undefined;
  const clock = readShown(read.clock, pointer(at, "clock"), errors, dial);
  return clock === undefined ? undefined : { asks: "read", clock };
}

/**
 * A scene read by the kind's schema, and refused where the schema cannot say it: what the dial
 * refuses, as kinds/cycle/dial.ts lists it; a clock to turn or to choose that the dial lacks; a
 * clock that turns with a "?", with its hands swapped or with minutes that count in no fives, and
 * one that is a clock to choose too; a goal whose clock is one the dial lacks or one with no such
 * time to read; steps of a goal that pass a whole turn together; a count that the clock it is
 * counted from turns and cannot hop: minutes by whole hours, or more than it goes from its start; a
 * goal how-long between clocks that show one time, or counted to a clock that turns; and a goal
 * next on a row the dial lacks, on one that moves on by no one step, as kinds/cycle/dial.ts reads
 * it, or on one with a clock that turns. The goal which without the choice, the goal how-long
 * beside it, and an hour kept on a clock that hops by hours, are refused as the schema refuses
 * them.
 */
export function readScene(input: unknown): Read<Scene> {
  const errors: SceneError[] = [];
  const root = object(input, "", errors, ["dial"], ["operations", "goal"]);
  if (root === undefined) return { ok: false, errors };
  const dial = readDial(root.dial, errors);
  const operations =
    root.operations === undefined ? NONE : readOperations(root.operations, errors, dial);
  const goal = root.goal === undefined ? null : readGoal(root.goal, errors, dial);
  if (goal !== null && goal !== undefined && operations !== undefined)
    refuseBeside(goal, operations, dial, errors);
  if (dial === undefined || operations === undefined || goal === undefined || errors.length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, scene: { dial, ...operations, goal } };
}
