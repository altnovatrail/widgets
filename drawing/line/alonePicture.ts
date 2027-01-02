// What the pictures that take the whole panel of line are made of: a picture bound to its parameters
// and the panel's width, and what a tap on it means. Their figures, their buttons of words and a
// text squeezed into its room are those of the pictures of cells.
import type { Move } from "../../kinds/line/kind.js";
import type { State } from "../../kinds/line/line.js";
import type { Fitted } from "../cells/alonePicture.js";
import type { Aimed, StagePart } from "../panel.js";
import type { Language } from "./text.js";

/** What a tap lands on: a part, with the move it plays, or the card it chooses, or why it does neither. */
export interface AloneTarget extends Aimed {
  readonly plays?: Move;
  readonly card?: number;
  readonly refused?: string;
}

/** A picture laid on a panel of a width: where it ends, and what a state draws, names and takes. */
export interface AlonePicture {
  readonly bottom: number;
  /** `chosen` is the card the next tap joins, where a scene joins cards by two taps. */
  shown(state: State, lang: Language, chosen?: number): readonly Fitted[];
  parts(state: State, lang: Language, chosen?: number): readonly StagePart[];
  targets(state: State, chosen?: number): readonly AloneTarget[];
}
