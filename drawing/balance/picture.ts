// How a thing of balance is drawn on a pan and in its option, from its look alone: a bead, a shape,
// a card or a picture of the line's set as the line draws it; on a row of shapes, a shape with the
// number written in it, a small letter that stands for one, a number in figures and the "?"; where the
// learner weighs, a thing with its letter. Nothing here names the DOM.

import { letterOf, type ThingLook } from "../../kinds/balance/scene.js";
import type { Look, Picture } from "../../kinds/line/things.js";
import { reckon } from "../cards/picture.js";
import { type Drawn, words } from "../line/shapes.js";
import { bareShape, thingFigures } from "../line/thing.js";
import { spanOf, typeWithin } from "./rows.js";

/** What a place of a pan or an option shows: a thing's look. */
export type Shown = ThingLook;

/** The figures of what a place shows, in a square of 100 by 100; a letter is a row's alone. */
export const shownFigures = (shown: Shown): Drawn[] => {
  const letter = letterOf(shown);
  return letter === undefined ? thingFigures(shown as Look<Picture>) : [letterFigure(letter)];
};

/**
 * The size of a number written in a shape, in the square's units: 12 CSS px in a shape of 28, as
 * the brief writes it on a phone, and as much of a shape on an iPad.
 */
export const WRITTEN = 43;

/** The size of a number and of the "?" on a row, in the square's units. */
export const FIGURE = 72;

/**
 * The width the digits of a number may take, in the square's units: on a row nearly the whole square,
 * so that they stand clear of the "=" before them, and in a shape as much as its middle leaves them.
 */
const FIGURE_ROOM = 96;
const WRITTEN_ROOM = 72;

/**
 * What an item of a row shows: a thing with the number written in it, or none, `marked` a shape
 * that only its colour tells from another of the scene; a number; the "?".
 */
export type RowShown =
  | { readonly look: ThingLook; readonly written: number | null; readonly marked?: true }
  | { readonly number: number }
  | { readonly asked: true };

/** A letter that stands for a number, in the middle of the square, or small over what is written for it. */
const letterFigure = (letter: string, over = false): Drawn =>
  words("row-letter", 50, over ? 15 : 46, over ? 38 : FIGURE / Math.max(1, reckon(letter)), letter);

/** The size of the number written for a letter, under it, in the square's units. */
const UNDER = 54;

/** The size of the letter written on a thing alike, and the width it may take, in the square's units. */
const LETTER = 54;
const LETTER_ROOM = 84;

/** Where the letter stands on a picture whose middle is not its square's: in the ring's own hole. */
const LETTER_AT: Partial<Readonly<Record<Picture, readonly [number, number]>>> = { ring: [50, 64] };

/** Where the letter stands on any other thing. */
const MIDDLE = [50, 50] as const;

/** The figures of a thing alike with its letter over its middle, in a square of 100 by 100. */
export function letteredFigures(look: Look<Picture>, letter: string): Drawn[] {
  const { figures, at } =
    "shape" in look
      ? unmarked(look)
      : {
          figures: thingFigures(look),
          at: ("picture" in look ? LETTER_AT[look.picture] : undefined) ?? MIDDLE,
        };
  const size = Math.min(LETTER, LETTER_ROOM / reckon(letter));
  return [...figures, words("written", at[0] as number, at[1] as number, size, letter)];
}

/** A shape with no mark, and where a number is written in it. */
function unmarked(look: Extract<Look<Picture>, { readonly shape: unknown }>): {
  readonly figures: Drawn[];
  readonly at: readonly number[];
} {
  const { figure, at } = bareShape(look.shape, look.color);
  return { figures: [figure], at };
}

/**
 * The figures of an item of a row, in a square of 100 by 100: a shape with no mark of its colour,
 * since green's plus and blue's cross read as signs beside the row's "+" and "−", but for a shape
 * `marked`, which keeps it while no number is written in it; a number written in a shape in the
 * mark's place; any other thing in its look, the number over its middle; a letter as it is, small over
 * the number written for it; a number is its figures,
 * smaller at three digits, and past the square's sides from four up, where its item is as much wider,
 * and the "?" its sign, with no card, as the task writes the row.
 */
export function rowFigures(shown: RowShown): Drawn[] {
  if ("asked" in shown) return [words("row-asked", 50, 50, FIGURE, "?")];
  if ("number" in shown) {
    const size = typeWithin(shown.number, FIGURE_ROOM * spanOf(shown.number), FIGURE);
    return [words("row-figure", 50, 50, size, String(shown.number))];
  }
  const { look: seen, written, marked } = shown;
  const letter = letterOf(seen);
  if (letter !== undefined) {
    if (written === null) return [letterFigure(letter)];
    const size = typeWithin(written, FIGURE_ROOM, UNDER);
    return [letterFigure(letter, true), words("written", 50, 66, size, String(written))];
  }
  const look = seen as Look<Picture>;
  const bare = "shape" in look && !(marked === true && written === null);
  const { figures, at } = bare ? unmarked(look) : { figures: thingFigures(look), at: [50, 50] };
  if (written === null) return figures;
  const size = typeWithin(written, WRITTEN_ROOM, WRITTEN);
  return [...figures, words("written", at[0] as number, at[1] as number, size, String(written))];
}
