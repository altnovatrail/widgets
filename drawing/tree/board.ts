// What the panels of places and of matches share, with no DOM: the sizes of their buttons, lines and
// options on a phone and on an iPad; a line of numbers under what is laid, a claim's or the
// solver's; the options as pills; and the parts, the ring and the taps of the options.

import { chosenOf, type Move, type Scene, type State } from "../../kinds/tree/kind.js";
import { optionPart, type Thing } from "../../kinds/tree/scene.js";
import type { Device } from "../cards/picture.js";
import { reckon } from "../cards/picture.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import { circle, type Drawn, words } from "../line/shapes.js";
import { chosenRing, type StagePart } from "../panel.js";
import { isTag, type LaidOption } from "./layout.js";
import { type Language, optionLabel, said } from "./text.js";
import { treeThingFigures } from "./things.js";

/** What a panel of either mode has laid, whatever the state. */
export interface Board {
  readonly device: Device;
  readonly width: number;
  readonly height: number;
  readonly options: readonly LaidOption[];
  /** What no state and no language changes. */
  readonly figures: readonly Drawn[];
  readonly stamps: readonly Stamp[];
  /** The room at the panel's foot for the working of the answer the solver shows; null while none. */
  readonly foot: Box | null;
}

/** The height of a line of numbers and its type. */
export const LINE: Readonly<Record<Device, { readonly height: number; readonly size: number }>> = {
  phone: { height: 28, size: 17 },
  ipad: { height: 36, size: 22 },
};

/** A line of numbers in the middle of its room, smaller where it would pass it. */
export function lineFigure(look: string, box: Box, text: string, on: Device): Drawn {
  const size = Math.min(LINE[on].size, box.width / Math.max(1, reckon(text)));
  return words(look, box.x + box.width / 2, box.y + box.height / 2, size, text);
}

/** The room at the foot of a panel, from a top, over its width. */
export const footAt = (top: number, width: number, on: Device): Box => ({
  x: 4,
  y: top,
  width: width - 8,
  height: LINE[on].height,
});

/** A name tag's share of the square it is drawn in, across. */
const TAG_WIDE = 0.96;

/**
 * A thing, or the number of a choice that needs none, on a disc, in a cell: a square of the least of
 * a side and the cell, a name tag as wide as the cell.
 */
export function stampIn(
  thing: Thing | undefined,
  number: string,
  cell: Box,
  side: number,
  look = "thing",
): Stamp {
  const wide = thing !== undefined && isTag(thing) ? cell.width / TAG_WIDE : side;
  const box: Box = {
    x: cell.x + (cell.width - wide) / 2,
    y: cell.y + (cell.height - wide) / 2,
    width: wide,
    height: wide,
  };
  const figures =
    thing === undefined
      ? [
          circle("place-disc", 50, 50, 44),
          words("place-number", 50, 50, number.length > 1 ? 46 : 54, number),
        ]
      : treeThingFigures(thing);
  return { look, box, figures };
}

/** The ring round the option a state holds chosen. */
export function chosenFigures(l: Board, scene: Scene, state: State): Drawn[] {
  const chosen = chosenOf(scene, state);
  return l.options
    .filter((o) => o.option.id === chosen)
    .map((o) => chosenRing(o.box, o.box.height / 2));
}

/** The options as the parts the panel reports. */
export function optionParts(l: Board, scene: Scene, state: State, lang: Language): StagePart[] {
  const chosen = chosenOf(scene, state);
  return l.options.map((o) => ({
    id: optionPart(o.option.id),
    label: optionLabel(scene.things, o.option, lang),
    look: o.option.id === chosen ? said(lang).chosen : "",
    box: o.box,
  }));
}

/** The taps of the options, where the scene plays choose. */
export const optionTaps = (l: Board, scene: Scene): { id: string; box: Box; move: Move }[] =>
  scene.choose
    ? l.options.map(({ option, box }) => ({
        id: optionPart(option.id),
        box,
        move: { choose: option.id },
      }))
    : [];
