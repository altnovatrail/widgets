// What the learner's touch and keys mean on the panel of logic: a tap that starts and ends on the
// same slot or item of Pip's box is a tap there, and what it plays depends on the slot chosen. A
// tap on a slot a tap fills — one of the line of pairs or under a place of the row, where the scene
// plays fill and gives the slot no member — chooses it, and on the slot chosen lets it go; a tap on
// an item of the box, with a slot chosen, puts the item there, the move fill, but for the words of
// an option and a member the scene gives, which go in no slot: the tap then plays nothing and says
// why; with none, it chooses the item, the move choose. A place's picture, a head, a row, a column
// and a cell of the table take no tap: they are the pen's to mark. A fork's supposition is no tap.
// The arrows move a cursor along the targets, in order, and Enter or Space taps there. Nothing here
// names the DOM.
import type { Move, Scene } from "../../kinds/logic/kind.js";
import { boxPart, type WordId } from "../../kinds/logic/scene.js";
import type { Box, Point } from "../frame.js";
import { type Layout, slotPart } from "./layout.js";

/** What a tap lands on: a slot a tap fills, by the member it stands for, or an item of Pip's box. */
export type Target = { readonly id: string; readonly box: Box } & (
  | { readonly slot: string }
  | { readonly item: string }
);

/**
 * What a tap may land on, in the keys' order: the slots a tap fills, as the panel lays them, then
 * the items of Pip's box.
 */
export function targets(scene: Scene, l: Layout): readonly Target[] {
  return [
    ...l.slots
      .filter((slot) => scene.fill === slot.group && !slot.given)
      .map((slot) => ({ id: slotPart(slot.of), box: slot.box, slot: slot.of })),
    ...l.items.map((item) => ({ id: boxPart(item.id), box: item.box, item: item.id })),
  ];
}

const inside = (p: Point, b: Box): boolean =>
  p.x >= b.x && p.x <= b.x + b.width && p.y >= b.y && p.y <= b.y + b.height;

/** The target under a point of the stage, if any. */
export function hit(scene: Scene, l: Layout, p: Point): Target | undefined {
  return targets(scene, l).find((t) => inside(p, t.box));
}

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
 * where the tap plays nothing, what the panel says — that a slot is chosen, or why the item tapped
 * goes in none.
 */
export interface Tap {
  readonly move?: Move;
  readonly slot: string | null;
  readonly said?: "picked" | "words" | "given";
}

/** What a tap on a target does, with a slot chosen, by its member, or none. */
export function tapOn(scene: Scene, target: Target, slot: string | null): Tap {
  if ("slot" in target) {
    return target.slot === slot ? { slot: null } : { slot: target.slot, said: "picked" };
  }
  if (slot === null) return { move: { choose: target.item }, slot: null };
  const why = kept(scene, target.item);
  if (why !== undefined) return { slot, said: why };
  return { move: { fill: { at: slot, thing: target.item } }, slot: null };
}

/** The tap of a touch pressed at one point of the stage and lifted at another; none off a target. */
export function tap(
  scene: Scene,
  l: Layout,
  from: Point,
  to: Point,
  slot: string | null,
): Tap | undefined {
  const target = hit(scene, l, to);
  return target !== undefined && hit(scene, l, from)?.id === target.id
    ? tapOn(scene, target, slot)
    : undefined;
}
