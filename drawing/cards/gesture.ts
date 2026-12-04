// What the learner's touch and keys mean on the panel of cards: a tap that starts and ends on the
// same card or option a tap chooses is the move that chooses it, or lets it go; the arrows move a
// cursor along what a tap chooses, in the scene's order, and Enter or Space taps there. Nothing
// here names the DOM.
import type { Move, Scene } from "../../kinds/cards/kind.js";
import type { Point } from "../frame.js";
import { hit, type Layout } from "./layout.js";

/** The move of a touch pressed at one point of the stage and lifted at another; none off a target. */
export function tap(l: Layout, from: Point, to: Point): Move | undefined {
  const id = hit(l, to);
  return id !== undefined && hit(l, from) === id ? { choose: id } : undefined;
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
  const id = scene.choosable[focus];
  return id === undefined ? undefined : { choose: id };
}
