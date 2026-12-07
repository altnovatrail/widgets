// What a state of a scene of lines shows on the panel of dots, worked out with no DOM and moving
// no part of the drawing: the pieces shaded, each its shape filled under the lines; the line of
// copies kept, with the height the panel then asks; and every part with what it shows — a piece
// shaded, the number of Pip's box chosen, how many copies are kept.

import { type Copy, copiesPart } from "../../kinds/dots/copies.js";
import { chosenOf, keptOf, pickedOf, type Scene, type State } from "../../kinds/dots/kind.js";
import { boxPart, piecePart } from "../../kinds/dots/scene.js";
import { type Drawn, path } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { type CopiesLaid, copiesLaid } from "./copies.js";
import { type Layout, panelParts, pathOf } from "./layout.js";
import { copyLabel, keptLook, type Language, said } from "./text.js";

/** What a state holds, as the kind reads it: what is no piece, no copy and no number counts as none. */
export interface Held {
  readonly picked: readonly number[];
  readonly kept: readonly Copy[];
  readonly chosen: number | string | null;
}

export const heldOf = (scene: Scene, state: State): Held => ({
  picked: pickedOf(scene, state),
  kept: keptOf(scene, state),
  chosen: chosenOf(scene, state),
});

export interface StateLaid {
  /** The pieces shaded, each its shape, which the drawing lays under the lines. */
  readonly shaded: readonly Drawn[];
  /** The line of copies; null where the scene keeps none. */
  readonly copies: CopiesLaid | null;
  /** The height the panel asks: the layout's, and a line more for each line of copies past the first. */
  readonly height: number;
}

/** What a state lays over the layout. */
export function stateLaid(l: Layout, held: Held): StateLaid {
  const copies = copiesLaid(l, held.kept);
  return {
    shaded: l.pieces
      .filter((piece) => held.picked.includes(piece.number))
      .map((piece) => path("shaded", pathOf(piece.shape, true))),
    copies,
    height: l.height + (copies?.grows ?? 0),
  };
}

/**
 * Every part with what it shows of the state, in the panel's order: the layout's parts, a piece
 * "shaded" and a number of the box "chosen"; then the line of copies, how many it keeps, its
 * empty copy and each copy kept, by its pieces.
 */
export function shownParts(l: Layout, held: Held, laid: StateLaid, lang: Language): StagePart[] {
  const w = said(lang);
  const looks = new Map<string, string>([
    ...held.picked.map((piece): [string, string] => [piecePart(piece), w.shaded]),
    ...(held.chosen === null ? [] : [[boxPart(held.chosen), w.chosen] as [string, string]]),
  ]);
  return [
    ...panelParts(l, lang).map((part) => ({ ...part, look: looks.get(part.id) ?? "" })),
    ...(laid.copies === null
      ? []
      : [
          {
            id: copiesPart,
            label: w.copies,
            look: keptLook(held.kept.length, lang),
            box: laid.copies.box,
          },
          ...laid.copies.places.map((place) => ({
            id: place.id,
            label: place.copy === null ? w.empty : copyLabel(place.copy, lang),
            look: "",
            box: place.box,
          })),
        ]),
  ];
}
