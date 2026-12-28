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
// The button of the learner's own supposition waits for a place: a tap on it and then on a slot
// supposes the name there, the move assume, and so does a tap on it with a slot chosen; on it again
// it lets go; and while a supposition stands, a tap on it takes that back, the move drop.
// A place's picture, a head, a row, a column and a cell of the table take no tap: they are the
// pen's to mark. A fork's supposition is no tap. The arrows move a cursor along the targets, in
// order, and Enter or Space taps there. Nothing here names the DOM.
import type { Move, Scene } from "../../kinds/logic/kind.js";
import { boxPart, type WordId } from "../../kinds/logic/scene.js";
import type { Box, Point } from "../frame.js";
import { hitIn, tapIn } from "../panel.js";
import { ASSUME_PART, type Layout, slotPart } from "./layout.js";

/**
 * What a tap lands on: a slot a tap fills, by the member it stands for, the button of the
 * supposition, or an item among the options.
 */
export type Target = { readonly id: string; readonly box: Box } & (
  | { readonly slot: string }
  | { readonly button: true }
  | { readonly item: string }
);

/**
 * What a tap may land on, in the keys' order: the slots a tap fills, as the panel lays them, the
 * button of the supposition, then the items among the options.
 */
export function targets(scene: Scene, l: Layout): readonly Target[] {
  return [
    ...l.slots
      .filter((slot) => scene.fill === slot.group && !slot.given)
      .map((slot) => ({ id: slotPart(slot.of), box: slot.box, slot: slot.of })),
    ...(l.button === null ? [] : [{ id: ASSUME_PART, box: l.button.box, button: true as const }]),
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
 * What a tap does: the move it plays, if any; what is left chosen after it, a slot by its member or
 * the button of the supposition by its part, which no scene that has it names a slot by; and,
 * where the tap plays nothing, what the panel says — that a slot is chosen, that the name supposed
 * wants a place, why the item tapped goes in none, or that a slot comes first.
 */
export interface Tap {
  readonly move?: Move;
  readonly slot: string | null;
  readonly said?: Said;
}

/** What the panel says after a tap that plays nothing. */
export type Said = "picked" | "words" | "given" | "first" | "assume";

/**
 * What a tap on a target does, with a slot chosen, by its member, the button by its part, or none,
 * the item the state holds chosen, or none, and whether the learner's supposition stands.
 */
export function tapOn(
  scene: Scene,
  target: Target,
  slot: string | null,
  chosen: string | null = null,
  stands = false,
): Tap {
  if ("button" in target) {
    if (stands) return { move: { drop: {} }, slot: null };
    if (slot === null) return { slot: ASSUME_PART, said: "assume" };
    return slot === ASSUME_PART ? { slot: null } : { move: { assume: { at: slot } }, slot: null };
  }
  if (slot === ASSUME_PART) {
    return "slot" in target
      ? { move: { assume: { at: target.slot } }, slot: null }
      : { slot, said: "assume" };
  }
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
  stands = false,
): Tap | undefined {
  const target = tapIn(targets(scene, l), from, to);
  return target === undefined ? undefined : tapOn(scene, target, slot, chosen, stands);
}

/**
 * Whether the panel keeps a line under the row of options for what a tap that plays nothing says: where the
 * scene plays fill, and on a row, so that a fork's scene and the scene of its answer stand at one
 * height. Its room stays while nothing is said.
 */
export const saysUnder = (scene: Pick<Scene, "fill" | "row">): boolean =>
  scene.fill !== null || scene.row !== null;
