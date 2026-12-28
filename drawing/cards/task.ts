// A card of a task: its statement's text alone in a frame, its lines reckoned at the usual width of
// their letters, and the box of the card at an iPad's width and a phone's. Nothing here names the DOM.
import { wordsWidth } from "../line/words.js";
import {
  advance,
  BREAKS,
  CARD_SIZES,
  type Device,
  LEADING,
  RECKONED,
  reckon,
  TASK,
  type TextLine,
  wrap,
} from "./picture.js";

/**
 * How wide a text usually is, in its type's size, by the shares `wordsWidth` gives the letters; a
 * character of no class of letters, as a dash or an emoji, is reckoned at its widest.
 */
export function usual(text: string): number {
  return Array.from(text).reduce(
    (sum, c) => sum + (RECKONED.has(c) ? wordsWidth(c, 1) : advance(c)),
    0,
  );
}

/** A card of a task: its frame and its text's lines, from its top left corner. */
export interface TaskBox {
  readonly width: number;
  readonly height: number;
  readonly lines: readonly TextLine[];
}

/** A task's card's width, a large creature's card's at least. */
const taskWidth = (width: number, on: Device): number =>
  Math.max(width, CARD_SIZES[on].large.width);

/** The most lines a task's text takes on a phone's card beside others: past them the column is all breaks. */
const BESIDE_LINES = 3;

/**
 * Whether a task's card of a width, side by side with others, holds its text: breaks no word of it,
 * and on a phone, whose column holds two or three words, takes few lines, as "3 times" does. A sum
 * that would stand whole on a line is no such word: too wide for one, it breaks at its signs.
 */
export function holdsWords(text: string, width: number, on: Device): boolean {
  const { size, pad } = TASK[on].beside;
  const room = taskWidth(width, on) - 2 * pad;
  return (
    text.split(BREAKS).every((word) => reckon(word) * size <= room) &&
    (on === "ipad" || wrap(text, room, size, usual).length <= BESIDE_LINES)
  );
}

/**
 * The box of a card of a task as wide as the panel gives it, a large creature's card at least,
 * and as high as one with its ID, or as its text needs: the text alone, with no picture of it.
 * One of tasks laid one under another lies `across` the panel, as high as its text alone needs; one
 * of a group a tap chooses from, `picks`, keeps the room of the tag above its text. Its lines are
 * reckoned at the usual width of each letter, so a sentence fills its card, and the drawing squeezes
 * the line a wider face passes the room by: at the widest letters half of every line stood empty.
 */
export function taskBox(
  text: string,
  width: number,
  on: Device,
  across = false,
  picks = false,
): TaskBox {
  const { size, pad, tagged, least } = TASK[on][across ? "across" : "beside"];
  const wide = taskWidth(width, on);
  const height = size * LEADING;
  const top = picks ? tagged : pad;
  const room = wide - 2 * pad;
  const lines = wrap(text, room, size, usual).map((line, i) => ({
    look: "text" as const,
    text: line,
    x: pad,
    y: top + height * i + height / 2,
    size,
    room,
  }));
  return { width: wide, height: Math.max(least, top + pad + height * lines.length), lines };
}
