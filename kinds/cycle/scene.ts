// A scene of the kind cycle, in its mode the dial: clocks in rows; the operations it plays — hop,
// a clock that turns by whole hours, and choose, a tap on one of the clocks named —; and the goal —
// read, the time a clock shows; later and earlier, the time some hours on from a clock's or back;
// or which, the clock to choose that shows a time. The reading finds no answer: the time a goal
// asks and the clock that shows it are the kind's.
import { array, integer, object, pointer } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import {
  clockOf,
  type Dial,
  maxClocks,
  maxTurn,
  readDial,
  readHourTime,
  readId,
  showsHalf,
  type Time,
} from "./dial.js";

/** The operations a scene may play, in the order the solver tries their moves. */
export const operationNames = ["hop", "choose"] as const;
export type OperationName = (typeof operationNames)[number];

/** The goals a scene may ask, one at most. */
export const goalNames = ["read", "later", "earlier", "which"] as const;

/** The goals that count hours from a clock, with the most steps each counts. */
export const maxSteps = { later: 2, earlier: 1 } as const;
export type Counted = keyof typeof maxSteps;

/** The fewest clocks a tap chooses among. */
export const minAmong = 2;

/**
 * The most clocks of a scene that turn: each has a state for every hour of a whole turn either
 * way, so two with the clocks to choose beside them keep within the kind's limit of states.
 */
export const maxTurning = 2;

/**
 * The goal: the time a clock shows; the time the hours counted on from a clock's, or back, come
 * to, a step after a step; or the clock to choose that shows a time.
 */
export type Goal =
  | { readonly asks: "read"; readonly clock: string }
  | { readonly asks: Counted; readonly from: string; readonly hours: readonly number[] }
  | { readonly asks: "which"; readonly time: Time };

export interface Scene {
  readonly dial: Dial;
  /** The clocks that turn, in the scene's order; null where the scene plays no hop. */
  readonly turning: readonly string[] | null;
  /** The clocks a tap chooses among, in the scene's order; null where the scene plays no choice. */
  readonly among: readonly string[] | null;
  readonly goal: Goal | null;
}

const half = "a clock of the dial that shows a time on the hour or at half past";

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

/** The clocks an operation names under its one member, read at their place. */
function readNamed(
  operations: Readonly<Record<string, unknown>>,
  name: OperationName,
  member: string,
  errors: SceneError[],
  dial: Dial | undefined,
  min: number,
  max: number,
): string[] | null | undefined {
  if (operations[name] === undefined) return null;
  const at = pointer("/operations", name);
  const operation = object(operations[name], at, errors, [member]);
  if (operation === undefined) return undefined;
  return readClockList(operation[member], pointer(at, member), errors, dial, min, max);
}

function readOperations(
  value: unknown,
  errors: SceneError[],
  dial: Dial | undefined,
): { readonly turning: string[] | null; readonly among: string[] | null } | undefined {
  const members = object(value, "/operations", errors, [], operationNames);
  if (members === undefined) return undefined;
  const turning = readNamed(members, "hop", "clocks", errors, dial, 1, maxTurning);
  const among = readNamed(members, "choose", "among", errors, dial, minAmong, maxClocks);
  // Each list that was read is checked, whatever the other holds wrong.
  let whole = true;
  for (const [i, id] of (turning ?? []).entries()) {
    if (dial !== undefined && !showsHalf(clockOf(dial, id))) {
      errors.push({ path: pointer("/operations/hop/clocks", i), message: half });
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
  if (turning === undefined || among === undefined || !whole) return undefined;
  return { turning, among };
}

/** The goal which, read at its place. */
function readWhich(value: unknown, at: string, errors: SceneError[]): Goal | undefined {
  const which = object(value, at, errors, ["time"]);
  if (which === undefined) return undefined;
  const time = readHourTime(which.time, pointer(at, "time"), errors);
  return time === undefined ? undefined : { asks: "which", time };
}

/** A clock a goal reads, at its place: one of the dial that shows a time on the hour or the half. */
function readShown(
  value: unknown,
  path: string,
  errors: SceneError[],
  dial: Dial | undefined,
): string | undefined {
  const id = readId(value, path, errors);
  if (id === undefined || dial === undefined) return undefined;
  if (!showsHalf(clockOf(dial, id))) {
    errors.push({ path, message: half });
    return undefined;
  }
  return id;
}

/** The goal later or earlier, read at its place: its clock and its steps of whole hours. */
function readCounted(
  asks: Counted,
  value: unknown,
  at: string,
  errors: SceneError[],
  dial: Dial | undefined,
): Goal | undefined {
  const counted = object(value, at, errors, ["from", "hours"]);
  if (counted === undefined) return undefined;
  const from = readShown(counted.from, pointer(at, "from"), errors, dial);
  const path = pointer(at, "hours");
  const steps = array(counted.hours, path, errors, 1, maxSteps[asks]);
  if (steps === undefined) return undefined;
  const hours = steps.map((step, i) => integer(step, pointer(path, i), errors, 1, maxTurn));
  if (hours.includes(undefined)) return undefined;
  const whole = hours as number[];
  if (whole.reduce((sum, step) => sum + step, 0) > maxTurn) {
    errors.push({ path, message: `hours of ${maxTurn} together at most, a whole turn` });
    return undefined;
  }
  return from === undefined ? undefined : { asks, from, hours: whole };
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
  if (asks !== "read") return readCounted(asks, members[asks], at, errors, dial);
  const read = object(members.read, at, errors, ["clock"]);
  if (read === undefined) return undefined;
  const clock = readShown(read.clock, pointer(at, "clock"), errors, dial);
  return clock === undefined ? undefined : { asks: "read", clock };
}

/**
 * A scene read by the kind's schema, and refused where the schema cannot say it: what the dial
 * refuses, as kinds/cycle/dial.ts lists it; a clock to turn or to choose that the dial lacks; a
 * clock that turns with a "?", with its hands swapped or with minutes that are neither 00 nor 30,
 * and one that is a clock to choose too; a goal whose clock is one the dial lacks or one with no
 * such time to read; and hours of a goal that pass a whole turn together. The goal which without
 * the choice is refused as the schema refuses it.
 */
export function readScene(input: unknown): Read<Scene> {
  const errors: SceneError[] = [];
  const root = object(input, "", errors, ["dial"], ["operations", "goal"]);
  if (root === undefined) return { ok: false, errors };
  const dial = readDial(root.dial, errors);
  const operations =
    root.operations === undefined
      ? { turning: null, among: null }
      : readOperations(root.operations, errors, dial);
  const goal = root.goal === undefined ? null : readGoal(root.goal, errors, dial);
  if (goal?.asks === "which" && operations !== undefined && operations.among === null) {
    errors.push({
      path: "/goal/which",
      message: "the operation choose, whose clocks the goal asks among",
    });
  }
  if (dial === undefined || operations === undefined || goal === undefined || errors.length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, scene: { dial, ...operations, goal } };
}
