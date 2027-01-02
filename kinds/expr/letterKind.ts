// The rules of a scene with a letter. A learner names the box that is not known by the letter; adds
// two boxes that hold something, and the sum lands on the next empty one; takes a machine's letter
// through its next box; and puts a number in place of the letter, in every box at once. A box named
// or a sum made that is not the one the scene asks stands like the right one, and undo takes it
// back. A goal asks the number of the letter, what a box holds, compared by its ones and its
// letters, or the number a box comes to. The graph holds the right moves alone with each number put.
import { isObject } from "../../cores/json.js";
import { canonicalKey } from "../../cores/key.js";
import type { Ask, Json, Played } from "../../cores/kind.js";
import {
  type Expr,
  type Held,
  LETTER,
  landing,
  maxWorth,
  sameExpr,
  together,
  worth,
} from "./letter.js";
import { type LetterScene, saidTwice } from "./letterScene.js";

/** The most right states a proof lists: as many as a lesson's step takes. */
export const maxRight = 64;

/**
 * The box named by the letter, where the scene leaves one to name; what each box made holds, in the
 * order of the picture's boxes; and the number in place of the letter, where the scene has any.
 */
export type LetterState = {
  readonly named?: string | null;
  readonly built: { readonly [part: string]: Expr };
  readonly put?: number | null;
};

/** The box named; two boxes added; the next box of a machine; or a number in the letter's place. */
export type LetterMove =
  | { readonly name: string }
  | { readonly add: readonly [string, string] }
  | { readonly build: string }
  | { readonly put: { readonly number: number } };

/** What a state says, the boxes the scene gives among those that hold something. */
export interface Writing {
  readonly named: string | null;
  readonly held: Held;
  readonly put: number | null;
}

/** Whether a box may be named by the letter: an empty one whose number the scene does not tell. */
export const nameable = (scene: LetterScene, id: string): boolean => {
  const cell = scene.cells.get(id);
  return scene.name !== null && cell?.given === null && cell.told === null;
};

/** What the boxes hold before any is made: those given, and the one named. */
function first(scene: LetterScene, named: string | null): Map<string, Expr> {
  const held = new Map<string, Expr>();
  for (const { id, given } of scene.cells.values()) {
    if (given !== null) held.set(id, given);
    else if (id === named) held.set(id, LETTER);
  }
  return held;
}

/** Whether every number that may stand in the letter's place leaves a box its four digits. */
const small = (scene: LetterScene, expr: Expr): boolean =>
  scene.numbers.every((n) => worth(expr, n) <= maxWorth);

/** What the sum of two boxes is and where it lands, or why the rules take none. */
function sumOf(
  scene: LetterScene,
  held: Held,
  a: string,
  b: string,
): { readonly at: string; readonly expr: Expr } | string {
  const [one, other] = [held.get(a), held.get(b)];
  if (one === undefined || other === undefined) return "empty";
  const at = landing(scene.form, scene.cells, held, a, b);
  if (at === undefined) return "no-room";
  const expr = together(one, other);
  return expr === undefined || !small(scene, expr) ? "too-large" : { at, expr };
}

/** Whether the rules can have made a box hold what a state says, over the boxes before it. */
function made(scene: LetterScene, held: Held, id: string, expr: Expr): boolean {
  if (scene.form === "machines") {
    const [before] = scene.cells.get(id)?.of ?? [];
    return held.has(before as string) && sameExpr(expr, scene.right.get(id) as Expr);
  }
  const ids = [...held.keys()];
  return ids.some((a, i) =>
    ids.slice(i + 1).some((b) => {
      const sum = sumOf(scene, held, a, b);
      return typeof sum !== "string" && sum.at === id && sameExpr(sum.expr, expr);
    }),
  );
}

const isExpr = (value: unknown): value is Expr =>
  isObject(value) && Number.isInteger(value.ones) && Number.isInteger(value.letters);

/** Whether a number may stand in the letter's place. */
const puttable = (scene: LetterScene, n: unknown): n is number =>
  (scene.numbers as readonly unknown[]).includes(n);

/**
 * What a state says. One reported from outside may hold anything: a box the rules cannot have made
 * over those before it counts as empty, and a name or a number the scene does not take as none.
 */
export function writingOf(scene: LetterScene, state: LetterState): Writing {
  const from: LetterState = isObject(state) ? state : { built: {} };
  const named = typeof from.named === "string" && nameable(scene, from.named) ? from.named : null;
  const held = first(scene, named);
  const built: { readonly [part: string]: unknown } = isObject(from.built) ? from.built : {};
  for (const id of scene.cells.keys()) {
    const expr = Object.hasOwn(built, id) ? built[id] : undefined;
    if (!held.has(id) && isExpr(expr) && made(scene, held, id, expr)) {
      held.set(id, { ones: expr.ones, letters: expr.letters });
    }
  }
  const known = scene.name === null || named !== null;
  return { named, held, put: known && puttable(scene, from.put) ? from.put : null };
}

/** The boxes made, by their parts, in the picture's order. */
function builtOf(scene: LetterScene, { named, held }: Writing): { readonly [part: string]: Expr } {
  const built: Record<string, Expr> = {};
  for (const { id, given } of scene.cells.values()) {
    const expr = held.get(id);
    if (expr !== undefined && given === null && id !== named) built[id] = expr;
  }
  return built;
}

/** A state of the scene: a member for what it has, so that one picture is one JSON. */
const stateOf = (scene: LetterScene, writing: Writing): LetterState => ({
  ...(scene.name === null ? {} : { named: writing.named }),
  built: builtOf(scene, writing),
  ...(scene.numbers.length === 0 ? {} : { put: writing.put }),
});

export const letterStart = (scene: LetterScene): LetterState =>
  stateOf(scene, { named: null, held: first(scene, null), put: null });

/** The moves of the kind's other scenes, which a scene with a letter refuses by their name. */
const others = ["fill", "choose", "suppose", "hop"];

const refuse = (reason: string): Played<LetterState> => ({ ok: false, reason });

/** Why a box takes no letter; none where it takes it. */
function unnamed(scene: LetterScene, { held, named }: Writing, id: string): string | undefined {
  if (scene.name === null) return "op-not-in-scene";
  if (!scene.cells.has(id)) return "no-tile";
  if (!nameable(scene, id)) return "given";
  return held.size > first(scene, named).size ? "built" : undefined;
}

function add(scene: LetterScene, now: Writing, value: unknown): Writing | string {
  if (!Array.isArray(value) || value.length !== 2 || value.some((id) => typeof id !== "string")) {
    return "not-a-move";
  }
  if (scene.form === "machines") return "op-not-in-scene";
  const [a, b] = value as [string, string];
  if (!scene.cells.has(a) || !scene.cells.has(b)) return "no-tile";
  if (a === b) return "same-tile";
  const sum = sumOf(scene, now.held, a, b);
  return typeof sum === "string"
    ? sum
    : { ...now, held: new Map([...now.held, [sum.at, sum.expr]]) };
}

function build(scene: LetterScene, now: Writing, value: unknown): Writing | string {
  if (typeof value !== "string") return "not-a-move";
  if (scene.form !== "machines") return "op-not-in-scene";
  const cell = scene.cells.get(value);
  if (cell === undefined) return "no-tile";
  if (now.held.has(value)) return "built";
  if (!now.held.has(cell.of[0] as string)) return "too-far";
  return { ...now, held: new Map([...now.held, [value, scene.right.get(value) as Expr]]) };
}

function putNumber(scene: LetterScene, now: Writing, value: unknown): Writing | string {
  if (!isObject(value) || Object.keys(value).length !== 1 || !Number.isSafeInteger(value.number)) {
    return "not-a-move";
  }
  if (scene.numbers.length === 0) return "op-not-in-scene";
  if (!puttable(scene, value.number)) return "not-a-number";
  if (scene.name !== null && now.named === null) return "no-letter";
  return { ...now, put: now.put === value.number ? null : value.number };
}

/**
 * A move by the rules. The letter is named on an empty box, moved to another or let go by the same
 * one again while nothing is made over it, built; a given or a told box takes none, given. Two boxes
 * add where both hold something, empty, where an empty box takes the sum, no-room, and where it is
 * not past the most, too-large. A machine makes its boxes in turn, too-far. A number stands in the
 * letter's place once a box is named, no-letter, and the same number again takes it out.
 */
export function playLetter(
  scene: LetterScene,
  state: LetterState,
  move: { readonly [member: string]: unknown },
): Played<LetterState> {
  const now = writingOf(scene, state);
  let next: Writing | string = others.some((name) => name in move)
    ? "op-not-in-scene"
    : "not-a-move";
  if ("name" in move) {
    if (typeof move.name !== "string") return refuse("not-a-move");
    const named = now.named === move.name ? null : move.name;
    next = unnamed(scene, now, move.name) ?? {
      named,
      held: first(scene, named),
      put: named === null ? null : now.put,
    };
  } else if ("add" in move) next = add(scene, now, move.add);
  else if ("build" in move) next = build(scene, now, move.build);
  else if ("put" in move) next = putNumber(scene, now, move.put);
  return typeof next === "string" ? refuse(next) : { ok: true, state: stateOf(scene, next) };
}

/** Whether the box named and every box made are those the scene asks. */
function isRight(scene: LetterScene, { named, held }: Writing): boolean {
  return (
    (named === null || named === scene.name) &&
    [...held].every(([id, expr]) => sameExpr(expr, scene.right.get(id) as Expr))
  );
}

/**
 * The next right moves that make a box: the one to name, or each box whose own are all made, as
 * the sum of those or as the machine's next; none once a wrong one stands.
 */
export function nextBuilds(scene: LetterScene, state: LetterState): readonly LetterMove[] {
  const now = writingOf(scene, state);
  if (!isRight(scene, now)) return [];
  if (scene.name !== null && now.named === null) return [{ name: scene.name }];
  return [...scene.cells.values()]
    .filter(({ id, of }) => !now.held.has(id) && of.every((part) => now.held.has(part)))
    .map(({ id, of: [a, b] }) =>
      b === undefined ? { build: id } : { add: [a as string, b] as const },
    );
}

/** The moves the search tries: the right ones that make a box, then each number but the one there. */
export function letterMoves(scene: LetterScene, state: LetterState): readonly LetterMove[] {
  const { named, put } = writingOf(scene, state);
  const known = scene.name === null || named !== null;
  const puts = known ? scene.numbers.filter((n) => n !== put) : [];
  return [...nextBuilds(scene, state), ...puts.map((number): LetterMove => ({ put: { number } }))];
}

export function letterMeets(scene: LetterScene, state: LetterState): boolean {
  const { goal, value } = scene;
  const now = writingOf(scene, state);
  if (goal === null || !isRight(scene, now)) return false;
  if (goal.asks === "letter") return now.put === value;
  return now.held.has(goal.at) && (goal.asks === "expr" || now.put === value);
}

/** Every state the right moves lead to that meets the goal, in the order found. */
function rightStates(scene: LetterScene): readonly LetterState[] {
  const todo: LetterState[] = [letterStart(scene)];
  const seen = new Set(todo.map((state) => canonicalKey(state)));
  const right: LetterState[] = [];
  for (let now = todo.shift(); now !== undefined; now = todo.shift()) {
    if (letterMeets(scene, now)) right.push(now);
    for (const move of letterMoves(scene, now)) {
      const played = playLetter(scene, now, move);
      if (!played.ok) continue;
      const key = canonicalKey(played.state);
      if (seen.has(key)) continue;
      seen.add(key);
      todo.push(played.state);
    }
  }
  return right;
}

/**
 * What the goal asks: the letter's number or a box's, with the amount said two ways, or a box's
 * ones and letters. Each names how many states meet it, and lists them where a step can.
 */
export function letterAsks(scene: LetterScene): Ask<LetterState> {
  const { goal, right, value } = scene;
  if (goal === null) return { key: "fewest" };
  const states = rightStates(scene);
  const counts = ({ ones, letters }: Expr): Json => [ones, letters];
  const witness: { readonly [member: string]: Json } = {
    holds: Object.fromEntries([...right].map(([id, expr]) => [id, counts(expr)])),
    same: saidTwice(scene).map(({ id, told }) => (told === null ? id : { [id]: told })),
    ways: states.length,
    ...(states.length <= maxRight ? { right: states } : {}),
  };
  if (goal.asks === "letter") return { key: "value", value, witness };
  const asked = right.get(goal.at) as Expr;
  return goal.asks === "tile"
    ? { key: "value", value: worth(asked, value), witness }
    : { key: "values", values: [asked.ones, asked.letters], witness };
}
