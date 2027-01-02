// What the learner's touch and keys mean on the panel of balance: a tap that starts and ends on the
// same option or place of the row is a tap there, and what it plays depends on the place chosen. A
// tap on a place chooses it, and on the place chosen lets it go; a tap on a thing's option, with a
// place chosen, puts the thing there, the move order; with none, it supposes the thing on a fork,
// the move suppose, and chooses it elsewhere, the move choose; a tap on a word's option chooses it,
// but with a place chosen it puts nothing and says that a place takes a thing. Where the goal asks
// the chain, an option with no place chosen plays nothing and says to tap a place first, or says
// nothing while a lesson's step hides the row. A thing on a pan, a pan and a balance take no tap:
// they are the pen's to mark. On rows of shapes and numbers the targets and taps are
// rowGesture.ts's, on a scene of moves on the balances weighGesture.ts's, and
// where the learner weighs things alike trialGesture.ts's, and on a beam at the mean leverGesture.ts's; a number beside
// balances with no moves is chosen as one beside rows. The arrows move a cursor along the targets,
// in order, and Enter or Space taps there. Nothing here names the DOM.
import type { Move, Scene } from "../../kinds/balance/kind.js";
import { isLever } from "../../kinds/balance/leverKind.js";
import type { Box, Point } from "../frame.js";
import { hitIn, tapIn } from "../panel.js";
import type { Layout } from "./layout.js";
import { type LeverTarget, leverTargets } from "./leverGesture.js";
import { type RowTarget, rowTapOn, rowTargets } from "./rowGesture.js";
import { type TrialTarget, trialTargets } from "./trialGesture.js";
import { type WeighTarget, weighs, weighTargets } from "./weighGesture.js";

/**
 * What a tap lands on: an option, a thing's ID or a word, or a place of the row, from 1; on rows,
 * a copy of a shape, a row, the new one's button, or a number of the box.
 */
export type Target =
  | ({ readonly id: string; readonly box: Box } & (
      | { readonly option: string }
      | { readonly place: number }
    ))
  | RowTarget
  | WeighTarget
  | TrialTarget
  | LeverTarget;

/**
 * What a tap may land on, in the keys' order: the options, then the places of the row; on rows, the
 * shapes, then the numbers of the box; on a scene of moves on the balances, the things on the pans,
 * then the share pills; where the learner weighs, the things and the button; on a beam, the distances, the
 * buttons and the numbers; beside balances with no moves, the numbers that answer their count.
 */
export function targets(scene: Scene, l: Layout): readonly Target[] {
  if (l.rows !== null) return rowTargets(scene, l.rows);
  if (l.trial !== null) return trialTargets(l.trial);
  if (isLever(scene) && l.lever !== null) return leverTargets(l.lever);
  if (weighs(scene, l)) return weighTargets(l);
  return [
    ...l.numbers.map((n) => ({ id: n.id, box: n.box, number: n.n })),
    ...l.options.map((o) => ({ id: o.id, box: o.box, option: o.option })),
    ...(l.row?.places ?? []).map((p, i) => ({ id: p.id, box: p.box, place: i + 1 })),
  ];
}

/** The target under a point of the stage, if any. */
export const hit = (scene: Scene, l: Layout, p: Point): Target | undefined =>
  hitIn(targets(scene, l), p);

/**
 * What a tap does: the move it plays, if any, the place left chosen after it, on rows the shape
 * left chosen, and, where the tap plays nothing, what the panel says — that a place is chosen, that
 * a word goes on no place, that a shape is chosen, or that a shape comes first.
 */
export interface Tap {
  readonly move?: Move;
  readonly place: number | null;
  readonly shape?: string | null;
  readonly said?: "picked" | "word" | "shape" | "place" | "shapeFirst";
}

/**
 * What a tap on a target of options or rows does, with a place of the row chosen or none, on rows a
 * shape or none, and the row laid or hidden by a lesson's step.
 */
export function tapOn(
  scene: Scene,
  target: Exclude<Target, WeighTarget | TrialTarget | LeverTarget>,
  place: number | null,
  shape: string | null = null,
  laid = true,
): Tap {
  if (!("place" in target || "option" in target)) return rowTapOn(scene, target, shape);
  if ("place" in target) {
    return target.place === place ? { place: null } : { place: target.place, said: "picked" };
  }
  const thing = scene.things.has(target.option);
  if (place !== null) {
    return thing
      ? { move: { order: { at: place, thing: target.option } }, place: null }
      : { place, said: "word" };
  }
  if (thing && scene.suppose) return { move: { suppose: { thing: target.option } }, place: null };
  // The goal of the chain chooses no option: the tap says a place comes first, where one is laid.
  if (scene.chain !== null) return laid ? { place: null, said: "place" } : { place: null };
  return { move: { choose: target.option }, place: null };
}

/** The tap of a touch pressed at one point of the stage and lifted at another; none off a target. */
export function tap(
  scene: Scene,
  l: Layout,
  from: Point,
  to: Point,
  place: number | null,
  shape: string | null = null,
): Tap | undefined {
  const target = tapIn(targets(scene, l), from, to);
  if (target === undefined || "held" in target || "share" in target) return undefined;
  if ("alike" in target || "weigh" in target) return undefined;
  if ("written" in target || "writes" in target || "to" in target) return undefined;
  return tapOn(scene, target, place, shape, l.row !== null);
}
