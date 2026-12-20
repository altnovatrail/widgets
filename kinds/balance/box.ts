// The row of options of numbers beside rows of shapes, each row a level balance, as the lesson of shape sums
// lays them: a tap on a number of the box answers which number some shapes stand for; a shape's
// number written from the box into every copy of it, right or wrong, as a child writes it, and the
// number it holds written again taken back; one of a
// shape taken off both sides of a row, which keeps it level; and, for a fork, a shape or a number
// taken off one side alone, which tips the row's beam and changes the state alone. Each move keeps
// every item where the scene lays it: a number is written inside its shape and what is taken off
// stays, struck, so no mark has to follow an item. The shapes' numbers are found row by row, from
// the row with one shape unknown, as a solution writes them, and that order is the witness a
// showing lays.
import { isObject } from "../../cores/json.js";
import type { Played } from "../../cores/kind.js";
import { paramsOf } from "./chain.js";
import { askedNumbersOf, askedOf, type Balance, type Item, type Scene } from "./scene.js";

/** A side of a row. */
export type Side = "left" | "right";

/** Each shape's number as written, by its ID, in the scene's order of things. */
export type Values = { readonly [thing: string]: number };

/** How many of each thing are taken off both sides, by row from "1", in the scene's order. */
export type Taken = { readonly [row: string]: { readonly [thing: string]: number } };

/** A shape, by its ID, or a number, taken off one side of a row, counted from 1. */
export type Supposition = {
  readonly take: string | number;
  readonly from: Side;
  readonly row: number;
};

/**
 * The state of a scene of the box: the number chosen or null, the numbers written, what is taken
 * off, and where the scene lays a supposition, the one supposed or null.
 */
export type Boxed = {
  readonly chosen: number | null;
  readonly values: Values;
  readonly taken: Taken;
  readonly supposed?: Supposition | null;
};

/**
 * A tap on a number of the box; a number written in a shape; one of a thing taken off both sides of
 * a row; a thing or a number supposed taken off one side.
 */
export type BoxMove =
  | { readonly choose: number }
  | { readonly swap: { readonly shape: string; readonly number: number } }
  | { readonly take: { readonly thing: string; readonly row: number } }
  | { readonly suppose: Supposition };

/** A shape's number as a row tells it, the row counted from 1. */
export interface Found {
  readonly row: number;
  readonly thing: string;
  readonly number: number;
}

const sum = (numbers: readonly number[]): number => numbers.reduce((total, n) => total + n, 0);

/**
 * Each shape's number in the order the rows tell them: the first row, in the scene's order, with
 * one shape unknown once the numbers found are put in, then the first again, until no row tells
 * one more. A shape on both sides as many times counts for nothing in its row. The weights that fit
 * the rows are whole and from 1, which the kind checks first, so a row that tells a shape tells one
 * such number; another is a fault of the kind.
 */
export function foundOf(scene: Scene): readonly Found[] {
  const known = new Map<string, number>();
  const found: Found[] = [];
  for (;;) {
    const next = scene.balances
      .map((b, i): Found | undefined => {
        const factors = new Map<string, number>();
        for (const item of b.left) factors.set(item.thing, item.count);
        for (const item of b.right) {
          factors.set(item.thing, (factors.get(item.thing) ?? 0) - item.count);
        }
        let total = sum(b.numbers.right) - sum(b.numbers.left);
        const unknown: [string, number][] = [];
        for (const [thing, factor] of factors) {
          const value = known.get(thing);
          if (factor === 0) continue;
          if (value === undefined) unknown.push([thing, factor]);
          else total -= factor * value;
        }
        const [only] = unknown;
        if (unknown.length !== 1 || only === undefined) return undefined;
        const [thing, factor] = only;
        if (total % factor !== 0 || total / factor < 1) {
          throw new Error(`row ${i + 1} of balance tells ${thing} no whole weight from 1`);
        }
        return { row: i + 1, thing, number: total / factor };
      })
      .find((told) => told !== undefined);
    if (next === undefined) return found;
    known.set(next.thing, next.number);
    found.push(next);
  }
}

/** The things that lie on a row or on the "?": the shapes a number is written in. */
export function shapesOf(scene: Scene): readonly string[] {
  const on = new Set<string>();
  for (const b of scene.balances) for (const item of [...b.left, ...b.right]) on.add(item.thing);
  for (const item of askedOf(scene.goal) ?? []) on.add(item.thing);
  return [...scene.things.keys()].filter((id) => on.has(id));
}

/**
 * The number the goal of a number asks, the things on the "?" and the numbers beside them, by the
 * shapes' numbers found; undefined where a thing asked is not found row by row.
 */
export function askedValueOf(scene: Scene, found: readonly Found[]): number | undefined {
  const asked: readonly Item[] = askedOf(scene.goal) ?? [];
  let value = sum(askedNumbersOf(scene.goal));
  for (const item of asked) {
    const number = found.find((f) => f.thing === item.thing)?.number;
    if (number === undefined) return undefined;
    value += item.count * number;
  }
  return value;
}

/** The state a scene of the box starts in: nothing chosen, written, taken or supposed. */
export const boxStart = (scene: Scene): Boxed => ({
  chosen: null,
  values: {},
  taken: {},
  ...(scene.suppose ? { supposed: null } : {}),
});

/**
 * The number a state holds chosen; one no number of the box counts as none, and so does any where
 * the goal asks the shapes' numbers, which no move chooses.
 */
function chosenOf(scene: Scene, state: unknown): number | null {
  if (asksValues(scene)) return null;
  const chosen = isObject(state) ? state.chosen : null;
  return typeof chosen === "number" && scene.box.includes(chosen) ? chosen : null;
}

/**
 * The numbers a state holds written, each shape with a number of the box, in the scene's order of
 * things; what a state from outside the kind holds besides counts as none.
 */
export function valuesOf(scene: Scene, state: unknown): Values {
  const given = isObject(state) && isObject(state.values) ? state.values : {};
  const values: Record<string, number> = {};
  for (const shape of shapesOf(scene)) {
    const n = given[shape];
    if (typeof n === "number" && scene.box.includes(n)) values[shape] = n;
  }
  return values;
}

/** How many of a thing a row's side holds as the scene lays it. */
const countOn = (items: readonly Item[], thing: string): number =>
  items.find((item) => item.thing === thing)?.count ?? 0;

/**
 * What a state holds taken off both sides, each row of the scene, then each thing of it in the
 * scene's order, at most as many as both its sides hold and short of leaving both empty; what a
 * state from outside the kind holds besides counts as none.
 */
export function takenOf(scene: Scene, state: unknown): Taken {
  const given = isObject(state) && isObject(state.taken) ? state.taken : {};
  const taken: Record<string, Record<string, number>> = {};
  scene.balances.forEach((b, i) => {
    const row = given[String(i + 1)];
    if (!isObject(row)) return;
    const things: Record<string, number> = {};
    for (const id of scene.things.keys()) {
      const n = row[id];
      const most = Math.min(countOn(b.left, id), countOn(b.right, id));
      if (Number.isSafeInteger(n) && (n as number) >= 1 && (n as number) <= most) {
        things[id] = n as number;
      }
    }
    if (Object.keys(things).length > 0 && !emptied(b, things)) taken[String(i + 1)] = things;
  });
  return taken;
}

/** Whether what is taken off a row leaves both its sides with nothing. */
function emptied(b: Balance, taken: { readonly [thing: string]: number }) {
  const left = (side: readonly Item[], numbers: readonly number[]) =>
    numbers.length + sum(side.map((item) => item.count - (taken[item.thing] ?? 0)));
  return left(b.left, b.numbers.left) === 0 && left(b.right, b.numbers.right) === 0;
}

/** A row's side as a state leaves it: its things, so many of each, and its numbers. */
function sideOf(scene: Scene, taken: Taken, row: number, side: Side) {
  const b = scene.balances[row - 1] as Balance;
  const off = taken[String(row)] ?? {};
  const things = b[side]
    .map((item) => ({ thing: item.thing, count: item.count - (off[item.thing] ?? 0) }))
    .filter((item) => item.count > 0);
  return { things, numbers: b.numbers[side] };
}

/** The supposition a state holds, one the scene's rows allow as the state leaves them, or null. */
export function supposedOf(scene: Scene, state: unknown): Supposition | null {
  const given = isObject(state) ? state.supposed : null;
  const s = paramsOf(given, ["take", "from", "row"]);
  if (s === undefined) return null;
  const { take, from, row } = s;
  if (from !== "left" && from !== "right") return null;
  if (!Number.isSafeInteger(row) || (row as number) < 1) return null;
  if ((row as number) > scene.balances.length) return null;
  const on = sideOf(scene, takenOf(scene, state), row as number, from);
  const holds =
    typeof take === "string"
      ? on.things.some((item) => item.thing === take)
      : typeof take === "number" && on.numbers.includes(take);
  return holds ? { take: take as string | number, from, row: row as number } : null;
}

/**
 * Where a supposition tips its row: the side taken from is lighter, so the other hangs lower,
 * whatever the shapes weigh; its row's "=" is the one ringed.
 */
export const tipOf = (supposed: Supposition): { readonly row: number; readonly lower: Side } => ({
  row: supposed.row,
  lower: supposed.from === "left" ? "right" : "left",
});

/** A state of the box, its members those the scene lays, in one order. */
function boxed(
  scene: Scene,
  chosen: number | null,
  values: Values,
  taken: Taken,
  supposed: Supposition | null,
): Boxed {
  return { chosen, values, taken, ...(scene.suppose ? { supposed } : {}) };
}

const isRow = (scene: Scene, row: unknown): row is number =>
  Number.isSafeInteger(row) && (row as number) >= 1 && (row as number) <= scene.balances.length;

/** Whether the goal asks the shapes' numbers, which no number chosen answers. */
export const asksValues = (scene: Scene): boolean => scene.goal !== null && "values" in scene.goal;

/**
 * A move of a scene of the box. A tap on a number refuses a goal of the shapes' numbers,
 * op-not-in-scene, and then no number of the box, not-in-box. A number written refuses a thing on
 * no row and not on the "?", no-shape, and a number not in the box, not-in-box; the number the
 * shape holds written again takes it back.
 * A take or a supposition refuses a row the scene lacks, no-row, and a thing, or a number, on no
 * side it names as the state leaves it, no-thing; a take, a thing on one side alone, not-level,
 * and one that would leave both sides empty, empty-pan; a supposition, a scene that lays none,
 * op-not-in-scene. Anything else is not-a-move.
 */
export function boxPlay(scene: Scene, state: unknown, move: unknown): Played<Boxed> {
  const m: Readonly<Record<string, unknown>> =
    isObject(move) && Object.keys(move).length === 1 ? move : {};
  const [chosen, values, taken, supposed] = [
    chosenOf(scene, state),
    valuesOf(scene, state),
    takenOf(scene, state),
    supposedOf(scene, state),
  ];
  if (Object.hasOwn(m, "choose")) {
    // A step that expects the shapes' numbers compares the number chosen too: one chosen there,
    // by a tap on the box before a shape, would make right numbers wrong.
    if (asksValues(scene)) return { ok: false, reason: "op-not-in-scene" };
    const n = m.choose;
    if (typeof n !== "number" || !scene.box.includes(n)) return { ok: false, reason: "not-in-box" };
    return { ok: true, state: boxed(scene, chosen === n ? null : n, values, taken, supposed) };
  }
  const swap = paramsOf(m.swap, ["shape", "number"]);
  if (swap !== undefined) {
    const { shape, number } = swap;
    if (typeof shape !== "string" || !shapesOf(scene).includes(shape)) {
      return { ok: false, reason: "no-shape" };
    }
    if (typeof number !== "number" || !scene.box.includes(number)) {
      return { ok: false, reason: "not-in-box" };
    }
    // Written again, a shape's own number is taken back: with no way to empty a shape, a number
    // written by mistake would leave a step that expects fewer numbers no way to be right.
    const { [shape]: held, ...others } = values;
    const after = held === number ? others : { ...values, [shape]: number };
    const written = valuesOf(scene, { values: after });
    return { ok: true, state: boxed(scene, chosen, written, taken, supposed) };
  }
  const take = paramsOf(m.take, ["thing", "row"]);
  if (take !== undefined) {
    const { thing, row } = take;
    if (!isRow(scene, row)) return { ok: false, reason: "no-row" };
    if (typeof thing !== "string") return { ok: false, reason: "no-thing" };
    const on = (side: Side) =>
      sideOf(scene, taken, row, side).things.some((i) => i.thing === thing);
    if (!on("left") && !on("right")) return { ok: false, reason: "no-thing" };
    if (!on("left") || !on("right")) return { ok: false, reason: "not-level" };
    const off = taken[String(row)] ?? {};
    const more = { ...off, [thing]: (off[thing] ?? 0) + 1 };
    if (emptied(scene.balances[row - 1] as Balance, more))
      return { ok: false, reason: "empty-pan" };
    const after = takenOf(scene, { taken: { ...taken, [String(row)]: more } });
    // A supposition of the last copy a take strikes off its side is gone with it.
    const kept = supposedOf(scene, { taken: after, supposed });
    return { ok: true, state: boxed(scene, chosen, values, after, kept) };
  }
  const supposing = paramsOf(m.suppose, ["take", "from", "row"]);
  if (supposing !== undefined) {
    if (!scene.suppose) return { ok: false, reason: "op-not-in-scene" };
    const { from, row } = supposing;
    if (from !== "left" && from !== "right") return { ok: false, reason: "not-a-move" };
    if (!isRow(scene, row)) return { ok: false, reason: "no-row" };
    const s = supposedOf(scene, { taken, supposed: supposing });
    if (s === null) return { ok: false, reason: "no-thing" };
    return { ok: true, state: boxed(scene, chosen, values, taken, s) };
  }
  return { ok: false, reason: "not-a-move" };
}

/**
 * Every move worth trying from a state, in a fixed order: a tap on each number of the box, but where
 * the goal asks the shapes' numbers; each shape, in the scene's order, written with each number of
 * the box but its own, then each shape's own taken back, so a path tries the numbers first; each
 * thing taken
 * off both sides of each row, where it lies on both and leaves something; and where the scene lays
 * a supposition, each thing, then each number, of each side of each row, left first, but the one
 * supposed.
 */
export function boxMoves(scene: Scene, state: unknown): BoxMove[] {
  const [values, taken, supposed] = [
    valuesOf(scene, state),
    takenOf(scene, state),
    supposedOf(scene, state),
  ];
  const moves: BoxMove[] = asksValues(scene) ? [] : scene.box.map((n) => ({ choose: n }));
  const shapes = shapesOf(scene);
  for (const shape of shapes) {
    for (const number of scene.box) {
      if (values[shape] !== number) moves.push({ swap: { shape, number } });
    }
  }
  for (const shape of shapes) {
    const number = values[shape];
    if (number !== undefined) moves.push({ swap: { shape, number } });
  }
  const rows = scene.balances.map((_, i) => i + 1);
  for (const row of rows) {
    const [left, right] = [sideOf(scene, taken, row, "left"), sideOf(scene, taken, row, "right")];
    for (const id of scene.things.keys()) {
      const both = [left, right].every((side) => side.things.some((item) => item.thing === id));
      if (both && boxPlay(scene, state, { take: { thing: id, row } }).ok) {
        moves.push({ take: { thing: id, row } });
      }
    }
  }
  if (!scene.suppose) return moves;
  for (const row of rows) {
    for (const from of ["left", "right"] as const) {
      const side = sideOf(scene, taken, row, from);
      const takes = [...side.things.map((item) => item.thing), ...new Set(side.numbers)];
      for (const take of takes) {
        const same = supposed?.take === take && supposed.from === from && supposed.row === row;
        if (!same) moves.push({ suppose: { take, from, row } });
      }
    }
  }
  return moves;
}

/**
 * Whether a state meets the goal of a scene of the box: of a number, where the number it asks is
 * chosen; of the shapes' numbers, where one shape at least holds a number and each that holds one
 * holds its own, as the rows tell it.
 */
export function boxMeets(
  scene: Scene,
  state: unknown,
  found: readonly Found[],
  value: number | null,
): boolean {
  const goal = scene.goal;
  if (goal !== null && "weight" in goal) return value !== null && chosenOf(scene, state) === value;
  if (goal === null || !("values" in goal)) return false;
  const written = Object.entries(valuesOf(scene, state));
  return (
    written.length > 0 &&
    written.every(([shape, n]) => found.some((f) => f.thing === shape && f.number === n))
  );
}
