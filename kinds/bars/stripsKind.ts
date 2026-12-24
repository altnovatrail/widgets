// The rules of bars in its mode of strips. A learner cuts a strip, cut: into the equal parts the
// scene names, one cut after another, or a piece of the scene's size at a time from the left, until
// what is left over is less than a piece; crosses out the next part of the last cut, take, or takes
// the last one crossed out back; writes a number in every unit at once, write, and lets it go by the
// same tap; and taps an option, choose. suppose tries a number of the unit or of the "?", as a
// fork's option plays it, no tap: the brace that does not fit is ringed, the next move takes the
// supposition away, and it meets no goal. A goal is read off the scene, whatever a move reaches: a
// state meets it where the option chosen is the answer, or, with none chosen, where the working the
// scene plays is done — the unit's own number written, every strip the learner cuts cut to its end
// with the parts taken that the scene tells.
import { isObject } from "../../cores/json.js";
import type { Ask, Json, Played, Read, SceneError } from "../../cores/kind.js";
import { type Amounts, amountsOf, type Pieces, piecesOf, type Supposed } from "./amounts.js";
import { maxStates } from "./scene.js";
import {
  askedAt,
  maxNumber,
  readStripsForm,
  type Strip,
  type StripsGoal,
  type StripsRead,
} from "./strips.js";

/**
 * A scene of strips as the kind reads it, with what its numbers come to, and the answer its goal
 * asks with the option whose ID is that answer; null each with no goal, and the option with none.
 */
export type StripsScene = StripsRead & {
  readonly amounts: Amounts;
  readonly answer: number | null;
  readonly answering: string | null;
};

/**
 * A member for what the scene plays: of each strip the learner cuts, how many pieces are cut off
 * it, or the parts taken at each cut made; the number written in the units, or null; the number
 * supposed, or null; the option chosen, or null.
 */
export type StripsState = {
  readonly cuts?: { readonly [strip: string]: number | readonly number[] };
  readonly written?: number | null;
  readonly supposed?: Supposed | null;
  readonly chosen?: string | null;
};

/**
 * Cuts of a strip; parts of its last cut taken, or, below 0, given back; a number written in every
 * unit, or, written already, let go; a number supposed; a tap on an option.
 */
export type StripsMove =
  | { readonly cut: { readonly bar: string; readonly count: number } }
  | { readonly take: { readonly bar: string; readonly count: number } }
  | { readonly write: number }
  | { readonly suppose: Supposed }
  | { readonly choose: string };

type Into = Extract<Strip, { readonly form: "into" }>;
type By = Extract<Strip, { readonly form: "by" }>;

const refuse = (reason: string): Played<StripsState> => ({ ok: false, reason });

const isCount = (value: unknown, least = 1): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= least && value <= maxNumber;

/** The strips whose state the learner's moves change: those cut or taken from. */
export const played = (scene: StripsScene): readonly (Into | By)[] =>
  scene.strips.flatMap((strip) =>
    strip.form !== "units" && (scene.cut || (scene.take && strip.form === "into")) ? [strip] : [],
  );

/** The pieces a strip cut by a size comes to. */
export const piecesIn = (scene: StripsScene, strip: By): Pieces =>
  piecesOf(scene.amounts.whole.get(strip.id) as number, strip.size);

/** Whether the parts taken at each cut made are ones the moves reach. */
const isTaken = (strip: Into, value: unknown): value is readonly number[] =>
  Array.isArray(value) &&
  value.length <= strip.cuts.length &&
  value.every((taken: unknown, k) => {
    const parts = strip.cuts[k]?.parts ?? 0;
    const last = k === value.length - 1;
    return (
      typeof taken === "number" &&
      Number.isInteger(taken) &&
      taken >= (last ? 0 : 1) &&
      taken <= (last ? parts : parts - 1)
    );
  });

const cutsIn = (state: unknown, id: string): unknown =>
  isObject(state) && isObject(state.cuts) ? state.cuts[id] : undefined;

/**
 * The parts taken at each cut made of a whole: the state's where the learner plays it, none made at
 * the start but where the scene plays no cut; or else every cut the scene tells.
 */
export function takenOf(scene: StripsScene, state: StripsState, strip: Into): readonly number[] {
  if (!scene.take) return strip.cuts.map((cut) => cut.taken);
  const value = cutsIn(state, strip.id);
  if (isTaken(strip, value) && (scene.cut || value.length === 1)) return value;
  return scene.cut ? [] : [0];
}

/** How many full pieces are cut off a strip cut by a size: every one where the learner cuts none. */
export function cutOff(scene: StripsScene, state: StripsState, strip: By): number {
  const { full } = piecesIn(scene, strip);
  if (!scene.cut) return full;
  const value = cutsIn(state, strip.id);
  return isCount(value) && value <= full ? value : 0;
}

/** The number a state holds written in the units; one the scene does not lay counts as none. */
export function writtenOf(scene: StripsScene, state: StripsState): number | null {
  const value: unknown = isObject(state) ? state.written : undefined;
  return typeof value === "number" && scene.numbers?.includes(value) === true ? value : null;
}

/** The option a state holds chosen; one the scene does not lay counts as none. */
export function pickedOf(scene: StripsScene, state: StripsState): string | null {
  const value: unknown = isObject(state) ? state.chosen : undefined;
  return typeof value === "string" && scene.options?.some((option) => option.id === value) === true
    ? value
    : null;
}

/** Whether a scene has a unit whose number no one tells, which alone may be written or supposed. */
const openUnit = (scene: StripsScene): boolean =>
  scene.amounts.unit !== null && scene.unit === null;

/** A number supposed as the scene lets it, or why not. */
function supposition(scene: StripsScene, value: unknown): Supposed | string {
  if (!isObject(value) || Object.keys(value).length !== 1) return "not-a-move";
  if (isCount(value.unit)) return openUnit(scene) ? { unit: value.unit } : "not-in-scene";
  if (isCount(value.asked)) return askedAt(scene) === -1 ? "not-in-scene" : { asked: value.asked };
  return "not-a-move";
}

/** The number a state holds supposed; beside a number written or an option chosen, none. */
export function supposedIn(scene: StripsScene, state: StripsState): Supposed | null {
  if (!scene.suppose || writtenOf(scene, state) !== null || pickedOf(scene, state) !== null) {
    return null;
  }
  const value = supposition(scene, isObject(state) ? state.supposed : undefined);
  return typeof value === "string" ? null : value;
}

interface Position {
  readonly cuts: ReadonlyMap<string, number | readonly number[]>;
  readonly written: number | null;
  readonly chosen: string | null;
}

const positionOf = (scene: StripsScene, state: StripsState): Position => ({
  cuts: new Map(
    played(scene).map((strip) => [
      strip.id,
      strip.form === "into" ? takenOf(scene, state, strip) : cutOff(scene, state, strip),
    ]),
  ),
  written: writtenOf(scene, state),
  chosen: pickedOf(scene, state),
});

/** A state of the scene: a member for what it plays, so that one position is one JSON. */
const stateOf = (
  scene: StripsScene,
  { cuts, written, chosen }: Position,
  supposed: Supposed | null = null,
): StripsState => ({
  ...(cuts.size === 0 ? {} : { cuts: Object.fromEntries(cuts) }),
  ...(scene.numbers === null ? {} : { written }),
  ...(scene.suppose ? { supposed } : {}),
  ...(scene.options === null ? {} : { chosen }),
});

type Done = { readonly ok: true; readonly cuts: number | readonly number[] } | string;

/** Cuts of a whole, each once a part of the one before is taken and one of them left. */
function cutInto(strip: Into, taken: readonly number[], count: number): Done {
  if (taken.length === strip.cuts.length) return "all-cut";
  const last = taken.at(-1);
  if (last === 0) return "take-first";
  if (last !== undefined && last === strip.cuts[taken.length - 1]?.parts) return "none-left";
  if (count > 1) return "too-many";
  return { ok: true, cuts: [...taken, 0] };
}

function cutBy({ full, rest }: Pieces, made: number, count: number): Done {
  if (made + count <= full) return { ok: true, cuts: made + count };
  if (made < full) return "too-many";
  return rest > 0 ? "short" : "empty";
}

/** The parts of the last cut crossed out, or given back below 0. */
function takeFrom(strip: Into, taken: readonly number[], count: number): Done {
  const last = taken.at(-1);
  if (last === undefined) return "not-cut";
  const next = last + count;
  if (next < 0) return "none-taken";
  if (next > (strip.cuts[taken.length - 1]?.parts ?? 0)) return "none-left";
  return { ok: true, cuts: [...taken.slice(0, -1), next] };
}

/** A move of cut or of take on a strip, by its ID and a count. */
function onStrip(
  scene: StripsScene,
  position: Position,
  value: unknown,
  op: "cut" | "take",
): Played<StripsState> {
  if (!scene[op]) return refuse("op-not-in-scene");
  if (!isObject(value) || Object.keys(value).length !== 2) return refuse("not-a-move");
  const { bar, count } = value;
  const counts = op === "cut" ? isCount(count) : count !== 0 && isCount(count, -maxNumber);
  if (typeof bar !== "string" || !counts) return refuse("not-a-move");
  const strip = played(scene).find((one) => one.id === bar);
  if (strip === undefined || (op === "take" && strip.form === "by")) return refuse("not-in-scene");
  const at = position.cuts.get(bar);
  const done =
    strip.form === "by"
      ? cutBy(piecesIn(scene, strip), at as number, count as number)
      : (op === "cut" ? cutInto : takeFrom)(strip, at as readonly number[], count as number);
  if (typeof done === "string") return refuse(done);
  const cuts = new Map(position.cuts).set(bar, done.cuts);
  return { ok: true, state: stateOf(scene, { ...position, cuts }) };
}

/** Plays a move on a scene of strips; a number supposed is let go by every other move. */
export function playStrips(
  scene: StripsScene,
  state: StripsState,
  move: StripsMove,
): Played<StripsState> {
  const m: unknown = move;
  if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
  const position = positionOf(scene, state);
  if (Object.hasOwn(m, "cut")) return onStrip(scene, position, m.cut, "cut");
  if (Object.hasOwn(m, "take")) return onStrip(scene, position, m.take, "take");
  if (Object.hasOwn(m, "write")) {
    const n = m.write;
    if (scene.numbers === null) return refuse("op-not-in-scene");
    if (!isCount(n)) return refuse("not-a-move");
    if (!scene.numbers.includes(n)) return refuse("no-number");
    const written = position.written === n ? null : n;
    return { ok: true, state: stateOf(scene, { ...position, written }) };
  }
  if (Object.hasOwn(m, "suppose")) {
    if (!scene.suppose) return refuse("op-not-in-scene");
    const supposed = supposition(scene, m.suppose);
    if (typeof supposed === "string") return refuse(supposed);
    // The supposition is the whole of what a fork's option says: no other number stands by it.
    return {
      ok: true,
      state: stateOf(scene, { ...position, written: null, chosen: null }, supposed),
    };
  }
  if (Object.hasOwn(m, "choose")) {
    const id = m.choose;
    if (scene.options === null) return refuse("op-not-in-scene");
    if (typeof id !== "string") return refuse("not-a-move");
    if (!scene.options.some((option) => option.id === id)) return refuse("no-option");
    const chosen = position.chosen === id ? null : id;
    return { ok: true, state: stateOf(scene, { ...position, chosen }) };
  }
  return refuse("not-a-move");
}

/** One cut of each strip, a part of it taken and given back, each number and each option. */
export const stripsMoves = (scene: StripsScene): readonly StripsMove[] => [
  ...played(scene).flatMap((strip): StripsMove[] => [
    ...(scene.cut ? [{ cut: { bar: strip.id, count: 1 } }] : []),
    ...(strip.form === "into"
      ? [{ take: { bar: strip.id, count: 1 } }, { take: { bar: strip.id, count: -1 } }]
      : []),
  ]),
  ...(scene.numbers ?? []).map((n): StripsMove => ({ write: n })),
  ...(scene.options ?? []).map((option): StripsMove => ({ choose: option.id })),
];

export const stripsStart = (scene: StripsScene): StripsState =>
  stateOf(scene, positionOf(scene, {}));

/** The state the scene's graph holds in place of one with a supposition: the same with none. */
export const stripsGraphState = (scene: StripsScene, state: StripsState): StripsState =>
  supposedIn(scene, state) === null ? state : stateOf(scene, positionOf(scene, state));

/** Whether a strip the learner cuts stands cut to its end, the parts taken those the scene tells. */
const isDone = (scene: StripsScene, state: StripsState, strip: Into | By): boolean => {
  if (strip.form === "by") return cutOff(scene, state, strip) === piecesIn(scene, strip).full;
  const taken = takenOf(scene, state, strip);
  return strip.cuts.every((cut, k) => taken[k] === cut.taken);
};

export function stripsMeet(scene: StripsScene, state: StripsState): boolean {
  if (scene.goal === null || supposedIn(scene, state) !== null) return false;
  const chosen = pickedOf(scene, state);
  if (chosen !== null) return chosen === scene.answering;
  const cut = played(scene);
  if (cut.length === 0 && scene.numbers === null) return false;
  const written = scene.numbers === null || writtenOf(scene, state) === scene.amounts.unit;
  return written && cut.every((strip) => isDone(scene, state, strip));
}

/** The goal's key, a number, with the unit's number and each strip's amount that show it. */
export function stripsAsk(scene: StripsScene): Ask<StripsState> {
  const { answer, amounts } = scene;
  if (answer === null) return { key: "fewest" };
  const witness: { readonly [member: string]: Json } = {
    ...(amounts.unit === null ? {} : { unit: amounts.unit }),
    bars: Object.fromEntries(amounts.whole),
  };
  return { key: "value", value: answer, witness };
}

/** How many states a strip the learner cuts has, whatever parts are taken at each cut. */
export function statesOf(scene: StripsScene, strip: Into | By): number {
  if (strip.form === "by") return piecesIn(scene, strip).full + 1;
  if (!scene.cut) return (strip.cuts[0]?.parts ?? 0) + 1;
  let [states, ways] = [1, 1];
  for (const { parts } of strip.cuts) {
    states += ways * (parts + 1);
    ways *= parts - 1;
  }
  return states;
}

function answerOf(read: StripsRead, goal: StripsGoal, amounts: Amounts): number {
  if (goal.asks === "value") return amounts.braces[askedAt(read)] as number;
  const strip = read.strips.find((one) => one.id === goal.strip) as By;
  const { full, rest } = piecesOf(amounts.whole.get(strip.id) as number, strip.size);
  return full + Number(goal.rest && rest > 0);
}

/**
 * A scene of strips read, or every error it names: of its form, or of its numbers — among them a
 * unit's number no number laid to write is, options none of which is the answer, and more states
 * than the kind proves.
 */
export function readStrips(input: unknown): Read<StripsScene> {
  const errors: SceneError[] = [];
  const read = readStripsForm(input, errors);
  const amounts = read === undefined ? undefined : amountsOf(read, errors);
  if (read === undefined || amounts === undefined) return { ok: false, errors };
  const { goal, options, numbers } = read;
  const answer = goal === null ? null : answerOf(read, goal, amounts);
  const answering =
    answer === null ? null : (options?.find((o) => o.id === String(answer))?.id ?? null);
  if (answer !== null && options !== null && answering === null) {
    const message = "an option whose ID is the answer in figures";
    errors.push({ path: "/strips/options", message });
  }
  if (numbers !== null && !numbers.includes(amounts.unit as number)) {
    errors.push({ path: "/operations/write/numbers", message: "the unit's number among them" });
  }
  const scene: StripsScene = { ...read, amounts, answer, answering };
  const states =
    played(scene).reduce((n, strip) => n * statesOf(scene, strip), 1) *
    ((numbers?.length ?? 0) + 1) *
    ((options?.length ?? 0) + 1);
  if (states > maxStates) {
    errors.push({ path: "/operations", message: `at most ${maxStates} states of the scene` });
  }
  return errors.length > 0 ? { ok: false, errors } : { ok: true, scene };
}
