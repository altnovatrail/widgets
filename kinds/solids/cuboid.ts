// A closed box, in place of a building, and the shortest way over its faces from a corner to the
// corner across from it through the inside. Two faces that share an edge are laid flat on one
// plane, and the straight line between the two corners there is a way over both: the longest side
// of a triangle whose short sides are the edge shared and the two other lengths one after another.
// Three pairs of faces give three such ways, and the shortest of all is one of them; no way over
// three faces is shorter. A learner lays a pair flat, has the line drawn and reads how long its
// square is; no root is ever written, so the shortest way is asked as a number only where its
// square is the square of a whole number.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { type Card, cardOf } from "./count.js";
import { isTrue, type Mode, refuse } from "./mode.js";
import { readWords } from "./read.js";

/** The longest edge of a box, and the longest unit written after a length. */
export const maxEdge = 15;
export const maxUnit = 4;

/**
 * The pairs of faces a learner lays flat, each from the face the start corner lies on to the face
 * the end corner does: the front and the top, which share a long edge; the front and the right,
 * which share an edge of the height; the left and the top, which share a wide edge.
 */
export const layings = ["front-top", "front-right", "left-top"] as const;
export type Laying = (typeof layings)[number];

/** Ways that turn at a corner or follow edges, which a fork's option draws on the box itself. */
export const detours = ["edges", "front", "top", "right"] as const;
export type Detour = (typeof detours)[number];

/** The parts: the box, the two faces laid flat, the button that draws the line, and a pair's own. */
export const cuboidPart = "cuboid";
export const flatPart = "flat";
export const wayPart = "way";
export const layingPart = (laying: Laying): string => `flat-${laying}`;
export const sidesPart = (laying: Laying): string => `sides-${laying}`;
export const squaresPart = (laying: Laying): string => `squares-${laying}`;

export interface Cuboid {
  readonly long: number;
  readonly wide: number;
  readonly high: number;
  /** Whether a learner lays its faces flat; a box that only stands where not. */
  readonly flat: boolean;
  /** What is written after a length on the box, "cm"; null where the scene gives none. */
  readonly unit: string | null;
  readonly label: string | null;
}

/**
 * How long the shortest way over the faces is, a whole number; the square of the way over one pair
 * of faces; and, for a step, a shortest way drawn, or the pairs laid flat with the way drawn.
 */
export type CuboidGoal =
  | { readonly shortest: true }
  | { readonly over: Laying }
  | { readonly best: true }
  | { readonly opened: readonly Laying[] };
export const cuboidGoals = ["shortest", "over", "best", "opened"] as const;

/** What a fork's option draws: a way that turns on the box, or a pair laid flat with its line. */
export type WaySupposed = { readonly along: Detour | Laying };
export const alongNames = [...detours, ...layings] as const;

export const isLaying = (value: unknown): value is Laying => layings.includes(value as Laying);

export const isWaySuppose = (value: unknown): value is WaySupposed =>
  isObject(value) && Object.keys(value).length === 1 && typeof value.along === "string";

/** A box, or undefined with every error it names. */
export function readCuboid(value: unknown, errors: SceneError[]): Cuboid | undefined {
  const path = "/cuboid";
  const before = errors.length;
  const o = object(value, path, errors, ["size"], ["flat", "unit", "label"]);
  if (o === undefined) return undefined;
  const at = pointer(path, "size");
  const [long, wide, high] = (array(o.size, at, errors, 3, 3) ?? []).map((n, i) =>
    integer(n, pointer(at, i), errors, 1, maxEdge),
  );
  if (o.flat !== undefined && o.flat !== true) {
    errors.push({ path: pointer(path, "flat"), message: "true" });
  }
  const unit =
    o.unit === undefined ? null : (readWords(o.unit, pointer(path, "unit"), errors) ?? null);
  if (unit !== null && [...unit].length > maxUnit) {
    errors.push({ path: pointer(path, "unit"), message: `${maxUnit} characters at most` });
  }
  const label =
    o.label === undefined ? null : (readWords(o.label, pointer(path, "label"), errors) ?? null);
  if (long === undefined || wide === undefined || high === undefined) return undefined;
  return errors.length > before
    ? undefined
    : { long, wide, high, flat: o.flat === true, unit, label };
}

/** The goal of the pairs opened, in the order the kind keeps them, or undefined with its errors. */
export function readOpened(value: unknown, errors: SceneError[]): CuboidGoal | undefined {
  const path = "/goal/opened";
  const before = errors.length;
  const items = array(value, path, errors, 1, layings.length) ?? [];
  items.forEach((item, i) => {
    const at = pointer(path, i);
    const laying = string(item, at, errors, layings, layings.join(", "));
    if (laying !== undefined && items.indexOf(item) < i) {
      errors.push({ path: at, message: "this pair of faces is given twice" });
    }
  });
  if (errors.length > before) return undefined;
  return { opened: layings.filter((laying) => items.includes(laying)) };
}

/**
 * The short sides of a pair's way: the edge the two faces share, and the two lengths that lie one
 * after another across it, the start corner's face first.
 */
export function sidesOf(
  { long, wide, high }: Pick<Cuboid, "long" | "wide" | "high">,
  laying: Laying,
): { readonly shared: number; readonly across: readonly [number, number] } {
  if (laying === "front-top") return { shared: long, across: [high, wide] };
  if (laying === "front-right") return { shared: high, across: [long, wide] };
  return { shared: wide, across: [high, long] };
}

/**
 * The two short sides as a learner reads them off the flat picture, the one along its foot first:
 * the shared edge where the top lies above the front, the two lengths where the faces lie side by
 * side, the right at the right of the front and the left at the left of the top.
 */
export function legsOf(
  box: Pick<Cuboid, "long" | "wide" | "high">,
  laying: Laying,
): readonly [number, number] {
  const { shared, across } = sidesOf(box, laying);
  const sum = across[0] + across[1];
  return laying === "front-top" ? [shared, sum] : [sum, shared];
}

/** The square of the way over a pair of faces. */
export function squareOver(box: Pick<Cuboid, "long" | "wide" | "high">, laying: Laying): number {
  const [foot, side] = legsOf(box, laying);
  return foot * foot + side * side;
}

/** The pairs over which the way is shortest: one, or those alike. */
export function shortestOver(box: Pick<Cuboid, "long" | "wide" | "high">): readonly Laying[] {
  const least = Math.min(...layings.map((laying) => squareOver(box, laying)));
  return layings.filter((laying) => squareOver(box, laying) === least);
}

/** The whole number a number is the square of, or null. */
export function rootOf(square: number): number | null {
  const root = Math.round(Math.sqrt(square));
  return root * root === square ? root : null;
}

export interface Crossed {
  readonly thing: string;
  readonly value: number;
  /** The square of the way over each pair of faces. */
  readonly witness: { readonly squares: Readonly<Record<Laying, number>> };
}

/** The square of the way over each pair of faces, by the pair. */
export const squaresOver = (box: Cuboid): Record<Laying, number> =>
  Object.fromEntries(layings.map((laying) => [laying, squareOver(box, laying)])) as Record<
    Laying,
    number
  >;

/** The card of a goal of a number of a box, or what the scene lacks. */
export function crossedOf(
  goal: CuboidGoal,
  box: Cuboid,
  cards: readonly Card[],
): Crossed | SceneError {
  const squares = squaresOver(box);
  const least = Math.min(...Object.values(squares));
  const value = "over" in goal ? squares[goal.over] : rootOf(least);
  if (value === null) {
    const message = `a shortest way of a whole number, its square not ${least}: ask the goal best`;
    return { path: "/cuboid/size", message };
  }
  const what = "over" in goal ? "the square of the way" : "the shortest way";
  const card = cardOf(cards, value, what);
  return "path" in card ? card : { thing: card.id, value, witness: { squares } };
}

/** What a goal of a step lacks: a box whose faces a learner lays flat. */
export const cuboidStepError = (box: Cuboid | null): SceneError | null =>
  box === null || box.flat
    ? null
    : { path: "/cuboid", message: 'the member "flat" is missing: the goal asks faces laid flat' };

/** Whether a value lists pairs of faces, each once and in their order. */
const isOpened = (value: unknown): value is readonly Laying[] =>
  Array.isArray(value) &&
  value.every(isLaying) &&
  JSON.stringify(value) === JSON.stringify(layings.filter((laying) => value.includes(laying)));

/**
 * Two faces laid flat or back, and the straight line between the two corners drawn or taken away.
 * The numbers of a pair laid flat stay beside those of the next, so that three are compared; the
 * line goes with the last pair laid back, since no plane is left to draw it on.
 */
export const unfolding: Mode = {
  start: ({ cuboid }) => (cuboid?.flat === true ? { opened: [], shown: null, way: false } : {}),
  holds({ cuboid }, { opened, shown, way }) {
    if (cuboid?.flat !== true) return true;
    if (!isOpened(opened) || typeof way !== "boolean") return false;
    if (opened.length === 0) return shown === null && !way;
    return isLaying(shown) && opened.includes(shown);
  },
  acts: {
    flat: {
      form: (value) => typeof value === "string",
      play({ cuboid }, state, value) {
        if (cuboid?.flat !== true) return refuse("op-not-in-scene");
        if (!isLaying(value)) return refuse("no-pair");
        const now = state.opened ?? [];
        if (state.shown !== value) {
          const opened = layings.filter((laying) => laying === value || now.includes(laying));
          return { ok: true, state: { ...state, opened, shown: value } };
        }
        const opened = now.filter((laying) => laying !== value);
        const shown = opened.at(-1) ?? null;
        const way = state.way === true && shown !== null;
        return { ok: true, state: { ...state, opened, shown, way } };
      },
    },
    way: {
      form: isTrue,
      play({ cuboid }, state) {
        if (cuboid?.flat !== true) return refuse("op-not-in-scene");
        if ((state.shown ?? null) === null) return refuse("not-flat");
        return { ok: true, state: { ...state, way: state.way !== true } };
      },
    },
  },
  moves: ({ cuboid }, state) =>
    cuboid?.flat === true
      ? [
          ...layings.map((laying) => ({ flat: laying })),
          ...((state.shown ?? null) === null ? [] : [{ way: true } as const]),
        ]
      : [],
  meets({ cuboid, goal }, state) {
    if (goal === null || cuboid === null) return null;
    if ("best" in goal) {
      return state.way === true && isLaying(state.shown)
        ? shortestOver(cuboid).includes(state.shown)
        : false;
    }
    if (!("opened" in goal)) return null;
    return state.way === true && JSON.stringify(state.opened) === JSON.stringify(goal.opened);
  },
};
