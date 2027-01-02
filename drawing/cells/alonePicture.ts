// What the pictures that take the whole flat panel of cells are made of: a picture bound to its
// parameters and the panel's width, the buttons of words under it, and a text that is told the room
// it has, so that a face wider than reckoned is squeezed into it.
import type { Move } from "../../kinds/cells/kind.js";
import type { State } from "../../kinds/cells/sheet.js";
import type { Device } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { type Drawn, rect, words } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import type { Language } from "./text.js";

/** A figure, and the room a text of it has, where it has to stay within one. */
export type Fitted = Drawn & { readonly room?: number };

/** The room round a picture on the panel. */
export interface Margins {
  readonly top: number;
  readonly edge: number;
  readonly gap: number;
  readonly bottom: number;
}

/** What a tap lands on: a part, and the move it plays. */
export interface PictureTarget {
  readonly id: string;
  readonly box: Box;
  readonly plays: Move;
}

/** The state a motion leaves, and the share of it that has run. */
export interface From {
  readonly state: State;
  readonly share: number;
}

/** A picture laid on a panel of a width: where it ends, and what a state draws, names and takes. */
export interface AlonePicture {
  readonly bottom: number;
  shown(state: State, lang: Language, from?: From): readonly Fitted[];
  parts(state: State, lang: Language): readonly StagePart[];
  /** What a tap may land on; at the scene's start where no state is given. */
  targets(state?: State): readonly PictureTarget[];
}

/** How wide a text is reckoned with no face at hand: a letter a little over half its type. */
export const reckoned = (text: string, type: number): number => text.length * type * 0.56;

/** A text centred in a box, squeezed into its width. */
export const said = (look: string, b: Box, type: number, text: string): Fitted => ({
  ...words(look, b.x + b.width / 2, b.y + b.height / 2, type, text),
  room: b.width,
});

/** The sizes of a button of words, in CSS px. */
const BUTTON: Readonly<Record<Device, { tall: number; type: number; pad: number; gap: number }>> = {
  phone: { tall: 34, type: 14, pad: 10, gap: 8 },
  ipad: { tall: 44, type: 18, pad: 18, gap: 14 },
};

/** Buttons of words side by side: their boxes and the size of their type. */
export interface ButtonRow {
  readonly boxes: readonly Box[];
  readonly type: number;
  readonly bottom: number;
}

/**
 * Buttons of words in a row, centred on the panel, each as wide as the longest text it may say in
 * any state and language, so that none moves as its words change. Where they pass the panel's width
 * they share it by their lengths.
 */
export function buttonRow(
  texts: readonly (readonly string[])[],
  width: number,
  y: number,
  on: Device,
  edge: number,
): ButtonRow {
  const { tall, type, pad, gap } = BUTTON[on];
  const wide = texts.map((all) => Math.max(...all.map((text) => reckoned(text, type))) + 2 * pad);
  const room = width - 2 * edge - (texts.length - 1) * gap;
  const whole = wide.reduce((sum, w) => sum + w, 0);
  const share = Math.min(1, room / whole);
  let x = (width - whole * share - (texts.length - 1) * gap) / 2;
  const boxes = wide.map((w): Box => {
    const box = { x: Math.round(x), y, width: Math.floor(w * share), height: tall };
    x += w * share + gap;
    return box;
  });
  return { boxes, type, bottom: y + tall };
}

/** A button as it is drawn: faint where its move is refused now, marked where it is the one chosen. */
export function button(
  b: Box,
  type: number,
  text: string,
  look: "" | "off" | "chosen" = "",
): readonly Fitted[] {
  const own = look === "" ? "" : ` ${look}`;
  return [
    rect(`pic-button${own}`, b.x, b.y, b.width, b.height, 10),
    said(`pic-button-words${own}`, { ...b, x: b.x + 4, width: b.width - 8 }, type, text),
  ];
}
