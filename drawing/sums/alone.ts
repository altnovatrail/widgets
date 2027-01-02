// The pictures that take the whole panel of sums, each by its name in the scene: how it is laid,
// which parts a move acts on and what it is to a screen reader. A new one is a file of its own and
// a row here; the panel lays, names, taps and marks them all one way, sumsDrawing.ts.
import type { Move, Scene, State } from "../../kinds/sums/kind.js";
import { type Alone, partsAlone } from "../../kinds/sums/pictures.js";
import { slidOf } from "../../kinds/sums/window.js";
import { type Device, device } from "../cards/picture.js";
import type { Margins } from "../cells/alonePicture.js";
import type { Size } from "../frame.js";
import type { AlonePicture, PictureRoom } from "./alonePicture.js";
import { tallyMoveParts, tallyPicture } from "./aloneTally.js";
import { aloneWords } from "./aloneText.js";
import { weightsMoveParts, weightsPicture } from "./aloneWeights.js";
import { windowMoveParts, windowPicture } from "./aloneWindow.js";
import type { Language } from "./text.js";

/** The room round a picture, in CSS px. */
const MARGINS: Readonly<Record<Device, Margins>> = {
  phone: { top: 8, edge: 8, gap: 8, bottom: 8 },
  ipad: { top: 16, edge: 20, gap: 14, bottom: 14 },
};

function pictureOf(alone: Alone, room: PictureRoom): AlonePicture {
  if (alone.name === "weights") return weightsPicture(alone.options, room);
  return alone.name === "window"
    ? windowPicture(alone.options, alone.goal, room)
    : tallyPicture(alone.options, alone.goal, room);
}

/** A picture laid on its panel. */
export interface AloneLaid extends Size {
  readonly device: Device;
  readonly picture: AlonePicture;
}

/** A scene's picture laid on a panel of a width, without what a lesson's step hides of it. */
export function aloneLaid(alone: Alone, width: number, hidden: readonly string[] = []): AloneLaid {
  const on = device(width);
  const margins = MARGINS[on];
  const picture = pictureOf(alone, { width, on, margins, hidden });
  return { device: on, picture, width, height: Math.ceil(picture.bottom + margins.bottom) };
}

/** The state a picture's frame last moved from, as one state follows another; the one kept else. */
export function frameFrom(
  { alone }: Scene,
  was: State,
  now: State,
  kept: State | undefined,
): State | undefined {
  if (alone?.name !== "window") return undefined;
  const at = (state: State): number => slidOf(alone.options, state.window ?? null).at;
  return at(was) === at(now) ? kept : was;
}

/** What a picture is, in words. */
export function alonePanel(alone: Alone, lang: Language): string {
  const w = aloneWords(lang);
  if (alone.name === "weights") return w.weights.panel;
  return alone.name === "window" ? w.window.panel(alone.options.ring) : w.tally.panel;
}

/** The parts a tap makes a move on, in turn, a second tap on one named twice; none of a fork's. */
export function aloneMoveParts(alone: Alone, move: Move): readonly string[] {
  if (alone.name === "weights") return weightsMoveParts(alone.options, move);
  return alone.name === "window" ? windowMoveParts(move) : tallyMoveParts(move);
}

/** The buttons of a scene's picture, by their parts. */
export const aloneButtons = ({ alone }: Scene): readonly string[] =>
  alone === null
    ? []
    : partsAlone(alone).flatMap((part) => (part.of === "button" ? [part.id] : []));
