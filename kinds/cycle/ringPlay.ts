// The moves of the kind cycle on a ring of places, and what its goals ask. On a ring of rests a
// learner jumps the token on by one of the sizes offered; the order of the jumps changes the places
// it lands on and not the place it stops at, so any order of the goal's jumps meets it. On a ring
// of last digits the learner writes the digits one after another until the first comes again, which
// closes the ring, and then counts the times taken, by whole rounds at once and by single places. A
// fork's option may suppose the answer, suppose: the count is laid whole and the number claimed
// beside it, which meets no goal; the next move takes both away and counts anew. The goal's answer
// is read off the scene, whatever a move reaches.
import { divideWithRemainder } from "../../cores/arith.js";
import { isObject } from "../../cores/json.js";
import type { Ask, Json, Played } from "../../cores/kind.js";
import { digitPlace, landsOn, maxCounted, maxDigits } from "./ring.js";
import {
  type DigitsScene,
  jumpsOf,
  maxClaim,
  type RestsScene,
  type RingScene,
} from "./ringScene.js";

/**
 * A member for each operation the scene plays: on a ring of rests the jumps made, in their order;
 * on a ring of last digits the digits written, one more once the first came again, and the times
 * taken counted; and the answer a fork's option supposes, or null.
 */
export type RingState = {
  readonly jumps?: readonly number[];
  readonly times?: number;
  readonly count?: number;
  readonly supposed?: number | null;
};

/**
 * A jump on by so many places, or by so many whole rounds; so many of the next last digits written;
 * or an answer supposed.
 */
export type RingMove =
  | { readonly jump: { readonly by: number } | { readonly rounds: number } }
  | { readonly times: number }
  | { readonly suppose: { readonly answer: number } };

const refuse = (reason: string): Played<RingState> => ({ ok: false, reason });

const isCount = (value: unknown, least: number, most: number): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= least && value <= most;

const member = (state: unknown, name: string): unknown =>
  isObject(state) ? state[name] : undefined;

/** The jumps a state of a ring of rests holds; what is no list of the sizes offered counts as none. */
export function jumpsMade(scene: RestsScene, state: unknown): readonly number[] {
  const value = member(state, "jumps");
  const { jump } = scene;
  if (jump === null || !Array.isArray(value) || value.length > jump.within) return [];
  return value.every((by) => jump.by.includes(by)) ? value : [];
}

/** The digits a ring of last digits has written, one more where it is closed: all where it is given. */
export function digitsWritten(scene: DigitsScene, state: unknown): number {
  const whole = scene.ring.digits.length + 1;
  if (!scene.writes) return whole;
  const value = member(state, "times");
  return isCount(value, 0, whole) ? value : 0;
}

/** Whether the first digit has come again, or the ring was given whole. */
export const isClosed = (scene: DigitsScene, state: unknown): boolean =>
  digitsWritten(scene, state) > scene.ring.digits.length;

/** The times taken a state counts, none on a ring not closed. */
export function timesCounted(scene: DigitsScene, state: unknown): number {
  const value = member(state, "count");
  if (!scene.counts || !isClosed(scene, state)) return 0;
  return isCount(value, 0, scene.ring.taken ?? 0) ? value : 0;
}

/** The answer a state supposes; what claims none counts as none. */
export function claimed(scene: RingScene, state: unknown): number | null {
  const value = member(state, "supposed");
  return scene.supposes && isCount(value, 0, maxClaim) ? value : null;
}

const restsState = (
  scene: RestsScene,
  jumps: readonly number[],
  supposed: number | null = null,
): RingState => ({
  ...(scene.jump === null ? {} : { jumps }),
  ...(scene.supposes ? { supposed } : {}),
});

const digitsState = (
  scene: DigitsScene,
  times: number,
  count: number,
  supposed: number | null = null,
): RingState => ({
  ...(scene.writes ? { times } : {}),
  ...(scene.counts ? { count } : {}),
  ...(scene.supposes ? { supposed } : {}),
});

export const ringStart = (scene: RingScene): RingState =>
  scene.mode === "rests" ? restsState(scene, []) : digitsState(scene, 0, 0);

/**
 * The state a move goes on from, which the scene's graph holds in place of a supposition: all that
 * was laid for the supposition is let go with it, or no jump could follow the whole count, and the
 * digits a learner is to write would stand written.
 */
export function ringGraphState(scene: RingScene, state: unknown): RingState {
  if (claimed(scene, state) !== null) return ringStart(scene);
  return scene.mode === "rests"
    ? restsState(scene, jumpsMade(scene, state))
    : digitsState(scene, digitsWritten(scene, state), timesCounted(scene, state));
}

/** The one member of an object that has no other. */
function only(value: unknown): readonly [name: string, value: unknown] | undefined {
  const members = isObject(value) ? Object.entries(value) : [];
  return members.length === 1 ? members[0] : undefined;
}

function jumpRests(scene: RestsScene, state: unknown, name: string, value: unknown) {
  if (scene.jump === null) return refuse("op-not-in-scene");
  if (name !== "by" || !isCount(value, 1, scene.ring.places)) return refuse("not-a-move");
  if (!scene.jump.by.includes(value)) return refuse("no-jump");
  const jumps = [...jumpsMade(scene, state), value];
  if (jumps.length > scene.jump.within) return refuse("too-far");
  return { ok: true, state: restsState(scene, jumps) } as const;
}

function jumpDigits(scene: DigitsScene, state: unknown, name: string, value: unknown) {
  const { taken, digits } = scene.ring;
  if (!scene.counts || taken === null) return refuse("op-not-in-scene");
  if ((name !== "by" && name !== "rounds") || !isCount(value, 1, maxCounted)) {
    return refuse("not-a-move");
  }
  if (!isClosed(scene, state)) return refuse("not-closed");
  const count = timesCounted(scene, state) + value * (name === "rounds" ? digits.length : 1);
  if (count > taken) return refuse("too-far");
  return { ok: true, state: digitsState(scene, digitsWritten(scene, state), count) } as const;
}

function write(scene: RingScene, state: unknown, value: unknown): Played<RingState> {
  if (scene.mode !== "digits" || !scene.writes) return refuse("op-not-in-scene");
  const whole = scene.ring.digits.length + 1;
  if (!isCount(value, 1, maxDigits + 1)) return refuse("not-a-move");
  const times = digitsWritten(scene, state) + value;
  if (times > whole) return refuse("closed");
  return { ok: true, state: digitsState(scene, times, 0) };
}

/** The answer supposed over the goal's whole count, wherever the token stood. */
function suppose(scene: RingScene, value: unknown): Played<RingState> {
  if (!scene.supposes) return refuse("op-not-in-scene");
  const answer = only(value);
  if (answer?.[0] !== "answer" || !isCount(answer[1], 0, maxClaim)) return refuse("not-a-move");
  if (scene.mode === "digits") {
    const { digits, taken } = scene.ring;
    return { ok: true, state: digitsState(scene, digits.length + 1, taken ?? 0, answer[1]) };
  }
  return { ok: true, state: restsState(scene, jumpsOf(scene.goal?.terms ?? []), answer[1]) };
}

/**
 * A move on a ring. It refuses what is no move, not-a-move; a move of an operation the scene does
 * not play, op-not-in-scene; a jump of a size not offered, no-jump; one past the most jumps or the
 * times taken, too-far; one round a ring of digits before its first came again, not-closed; and a
 * digit written once it did, closed.
 */
export function ringPlay(scene: RingScene, state: unknown, move: unknown): Played<RingState> {
  const [name, value] = only(move) ?? [];
  const from = ringGraphState(scene, state);
  if (name === "times") return write(scene, from, value);
  if (name === "suppose") return suppose(scene, value);
  if (name === "hop" || name === "choose" || name === "begin") return refuse("op-not-in-scene");
  const jump = name === "jump" ? only(value) : undefined;
  if (jump === undefined) return refuse("not-a-move");
  return scene.mode === "rests"
    ? jumpRests(scene, from, ...jump)
    : jumpDigits(scene, from, ...jump);
}

/** The whole rounds a button jumps at once: one, ten and a hundred. */
export const roundSteps = [1, 10, 100] as const;

/**
 * The rounds the buttons of a scene jump: always one, and ten or a hundred where the times taken
 * hold at least two such jumps.
 */
export function roundsOffered(scene: DigitsScene): number[] {
  const { digits, taken } = scene.ring;
  if (!scene.counts || taken === null) return [];
  return roundSteps.filter((step) => step === 1 || 2 * step * digits.length <= taken);
}

/** The moves the solver tries, as the buttons play them, the most rounds first. */
export function ringMoves(scene: RingScene): readonly RingMove[] {
  if (scene.mode === "rests") return (scene.jump?.by ?? []).map((by) => ({ jump: { by } }));
  return [
    ...(scene.writes ? [{ times: 1 }] : []),
    ...roundsOffered(scene)
      .reverse()
      .map((rounds) => ({ jump: { rounds } })),
    ...(scene.counts ? [{ jump: { by: 1 } }] : []),
  ];
}

const inOrder = (jumps: readonly number[]): string => [...jumps].sort((a, b) => a - b).join();

/**
 * Whether a state meets the goal, with no answer supposed: the very jumps it lays, in any order;
 * the times taken counted whole; or the ring of digits closed.
 */
export function ringMeets(scene: RingScene, state: unknown): boolean {
  if (scene.goal === null || claimed(scene, state) !== null) return false;
  if (scene.mode === "rests") {
    return inOrder(jumpsMade(scene, state)) === inOrder(jumpsOf(scene.goal.terms));
  }
  if (scene.goal.asks === "length") return scene.writes && isClosed(scene, state);
  return scene.counts && timesCounted(scene, state) === scene.ring.taken;
}

/** The answer of a goal: the place left over, the last digit, or the places of the ring. */
export function ringAnswer(scene: RingScene): number | null {
  if (scene.goal === null) return null;
  if (scene.mode === "rests") {
    return landsOn(scene.ring.places, jumpsOf(scene.goal.terms)).at(-1) ?? 0;
  }
  const { digits, taken } = scene.ring;
  if (scene.goal.asks === "length") return digits.length;
  return digits[digitPlace(digits.length, taken ?? 1) - 1] ?? null;
}

/**
 * What a goal of a ring asks, a number, with the witness of the count: on a ring of rests the
 * jumps, where each lands, their sum and the whole rounds in it; on a ring of last digits the
 * digits and, where the times taken are given, the whole rounds in them and the places past those.
 */
export function ringAsks(scene: RingScene): Ask<RingState> {
  const value = ringAnswer(scene);
  if (value === null || scene.goal === null) return { key: "fewest" };
  const witness = (members: { readonly [member: string]: Json }): Ask<RingState> => ({
    key: "value",
    value,
    witness: members,
  });
  if (scene.mode === "rests") {
    const { places } = scene.ring;
    const jumps = jumpsOf(scene.goal.terms);
    const total = jumps.reduce((sum, by) => sum + by, 0);
    const { quotient: rounds } = divideWithRemainder(total, places);
    return witness({ places, jumps, lands: landsOn(places, jumps), total, rounds });
  }
  const { digits, taken } = scene.ring;
  if (taken === null) return witness({ digits });
  const { quotient: rounds, remainder: left } = divideWithRemainder(taken, digits.length);
  return witness({ digits, taken, rounds, left });
}
