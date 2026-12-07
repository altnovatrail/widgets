// How a thing of balance is drawn on a pan and in its option, from its look alone: a bead, a shape,
// a card or a picture of the line's set as the line draws it; on a row of shapes, a shape with the
// number written in it, a number in figures and the "?". Nothing here names the DOM.

import type { Look, Picture } from "../../kinds/line/things.js";
import { type Drawn, words } from "../line/shapes.js";
import { bareShape, thingFigures } from "../line/thing.js";

/** What a place of a pan or an option shows: a thing's look. */
export type Shown = Look<Picture>;

/** The figures of what a place shows, in a square of 100 by 100. */
export const shownFigures = (shown: Shown): Drawn[] => thingFigures(shown);

/**
 * The size of a number written in a shape, in the square's units: 12 CSS px in a shape of 28, as
 * the brief writes it on a phone, and as much of a shape on an iPad.
 */
export const WRITTEN = 43;

/** The size of a number and of the "?" on a row, in the square's units. */
export const FIGURE = 72;

/** What an item of a row shows: a thing with the number written in it, or none; a number; the "?". */
export type RowShown =
  | { readonly look: Look<Picture>; readonly written: number | null }
  | { readonly number: number }
  | { readonly asked: true };

/**
 * The figures of an item of a row, in a square of 100 by 100: a shape with a number written in it
 * drops its colour's mark and takes the number in the mark's place, so the two never cross; any
 * other thing keeps its look, the number over its middle; a number is its figures and the "?" its
 * sign, with no card, as the task writes the row.
 */
export function rowFigures(shown: RowShown): Drawn[] {
  if ("asked" in shown) return [words("row-asked", 50, 50, FIGURE, "?")];
  if ("number" in shown) return [words("row-figure", 50, 50, FIGURE, String(shown.number))];
  const { look, written } = shown;
  if (written === null) return thingFigures(look);
  if ("shape" in look) {
    const { figure, at } = bareShape(look.shape, look.color);
    return [figure, words("written", at[0], at[1], WRITTEN, String(written))];
  }
  return [...thingFigures(look), words("written", 50, 50, WRITTEN, String(written))];
}
