// What a touch means on a line of gears, as moves of the operation turn: a tap on a gear chooses
// it, and a tap then on a way of the panel marks that way on it; a tap on the gear chosen lets it
// go; a way tapped with no gear chosen is word to tap a gear first. The rules judge each mark: the
// driver whose way the scene gives is chosen as any gear, and its mark is made and refused with
// their code. Nothing here names the DOM.
import type { Way } from "../../kinds/line/gears.js";
import type { Move } from "../../kinds/line/kind.js";
import type { Tapped } from "./gesture.js";
import type { Picture } from "./picture.js";

/** A mark of the way a gear turns. */
export const turnMove = (at: number, way: Way): Move => ({ turn: { at, way } });

/**
 * What a tap on a gear does, with the gear chosen, if any: the gear chosen tapped again is let go,
 * any other is chosen in its stead; nothing where the scene lets the learner mark no way.
 */
export function turnOnGear(shown: Picture, place: number, picked: number | undefined): Tapped {
  if (!shown.turn) return {};
  return picked === place ? { picked: null } : { picked: place };
}

/**
 * What a tap on a way of the panel does: with a gear chosen, the way marked on it and the gear let
 * go; with none, word to tap a gear first; nothing where the scene lets the learner mark no way.
 */
export function turnOnWay(shown: Picture, way: Way, picked: number | undefined): Tapped {
  if (!shown.turn) return {};
  return picked === undefined ? { pickFirst: true } : { move: turnMove(picked, way), picked: null };
}
