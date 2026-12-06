// A scene of the kind cycle, in its mode the dial: clocks in rows; the operation it plays, choose,
// a tap on one of the clocks named; and the goal — read, the time a clock shows, or which, the
// clock to choose that shows a time. The reading finds no answer: the time a goal asks and the
// clock that shows it are the kind's.
import { array, object, pointer } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import {
  clockOf,
  type Dial,
  maxClocks,
  onTheHalf,
  readDial,
  readHourTime,
  readId,
  shown,
  type Time,
} from "./dial.js";

/** The operations a scene may play, in the order the solver tries their moves. */
export const operationNames = ["choose"] as const;
export type OperationName = (typeof operationNames)[number];

/** The goals a scene may ask, one at most. */
export const goalNames = ["read", "which"] as const;

/** The fewest clocks a tap chooses among. */
export const minAmong = 2;

/** The goal: the time a clock shows, or the clock to choose that shows a time. */
export type Goal =
  | { readonly asks: "read"; readonly clock: string }
  | { readonly asks: "which"; readonly time: Time };

export interface Scene {
  readonly dial: Dial;
  /** The clocks a tap chooses among, in the scene's order; null where the scene plays no choice. */
  readonly among: readonly string[] | null;
  readonly goal: Goal | null;
}

/** A list of clocks of the dial, each once, read at its place. */
function readClockList(
  value: unknown,
  path: string,
  errors: SceneError[],
  dial: Dial | undefined,
): string[] | undefined {
  const items = array(value, path, errors, minAmong, maxClocks);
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

function readOperations(
  value: unknown,
  errors: SceneError[],
  dial: Dial | undefined,
): { readonly among: string[] | null } | undefined {
  const path = "/operations";
  const members = object(value, path, errors, [], operationNames);
  if (members === undefined) return undefined;
  if (members.choose === undefined) return { among: null };
  const at = pointer(path, "choose");
  const choose = object(members.choose, at, errors, ["among"]);
  if (choose === undefined) return undefined;
  const among = readClockList(choose.among, pointer(at, "among"), errors, dial);
  return among === undefined ? undefined : { among };
}

function readGoal(value: unknown, errors: SceneError[], dial: Dial | undefined): Goal | undefined {
  const path = "/goal";
  const members = object(value, path, errors, [], goalNames);
  if (members === undefined) return undefined;
  const given = goalNames.filter((name) => Object.hasOwn(members, name));
  if (given.length !== 1) {
    errors.push({ path, message: `one goal, of ${goalNames.join(", ")}` });
    return undefined;
  }
  if (given[0] === "which") {
    const at = pointer(path, "which");
    const which = object(members.which, at, errors, ["time"]);
    if (which === undefined) return undefined;
    const time = readHourTime(which.time, pointer(at, "time"), errors);
    return time === undefined ? undefined : { asks: "which", time };
  }
  const at = pointer(path, "read");
  const read = object(members.read, at, errors, ["clock"]);
  if (read === undefined) return undefined;
  const id = readId(read.clock, pointer(at, "clock"), errors);
  if (id === undefined || dial === undefined) return undefined;
  const clock = clockOf(dial, id);
  const time = clock === undefined ? null : shown(clock);
  if (time === null || !onTheHalf(time)) {
    errors.push({
      path: pointer(at, "clock"),
      message: "a clock of the dial that shows a time on the hour or at half past",
    });
    return undefined;
  }
  return { asks: "read", clock: id };
}

/**
 * A scene read by the kind's schema, and refused where the schema cannot say it: what the dial
 * refuses, as kinds/cycle/dial.ts lists it; a choice among a clock the dial lacks; and a goal that
 * reads a clock the dial lacks, one with a "?" or with its hands swapped, or one whose minutes are
 * neither 00 nor 30. The goal which without the choice is refused as the schema refuses it.
 */
export function readScene(input: unknown): Read<Scene> {
  const errors: SceneError[] = [];
  const root = object(input, "", errors, ["dial"], ["operations", "goal"]);
  if (root === undefined) return { ok: false, errors };
  const dial = readDial(root.dial, errors);
  const operations =
    root.operations === undefined ? { among: null } : readOperations(root.operations, errors, dial);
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
  return { ok: true, scene: { dial, among: operations.among, goal } };
}
