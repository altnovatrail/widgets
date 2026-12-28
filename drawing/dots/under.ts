// What stands under a sheet cut apart, a triangle in its rectangle or a ring of points on the panel
// of dots: the line of a sum, and a button that lays a thing over the picture or takes it away — the
// parts drawn apart, the height. A button's words say what the next tap does, so they change with
// the state, and its box holds the longest of them in either language, so that it moves with
// neither. Nothing here names the DOM.
import type { Device } from "../cards/picture.js";
import type { Box, Point } from "../frame.js";
import { type Drawn, rect, words } from "../line/shapes.js";
import { wordsWidth } from "../line/words.js";
import { type Language, said } from "./text.js";

const LANGUAGES: readonly Language[] = ["en", "ru"];

/** The size of a button's words and its height, by the device. */
const BUTTON: Readonly<Record<Device, { readonly type: number; readonly height: number }>> = {
  phone: { type: 15, height: 36 },
  ipad: { type: 17, height: 44 },
};
/** The room each side of a button's words, and the room over it. */
const PAD = 14;
const ABOVE = 8;

/** The words of a button, by what the next tap does: lay the thing, or take it away. */
interface Faces {
  readonly lay: "pullApart" | "drawHeight";
  readonly take: "putTogether" | "takeHeight";
}

export interface LaidButton {
  readonly id: string;
  readonly box: Box;
  readonly faces: Faces;
  readonly type: number;
}

/** A button in the middle of the panel under a height. */
export function layButton(
  id: string,
  faces: Faces,
  on: Device,
  width: number,
  top: number,
): LaidButton {
  const { type, height } = BUTTON[on];
  const faced = LANGUAGES.flatMap((lang) => [said(lang)[faces.lay], said(lang)[faces.take]]);
  const wide = Math.ceil(Math.max(...faced.map((face) => wordsWidth(face, type)))) + 2 * PAD;
  return {
    id,
    box: { x: (width - wide) / 2, y: top + ABOVE, width: wide, height },
    faces,
    type,
  };
}

/** The words of a button at a state, the thing laid or not. */
export const buttonFace = ({ faces }: LaidButton, laid: boolean, lang: Language): string =>
  said(lang)[laid ? faces.take : faces.lay];

export function buttonFigures(button: LaidButton, laid: boolean, lang: Language): Drawn[] {
  const { x, y, width, height } = button.box;
  const face = buttonFace(button, laid, lang);
  return [
    rect("button", x, y, width, height, 10),
    words("button-face", x + width / 2, y + height / 2, button.type, face),
  ];
}

/** The line of a sum: its middle, the size of its words and the room they have. */
export interface SumLine {
  readonly at: Point;
  readonly size: number;
  readonly room: number;
}

/** How high the line of a sum is with the room over it. */
export const sumRoom = (size: number): number => size + 8;

/** The line of a sum in the middle of the panel under a height. */
export const laySum = (size: number, edge: number, width: number, top: number): SumLine => ({
  at: { x: width / 2, y: top + sumRoom(size) / 2 },
  size,
  room: width - 2 * edge,
});

/** A sum on its line, smaller where it is too long for the panel. */
export function sumWords(look: string, { at, size, room }: SumLine, sum: string): Drawn {
  const width = wordsWidth(sum, size);
  const fits = width <= room ? size : Math.floor((size * room) / width);
  return words(look, at.x, at.y, fits, sum);
}
