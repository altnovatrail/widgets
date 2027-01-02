// What the pictures of tree's modes of equal cases share, with no DOM: a picture bound to its scene
// and the panel's width, which says what a state draws, names and takes; what of a state a picture
// reads; and the room under it, one line for a count's working and one row of buttons, both kept
// from the start, so that no state moves anything.

import { casesHeld, supposedIn, type WithCases } from "../../kinds/tree/cases.js";
import type { CasesClaim, CasesState } from "../../kinds/tree/casesForms.js";
import type { Move, State } from "../../kinds/tree/kind.js";
import type { Device } from "../cards/picture.js";
import type { Fitted } from "../cells/alonePicture.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import { rect, words } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { footAt, LINE, lineFigure } from "./board.js";
import type { LaidOption } from "./layout.js";
import type { Language } from "./text.js";

/** What a picture draws now: what the state holds, what a fork's option supposes, and the answer. */
export interface Now {
  readonly held: CasesState;
  readonly supposed: CasesClaim | null;
  /** Whether the tutor shows the answer. */
  readonly answered: boolean;
  readonly lang: Language;
}

export interface CaseTap {
  readonly id: string;
  readonly box: Box;
  readonly move: Move;
}

/** A picture laid on a panel of a width. */
export interface CasesPicture {
  readonly height: number;
  /** The pictures no state changes, laid over the figures. */
  readonly stamps: readonly Stamp[];
  figures(now: Now): readonly Fitted[];
  parts(now: Now): readonly StagePart[];
  taps(now: Now): readonly CaseTap[];
}

/** The panel laid for a scene of equal cases. */
export interface CasesLayout {
  readonly device: Device;
  readonly width: number;
  readonly height: number;
  readonly figures: readonly [];
  /** None: these modes lay no option. */
  readonly options: readonly LaidOption[];
  /** None: a picture's own lie over its cells. */
  readonly stamps: readonly Stamp[];
  readonly picture: CasesPicture;
}

export const nowOf = (
  { cases }: WithCases,
  state: State,
  lang: Language,
  answered = false,
): Now => ({
  held: casesHeld(cases, state),
  supposed: supposedIn(cases, state),
  answered,
  lang,
});

/** The room under a picture: the line, and the row of buttons, where it has any. */
export interface Under {
  readonly line: Box;
  readonly row: number;
  readonly height: number;
}

/** The room of the buttons under a picture, and round the picture, in CSS px. */
export const ROOM: Readonly<
  Record<Device, { edge: number; above: number; button: number; size: number }>
> = {
  phone: { edge: 4, above: 5, button: 34, size: 15 },
  ipad: { edge: 12, above: 10, button: 46, size: 19 },
};

/** The line and the row of buttons under a picture that ends at a height. */
export function underAt(bottom: number, width: number, on: Device, buttons: boolean): Under {
  const { edge, above, button } = ROOM[on];
  const line = footAt(bottom + above, width, on);
  const row = line.y + LINE[on].height + above;
  return { line, row, height: (buttons ? row + button : line.y + LINE[on].height) + edge };
}

/** A count's working in the line's room: a claim's in the ink, the answer's in green. */
export const workingAt = (
  box: Box,
  text: string | null,
  on: Device,
  answered: boolean,
): readonly Fitted[] =>
  text === null ? [] : [lineFigure(`claim${answered ? " shown" : ""}`, box, text, on)];

/** A button under a picture; quiet where a tap on it does nothing now. */
export const buttonAt = (box: Box, text: string, size: number, quiet = false): Fitted[] => [
  rect(`button${quiet ? " quiet" : ""}`, box.x, box.y, box.width, box.height, box.height / 2),
  {
    ...words(
      `button-face${quiet ? " quiet" : ""}`,
      box.x + box.width / 2,
      box.y + box.height / 2,
      size,
      text,
    ),
    room: box.width - Math.min(size, box.width / 3),
  },
];

/** A text in the middle of a box, squeezed into its width. */
export const faceIn = (look: string, b: Box, size: number, text: string): Fitted => ({
  ...words(look, b.x + b.width / 2, b.y + b.height / 2, size, text),
  room: b.width,
});

/** A box a little larger, or smaller, on every side. */
export const grownBy = (b: Box, by: number): Box => ({
  x: b.x - by,
  y: b.y - by,
  width: b.width + 2 * by,
  height: b.height + 2 * by,
});

export const boxFigure = (look: string, b: Box, r: number): Fitted =>
  rect(look, b.x, b.y, b.width, b.height, r);

/** The box round several. */
export function around(boxes: readonly Box[]): Box {
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  const right = Math.max(...boxes.map((b) => b.x + b.width));
  const bottom = Math.max(...boxes.map((b) => b.y + b.height));
  return { x, y, width: right - x, height: bottom - y };
}
