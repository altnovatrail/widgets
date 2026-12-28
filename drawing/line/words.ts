// How much room the scene's own words take on the stage of line, worked out with no DOM: a name under
// its picture and the words of the option "It cannot be told" in their cell of the row of options. The
// layout knows no face, so it reckons a text's width from its characters at the shares of an em
// the system's sans-serif faces give them; the module with the document squeezes a text whose face
// runs wider than the reckoning into the same room, so no word ever passes it.
import { HOLDING } from "../cards/picture.js";

/** The size of a name under its picture, and the least it shrinks to where its slot is narrow. */
export const NAME = 12;
export const LEAST_NAME = 9;
/** The room between a thing's bottom and its name, and between the name and what lies under it. */
export const NAME_GAP = 2;
export const NAME_AFTER = 3;

/** The words of "It cannot be told": their size, the room each side of them, and the widest cell. */
export const UNTOLD = { size: 12, pad: 8, most: 112 } as const;

// Shares of an em: the narrow letters, the wide ones, the other capitals and every other character.
const NARROW = new Set([..."iljI.,:;'!| -()[]", ...HOLDING]);
const SLIM = new Set([..."frt"]);
const WIDE = new Set([..."mwMWмшщжюыМШЩЖЮЫ@%"]);
const share = (c: string): number => {
  if (NARROW.has(c)) return 0.28;
  if (SLIM.has(c)) return 0.35;
  if (WIDE.has(c)) return 0.85;
  return c === c.toLowerCase() ? 0.55 : 0.68;
};

/** The width a text takes at a size, in CSS px, as the system's sans-serif faces lay it. */
export function wordsWidth(text: string, size: number): number {
  let ems = 0;
  for (const c of text) ems += share(c);
  return ems * size;
}

/**
 * The size a name is written at within a room: `NAME`, or the larger size a wider panel writes its
 * names at, where it fits, else as much smaller as it needs, down to `LEAST_NAME`, past which the
 * drawing squeezes it into the room.
 */
export function nameSize(name: string, room: number, size: number = NAME): number {
  const width = wordsWidth(name, size);
  if (width <= room) return size;
  return Math.max(LEAST_NAME, Math.floor((size * room) / width));
}

/**
 * The words of the option "It cannot be told" in their cell: on one line where they and `pad` each
 * side fit `most`, the cell as wide as that; else on two lines, split at the space that leaves the
 * longer line shortest, the cell `most` wide. Words with no space stay one line in a cell of
 * `most`, squeezed by the drawing. A panel that writes its names larger gives its own size, and
 * `most` grows with it.
 */
export function untoldCell(
  words: string,
  size: number = UNTOLD.size,
): {
  readonly lines: readonly string[];
  readonly width: number;
} {
  const most = (UNTOLD.most * size) / UNTOLD.size;
  const one = wordsWidth(words, size) + 2 * UNTOLD.pad;
  if (one <= most) return { lines: [words], width: Math.ceil(one) };
  let best: [string, string] | undefined;
  let longest = Number.POSITIVE_INFINITY;
  for (let i = words.indexOf(" "); i >= 0; i = words.indexOf(" ", i + 1)) {
    const split: [string, string] = [words.slice(0, i).trimEnd(), words.slice(i + 1).trimStart()];
    if (split[0] === "" || split[1] === "") continue;
    const wider = Math.max(...split.map((line) => wordsWidth(line, size)));
    if (wider < longest) [best, longest] = [split, wider];
  }
  return { lines: best ?? [words], width: most };
}
