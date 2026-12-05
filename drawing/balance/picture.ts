// How a thing of balance is drawn on a pan and in its option, from its look alone: a bead, a shape,
// a card or a picture of the line's set as the line draws it, and a number on a pan as a card with
// its figures. Nothing here names the DOM.

import type { Look, Picture } from "../../kinds/line/things.js";
import type { Drawn } from "../line/shapes.js";
import { thingFigures } from "../line/thing.js";

/** What a place of a pan or an option shows: a thing's look, or a number laid on a pan. */
export type Shown = Look<Picture> | { readonly number: number };

/** The figures of what a place shows, in a square of 100 by 100. */
export function shownFigures(shown: Shown): Drawn[] {
  if ("number" in shown) return thingFigures({ card: shown.number, dots: false });
  return thingFigures(shown);
}
