// What the pictures of two days and of a stream are laid with alike, in CSS pixels and with no DOM:
// what stands under the picture, the button of a move with the undo and reset beside it or a riddle's
// row of numbers; a text at either end of a line; and a part no narrower than a mark is drawn round.
import type { Box } from "../frame.js";
import { wordsWidth } from "../line/words.js";
import type { LaidPill } from "../panel.js";
import { type Roomed, roomed } from "./items.js";
import type { Numbered } from "./layout.js";
import type { LaidButton } from "./sidesLayout.js";

/** What stands under a picture, and where it ends. */
export interface Foot extends LaidButton {
  readonly options: readonly LaidPill<Numbered>[];
  readonly bottom: number;
}

/** What `lay` lays under a picture's end, a room over it; the picture's end where it lays nothing. */
export function footUnder(end: number, above: number, lay: (y: number) => Foot): Foot {
  const foot = lay(end + above);
  const none = foot.button === null && foot.options.length === 0;
  return none ? { ...foot, bottom: end } : foot;
}

/** The width a text is laid in, a little over what its faces take, so that none is squeezed. */
const takes = (text: string, size: number): number => wordsWidth(text, size) * 1.05 + 3;

/** The box of a text at the left end of a line or at its right, as wide as its words at most. */
export function sideBox(line: Box, size: number, text: string, at: "left" | "right"): Box {
  const width = Math.min(line.width, takes(text, size));
  return at === "left" ? { ...line, width } : { ...line, x: line.x + line.width - width, width };
}

/** A text at the left end of a line or at its right. */
export const aside = (
  look: string,
  line: Box,
  size: number,
  text: string,
  at: "left" | "right",
): Roomed => roomed(look, sideBox(line, size, text, at), size, text);

/** The box of a text about a middle, kept within the line. */
export function aboutBox(line: Box, size: number, text: string, middle: number): Box {
  const width = Math.min(line.width, takes(text, size));
  const most = line.x + line.width - width;
  return { ...line, x: Math.min(Math.max(middle - width / 2, line.x), most), width };
}

/** The least side of a part a mark is drawn round. */
const LEAST = 24;

/** A box no narrower than a mark is drawn round, about its middle. */
export const atLeast = (box: Box): Box => {
  const width = Math.max(LEAST, box.width);
  return { ...box, x: box.x - (width - box.width) / 2, width };
};
