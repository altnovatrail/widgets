// The kind boxes in its mode of sharing out: things alike, a hand of them or as many as the learner
// takes, and boxes with names or without. A tap on a button puts one thing into every box, round,
// or one more into the next box, put; the boxes stay as even as they can be, whichever tap came
// first, so a state is how many each box holds and how many of them hold one more. That is the
// unluckiest sharing: no other keeps the fullest box so low, so every goal is read off the numbers —
// fullest, what some box holds however the things lie; rounds, how often every box gets one;
// enough, the fewest things that make some box hold so many for sure. suppose plays a fork's
// option, the number the fullest box is said to hold: so many rounds where the things reach, or else
// all of them, with the things the number still lacks named by the state. Undo is the shell's.
import { array, integer, isObject, object, pointer } from "../../cores/json.js";
import type { Ask, Played, Read, SceneError } from "../../cores/kind.js";
import { type Option, readButton, readMoves, readOptions } from "./scene.js";

/** The fewest and the most things of a scene, and boxes. */
export const minThings = 2;
export const maxThings = 60;
export const minBoxes = 2;
export const maxBoxes = 12;

/** The longest name of a box, in characters: a word cut short, "Mon". */
export const maxName = 6;

/** What a tap may play on things shared out, and what a fork's option plays there. */
export const spreadMoves = ["round", "put", "suppose", "choose"] as const;
type SpreadMoveName = (typeof spreadMoves)[number];

/**
 * The goals: what the fullest box holds at least; the rounds the things make; the fewest things
 * that make some box hold so many.
 */
export type SpreadGoal =
  | { readonly asks: "fullest" }
  | { readonly asks: "rounds" }
  | { readonly asks: "enough"; readonly holds: number };

export interface SpreadScene {
  readonly mode: "spread";
  /** The things in the hand at the start; null where the learner takes as many as they like. */
  readonly things: number | null;
  readonly boxes: number;
  readonly names: readonly string[] | null;
  /** The words of each button, where the scene plays its move. */
  readonly round: { readonly label: string } | null;
  readonly put: { readonly label: string } | null;
  readonly suppose: boolean;
  readonly options: readonly Option[] | null;
  readonly choose: boolean;
  readonly goal: SpreadGoal | null;
}

/**
 * Where the scene lays things: how many rounds lie in the boxes, and how many boxes, the first
 * ones, hold one more; what a fork's option supposes the fullest box to hold, or null, where it
 * plays suppose; the option chosen, or null, where it plays choose.
 */
export type SpreadState = {
  readonly rounds?: number;
  readonly more?: number;
  readonly supposed?: number | null;
  readonly chosen?: string | null;
};

/** So many rounds; so many things more, one a box; a number supposed; a tap on an option. */
export type SpreadMove =
  | { readonly round: number }
  | { readonly put: number }
  | { readonly suppose: { readonly fullest: number } }
  | { readonly choose: string };

const countMessage = `a whole number of boxes from ${minBoxes} to ${maxBoxes}, or their names`;

/** The boxes: how many, or a name for each. */
function readBoxes(
  value: unknown,
  path: string,
  errors: SceneError[],
): { readonly boxes: number; readonly names: readonly string[] | null } | undefined {
  if (!Array.isArray(value)) {
    const whole = typeof value === "number" && Number.isInteger(value);
    if (whole && value >= minBoxes && value <= maxBoxes) return { boxes: value, names: null };
    errors.push({ path, message: countMessage });
    return undefined;
  }
  const before = errors.length;
  const names = (array(value, path, errors, minBoxes, maxBoxes) ?? []) as readonly unknown[];
  names.forEach((name, i) => {
    const length = typeof name === "string" ? [...name].length : 0;
    if (length < 1 || length > maxName) {
      errors.push({ path: pointer(path, i), message: `a name of 1 to ${maxName} characters` });
    }
  });
  if (errors.length > before) return undefined;
  return { boxes: names.length, names: names as readonly string[] };
}

type Laid = Pick<SpreadScene, "things" | "boxes" | "names">;

function readLaid(value: unknown, errors: SceneError[]): Laid | undefined {
  const path = "/spread";
  const before = errors.length;
  const members = object(value, path, errors, ["boxes"], ["things"]);
  if (members === undefined) return undefined;
  const things =
    members.things === undefined
      ? null
      : integer(members.things, pointer(path, "things"), errors, minThings, maxThings);
  const boxes = Object.hasOwn(members, "boxes")
    ? readBoxes(members.boxes, pointer(path, "boxes"), errors)
    : undefined;
  return errors.length > before || things === undefined || boxes === undefined
    ? undefined
    : { things, ...boxes };
}

const goalNames = ["fullest", "rounds", "enough"] as const;

function readGoal(
  value: unknown,
  errors: SceneError[],
  laid: Laid | undefined,
): SpreadGoal | undefined {
  const path = "/goal";
  const before = errors.length;
  const members = object(value, path, errors, [], [...goalNames]);
  if (members === undefined || errors.length > before) return undefined;
  const named = goalNames.filter((name) => Object.hasOwn(members, name));
  const [asks] = named;
  if (asks === undefined || named.length > 1) {
    errors.push({ path, message: `one goal, ${goalNames.join(" or ")}` });
    return undefined;
  }
  const at = pointer(path, asks);
  if (asks === "enough") {
    const holds = integer(members.enough, at, errors, 2, maxThings);
    if (holds === undefined) return undefined;
    const most = laid?.things ?? maxThings;
    if (laid !== undefined && fewestFor(laid.boxes, holds) > most) {
      errors.push({ path: at, message: `a number that ${most} things make sure` });
      return undefined;
    }
    return { asks, holds };
  }
  const only = asks === "fullest" ? "least" : true;
  if (members[asks] !== only) {
    errors.push({ path: at, message: `${JSON.stringify(only)} alone` });
    return undefined;
  }
  if (laid?.things === null) {
    errors.push({ path: at, message: `${asks} only where the scene gives its things` });
    return undefined;
  }
  if (asks === "rounds" && laid !== undefined && (laid.things ?? 0) < laid.boxes) {
    errors.push({ path: at, message: "rounds only where the things give every box one" });
    return undefined;
  }
  return { asks };
}

/** What the moves need beside them: a button's words, the things, the options. */
function needs(
  input: { readonly [member: string]: unknown },
  moves: ReadonlySet<SpreadMoveName>,
  laid: Laid | undefined,
  goal: SpreadGoal | null | undefined,
  errors: SceneError[],
): void {
  if (moves.has("choose") && input.options === undefined) {
    errors.push({ path: "/moves", message: "choose only where the scene lays options" });
  }
  for (const name of ["round", "put"] as const) {
    if (moves.has(name) && input[name] === undefined) {
      errors.push({ path: "/moves", message: `${name} only beside the button's words, ${name}` });
    }
    if (!moves.has(name) && input[name] !== undefined) {
      errors.push({
        path: pointer("", name),
        message: `the button's words only where the scene plays ${name}`,
      });
    }
  }
  if (moves.has("suppose") && laid?.things === null) {
    errors.push({ path: "/moves", message: "suppose only where the scene gives its things" });
  }
  // A number supposed is the fullest box's, and the answer of enough counts the things.
  if (moves.has("suppose") && goal?.asks === "enough") {
    errors.push({ path: "/moves", message: "suppose never beside a goal of enough" });
  }
}

/** A scene of things shared out as the schema has it, or every error it names. */
export function readSpread(input: { readonly [member: string]: unknown }): Read<SpreadScene> {
  const errors: SceneError[] = [];
  object(input, "", errors, ["spread"], ["round", "put", "options", "moves", "goal"]);
  const laid = readLaid(input.spread, errors);
  const round = input.round === undefined ? null : readButton(input.round, "/round", errors);
  const put = input.put === undefined ? null : readButton(input.put, "/put", errors);
  const options = input.options === undefined ? null : readOptions(input.options, errors);
  const moves = readMoves(input.moves, errors, spreadMoves);
  const goal = input.goal === undefined ? null : readGoal(input.goal, errors, laid);
  if (moves !== undefined) needs(input, moves, laid, goal, errors);
  if (
    laid === undefined ||
    round === undefined ||
    put === undefined ||
    options === undefined ||
    moves === undefined ||
    goal === undefined ||
    errors.length > 0
  ) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    scene: {
      mode: "spread",
      ...laid,
      round,
      put,
      suppose: moves.has("suppose"),
      options,
      choose: moves.has("choose"),
      goal,
    },
  };
}

/** The fewest things that make some box hold so many: one less in every box, and one more. */
const fewestFor = (boxes: number, holds: number): number => (holds - 1) * boxes + 1;

/**
 * The most things the learner lays: those of the hand; with none given, what puts the goal's
 * number into every box, or the most a scene has.
 */
export const mostLaid = ({ things, boxes, goal }: SpreadScene): number =>
  things ?? (goal?.asks === "enough" ? Math.min(maxThings, goal.holds * boxes) : maxThings);

/** The most things one box may hold as the learner lays them, the lacking ones of a fork apart. */
export const fullestLaid = (scene: SpreadScene): number => Math.ceil(mostLaid(scene) / scene.boxes);

/** How the things lie: the rounds, the boxes with one more, what is supposed and chosen. */
export interface Spread {
  readonly rounds: number;
  readonly more: number;
  readonly supposed: number | null;
  readonly chosen: string | null;
}

const lays = (scene: SpreadScene): boolean =>
  scene.round !== null || scene.put !== null || scene.suppose;

const isWhole = (value: unknown, least: number, most: number): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= least && value <= most;

/** The option a state holds chosen among those a scene lays; one it does not lay counts as none. */
export const pickedOf = (options: readonly Option[] | null, chosen: unknown): string | null =>
  typeof chosen === "string" && options?.some((option) => option.id === chosen) === true
    ? chosen
    : null;

/** A state of things shared out; from outside, one no moves reach counts as nothing laid. */
export function spreadOf(scene: SpreadScene, state: SpreadState): Spread {
  const given: { readonly [member: string]: unknown } = isObject(state) ? state : {};
  const { rounds, more } = given;
  const laid =
    lays(scene) &&
    isWhole(rounds, 0, maxThings) &&
    isWhole(more, 0, scene.boxes - 1) &&
    rounds * scene.boxes + more <= mostLaid(scene);
  return {
    rounds: laid ? rounds : 0,
    more: laid ? more : 0,
    supposed:
      scene.suppose && laid && isWhole(given.supposed, 1, fullestLaid(scene) + 1)
        ? given.supposed
        : null,
    chosen: pickedOf(scene.options, given.chosen),
  };
}

const stateOf = (scene: SpreadScene, at: Spread): SpreadState => ({
  ...(lays(scene) ? { rounds: at.rounds, more: at.more } : {}),
  ...(scene.suppose ? { supposed: at.supposed } : {}),
  ...(scene.choose ? { chosen: at.chosen } : {}),
});

/** The things in the boxes at a state. */
export const laidIn = (scene: SpreadScene, at: Pick<Spread, "rounds" | "more">): number =>
  at.rounds * scene.boxes + at.more;

/** What each box holds, the first ones the one more. */
export const heldIn = (scene: SpreadScene, at: Pick<Spread, "rounds" | "more">): number[] =>
  Array.from({ length: scene.boxes }, (_, i) => at.rounds + (i < at.more ? 1 : 0));

/** So many things shared out as evenly as they can be. */
const evenly = (scene: SpreadScene, things: number): Pick<Spread, "rounds" | "more"> => ({
  rounds: Math.floor(things / scene.boxes),
  more: things % scene.boxes,
});

export const spreadStart = (scene: SpreadScene): SpreadState =>
  stateOf(scene, { rounds: 0, more: 0, supposed: null, chosen: null });

const refuse = (reason: string): Played<never> => ({ ok: false, reason });

/** Things laid by either button; a number supposed goes with the next one. */
function lay(
  scene: SpreadScene,
  at: Spread,
  name: "round" | "put",
  n: unknown,
): Played<SpreadState> {
  if (scene[name] === null) return refuse("op-not-in-scene");
  if (!isWhole(n, 1, maxThings)) return refuse("not-a-move");
  const left = mostLaid(scene) - laidIn(scene, at);
  const things = name === "round" ? n * scene.boxes : n;
  if (things > left) return refuse(left === 0 || name === "put" ? "none-left" : "not-enough");
  const laid = evenly(scene, laidIn(scene, at) + things);
  return { ok: true, state: stateOf(scene, { ...at, ...laid, supposed: null }) };
}

/** What a fork's option says the fullest box holds, played on the scene's things. */
function supposing(scene: SpreadScene, value: unknown): Played<SpreadState> {
  if (!scene.suppose) return refuse("op-not-in-scene");
  if (
    !isObject(value) ||
    Object.keys(value).length !== 1 ||
    !isWhole(value.fullest, 1, maxThings)
  ) {
    return refuse("not-a-move");
  }
  const n = value.fullest;
  if (n > fullestLaid(scene) + 1) return refuse("too-many");
  const laid = evenly(scene, Math.min(n * scene.boxes, mostLaid(scene)));
  return { ok: true, state: stateOf(scene, { ...laid, supposed: n, chosen: null }) };
}

export function playSpread(
  scene: SpreadScene,
  state: SpreadState,
  move: SpreadMove,
): Played<SpreadState> {
  const m: unknown = move;
  if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
  const at = spreadOf(scene, state);
  if (Object.hasOwn(m, "round")) return lay(scene, at, "round", m.round);
  if (Object.hasOwn(m, "put")) return lay(scene, at, "put", m.put);
  if (Object.hasOwn(m, "suppose")) return supposing(scene, m.suppose);
  if (!Object.hasOwn(m, "choose")) return refuse("not-a-move");
  const chosen = chooses(scene, at.chosen, m.choose);
  return chosen.ok ? { ok: true, state: stateOf(scene, { ...at, chosen: chosen.id }) } : chosen;
}

/** The option chosen after a tap on one: it, or none where it was chosen already. */
export function chooses(
  scene: { readonly choose: boolean; readonly options: readonly Option[] | null },
  before: string | null,
  id: unknown,
):
  | { readonly ok: true; readonly id: string | null }
  | { readonly ok: false; readonly reason: string } {
  if (!scene.choose) return { ok: false, reason: "op-not-in-scene" };
  if (typeof id !== "string") return { ok: false, reason: "not-a-move" };
  if (pickedOf(scene.options, id) === null) return { ok: false, reason: "no-option" };
  return { ok: true, id: before === id ? null : id };
}

/** The rounds first, then one thing, while the hand has them; then each option. */
export function spreadMovesFrom(scene: SpreadScene, state: SpreadState): readonly SpreadMove[] {
  const left = mostLaid(scene) - laidIn(scene, spreadOf(scene, state));
  return [
    ...(scene.round !== null && left >= scene.boxes ? [{ round: 1 }] : []),
    ...(scene.put !== null && left > 0 ? [{ put: 1 }] : []),
    ...(scene.choose ? (scene.options ?? []) : []).map(({ id }) => ({ choose: id })),
  ];
}

/** The answer a goal asks and the sharing that shows it; null with no goal. */
export function spreadAnswer(
  scene: SpreadScene,
): { readonly key: number; readonly shared: Pick<Spread, "rounds" | "more"> } | null {
  const { goal, boxes } = scene;
  if (goal === null) return null;
  if (goal.asks === "enough") {
    const key = fewestFor(boxes, goal.holds);
    return { key, shared: evenly(scene, key) };
  }
  // The reading gives these two goals no scene without its things.
  const shared = evenly(scene, mostLaid(scene));
  return goal.asks === "rounds"
    ? { key: shared.rounds, shared: { rounds: shared.rounds, more: 0 } }
    : { key: shared.rounds + (shared.more > 0 ? 1 : 0), shared };
}

/** The key by the even sharing, which its witness gives. */
export function spreadAsk(scene: SpreadScene): Ask<SpreadState> {
  const answer = spreadAnswer(scene);
  return answer === null
    ? { key: "fewest" }
    : { key: "value", value: answer.key, witness: { ...answer.shared } };
}

/**
 * The option chosen is the answer, or, with none chosen, the sharing that shows it lies there, laid
 * by taps or by a number supposed that is the answer.
 */
export function spreadMeets(scene: SpreadScene, state: SpreadState): boolean {
  const answer = spreadAnswer(scene);
  if (answer === null) return false;
  const at = spreadOf(scene, state);
  if (at.chosen !== null) return at.chosen === String(answer.key);
  const { rounds, more } = answer.shared;
  if (at.supposed !== null && at.supposed !== answer.key) return false;
  return at.rounds === rounds && at.more === more;
}
