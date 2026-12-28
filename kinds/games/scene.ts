// A scene of the kind games: two take turns from a heap, from one of two heaps, or move one counter
// along a strip, so many at a time, and the last one decides who wins. The strip is the heap told
// another way: the cells ahead of the counter are what is left. Under a heap may lie a table of
// numbers to mark bad; on a strip the cells themselves are marked; beside two heaps, bad by pairs,
// nothing is. The reading works the game out where the goal needs it, and refuses a scene whose
// question has no one answer.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import { type Look, type Picture, pictures, readLook } from "../line/things.js";
import {
  isBad,
  type Left,
  type Position,
  type Rule,
  sureTakes,
  type Take,
  type Turn,
  total,
  turns,
} from "./game.js";

/** The things of a heap: the fewest and the most, and the largest number of its table. */
export const minHeap = 2;
export const maxHeap = 36;

/** The things of each of two heaps: the most, two rows of ten of each on a phone's panel. */
export const maxOfTwo = 20;

/** The rule that takes any number, which two heaps alone may have: of one it ends the game at once. */
export const ANY = "any";

/** The cells of a strip: the fewest and the most, which a phone's panel holds in one row. */
export const minCells = 3;
export const maxCells = 12;

/** How many numbers one may take, and the greatest of them. */
export const maxTakes = 4;
export const maxTake = 9;

/** The numbers a goal chooses among: the fewest and the most. */
export const minAmong = 2;
export const maxAmong = 6;

/** The most rounds the log shows at once. */
export const maxRounds = 8;

/** What a scene plays: the learner's takes, their marks, and a lesson's suppositions. */
export const operations = ["take", "mark", "suppose"] as const;
export type Operation = (typeof operations)[number];

export const lasts = ["wins", "loses"] as const;
export const goals = ["first", "bad", "give", "win"] as const;

/** How the heap's things or the counter look. */
export type Thing = Exclude<Look<Picture>, { readonly card: number }>;

const HEAP_THING: Thing = { picture: "rock" };
const COUNTER: Thing = { picture: "frog" };

/**
 * The goals: the one first take sure to win; the bad numbers, up to one on a heap; the one number
 * of some that is bad, the heap to give the other; the game won.
 */
export type Goal =
  | { readonly asks: "first"; readonly take: Take }
  | { readonly asks: "bad"; readonly of: readonly number[]; readonly bad: readonly number[] }
  | { readonly asks: "give"; readonly of: readonly number[]; readonly bad: readonly number[] }
  | { readonly asks: "win" };

/** What the game lies on: a heap with a table of numbers from 0 or none, two heaps, or a strip of cells. */
export type Board =
  | { readonly of: "heap"; readonly count: number; readonly table: number | null }
  | { readonly of: "heaps"; readonly counts: readonly [number, number] }
  | { readonly of: "strip"; readonly cells: number; readonly at: number };

export interface Scene {
  readonly board: Board;
  readonly thing: Thing;
  readonly rule: Rule;
  /** Whose turn is the first. */
  readonly starts: Turn;
  readonly plays: ReadonlySet<Operation>;
  readonly goal: Goal | null;
}

/** Whether the scene plays the game: a take of the learner's or a supposition. */
export const playsGame = ({ plays }: Scene): boolean => plays.has("take") || plays.has("suppose");

/** How many are left as the scene is given. */
export function leftAtFirst(board: Board): Left {
  if (board.of === "heaps") return board.counts;
  return board.of === "heap" ? board.count : board.cells - board.at;
}

/** The numbers of the rule that each have a button; none beside two heaps, whose things are tapped. */
export const buttonTakes = ({ board, rule }: Pick<Scene, "board" | "rule">): readonly number[] =>
  board.of === "heaps" || rule.take === ANY ? [] : rule.take;

/** The position the scene is given at. */
export const startOf = (scene: Scene): Position => ({
  left: leftAtFirst(scene.board),
  turn: scene.starts,
});

/**
 * How many are left at a number the scene shows, and the number shown where so many are left: a
 * heap's own; on a strip a cell and the cells ahead of it, the same count either way.
 */
export const across = (board: Board, n: number): number =>
  board.of === "strip" ? board.cells - n : n;

/**
 * The numbers a tap may mark: of the table from 1, as 0 is the end; on a strip the cells ahead of
 * the counter's first, but the last, which ends the game; beside two heaps none.
 */
export function marked(board: Board): readonly number[] {
  if (board.of === "heaps") return [];
  if (board.of === "heap") return Array.from({ length: board.table ?? 0 }, (_, i) => i + 1);
  return Array.from({ length: board.cells - board.at - 1 }, (_, i) => board.at + 1 + i);
}

/** Whether a number the scene shows is bad for whoever finds it. */
export const badAt = (scene: Pick<Scene, "board" | "rule">, n: number): boolean =>
  isBad(scene.rule, across(scene.board, n));

/** The rounds the log keeps room for: as many as the game may last, at most what a phone holds. */
export const rounds = (scene: Scene): number =>
  Math.min(
    maxRounds,
    Math.ceil(total(leftAtFirst(scene.board)) / 2) + (scene.starts === "other" ? 1 : 0),
  );

function readRule(
  input: { readonly [member: string]: unknown },
  errors: SceneError[],
): Rule | undefined {
  const last = string(input.last ?? "wins", "/last", errors, lasts, `one of ${lasts.join(", ")}`) as
    | Rule["last"]
    | undefined;
  if (input.take === ANY && Object.hasOwn(input, "heaps")) {
    return last === undefined ? undefined : { take: ANY, last };
  }
  const items = array(input.take, "/take", errors, 1, maxTakes);
  const before = errors.length;
  const take = new Set<number>();
  for (const [i, item] of (items ?? []).entries()) {
    const n = integer(item, pointer("/take", i), errors, 1, maxTake);
    if (n === undefined) continue;
    if (take.has(n)) errors.push({ path: pointer("/take", i), message: "a number named once" });
    take.add(n);
  }
  if (items === undefined || last === undefined || errors.length > before) return undefined;
  if (!take.has(1)) {
    errors.push({ path: "/take", message: "1 among the numbers, so that a move is always left" });
    return undefined;
  }
  return { take: [...take].sort((a, b) => a - b), last };
}

function readHeaps(value: unknown, errors: SceneError[]): Board | undefined {
  const items = array(value, "/heaps", errors, 2, 2) ?? [];
  const [one, two] = items.map((n, i) => integer(n, pointer("/heaps", i), errors, 1, maxOfTwo));
  return one === undefined || two === undefined ? undefined : { of: "heaps", counts: [one, two] };
}

function readBoard(
  input: { readonly [member: string]: unknown },
  errors: SceneError[],
): Board | undefined {
  if (Object.hasOwn(input, "heaps")) {
    if (input.table !== undefined) {
      errors.push({ path: "/table", message: "no table beside two heaps, whose pairs are bad" });
    }
    return readHeaps(input.heaps, errors);
  }
  if (Object.hasOwn(input, "heap")) {
    const count = integer(input.heap, "/heap", errors, minHeap, maxHeap);
    const table =
      input.table === undefined ? null : integer(input.table, "/table", errors, 1, maxHeap);
    return count === undefined || table === undefined ? undefined : { of: "heap", count, table };
  }
  if (input.table !== undefined) {
    errors.push({ path: "/table", message: "no table beside a strip, whose cells are marked" });
  }
  const strip = object(input.strip, "/strip", errors, ["cells"], ["at"]);
  if (strip === undefined) return undefined;
  const cells = integer(strip.cells, "/strip/cells", errors, minCells, maxCells);
  const at = integer(strip.at ?? 1, "/strip/at", errors, 1, (cells ?? maxCells) - 1);
  return cells === undefined || at === undefined ? undefined : { of: "strip", cells, at };
}

function readThing(value: unknown, errors: SceneError[], usual: Thing): Thing | undefined {
  if (value === undefined) return usual;
  const forms = ["bead", "shape", "picture"];
  if (!isObject(value) || !forms.some((form) => Object.hasOwn(value, form))) {
    errors.push({ path: "/thing", message: "a bead, a shape or a picture" });
    return undefined;
  }
  if (value.name !== undefined) {
    errors.push({ path: "/thing/name", message: "no name: every thing of the game is alike" });
    return undefined;
  }
  return readLook(value, "/thing", errors, pictures) as Thing | undefined;
}

function readPlays(value: unknown, errors: SceneError[]): ReadonlySet<Operation> | undefined {
  if (value === undefined) return new Set();
  const items = array(value, "/moves", errors, 1, operations.length);
  const before = errors.length;
  const plays = new Set<Operation>();
  for (const [i, item] of (items ?? []).entries()) {
    const at = pointer("/moves", i);
    const name = string(item, at, errors, operations, `one of ${operations.join(", ")}`);
    if (name === undefined) continue;
    if (plays.has(name as Operation)) errors.push({ path: at, message: "a move named once" });
    plays.add(name as Operation);
  }
  return items === undefined || errors.length > before ? undefined : plays;
}

/** What the scene's goal is read against: the scene but the goal. */
type Laid = Omit<Scene, "goal">;

function readBad(value: unknown, errors: SceneError[], laid: Laid): Goal | undefined {
  const path = "/goal/bad";
  const { board } = laid;
  const all = marked(board);
  let to = all.at(-1);
  if (board.of === "heap") {
    const members = object(value, path, errors, ["to"]);
    if (members === undefined) return undefined;
    to = integer(members.to, `${path}/to`, errors, 1, board.table ?? maxHeap);
    if (to === undefined) return undefined;
  } else if (value !== true) {
    errors.push({ path, message: "true: the cells ahead of the counter, all of them" });
    return undefined;
  }
  const of = all.filter((n) => n <= (to ?? 0));
  const bad = of.filter((n) => badAt(laid, n));
  if (bad.length === 0) {
    errors.push({ path, message: "a bound with a bad number up to it" });
    return undefined;
  }
  return { asks: "bad", of, bad };
}

function readGive(value: unknown, errors: SceneError[], laid: Laid): Goal | undefined {
  const path = "/goal/give";
  if (laid.board.of !== "heap") {
    errors.push({ path, message: "give only beside a heap" });
    return undefined;
  }
  const members = object(value, path, errors, ["among"]);
  if (members === undefined) return undefined;
  const items = array(members.among, `${path}/among`, errors, minAmong, maxAmong);
  const before = errors.length;
  const of = new Set<number>();
  for (const [i, item] of (items ?? []).entries()) {
    const at = pointer(`${path}/among`, i);
    const n = integer(item, at, errors, 1, laid.board.table ?? maxHeap);
    if (n === undefined) continue;
    if (of.has(n)) errors.push({ path: at, message: "a number named once" });
    of.add(n);
  }
  if (items === undefined || errors.length > before) return undefined;
  const bad = [...of].filter((n) => badAt(laid, n));
  if (bad.length !== 1) {
    errors.push({ path: `${path}/among`, message: "numbers of which one alone is bad" });
    return undefined;
  }
  return { asks: "give", of: [...of].sort((a, b) => a - b), bad };
}

function readFirst(value: unknown, errors: SceneError[], laid: Laid): Goal | undefined {
  const path = "/goal/first";
  if (value !== true) errors.push({ path, message: "true" });
  else if (laid.starts === "other") {
    errors.push({ path, message: "first only where the learner starts" });
  } else {
    const [take, ...more] = sureTakes(laid.rule, leftAtFirst(laid.board));
    if (take !== undefined && more.length === 0) return { asks: "first", take };
    errors.push({ path, message: "a game with one first move alone that is sure to win" });
  }
  return undefined;
}

function readGoal(value: unknown, errors: SceneError[], laid: Laid): Goal | undefined {
  const members = object(value, "/goal", errors, [], goals);
  if (members === undefined) return undefined;
  const named = Object.keys(members);
  const name = goals.find((goal) => named.includes(goal));
  if (name === undefined || named.length > 1) {
    errors.push({ path: "/goal", message: `one goal, ${goals.join(" or ")}` });
    return undefined;
  }
  const needs = name === "bad" || name === "give" ? "mark" : "take";
  const path = `/goal/${name}`;
  if (!laid.plays.has(needs)) {
    errors.push({ path, message: `${name} only where the scene plays ${needs}` });
    return undefined;
  }
  if (name === "bad") return readBad(members.bad, errors, laid);
  if (name === "give") return readGive(members.give, errors, laid);
  if (name === "first") return readFirst(members.first, errors, laid);
  if (members.win === true) return { asks: "win" };
  errors.push({ path, message: "true" });
  return undefined;
}

/**
 * A scene of games as its schema has it, or every error it names. Beyond the schema it refuses a
 * counter at or past its strip's last cell, a goal's number past the table, bad numbers to a bound
 * with none, numbers to give among of which none or several are bad, and a first move asked where
 * none is sure to win or more than one is.
 */
export function readScene(input: unknown): Read<Scene> {
  const errors: SceneError[] = [];
  if (!isObject(input)) return { ok: false, errors: [{ path: "", message: "an object" }] };
  const boards = ["heap", "heaps", "strip"].filter((name) => Object.hasOwn(input, name));
  const [on] = boards;
  if (on === undefined || boards.length > 1)
    return { ok: false, errors: [{ path: "", message: "one board, heap, heaps or strip" }] };
  const optional = ["table", "thing", "last", "starts", "moves", "goal"];
  object(input, "", errors, [on, "take"], optional);
  const board = readBoard(input, errors);
  const thing = readThing(input.thing, errors, on === "strip" ? COUNTER : HEAP_THING);
  const rule = input.take === undefined ? undefined : readRule(input, errors);
  const starts = string(
    input.starts ?? "child",
    "/starts",
    errors,
    turns,
    `one of ${turns.join(", ")}`,
  ) as Turn | undefined;
  const plays = readPlays(input.moves, errors);
  if (on !== "strip" && plays?.has("mark") === true && input.table === undefined) {
    errors.push({ path: "/moves", message: "mark only beside a table" });
  }
  if (plays?.has("suppose") === true && starts === "other") {
    errors.push({ path: "/moves", message: "suppose only where the learner starts" });
  }
  if (
    errors.length > 0 ||
    board === undefined ||
    thing === undefined ||
    rule === undefined ||
    starts === undefined ||
    plays === undefined
  ) {
    return { ok: false, errors };
  }
  const laid: Laid = { board, thing, rule, starts, plays };
  const goal = input.goal === undefined ? null : readGoal(input.goal, errors, laid);
  return goal === undefined ? { ok: false, errors } : { ok: true, scene: { ...laid, goal } };
}
