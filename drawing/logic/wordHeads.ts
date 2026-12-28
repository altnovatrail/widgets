// The heads of columns whose things are known by words alone, days or shelves, in CSS pixels from
// a column's width: written across where every one of a list fits its column in two lines at a size
// a child reads, else every one of the list turned, read from the bottom up, so that a phone's
// column of 29 holds a day whole and the heads of one list look alike. Nothing here names the DOM.
import { partsOf, wordsOf } from "../cards/picture.js";
import { LEAST_NAME, wordsWidth } from "../line/words.js";
import type { Written } from "./layout.js";
import { evenLines, writeLines } from "./tellers.js";

/** The room each side of a head's words. */
const EDGE = 3;
/** The most lines of a head. */
const LINES = 2;

/** A head's words from its column's left and its own top, and the height they take. */
export interface WordHead {
  readonly height: number;
  readonly lines: readonly Written[];
}

/**
 * Words in two lines, split at the space that leaves the longer line shortest, or whole; a word longer
 * than `most` splits at the spaces that hold it too.
 */
function halved(text: string, size: number, most: number): readonly string[] {
  const parts = wordsOf(text).flatMap((word) =>
    partsOf(word, (part) => wordsWidth(part, size) <= most),
  );
  let best: readonly string[] = [parts.join(" ")];
  let longest = Number.POSITIVE_INFINITY;
  for (let i = 1; i < parts.length; i++) {
    const split = [parts.slice(0, i).join(" "), parts.slice(i).join(" ")];
    const wider = Math.max(...split.map((line) => wordsWidth(line, size)));
    if (wider < longest) [best, longest] = [split, wider];
  }
  return best;
}

/** The heads written across at the largest size at which each fits, or undefined where none does. */
function across(texts: readonly string[], column: number, type: number): WordHead[] | undefined {
  const room = column - 2 * EDGE;
  for (let size = type; size >= LEAST_NAME; size--) {
    const lines = texts.map((text) => evenLines(text, room, size));
    const fits = lines.every(
      (of) => of.length <= LINES && of.every((line) => wordsWidth(line, size) <= room),
    );
    if (!fits) continue;
    return lines.map((of) => {
      const height = of.length * (size + 2) + 2 * EDGE;
      const box = { x: EDGE, y: 0, width: room, height };
      return { height, lines: writeLines("name", of, box, size, size + 2) };
    });
  }
  return undefined;
}

/**
 * The heads of the words of one list in columns of a width, at most `type` high letters; turned, a
 * line is at most `most` long, and the drawing squeezes a longer one into it.
 */
export function wordHeads(
  texts: readonly string[],
  column: number,
  type: number,
  most: number,
): readonly WordHead[] {
  const flat = across(texts, column, type);
  if (flat !== undefined) return flat;
  const size = Math.max(LEAST_NAME, Math.min(type, Math.floor(column / LINES) - 2));
  return texts.map((text) => {
    const of = wordsWidth(text, size) <= most ? [text] : halved(text, size, most);
    const room = Math.min(most, Math.ceil(Math.max(...of.map((line) => wordsWidth(line, size)))));
    const height = room + 2 * EDGE;
    const first = column / 2 - ((of.length - 1) * (size + 1)) / 2;
    return {
      height,
      lines: of.map((line, i) => ({
        look: "name",
        at: { x: first + i * (size + 1), y: height / 2 },
        size,
        text: line,
        room,
        turned: true,
      })),
    };
  });
}
