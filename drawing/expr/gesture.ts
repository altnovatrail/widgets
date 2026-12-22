// What the learner's touch and keys mean on the panel of expr: a tap that starts and ends on the same
// place to fill or card of the row of options is a tap there, and what it plays depends on the place chosen.
// A tap on a place to fill — a tile left empty or asked, the box asked, an empty turned box —
// chooses it, and on the place chosen lets it go; a tap on a card, with a place chosen, puts the card
// there, the move fill, where the place takes it — the card the place holds already, tapped again,
// takes it off, the fill's own rule, which a lesson's words teach —, and else plays nothing and
// says what the place takes, on the line under the panel; with none, it chooses the card, the move choose. A given tile or box takes no tap: it is the
// pen's to mark, and so is a place no card of the box fits. A fork's supposition is no tap. The
// arrows move a cursor along the targets, in order, and Enter or Space taps there. Nothing here
// names the DOM.
import type { Card } from "../../kinds/expr/chain.js";
import type { Move } from "../../kinds/expr/kind.js";
import type { Place, Scene } from "../../kinds/expr/scene.js";
import type { Box, Point } from "../frame.js";
import { hitIn, tapIn } from "../panel.js";
import type { Layout } from "./layout.js";

/** What a tap lands on: a place to fill, by its part, or a card among the options. */
export type Target = { readonly id: string; readonly box: Box } & (
  | { readonly place: Place }
  | { readonly card: Card }
);

/** Whether a place takes a card: a number on a tile, an operation on a box. */
export const takes = (place: Place, card: Card): boolean =>
  place.takes === "number" ? typeof card === "number" : typeof card === "string";

/**
 * Whether a tap on a scene may be refused, on the line under the panel that only such a scene keeps:
 * whether a place that some card of the box fits is one another card of it does not, as a box of
 * numbers and operations has. By the scene alone, so a step that hides cards keeps the line too and
 * the panel stays as tall.
 */
export const refusesTap = (scene: Scene): boolean =>
  scene.mode === "chain" &&
  scene.places.some(
    (place) =>
      scene.box.some((card) => takes(place, card)) && scene.box.some((card) => !takes(place, card)),
  );

/**
 * What a tap may land on, in the keys' order: the places to fill that a card of the box fits, along
 * the chain and then the turned machine, then the cards of the box; a turned box or a card the
 * lesson's step hides, which the layout does not lay, is none, nor a place that only a hidden card
 * fits.
 */
export function targets(scene: Scene, l: Layout): readonly Target[] {
  if (scene.mode !== "chain") return [];
  const boxes = new Map([...l.tiles, ...l.ops, ...l.turned].map((p) => [p.id, p.box] as const));
  return [
    ...scene.places.flatMap((place) => {
      const box = boxes.get(place.part);
      return box !== undefined && l.cards.some((c) => takes(place, c.card))
        ? [{ id: place.part, box, place }]
        : [];
    }),
    ...l.cards.map((c) => ({ id: c.id, box: c.box, card: c.card })),
  ];
}

/** The target under a point of the stage, if any. */
export const hit = (scene: Scene, l: Layout, p: Point): Target | undefined =>
  hitIn(targets(scene, l), p);

/**
 * What a tap does: the move it plays, if any, the place left chosen after it, and, where the tap
 * plays nothing, what the panel says — that a place is chosen, or what the place chosen takes.
 */
export interface Tap {
  readonly move?: Move;
  readonly place: string | null;
  readonly said?: "picked" | "number" | "op";
}

/** What a tap on a target does, with a place chosen, by its part, or none. */
export function tapOn(scene: Scene, target: Target, place: string | null): Tap {
  if ("place" in target) {
    return target.id === place ? { place: null } : { place: target.id, said: "picked" };
  }
  const chosen = scene.mode === "chain" ? scene.places.find((p) => p.part === place) : undefined;
  if (chosen === undefined) return { move: { choose: target.card }, place: null };
  if (!takes(chosen, target.card)) return { place: chosen.part, said: chosen.takes };
  return { move: { fill: { at: chosen.part, card: target.card } }, place: null };
}

/** The tap of a touch pressed at one point of the stage and lifted at another; none off a target. */
export function tap(
  scene: Scene,
  l: Layout,
  from: Point,
  to: Point,
  place: string | null,
): Tap | undefined {
  const target = tapIn(targets(scene, l), from, to);
  return target === undefined ? undefined : tapOn(scene, target, place);
}
