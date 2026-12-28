// The kind boxes in its mode of heaps: a number of things alike, all of them to lie in a few boxes,
// none empty and no two alike. The boxes stand from the emptiest to the fullest, and a tap never
// breaks that order, so a set of heaps is one state and no box moves. A tap puts a thing into a box,
// give, or takes one out, take, or five at once where the scene lets it, and no other number. suppose lays a fork's
// option: the row of numbers one after another with the fullest box, or the emptiest, as said, even
// where the things do not reach. The goals ask the bound and the heaps that reach it: fullest, the
// least or the most the fullest box can hold; emptiest, the most the emptiest can; used, how many
// boxes at most are not empty; under and over, what the row makes whose fullest, or emptiest, box
// holds so many, the most or the fewest things such boxes hold. Each key is read off the row of
// numbers one after another; the heaps that show it are laid by the same row, the rest on top of
// its fullest box or shared from the top.
import { integer, isObject, object, pointer } from "../../cores/json.js";
import type { Ask, Played, Read, SceneError } from "../../cores/kind.js";
import { type Option, readMoves, readOptions } from "./scene.js";
import { chooses, pickedOf } from "./spread.js";

/** The fewest and the most boxes, and the most things in all. */
export const minHeaps = 2;
export const maxHeaps = 10;
export const maxTotal = 60;

/** How many things a tap moves at once where the scene lets it move more than one. */
export const FIVE = 5;

/** What a tap may play on heaps, and what a fork's option plays there. */
export const heapsMoves = ["give", "take", "suppose", "choose"] as const;

export type HeapsGoal =
  | { readonly asks: "fullest"; readonly is: "least" | "most" }
  | { readonly asks: "emptiest" | "used" }
  | { readonly asks: "under" | "over"; readonly holds: number };

export interface HeapsScene {
  readonly mode: "heaps";
  readonly total: number;
  readonly boxes: number;
  /** Whether a tap may move five things at once too. */
  readonly fives: boolean;
  readonly give: boolean;
  readonly take: boolean;
  readonly suppose: boolean;
  readonly options: readonly Option[] | null;
  readonly choose: boolean;
  readonly goal: HeapsGoal | null;
}

/**
 * What each box holds, from the emptiest to the fullest, where the scene lays things; the option
 * chosen, or null, where it plays choose.
 */
export type HeapsState = {
  readonly heaps?: readonly number[];
  readonly chosen?: string | null;
};

/**
 * Things put into a box or taken out of it, one or, where the scene lets it, five, the box by its
 * place from 1; a row supposed; an option.
 */
export type HeapsMove =
  | { readonly give: { readonly box: number; readonly count: number } }
  | { readonly take: { readonly box: number; readonly count: number } }
  | { readonly suppose: { readonly fullest: number } | { readonly emptiest: number } }
  | { readonly choose: string };

/** The numbers one after another from the least, so many of them. */
const rowFrom = (least: number, boxes: number): number[] =>
  Array.from({ length: boxes }, (_, i) => least + i);

const sum = (heaps: readonly number[]): number => heaps.reduce((all, n) => all + n, 0);

/** The things of 1, 2, 3, … in so many boxes: the fewest that no two boxes alike hold. */
const fewestIn = (boxes: number): number => sum(rowFrom(1, boxes));

type Laid = Pick<HeapsScene, "total" | "boxes" | "fives">;

function readLaid(value: unknown, errors: SceneError[]): Laid | undefined {
  const path = "/heaps";
  const before = errors.length;
  const members = object(value, path, errors, ["total", "boxes"], ["fives"]);
  if (members === undefined) return undefined;
  const total = integer(members.total, pointer(path, "total"), errors, 1, maxTotal);
  const boxes = integer(members.boxes, pointer(path, "boxes"), errors, minHeaps, maxHeaps);
  const { fives = false } = members;
  if (typeof fives !== "boolean") {
    errors.push({ path: pointer(path, "fives"), message: "true or false" });
  }
  return errors.length > before || total === undefined || boxes === undefined
    ? undefined
    : { total, boxes, fives: fives === true };
}

const goalNames = ["fullest", "emptiest", "used", "under", "over"] as const;
type GoalName = (typeof goalNames)[number];

const wordOf: Readonly<Record<"fullest" | "emptiest" | "used", readonly string[]>> = {
  fullest: ["least", "most"],
  emptiest: ["most"],
  used: ["most"],
};

/** Why a goal's words do not fit the things and the boxes; none where they do. */
function unfit(asks: GoalName, laid: Laid, holds: number): string | undefined {
  const { total, boxes } = laid;
  if (asks === "under" && (holds < boxes || holds > total)) {
    return "a number from the count of boxes to the total";
  }
  if (asks === "over" && holds + boxes - 1 > total)
    return "a row whose fullest box the total holds";
  if (asks === "used" && fewestIn(boxes) <= total) {
    return "used only where the things do not fill every box";
  }
  if ((asks === "fullest" || asks === "emptiest") && fewestIn(boxes) > total) {
    return "a total that different numbers in every box make";
  }
  return undefined;
}

function readGoal(
  value: unknown,
  errors: SceneError[],
  laid: Laid | undefined,
): HeapsGoal | undefined {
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
  const asked = members[asks];
  const isRow = asks === "under" || asks === "over";
  const holds = isRow ? integer(asked, at, errors, 1, maxTotal) : 0;
  if (holds === undefined) return undefined;
  if (!isRow && !wordOf[asks].includes(asked as string)) {
    errors.push({ path: at, message: wordOf[asks].join(" or ") });
    return undefined;
  }
  const wrong = laid === undefined ? undefined : unfit(asks, laid, holds);
  if (wrong !== undefined) {
    errors.push({ path: at, message: wrong });
    return undefined;
  }
  if (isRow) return { asks, holds };
  return asks === "fullest" ? { asks, is: asked as "least" | "most" } : { asks };
}

/** The things a row asked of makes, none with another goal or with none. */
function rowMakes(goal: HeapsGoal | null, boxes: number): number {
  if (goal?.asks === "under") return sum(below(goal.holds, boxes));
  return goal?.asks === "over" ? sum(rowFrom(goal.holds, boxes)) : 0;
}

/** A scene of heaps as the schema has it, or every error it names. */
export function readHeaps(input: { readonly [member: string]: unknown }): Read<HeapsScene> {
  const errors: SceneError[] = [];
  object(input, "", errors, ["heaps"], ["options", "moves", "goal"]);
  const laid = readLaid(input.heaps, errors);
  const options = input.options === undefined ? null : readOptions(input.options, errors);
  const moves = readMoves(input.moves, errors, heapsMoves);
  const goal = input.goal === undefined ? null : readGoal(input.goal, errors, laid);
  if (moves?.has("choose") === true && input.options === undefined) {
    errors.push({ path: "/moves", message: "choose only where the scene lays options" });
  }
  if (moves?.has("take") === true && !moves.has("give")) {
    errors.push({ path: "/moves", message: "take only beside give" });
  }
  if (moves?.has("give") === true && !moves.has("suppose") && !moves.has("choose")) {
    const makes = laid === undefined || goal === undefined ? 0 : rowMakes(goal, laid.boxes);
    if (laid !== undefined && makes > laid.total) {
      errors.push({
        path: "/goal",
        message: "a row that the total makes, where give alone lays it",
      });
    }
  }
  if (
    laid === undefined ||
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
      mode: "heaps",
      ...laid,
      give: moves.has("give"),
      take: moves.has("take"),
      suppose: moves.has("suppose"),
      options,
      choose: moves.has("choose"),
      goal,
    },
  };
}

const isWhole = (value: unknown, least: number, most: number): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= least && value <= most;

const lays = (scene: HeapsScene): boolean => scene.give || scene.suppose;

const none = (scene: HeapsScene): readonly number[] => Array<number>(scene.boxes).fill(0);

/** Whether heaps are ones the moves reach: in their order, and past the total only by a row supposed. */
function reached(scene: HeapsScene, heaps: readonly unknown[]): heaps is readonly number[] {
  if (heaps.length !== scene.boxes) return false;
  if (!heaps.every((n) => isWhole(n, 0, scene.total))) return false;
  const held = heaps as readonly number[];
  if (held.some((n, i) => i > 0 && n < (held[i - 1] as number))) return false;
  return sum(held) <= scene.total || scene.suppose;
}

/** What each box holds at a state; from outside, heaps no moves reach count as none laid. */
export function heapsOf(scene: HeapsScene, state: HeapsState): readonly number[] {
  const value: unknown = isObject(state) ? state.heaps : undefined;
  return lays(scene) && Array.isArray(value) && reached(scene, value) ? value : none(scene);
}

/** Whether each box holds as many as a neighbour does, the empty ones apart. */
export const alikeIn = (heaps: readonly number[]): boolean[] =>
  heaps.map((n, i) => n > 0 && (heaps[i - 1] === n || heaps[i + 1] === n));

export const heapsLaid = sum;

const chosenIn = (scene: HeapsScene, state: HeapsState): string | null =>
  pickedOf(scene.options, isObject(state) ? state.chosen : undefined);

const stateOf = (
  scene: HeapsScene,
  heaps: readonly number[],
  chosen: string | null,
): HeapsState => ({
  ...(lays(scene) ? { heaps } : {}),
  ...(scene.choose ? { chosen } : {}),
});

export const heapsStart = (scene: HeapsScene): HeapsState => stateOf(scene, none(scene), null);

const refuse = (reason: string): Played<never> => ({ ok: false, reason });

/** Things into a box or out of it, or why the rules keep them where they are. */
function shift(
  scene: HeapsScene,
  state: HeapsState,
  op: "give" | "take",
  value: unknown,
): Played<HeapsState> {
  if (!scene[op]) return refuse("op-not-in-scene");
  if (!isObject(value) || Object.keys(value).length !== 2) return refuse("not-a-move");
  const { box, count } = value;
  if ((count !== 1 && count !== FIVE) || typeof box !== "number") return refuse("not-a-move");
  if (count === FIVE && !scene.fives) return refuse("op-not-in-scene");
  if (!isWhole(box, 1, scene.boxes)) return refuse("no-box");
  const heaps = [...heapsOf(scene, state)];
  const at = box - 1;
  const held = heaps[at] as number;
  if (op === "give" && sum(heaps) + count > scene.total) return refuse("none-left");
  if (op === "take" && count > held) return refuse("empty");
  const next = op === "give" ? held + count : held - count;
  if (next > (heaps[at + 1] ?? next) || next < (heaps[at - 1] ?? 0)) return refuse("order");
  heaps[at] = next;
  return { ok: true, state: stateOf(scene, heaps, chosenIn(scene, state)) };
}

/** The row of numbers one after another that a fork's option names by its fullest or emptiest box. */
function supposing(scene: HeapsScene, value: unknown): Played<HeapsState> {
  if (!scene.suppose) return refuse("op-not-in-scene");
  if (!isObject(value) || Object.keys(value).length !== 1) return refuse("not-a-move");
  const [name, n] = Object.entries(value)[0] as [string, unknown];
  if ((name !== "fullest" && name !== "emptiest") || !isWhole(n, 1, maxTotal)) {
    return refuse("not-a-move");
  }
  const least = name === "fullest" ? n - scene.boxes + 1 : n;
  if (least < 1) return refuse("too-few");
  if (least + scene.boxes - 1 > scene.total) return refuse("too-many");
  return { ok: true, state: stateOf(scene, rowFrom(least, scene.boxes), null) };
}

export function playHeaps(
  scene: HeapsScene,
  state: HeapsState,
  move: HeapsMove,
): Played<HeapsState> {
  const m: unknown = move;
  if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
  if (Object.hasOwn(m, "give")) return shift(scene, state, "give", m.give);
  if (Object.hasOwn(m, "take")) return shift(scene, state, "take", m.take);
  if (Object.hasOwn(m, "suppose")) return supposing(scene, m.suppose);
  if (!Object.hasOwn(m, "choose")) return refuse("not-a-move");
  const chosen = chooses(scene, chosenIn(scene, state), m.choose);
  return chosen.ok ? { ok: true, state: stateOf(scene, heapsOf(scene, state), chosen.id) } : chosen;
}

/** The answer of a goal, and the least and the most each box may hold for the heaps to show it. */
interface Answer {
  readonly key: number;
  /** The heaps' sum. */
  readonly makes: number;
  readonly least: readonly number[];
  readonly most: readonly number[];
}

/** The most each box holds with no two alike where the fullest holds so many. */
const below = (fullest: number, boxes: number): number[] => rowFrom(fullest - boxes + 1, boxes);

/**
 * The key by the row of numbers one after another. The fullest box holds least where the row up to
 * it makes the total, or more; the emptiest most where the row from it still fits the total; the
 * fullest most where the others hold 1, 2, 3, …; and as many boxes are used as 1, 2, 3, … fit.
 */
function answerOf(scene: HeapsScene): Answer | null {
  const { goal, total, boxes } = scene;
  if (goal === null) return null;
  const ones = rowFrom(1, boxes);
  const steps = sum(rowFrom(0, boxes));
  if (goal.asks === "under" || goal.asks === "over") {
    const row = goal.asks === "under" ? below(goal.holds, boxes) : rowFrom(goal.holds, boxes);
    return { key: sum(row), makes: sum(row), least: row, most: row };
  }
  if (goal.asks === "used") {
    let key = boxes - 1;
    while (fewestIn(key) > total) key--;
    const unused = Array<number>(boxes - key).fill(0);
    return {
      key,
      makes: total,
      least: [...unused, ...rowFrom(1, key)],
      most: [...unused, ...below(total, key)],
    };
  }
  if (goal.asks === "emptiest") {
    const key = Math.floor((total - steps) / boxes);
    return {
      key,
      makes: total,
      least: rowFrom(key, boxes),
      most: [key, ...below(total, boxes - 1)],
    };
  }
  // The goals left are the fullest box's.
  const key =
    goal.asks === "fullest" && goal.is === "least"
      ? Math.ceil((total + steps) / boxes)
      : total - steps;
  return {
    key,
    makes: total,
    least: [...ones.slice(0, -1), key],
    most: below(key, boxes),
  };
}

export const heapsKey = (scene: HeapsScene): number | null => answerOf(scene)?.key ?? null;

/**
 * Heaps that show the answer and hold in every box at least what a state's do, none where no such
 * heaps are: each box at the least it may hold, then the things left given from the fullest box
 * down, each as many as its bounds and the box after it let it take.
 */
export function shownHeaps(scene: HeapsScene, from: readonly number[]): readonly number[] | null {
  const answer = answerOf(scene);
  if (answer === null) return null;
  const heaps: number[] = [];
  for (const [i, least] of answer.least.entries()) {
    const before = heaps[i - 1] ?? 0;
    const n = Math.max(least, from[i] ?? 0, least > 0 ? before + 1 : 0);
    if (n > (answer.most[i] as number)) return null;
    heaps.push(n);
  }
  let rest = answer.makes - sum(heaps);
  if (rest < 0) return null;
  for (let i = heaps.length - 1; i >= 0 && rest > 0; i--) {
    const held = heaps[i] as number;
    const most = Math.min(answer.most[i] as number, (heaps[i + 1] ?? Number.MAX_SAFE_INTEGER) - 1);
    const more = Math.min(rest, most - held);
    if (more > 0) {
      heaps[i] = held + more;
      rest -= more;
    }
  }
  return rest === 0 ? heaps : null;
}

/**
 * The one thing that brings heaps nearer to those that show the answer, from the fullest box down,
 * none where nothing laid so far leads there; then each option. Every way to lay the things would
 * pass the kind's limit of states and prove nothing the row does not.
 */
export function heapsMovesFrom(scene: HeapsScene, state: HeapsState): readonly HeapsMove[] {
  const heaps = heapsOf(scene, state);
  const shown = scene.give && sum(heaps) < scene.total ? shownHeaps(scene, heaps) : null;
  let at = shown === null ? -1 : scene.boxes - 1;
  while (at >= 0 && shown?.[at] === heaps[at]) at--;
  return [
    ...(at < 0 ? [] : [{ give: { box: at + 1, count: 1 } }]),
    ...(scene.choose ? (scene.options ?? []) : []).map(({ id }) => ({ choose: id })),
  ];
}

/**
 * The key, with heaps that show it and the row that says why it is no better: up to one less in the
 * fullest box, which makes too few things, or from one more in the emptiest, or of one box more,
 * which makes too many.
 */
export function heapsAsk(scene: HeapsScene): Ask<HeapsState> {
  const answer = answerOf(scene);
  if (answer === null) return { key: "fewest" };
  const { goal, boxes } = scene;
  const heaps = shownHeaps(scene, none(scene)) as readonly number[];
  let past: readonly number[] | null = null;
  if (goal?.asks === "emptiest") past = rowFrom(answer.key + 1, boxes);
  else if (goal?.asks === "used") past = rowFrom(1, answer.key + 1);
  else if (goal?.asks === "fullest" && goal.is === "least" && answer.key > boxes) {
    past = below(answer.key - 1, boxes);
  }
  return {
    key: "value",
    value: answer.key,
    witness: { heaps, ...(past === null ? {} : { past, makes: sum(past) }) },
  };
}

/**
 * The option chosen is the answer, or, with none chosen, the heaps lie so that they show it: all the
 * things laid, no two boxes alike, none empty but the ones a goal of used leaves.
 */
export function heapsMeet(scene: HeapsScene, state: HeapsState): boolean {
  const answer = answerOf(scene);
  if (answer === null) return false;
  const chosen = chosenIn(scene, state);
  if (chosen !== null) return chosen === String(answer.key);
  const heaps = heapsOf(scene, state);
  return (
    sum(heaps) === answer.makes &&
    !alikeIn(heaps).includes(true) &&
    heaps.every((n, i) => n >= (answer.least[i] as number) && n <= (answer.most[i] as number))
  );
}
