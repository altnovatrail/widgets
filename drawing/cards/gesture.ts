// What the learner's touch and keys mean on the panel of cards: a tap that starts and ends on the
// same card or option a tap acts on is the move that chooses it, or lets it go, or, on an option
// that names a count, lays the count or takes it back; the arrows move a cursor along what a tap
// acts on, in the scene's order, and Enter or Space taps there. Nothing here names the DOM.
import type { Move, Scene } from "../../kinds/cards/kind.js";
import type { Point } from "../frame.js";
import { hit, type Layout } from "./layout.js";

/**
 * What a tap acts on, in the scene's order: the cards a tap chooses, then each option a tap
 * chooses or whose count it lays.
 */
export function targets(scene: Scene): readonly string[] {
  const options = new Set(scene.options.map((o) => o.id));
  const acted = new Set([...scene.choosable, ...scene.counters.map((c) => c.id)]);
  return [
    ...scene.choosable.filter((id) => !options.has(id)),
    ...scene.options.filter((o) => acted.has(o.id)).map((o) => o.id),
  ];
}

/** The move of a tap on what it acts on: the count an option names, else the choice of it. */
export function moveOf(scene: Scene, id: string): Move {
  const counter = scene.counters.find((c) => c.id === id);
  return counter === undefined ? { choose: id } : { count: counter.json };
}

/** What a touch pressed at one point of the stage and lifted at another acts on; none off a target. */
export function tapOn(l: Layout, from: Point, to: Point): string | undefined {
  const id = hit(l, to);
  return id !== undefined && hit(l, from) === id ? id : undefined;
}

/** The move of a touch pressed at one point of the stage and lifted at another; none off a target. */
export function tap(scene: Scene, l: Layout, from: Point, to: Point): Move | undefined {
  const id = tapOn(l, from, to);
  return id === undefined ? undefined : moveOf(scene, id);
}

/** Where a key moves the cursor among a count of targets, none for a key that does not move it. */
export function cursorStep(count: number, focus: number, key: string): number | undefined {
  if (count === 0) return undefined;
  if (key === "ArrowRight" || key === "ArrowDown") return Math.min(count - 1, focus + 1);
  if (key === "ArrowLeft" || key === "ArrowUp") return Math.max(0, focus - 1);
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return undefined;
}

/** The move of Enter or Space at the cursor: the tap on what it stands on. */
export function keyMove(scene: Scene, focus: number): Move | undefined {
  const id = targets(scene)[focus];
  return id === undefined ? undefined : moveOf(scene, id);
}
