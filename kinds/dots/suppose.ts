// A supposition of a scene of dots: how an option of a fork reads the picture, laid over it for the
// learner to look at, which moves nothing and is no answer. On a plane figure it names the sides
// the option counts, those of the edge and the inner ones alike; on squared paper how it takes the
// halves; and on a text the sticks it moves, one after another, so that a sum two moves away shows
// both. No tap makes one: a handle does, or an option of a lesson's fork.
import { isObject } from "../../cores/json.js";
import type { Json } from "../../cores/kind.js";
import { type Digits, given, type Layout, moveStick } from "./digits.js";
import { type Plane, sideParts } from "./plane.js";
import { type HalvesAs, halvesAs, type Squares } from "./squares.js";

/** The most sticks a supposition moves: one more than the move a task asks, and one to spare. */
export const maxSupposed = 3;

/** A stick moved, by its two places. */
export type Moved = { readonly from: string; readonly to: string };

export type Supposed =
  | { readonly sides: readonly string[] }
  | { readonly halves: HalvesAs }
  | { readonly sticks: readonly Moved[] };

type Ground = {
  readonly plane: Plane | null;
  readonly squares: Squares | null;
  readonly digits: Digits | null;
};

/** The two places of a stick moved, where a value names them and nothing else. */
export function movedOf(value: unknown): { from: unknown; to: unknown } | undefined {
  const named = isObject(value) ? Object.keys(value) : [];
  return isObject(value) && named.length === 2 && named.every((n) => n === "from" || n === "to")
    ? { from: value.from, to: value.to }
    : undefined;
}

/** The text's sticks after those moved, from the text as given; or the code of the first refusal. */
export function supposedSticks(digits: Digits, sticks: readonly unknown[]): Layout | string {
  let layout = given(digits);
  for (const stick of sticks) {
    const moved = movedOf(stick);
    if (moved === undefined) return "not-a-move";
    const next = moveStick(digits, layout, moved.from, moved.to);
    if (!next.ok) return next.reason;
    layout = next.layout;
  }
  return layout;
}

/**
 * A supposition as a move gives it, or a state from outside the kind, its sides in the figure's
 * order; or the code of its refusal: of another form than the scene's ground takes, not-a-move, a
 * side the figure lacks, no-side, and a stick that cannot be moved so, the code of the move.
 */
export function supposition(ground: Ground, value: unknown): Supposed | string {
  if (!isObject(value) || Object.keys(value).length !== 1) return "not-a-move";
  const { sides, halves, sticks } = value;
  if (ground.plane !== null && Array.isArray(sides)) {
    if (sides.length === 0 || new Set(sides).size < sides.length) return "not-a-move";
    const named = sideParts(ground.plane).filter((part) => sides.includes(part));
    return named.length === sides.length ? { sides: named } : "no-side";
  }
  if (ground.squares !== null && halvesAs.includes(halves as HalvesAs)) {
    return { halves: halves as HalvesAs };
  }
  if (ground.digits !== null && Array.isArray(sticks)) {
    if (sticks.length === 0 || sticks.length > maxSupposed) return "not-a-move";
    const laid = supposedSticks(ground.digits, sticks);
    return typeof laid === "string"
      ? laid
      : { sticks: (sticks as Moved[]).map(({ from, to }) => ({ from, to })) };
  }
  return "not-a-move";
}

/** Whether two suppositions, each as the reading gives it, are one. */
export const sameSupposed = (a: Supposed | null, b: Supposed): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

/** A supposition as a state's JSON. */
export const supposedJson = (supposed: Supposed): Json => supposed as unknown as Json;
