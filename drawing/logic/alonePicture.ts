// What the pictures of logic that take the whole panel are made of — ties between tellers, the cases
// a sentence heard crosses out —: a picture bound to its scene and the panel's width, what a tap on
// it plays, and the lines under it a supposition of a fork writes, whose room stays. Its buttons of
// words and a text squeezed into its room are those of the pictures of cells.
import type { Move, State } from "../../kinds/logic/kind.js";
import type { Device } from "../cards/picture.js";
import { type Fitted, type Margins, said } from "../cells/alonePicture.js";
import type { Box } from "../frame.js";
import type { Aimed, StagePart } from "../panel.js";
import type { Language } from "./text.js";

/** What a tap on a picture lands on, and the move it plays. */
export interface PictureTarget extends Aimed {
  readonly plays: Move;
}

/** What a picture is drawn from beside its scene. */
export interface PictureView {
  readonly state: State;
  readonly lang: Language;
  /** Whether the state is the solver's, which a showing lays, not the learner's. */
  readonly shown?: boolean;
}

/** A picture laid on a panel of a width: where it ends, and what a state draws, names and takes. */
export interface AlonePicture {
  readonly bottom: number;
  shown(view: PictureView): readonly Fitted[];
  parts(view: PictureView): readonly StagePart[];
  targets(view: PictureView): readonly PictureTarget[];
}

/** What a picture is laid by: the panel, the room round it and what a lesson's step hides. */
export interface PictureRoom {
  readonly width: number;
  readonly on: Device;
  readonly margins: Margins;
  readonly hidden: readonly string[];
  /** On a child's task whose touches the host takes: no button, and nothing that waits for one. */
  readonly hosted: boolean;
}

/** Two lines under a picture, which a fork's supposition writes, and whether it holds. */
export interface Verdict {
  readonly lines: readonly [string, string];
  readonly holds: boolean;
}

const LINE = {
  phone: { tall: 17, type: 14 },
  ipad: { tall: 26, type: 20 },
} as const;

/** How much room the lines under a picture take. */
export const linesRoom = (on: Device): number => 2 * LINE[on].tall;

/** The lines of a supposition from a height on, each squeezed into the panel's width. */
export function verdictShown(
  { lines, holds }: Verdict,
  y: number,
  { width, on, margins }: PictureRoom,
): readonly Fitted[] {
  const { tall, type } = LINE[on];
  const look = `pic-line ${holds ? "holds" : "breaks"}`;
  return lines.flatMap((text, i) => {
    const room: Box = {
      x: margins.edge,
      y: y + i * tall,
      width: width - 2 * margins.edge,
      height: tall,
    };
    return text === "" ? [] : [said(look, room, type, text)];
  });
}

/** A text at the left edge of its room, or at the right one. */
export function edged(
  look: string,
  b: Box,
  type: number,
  text: string,
  edge: "start" | "end",
): Fitted {
  const centred = said(`${look} ${edge}`, b, type, text);
  return { ...centred, x: edge === "start" ? b.x : b.x + b.width } as Fitted;
}

/** The middle of a box. */
export const middle = (b: Box) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });

/** A box of a size round its middle. */
export const about = (x: number, y: number, width: number, height: number): Box => ({
  x: x - width / 2,
  y: y - height / 2,
  width,
  height,
});
