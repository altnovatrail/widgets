// The mode of pieces that double of bars: a strip of pieces, each twice the one before, and a helper
// put in front of the first, picked among a few numbers, help. Two neighbours that are alike close
// into one, close: with a helper as large as the first piece they close one after another, and the
// whole strip is one piece, twice the last; the row is that piece less the helper. Under any other
// helper the first two never close, and the refusal says the two numbers. A learner taps an option
// too, choose; suppose tries a sum of the row at the "?", as a fork's option plays it, no tap: what
// the sum takes off the one piece is laid as the helper. The pieces may be parts of one whole, as
// 1/64, 1/32, … 1/2, and then every number of the scene counts the least of them. The goal, doubled,
// asks the helper, the one piece or the sum of the row, worked out from the scene, whatever a move
// reaches; the states that meet it are listed in the proof.
import { fraction, fractionText } from "../../cores/arith.js";
import { integer, type Members, object, pointer } from "../../cores/json.js";
import type { Ask, Played, Read, SceneError } from "../../cores/kind.js";
import {
  asideOf,
  askedIn,
  isWhole,
  readAs,
  readAsks,
  readPlays,
  readRising,
  rightStates,
  soleMove,
  supposing,
} from "./asking.js";
import { answeringOf, choosing, chosenIn } from "./choice.js";
import { type Option, readLabel, readOptions } from "./scene.js";
import { maxNumber } from "./strips.js";

/** How many pieces a strip has, and the largest the last may be: the one piece is twice it. */
export const minDoubles = 4;
export const maxDoubles = 10;
/** How many pieces a strip of parts of one whole has at most: a phone writes a fraction in each. */
export const maxParted = 8;
export const maxLast = maxNumber / 2;
/** How many helpers a scene offers. */
export const minHelpers = 2;
export const maxHelpers = 4;

/** What the goal asks: the helper that closes the row, the one piece, the sum of the row. */
export const doubledAsks = ["helper", "piece", "sum"] as const;
export type DoubledAsk = (typeof doubledAsks)[number];

/**
 * A scene of pieces that double as the kind reads it: `doubles` the pieces from the first, `all` the
 * one piece they and the right helper close into, `parts` whether a number counts parts of one whole,
 * of which `all` make it. `answer` is the number the goal asks, `answering` its option.
 */
export interface DoublingScene {
  readonly label: string | null;
  readonly doubles: readonly number[];
  readonly all: number;
  readonly parts: boolean;
  readonly helpers: readonly number[] | null;
  readonly closes: boolean;
  readonly suppose: boolean;
  readonly options: readonly Option[] | null;
  readonly goal: DoubledAsk | null;
  readonly answer: number | null;
  readonly answering: string | null;
}

/** The helper in front, or null; how many of the pieces are closed into it; one supposed; the option. */
export type DoublingState = {
  readonly helper?: number | null;
  readonly closed?: number;
  readonly supposed?: { readonly asked: number } | null;
  readonly chosen?: string | null;
};

/**
 * A helper put in front, or taken back by the same number; the two pieces that meet before the piece
 * of a place closed into one; a sum supposed; a tap on an option.
 */
export type DoublingMove =
  | { readonly help: number }
  | { readonly close: number }
  | { readonly suppose: { readonly asked: number } }
  | { readonly choose: string };

const refuse = (reason: string): Played<DoublingState> => ({ ok: false, reason });

/** The first piece, which the right helper is as large as. */
export const firstOf = ({ doubles }: Pick<DoublingScene, "doubles">): number =>
  doubles[0] as number;

/** The helper that stands in front, or null, as under a sum supposed, whose own helper is drawn. */
export function helperOf(scene: DoublingScene, state: unknown): number | null {
  if (askedIn(scene, state) !== null) return null;
  const value: unknown = (state as DoublingState | null)?.helper;
  return scene.helpers?.find((n) => n === value) ?? null;
}

/** How many of the pieces are closed into the helper; none under a helper that closes none. */
export function closedOf(scene: DoublingScene, state: unknown): number {
  const value: unknown = (state as DoublingState | null)?.closed;
  const reached = scene.closes && helperOf(scene, state) === firstOf(scene);
  return reached && isWhole(value) && value > 0 && value <= scene.doubles.length ? value : 0;
}

export const sumSupposed = (scene: DoublingScene, state: unknown): number | null =>
  askedIn(scene, state);

/** What a sum supposed lays: the helper it takes off the one piece, and what does not fit in it. */
export interface TriedSum {
  readonly helper: number | null;
  readonly closed: number;
  /** The helper left in the sum; a helper the first piece does not close with; a sum past the whole. */
  readonly broken: "left-in" | "apart" | "past" | null;
}

export function triedSum(scene: DoublingScene, asked: number): TriedSum {
  const [first, every] = [firstOf(scene), scene.doubles.length];
  const taken = scene.all - asked;
  if (taken < 0) return { helper: null, closed: 0, broken: "past" };
  if (taken === 0) return { helper: first, closed: every, broken: "left-in" };
  return taken === first
    ? { helper: first, closed: every, broken: null }
    : { helper: taken, closed: 0, broken: "apart" };
}

/** A state of the scene: a member for what it plays, so that one position is one JSON. */
const stateOf = (
  scene: DoublingScene,
  helper: number | null,
  closed: number,
  chosen: string | null,
  supposed: number | null = null,
): DoublingState => ({
  ...(scene.helpers === null ? {} : { helper }),
  ...(scene.closes ? { closed } : {}),
  ...asideOf(scene, chosen, supposed),
});

/** The state once the two that meet before a piece are closed, or why they are not. */
function closing(scene: DoublingScene, state: DoublingState, at: unknown): DoublingState | string {
  if (!scene.closes) return "op-not-in-scene";
  if (!isWhole(at) || at < 1 || at > scene.doubles.length) return "not-a-move";
  const [helper, closed] = [helperOf(scene, state), closedOf(scene, state)];
  if (at <= closed) return "closed-so";
  if (at === 1 && helper === null) return "no-helper";
  const right = scene.doubles[at - 1] as number;
  // Before the first stands the helper, and before the next the piece, whatever closed into it.
  const left = at === 1 ? (helper as number) : (scene.doubles[at - 2] as number);
  const grown = at === closed + 1 && closed > 0 ? right : left;
  return grown === right
    ? stateOf(scene, helper, at, chosenIn(scene, state))
    : `not-alike-${grown}-${right}`;
}

/** Plays a move on pieces that double; a sum supposed is let go by every other move. */
export function playDoubling(
  scene: DoublingScene,
  state: DoublingState,
  move: DoublingMove,
): Played<DoublingState> {
  const [name, value] = soleMove(move) ?? ["", null];
  const [helper, closed] = [helperOf(scene, state), closedOf(scene, state)];
  const chosen = chosenIn(scene, state);
  switch (name) {
    case "help":
      if (scene.helpers === null) return refuse("op-not-in-scene");
      if (!isWhole(value)) return refuse("not-a-move");
      if (!scene.helpers.includes(value)) return refuse("not-offered");
      // The pieces closed hold the helper that goes, so they stand anew.
      return { ok: true, state: stateOf(scene, helper === value ? null : value, 0, chosen) };
    case "close": {
      const next = closing(scene, state, value);
      return typeof next === "string" ? refuse(next) : { ok: true, state: next };
    }
    case "suppose": {
      const asked = supposing(scene, value);
      return typeof asked === "string"
        ? refuse(asked)
        : { ok: true, state: stateOf(scene, null, 0, null, asked) };
    }
    case "choose": {
      const done = choosing(scene, chosen, value);
      return typeof done === "string"
        ? refuse(done)
        : { ok: true, state: stateOf(scene, helper, closed, done.chosen) };
    }
    default:
      return refuse("not-a-move");
  }
}

/** Each helper, each two that meet, and each option. */
export const doublingMoves = (scene: DoublingScene): readonly DoublingMove[] => [
  ...(scene.helpers ?? []).map((n): DoublingMove => ({ help: n })),
  ...(scene.closes ? scene.doubles.map((_, i): DoublingMove => ({ close: i + 1 })) : []),
  ...(scene.options ?? []).map((option): DoublingMove => ({ choose: option.id })),
];

export const doublingStart = (scene: DoublingScene): DoublingState => stateOf(scene, null, 0, null);

/** The state the scene's graph holds in place of one with a supposition: the same with none. */
export const doublingGraphState = (scene: DoublingScene, state: DoublingState): DoublingState =>
  sumSupposed(scene, state) === null
    ? state
    : stateOf(scene, helperOf(scene, state), closedOf(scene, state), chosenIn(scene, state));

export function doublingMeets(scene: DoublingScene, state: DoublingState): boolean {
  if (scene.goal === null || sumSupposed(scene, state) !== null) return false;
  const chosen = chosenIn(scene, state);
  if (chosen !== null) return chosen === scene.answering;
  if (scene.goal === "helper") return helperOf(scene, state) === firstOf(scene);
  return closedOf(scene, state) === scene.doubles.length;
}

/** The states that meet the goal with no option chosen: the helper in front, closed as far as asked. */
function rightOf(scene: DoublingScene): DoublingState[] {
  const [first, every] = [firstOf(scene), scene.doubles.length];
  if (scene.helpers === null || (scene.goal !== "helper" && !scene.closes)) return [];
  const closed = scene.closes ? Array.from({ length: every + 1 }, (_, i) => i) : [0];
  return closed
    .filter((n) => scene.goal === "helper" || n === every)
    .map((n) => stateOf(scene, first, n, null));
}

/** The goal's key, a number, and what shows it: the helper, the one piece, the sum of the row. */
export function doublingAsk(scene: DoublingScene): Ask<DoublingState> {
  const { answer, all } = scene;
  if (answer === null) return { key: "fewest" };
  const helper = firstOf(scene);
  const witness = { helper, piece: all, sum: all - helper, ...rightStates(rightOf(scene)) };
  return { key: "value", value: answer, witness };
}

/** A number of the scene as it is written: as it is, or as a part of the whole in lowest terms. */
export const numberText = (
  { parts, all }: Pick<DoublingScene, "parts" | "all">,
  n: number,
): string => (parts ? fractionText(fraction(n, all)) : String(n));

const at = "/doubling";

/** The pieces a strip has, or undefined with why it has none. */
function readDoubles(members: Members, errors: SceneError[]): number[] | undefined {
  const first = integer(members.first, pointer(at, "first"), errors, 1, maxLast);
  const count = integer(members.count, pointer(at, "count"), errors, minDoubles, maxDoubles);
  if (first === undefined || count === undefined) return undefined;
  const doubles = [first];
  for (let i = 1; i < count; i++) doubles.push(2 * (doubles[i - 1] as number));
  if ((doubles.at(-1) as number) > maxLast) {
    errors.push({ path: pointer(at, "count"), message: `a last piece of ${maxLast} at most` });
    return undefined;
  }
  return doubles;
}

/** The helpers the operation help offers, the one that closes the row among them. */
function readHelpers(value: unknown, first: number, errors: SceneError[]): number[] | null {
  if (value === undefined) return null;
  const path = pointer("/operations", "help");
  const members = object(value, path, errors, ["numbers"]);
  if (members === undefined) return null;
  const own = pointer(path, "numbers");
  const before = errors.length;
  const numbers = readRising(members.numbers, own, errors, [minHelpers, maxHelpers]);
  if (errors.length === before && !numbers.includes(first)) {
    errors.push({ path: own, message: "one as large as the first piece" });
  }
  return numbers;
}

/**
 * A scene of pieces that double read, or every error it names: of its form, or of its numbers — a
 * last piece too large, helpers none of which closes the row, parts of a whole told by a first piece
 * that is not the least, options none of which is the answer.
 */
export function readDoubling(input: unknown): Read<DoublingScene> {
  const errors: SceneError[] = [];
  const root = object(input, "", errors, ["doubling"], ["operations", "goal"]);
  const may = ["label", "parts", "options"];
  const members = root && object(root.doubling, at, errors, ["first", "count"], may);
  if (root === undefined || members === undefined) return { ok: false, errors };
  const label =
    members.label === undefined
      ? null
      : (readLabel(members.label, pointer(at, "label"), errors) ?? null);
  const doubles = readDoubles(members, errors);
  const parts = members.parts === true;
  if (members.parts !== undefined && !parts) {
    errors.push({ path: pointer(at, "parts"), message: "true, or no such member" });
  }
  if (parts && doubles !== undefined) {
    if (doubles[0] !== 1) {
      errors.push({ path: pointer(at, "first"), message: "1, the least part, beside parts" });
    }
    if (doubles.length > maxParted) {
      errors.push({ path: pointer(at, "count"), message: `${maxParted} at most beside parts` });
    }
  }
  const options =
    members.options === undefined
      ? null
      : (readOptions(members.options, errors, pointer(at, "options")) ?? null);
  const goal = readAsks(root.goal, "doubled", doubledAsks, errors)?.of ?? null;
  const plays = readPlays(root.operations, ["close", "suppose"], errors, ["help"]);
  if (doubles === undefined) return { ok: false, errors };
  const first = doubles[0] as number;
  const helpers = readHelpers(plays.help, first, errors);
  const [closes, suppose] = [plays.close !== undefined, plays.suppose !== undefined];
  if (closes && plays.help === undefined) {
    errors.push({ path: "/operations/close", message: "help beside it" });
  }
  if (suppose && goal !== "sum") {
    errors.push({ path: "/operations/suppose", message: "a goal that asks the sum beside it" });
  }
  const all = 2 * (doubles.at(-1) as number);
  const answers = { helper: first, piece: all, sum: all - first };
  const answer = goal === null ? null : answers[goal];
  const answering = answeringOf(options, answer, pointer(at, "options"), errors);
  const scene = { label, doubles, all, parts, helpers, closes, suppose, options, goal };
  return readAs({ ...scene, answer, answering }, errors);
}
