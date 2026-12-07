// What a state shows on the panel of dots, worked out with no DOM and moving no part of the
// drawing: the pieces shaded, each its shape filled under the lines; the line of copies kept, with
// the height the panel then asks, and the layout grown to it; what the bands checked lay; and
// every part with what it shows — a piece shaded, the number of Pip's box chosen, how many copies
// are kept, a band checked and its sides' steps, an empty place and the stick laid there —; on a
// lattice of sticks, a stick on each place laid, the others dashed, and the tally's numbers;
// and, while the tutor shows the solver's work,
// what that showing tells of it: the figures shown, the answer framed or ringed.

import { bandPart, type Laid, sidePart } from "../../kinds/dots/bands.js";
import { type Copy, copiesPart } from "../../kinds/dots/copies.js";
import {
  checks,
  chosenOf,
  keptOf,
  laidPlaces,
  pickedOf,
  type Scene,
  type State,
  tallyAt,
} from "../../kinds/dots/kind.js";
import { boxPart, piecePart } from "../../kinds/dots/scene.js";
import type { Tallied } from "../../kinds/dots/sticks.js";
import { type Drawn, path } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { type ChecksLaid, checksLaid } from "./checked.js";
import { type CopiesLaid, copiesLaid } from "./copies.js";
import { type Layout, panelParts, pathOf, SIZES } from "./layout.js";
import { SHOWN_PART, type Showing, type ShownLaid, shownLaid } from "./shown.js";
import { placeFigures, tallyWords } from "./sticks.js";
import {
  checkedLook,
  copyLabel,
  keptLook,
  type Language,
  placeLook,
  said,
  shownLook,
  sideLook,
} from "./text.js";

/**
 * What a state holds, as the kind reads it: what is no piece, no copy, no band, no empty place and
 * no number counts as none; what the bands checked lay, as the kind works it out; and the tally's
 * numbers.
 */
export interface Held {
  readonly picked: readonly number[];
  readonly kept: readonly Copy[];
  readonly checked: readonly Laid[];
  readonly laid: readonly string[];
  readonly tally: readonly Tallied[];
  readonly chosen: number | string | null;
}

export const heldOf = (scene: Scene, state: State): Held => ({
  picked: pickedOf(scene, state),
  kept: keptOf(scene, state),
  checked: checks(scene, state),
  laid: laidPlaces(scene, state),
  tally: tallyAt(scene, state),
  chosen: chosenOf(scene, state),
});

export interface StateLaid {
  /** The pieces shaded, each its shape, which the drawing lays under the lines. */
  readonly shaded: readonly Drawn[];
  /** Each empty place, a stick where one is laid and dashed where none is, and the tally's numbers. */
  readonly sticks: readonly Drawn[];
  /** The line of copies; null where the scene keeps none. */
  readonly copies: CopiesLaid | null;
  /** What the bands checked lay. */
  readonly checks: ChecksLaid;
  /**
   * The height the panel asks: the layout's, or, where the scene keeps copies, which lie last, to
   * the foot of their last line and the room under it; so a layout grown to a state's copies gives
   * the same.
   */
  readonly height: number;
}

/** What a state lays over the layout. */
export function stateLaid(l: Layout, held: Held): StateLaid {
  const copies = copiesLaid(l, held.kept);
  const s = l.sticks;
  return {
    shaded: l.pieces
      .filter((piece) => held.picked.includes(piece.number))
      .map((piece) => path("shaded", pathOf(piece.shape, true))),
    sticks:
      s === null
        ? []
        : [
            ...s.places
              .filter((place) => !place.given)
              .flatMap((place) => placeFigures(s, place, held.laid.includes(place.name))),
            ...tallyWords(s, held.tally),
          ],
    copies,
    checks: checksLaid(l, held.checked),
    height: copies === null ? l.base : copies.box.y + copies.box.height + SIZES[l.device].top,
  };
}

/**
 * The layout grown, or shrunk back, to the height a state's copies take, and the line of figures a
 * showing lays under them; the same layout where its height is that already, so a state that keeps
 * the line's count lays the panel as it stood.
 */
export function sized(l: Layout, scene: Scene, state: State, showing?: Showing): Layout {
  const laid = stateLaid(l, heldOf(scene, state)).height;
  const height = showing === undefined ? laid : shownLaid(l, laid, showing).height;
  return height === l.height ? l : { ...l, height };
}

/**
 * Every part with what it shows of the state, in the panel's order: the layout's parts, a piece
 * "shaded", a band checked with its square corners and the corner ringed, each side of it by its
 * steps and the side ringed, and a number of the box "chosen"; then the line of copies, how many it
 * keeps, its empty copy and each copy kept, by its pieces. Where the tutor shows the solver's work,
 * the number and the bands of the answer say "answer" too, and the line of figures shown, last,
 * says each figure by its pieces.
 */
export function shownParts(
  l: Layout,
  held: Held,
  laid: StateLaid,
  lang: Language,
  told?: ShownLaid,
): StagePart[] {
  const w = said(lang);
  const looks = new Map<string, string>([
    ...held.picked.map((piece): [string, string] => [piecePart(piece), w.shaded]),
    ...(l.sticks?.places ?? [])
      .filter((place) => !place.given)
      .map((place): [string, string] => [
        place.name,
        placeLook(held.laid.includes(place.name), lang),
      ]),
    ...(held.chosen === null ? [] : [[boxPart(held.chosen), w.chosen] as [string, string]]),
    ...held.checked.flatMap((laid): [string, string][] => [
      [bandPart(laid.band), checkedLook(laid, lang)],
      ...laid.sides.map((side, i): [string, string] => {
        const ringed = laid.breaks !== null && "side" in laid.breaks && laid.breaks.side === i + 1;
        return [sidePart(laid.band, i + 1), sideLook(side, ringed, lang)];
      }),
    ]),
  ]);
  for (const { id } of told?.marks ?? []) {
    const look = looks.get(id);
    looks.set(id, look === undefined ? w.answer : `${look}; ${w.answer}`);
  }
  const figures = told?.box ?? null;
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
    ...(told === undefined || figures === null
      ? []
      : [
          {
            id: SHOWN_PART,
            label: w.shown,
            look: shownLook(told.showing.figures, lang),
            box: figures,
          },
        ]),
  ];
}
