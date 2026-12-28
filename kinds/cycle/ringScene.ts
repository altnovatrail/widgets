// A scene of the kind cycle in its mode of a ring of places: the ring; the operations it plays —
// jump, on by a number left over or by whole rounds, times, the next last digit written, and
// suppose, a place claimed for the answer, a fork's option —; and the goal — rest, what a sum, so
// many alike or a chain of both leaves over; last-digit, the digit after so many times taken; or
// length, how many places the ring of digits comes to. The reading refuses what no jump offered
// reaches.
import { array, integer, object, pointer } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import { type Digits, maxCounted, type Rests, readRing } from "./ring.js";

/** The operations a ring may play, and the goals it may ask, one at most. */
export const ringOperationNames = ["jump", "times", "suppose"] as const;
export const ringGoalNames = ["rest", "last-digit", "length"] as const;

/** The most sizes of a jump a ring of rests offers, each a button. */
export const maxSizes = 3;

/**
 * The most jumps a ring of rests takes, by how many sizes it offers: every order of them is a
 * state, so more sizes go fewer jumps.
 */
export const maxJumps = [12, 8, 6] as const;

/** The most a supposition claims, its whole number written on a tag beside the ring. */
export const maxClaim = 999;

/** So many jumps alike that a goal lays. */
export interface Term {
  readonly by: number;
  readonly times: number;
}

export interface RestsScene {
  readonly mode: "rests";
  readonly ring: Rests;
  /** The sizes of the jumps offered, in the scene's order, and the most jumps; null with none. */
  readonly jump: { readonly by: readonly number[]; readonly within: number } | null;
  readonly supposes: boolean;
  readonly goal: { readonly asks: "rest"; readonly terms: readonly Term[] } | null;
}

export interface DigitsScene {
  readonly mode: "digits";
  readonly ring: Digits;
  /** Whether the learner writes the digits; without it the ring is given whole. */
  readonly writes: boolean;
  /** Whether a token counts the times taken, by whole rounds and by places. */
  readonly counts: boolean;
  readonly supposes: boolean;
  readonly goal: { readonly asks: "last-digit" | "length" } | null;
}

export type RingScene = RestsScene | DigitsScene;

type Members = { readonly [name: string]: unknown };

/** The jumps a goal of rests lays, one by one in its order. */
export const jumpsOf = (terms: readonly Term[]): number[] =>
  terms.flatMap(({ by, times }) => Array.from({ length: times }, () => by));

const empty = (value: unknown, path: string, errors: SceneError[]): boolean =>
  value === undefined || object(value, path, errors, []) !== undefined;

/** The jumps a ring of rests offers: 1 to 3 sizes, each once and less than a whole round. */
function readJump(
  value: unknown,
  ring: Rests,
  errors: SceneError[],
): RestsScene["jump"] | undefined {
  if (value === undefined) return null;
  const path = "/operations/jump";
  const members = object(value, path, errors, ["by"], ["within"]);
  if (members === undefined) return undefined;
  const at = pointer(path, "by");
  const items = array(members.by, at, errors, 1, maxSizes);
  if (items === undefined) return undefined;
  const by: number[] = [];
  for (const [i, item] of items.entries()) {
    const size = integer(item, pointer(at, i), errors, 1, ring.places - 1);
    if (size === undefined) return undefined;
    if (by.includes(size)) {
      errors.push({ path: pointer(at, i), message: "a size of jump named once" });
      return undefined;
    }
    by.push(size);
  }
  const most = maxJumps[by.length - 1] ?? maxJumps[2];
  const within =
    members.within === undefined
      ? most
      : integer(members.within, pointer(path, "within"), errors, 1, most);
  return within === undefined ? undefined : { by, within };
}

/** The terms of the goal rest, each a size less than a whole round, taken once or more. */
function readTerms(value: unknown, ring: Rests, errors: SceneError[]): Term[] | undefined {
  const path = "/goal/rest";
  const members = object(value, path, errors, ["jumps"]);
  if (members === undefined) return undefined;
  const at = pointer(path, "jumps");
  const items = array(members.jumps, at, errors, 1, maxJumps[0]);
  if (items === undefined) return undefined;
  const terms: Term[] = [];
  for (const [i, item] of items.entries()) {
    const here = pointer(at, i);
    const term = object(item, here, errors, ["by"], ["times"]);
    if (term === undefined) return undefined;
    const by = integer(term.by, pointer(here, "by"), errors, 1, ring.places - 1);
    const times =
      term.times === undefined
        ? 1
        : integer(term.times, pointer(here, "times"), errors, 1, maxJumps[0]);
    if (by === undefined || times === undefined) return undefined;
    terms.push({ by, times });
  }
  return terms;
}

/** What the jumps of a goal come to that the jumps offered cannot lay; nothing where they can. */
function refuseTerms(terms: readonly Term[], jump: RestsScene["jump"], errors: SceneError[]): void {
  const path = "/goal/rest/jumps";
  const most = jump?.within ?? maxJumps[0];
  if (jumpsOf(terms).length > most) {
    errors.push({ path, message: `${most} jumps together at most` });
  }
  for (const [i, { by }] of terms.entries()) {
    if (jump !== null && !jump.by.includes(by)) {
      errors.push({ path: `${path}/${i}/by`, message: "a jump the scene offers" });
    }
  }
}

function readRests(
  ring: Rests,
  operations: Members,
  goal: Members | null,
  errors: SceneError[],
): RestsScene | undefined {
  if (operations.times !== undefined) {
    errors.push({ path: "/operations/times", message: "a ring of last digits" });
    return undefined;
  }
  const jump = readJump(operations.jump, ring, errors);
  let terms: Term[] | undefined | null = null;
  if (goal !== null) {
    if (goal.rest === undefined) {
      errors.push({ path: "/goal", message: "the goal rest on a ring of rests" });
      return undefined;
    }
    terms = readTerms(goal.rest, ring, errors);
  }
  if (jump === undefined || terms === undefined) return undefined;
  if (terms !== null) refuseTerms(terms, jump, errors);
  return {
    mode: "rests",
    ring,
    jump,
    supposes: operations.suppose !== undefined,
    goal: terms === null ? null : { asks: "rest", terms },
  };
}

function readDigits(
  ring: Digits,
  operations: Members,
  goal: Members | null,
  errors: SceneError[],
): DigitsScene | undefined {
  const counts = operations.jump !== undefined;
  if (!empty(operations.jump, "/operations/jump", errors)) return undefined;
  if (!empty(operations.times, "/operations/times", errors)) return undefined;
  const asks = goal === null ? null : goal.length === undefined ? "last-digit" : "length";
  if (goal !== null && asks !== null) {
    if (goal.rest !== undefined) {
      errors.push({ path: "/goal/rest", message: "a ring of rests" });
      return undefined;
    }
    if (!empty(goal[asks], pointer("/goal", asks), errors)) return undefined;
  }
  if (ring.taken === null && (counts || asks === "last-digit")) {
    errors.push({ path: "/ring", message: "the times taken, which the jumps or the goal count" });
  }
  if (counts && (ring.taken ?? 0) > maxCounted) {
    errors.push({ path: "/ring/taken", message: `${maxCounted} at most where a token counts it` });
  }
  return {
    mode: "digits",
    ring,
    writes: operations.times !== undefined,
    counts,
    supposes: operations.suppose !== undefined,
    goal: asks === null ? null : { asks },
  };
}

/** The goal's member, one of the three; null with no goal. */
function readGoal(value: unknown, errors: SceneError[]): Members | null | undefined {
  if (value === undefined) return null;
  const members = object(value, "/goal", errors, [], ringGoalNames);
  if (members === undefined) return undefined;
  if (ringGoalNames.filter((name) => members[name] !== undefined).length !== 1) {
    errors.push({ path: "/goal", message: `one goal, of ${ringGoalNames.join(", ")}` });
    return undefined;
  }
  return members;
}

/**
 * A scene of a ring, read by the kind's schema, and refused where the schema cannot say it: a jump
 * of a whole round or more; a size offered twice; more jumps than the sizes offered go; a goal
 * whose jumps the scene does not offer, or that lays more than its jumps go; a member of the other
 * form of the ring; a count with no times taken, or past what a token counts; and a supposition
 * with no jump beside it or no answer to claim.
 */
export function readRingScene(input: unknown): Read<RingScene> {
  const errors: SceneError[] = [];
  const root = object(input, "", errors, ["ring"], ["operations", "goal"]);
  if (root === undefined) return { ok: false, errors };
  const ring = readRing(root.ring, errors);
  const operations =
    root.operations === undefined
      ? {}
      : object(root.operations, "/operations", errors, [], ringOperationNames);
  const goal = readGoal(root.goal, errors);
  if (ring === undefined || operations === undefined || goal === undefined) {
    return { ok: false, errors };
  }
  empty(operations.suppose, "/operations/suppose", errors);
  const scene =
    "places" in ring
      ? readRests(ring, operations, goal, errors)
      : readDigits(ring, operations, goal, errors);
  if (scene?.supposes === true) {
    const claims = scene.goal !== null && scene.goal.asks !== "length";
    if (operations.jump === undefined || !claims) {
      errors.push({
        path: "/operations/suppose",
        message: "the operation jump beside it, and a goal whose answer is a place",
      });
    }
  }
  return scene === undefined || errors.length > 0 ? { ok: false, errors } : { ok: true, scene };
}
