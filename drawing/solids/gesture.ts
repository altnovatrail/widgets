// What the learner's touch and keys mean on the panel of solids: a tap that starts and ends on the
// same target is a tap there. A tap on a square of a grid to paint paints it, or empties it; on a
// place of a wall puts a cube on its tower; on a square of the plan's ground chooses it, and on the
// square chosen lets it go; on a thing among the options, with a square of the plan chosen, writes the
// card's number there, the move fill, where a tower may be that high, and else plays nothing and
// says so; with none chosen, it chooses the thing, the move choose, but where the goal is the plan,
// whose cards are written and never chosen, it says to tap a square first. A tower, a cube, a view
// given or asked, a square off the ground, a die and a flat face take no tap: they are the pen's to
// mark. A look and a supposition are no tap. The arrows move a cursor along the targets, in order,
// and Enter or Space taps there. Where the panel lays the plan, keeps its room or lays a wall, why
// a tap wrote nothing stands on a line under it. Nothing here names the DOM.
import type { Move } from "../../kinds/solids/kind.js";
import { planMost, type Scene } from "../../kinds/solids/scene.js";
import type { Box, Point } from "../frame.js";
import { tapIn } from "../panel.js";
import type { Layout } from "./layout.js";

/** What a tap lands on, by its part. */
export type Target = { readonly id: string; readonly box: Box } & (
  | { readonly paint: true }
  | { readonly square: string }
  | { readonly tower: string }
  | { readonly thing: string; readonly number: number | null }
);

/**
 * What a tap may land on, in the keys' order: the squares of each grid to paint, in its view's
 * order; the squares of the plan's ground; the places of a wall; the things among the options shown.
 */
export function targets(scene: Scene, l: Layout): readonly Target[] {
  const out: Target[] = [];
  for (const v of l.views) {
    if (!("paint" in v.view)) continue;
    for (const q of v.laid.squares) out.push({ id: q.id, box: q.box, paint: true });
  }
  for (const q of l.plan?.squares ?? []) {
    if (q.ground) out.push({ id: q.id, box: q.box, square: q.square });
  }
  for (const place of l.wall?.laid.places ?? []) {
    out.push({ id: place.id, box: place.box, tower: place.id });
  }
  // A thing a lesson's step hides is not laid, and takes no tap.
  for (const t of l.box?.things ?? []) {
    const thing = scene.box.find((b) => b.id === t.thing);
    const number = thing !== undefined && "number" in thing ? thing.number : null;
    out.push({ id: t.id, box: t.box, thing: t.thing, number });
  }
  return out;
}

/**
 * What a tap does: the move it plays, if any, the square of the plan left chosen after it, and,
 * where the tap plays nothing, what the panel says — that a square is chosen, that no tower is as
 * high as the card, that the thing is no card of a tower's height, or that a square of the plan
 * comes first.
 */
export interface Tap {
  readonly move?: Move;
  readonly square: string | null;
  readonly said?: "picked" | "height" | "card" | "first";
  /** The most a square of the plan may be written, which the words of a card refused name. */
  readonly most?: number;
}

/** What a tap on a target does, with a square of the plan chosen, by its tower's part, or none. */
export function tapOn(scene: Scene, target: Target, square: string | null): Tap {
  if ("paint" in target) return { move: { paint: target.id }, square: null };
  if ("tower" in target) return { move: { add: target.tower }, square: null };
  if ("square" in target) {
    return target.square === square ? { square: null } : { square: target.square, said: "picked" };
  }
  const n = target.number;
  if (square !== null) {
    // A thing that is no card of a number, or of 0, is no tower's height either.
    const most = planMost(scene);
    if (n === null || n < 1) return { square, said: "card", most };
    if (n > most) return { square, said: "height", most };
    return { move: { fill: { at: square, number: n } }, square: null };
  }
  if (scene.goal !== null && "plan" in scene.goal) return { square: null, said: "first" };
  return { move: { choose: target.thing }, square: null };
}

/** The tap of a touch pressed at one point of the panel and lifted at another; none off a target. */
export function tap(
  scene: Scene,
  l: Layout,
  from: Point,
  to: Point,
  square: string | null,
): Tap | undefined {
  const target = tapIn(targets(scene, l), from, to);
  return target === undefined ? undefined : tapOn(scene, target, square);
}

/**
 * Whether the panel keeps a line under it for why a tap wrote nothing: where it lays the plan or
 * keeps its room, so the plan's scene and the scene before it are alike in height, and where a
 * wall's tower may be full.
 */
export const refusesTap = (scene: Scene): boolean =>
  scene.plan || scene.room.includes("plan") || scene.wall !== null;

/** Whether what a tap said is why it wrote nothing: the rules' refusal, or the panel's own. */
export const tapRefused = (tap: Tap, refused: string | null): boolean =>
  refused !== null || tap.said === "height" || tap.said === "card" || tap.said === "first";
