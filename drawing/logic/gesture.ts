// What the learner's touch and keys mean on the panel of logic: a tap that starts and ends on the
// same slot or item of the row of options is a tap there, and what it plays depends on the slot chosen. A
// tap on a slot a tap fills — one of the line of pairs or under a place of the row, where the scene
// plays fill and gives the slot no member — chooses it, and on the slot chosen lets it go; a tap on
// an item of the box, with a slot chosen, puts the item there, the move fill, but for the words of
// an option and a member the scene gives, which go in no slot: the tap then plays nothing and says
// why. With no slot chosen, a tap on an item chooses it, the move choose, where the scene plays no
// fill; where it plays fill, it chooses only the words of an option, an answer, and lets go the
// item chosen, and any other tap plays nothing and says to tap a slot first, or that a member the
// scene gives goes in none, so that a lesson's step that waits on the line of pairs never gets a
// name or a thing chosen.
// A place's picture, a head, a row, a column and a cell of the table take no tap: they are the
// pen's to mark. A fork's supposition is no tap. The arrows move a cursor along the targets, in
// order, and Enter or Space taps there. Nothing here names the DOM.
import type { Move, Scene } from "../../kinds/logic/kind.js";
import { boxPart, type WordId } from "../../kinds/logic/scene.js";
import type { Box, Point } from "../frame.js";
import { hitIn, tapIn } from "../panel.js";
import { type Layout, slotPart } from "./layout.js";

/** What a tap lands on: a slot a tap fills, by the member it stands for, or an item among the options. */
export type Target = { readonly id: string; readonly box: Box } & (
  | { readonly slot: string }
  | { readonly item: string }
);

/**
 * What a tap may land on, in the keys' order: the slots a tap fills, as the panel lays them, then
 * the items among the options.
 */
export function targets(scene: Scene, l: Layout): readonly Target[] {
  return [
    ...l.slots
      .filter((slot) => scene.fill === slot.group && !slot.given)
      .map((slot) => ({ id: slotPart(slot.of), box: slot.box, slot: slot.of })),
    ...l.items.map((item) => ({ id: boxPart(item.id), box: item.box, item: item.id })),
  ];
}

/** The target under a point of the stage, if any. */
export const hit = (scene: Scene, l: Layout, p: Point): Target | undefined =>
  hitIn(targets(scene, l), p);

/**
 * Why an item of the box goes in no slot: the words of an option answer and are no member, and a
 * member of a pair the scene gives stays where the scene laid it; undefined where it goes in one.
 */
export function kept(scene: Scene, item: string): "words" | "given" | undefined {
  if (scene.words.has(item as WordId)) return "words";
  return scene.given.has(item) || [...scene.given.values()].includes(item) ? "given" : undefined;
}

/**
 * What a tap does: the move it plays, if any, the slot left chosen after it, by its member, and,
 * where the tap plays nothing, what the panel says — that a slot is chosen, why the item tapped
 * goes in none, or that a slot comes first.
 */
export interface Tap {
  readonly move?: Move;
  readonly slot: string | null;
  readonly said?: Said;
}

/** What the panel says after a tap that plays nothing. */
export type Said = "picked" | "words" | "given" | "first";

/**
 * What a tap on a target does, with a slot chosen, by its member, or none, and the item the state
 * holds chosen, or none.
 */
export function tapOn(
  scene: Scene,
  target: Target,
  slot: string | null,
  chosen: string | null = null,
): Tap {
  if ("slot" in target) {
    return target.slot === slot ? { slot: null } : { slot: target.slot, said: "picked" };
  }
  const why = kept(scene, target.item);
  if (slot === null && (scene.fill === null || why === "words" || chosen === target.item)) {
    return { move: { choose: target.item }, slot: null };
  }
  if (why !== undefined) return { slot, said: why };
  if (slot === null) return { slot, said: "first" };
  return { move: { fill: { at: slot, thing: target.item } }, slot: null };
}

/** The tap of a touch pressed at one point of the stage and lifted at another; none off a target. */
export function tap(
  scene: Scene,
  l: Layout,
  from: Point,
  to: Point,
  slot: string | null,
  chosen: string | null = null,
): Tap | undefined {
  const target = tapIn(targets(scene, l), from, to);
  return target === undefined ? undefined : tapOn(scene, target, slot, chosen);
}

/**
 * Whether the panel keeps a line under the row of options for what a tap that plays nothing says: where the
 * scene plays fill, and on a row, so that a fork's scene and the scene of its answer stand at one
 * height. Its room stays while nothing is said.
 */
export const saysUnder = (scene: Pick<Scene, "fill" | "row">): boolean =>
  scene.fill !== null || scene.row !== null;
