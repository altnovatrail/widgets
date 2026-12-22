// Clear cards on the flat panel of cells, worked out with no DOM: "lay the cards on the sheet; what
// is seen". The sheet is card 1, and what is seen through every card laid on it lies on its
// squares — a colour a tile, a half of a square its two quarters, a shape in its square in its
// colour. The cards still to lay lie under the sheet as small copies, each drawn as given, its
// number under it with how the statement lays it: ⇆ where it is turned over, its left and right
// changed, and ↻ for each quarter it is turned by, as clock hands go. A tap on a card lays it, the
// next in its order; a card laid leaves its place dashed. A task's options, the pictures of what
// may be seen, lie under the cards.
import { type Lie, upright } from "../../kinds/cells/card.js";
import type { Scene } from "../../kinds/cells/kind.js";
import {
  OVERLAY,
  type OverlayOptions,
  type Seen,
  seenThrough,
  topOf,
} from "../../kinds/cells/overlay.js";
import { cardPart } from "../../kinds/cells/parts.js";
import type { Sheet, State } from "../../kinds/cells/sheet.js";
import type { Device } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { type Drawn, rect, words } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { type Copies, copiesOf } from "./flatCuts.js";
import {
  cellSignStamp,
  colouredSquare,
  PICTURE_SIZES,
  quartersSaid,
  type SheetDrawn,
  sheetFigures,
  sheetSaid,
} from "./flatPictures.js";
import { LETTER_TYPE } from "./flatPieces.js";
import { colorName, flatWords, type Language } from "./text.js";

/** The scene's clear cards, where it allows them. */
export const overlayOf = (scene: Scene): OverlayOptions | undefined =>
  scene.operations.find(({ op }) => op.name === OVERLAY)?.options as OverlayOptions | undefined;

/** A card to lay: its number, 2 the first, what it shows as given, and how it is laid. */
export interface CardToLay {
  readonly n: number;
  readonly card: Sheet;
  readonly lie: Lie;
}

export type CardsLaid = Copies<CardToLay>;

/** The cards laid out under the sheet from a height down, within a room, as the pictures are. */
export function cardsLayout(
  options: OverlayOptions,
  sheet: Pick<Sheet, "rows" | "cols">,
  width: number,
  top: number,
  room: number,
  on: Device,
): CardsLaid {
  const cards = options.cards.map(
    (card, i): CardToLay => ({ n: i + 2, card, lie: options.lies[i] ?? upright }),
  );
  return copiesOf(cards, sheet, width, top, room, PICTURE_SIZES[on]);
}

/** How a card is laid, in signs: ⇆ turned over, then ↻ for each quarter turn. */
export const lieSigns = (lie: Lie): string =>
  [...(lie.mirrored ? ["⇆"] : []), ...(lie.turn > 0 ? ["↻".repeat(lie.turn)] : [])].join(" ");

/** What the cards lay that no state changes: each card's number, and how it is laid, under it. */
export function cardsFigures(laid: CardsLaid): readonly Drawn[] {
  return laid.copies.map(({ of, copy }) =>
    words(
      "flat-piece-name",
      copy.x + copy.width / 2,
      copy.y + copy.height + laid.letter / 2,
      Math.round(laid.letter * LETTER_TYPE),
      [String(of.n), lieSigns(of.lie)].filter((said) => said !== "").join(" "),
    ),
  );
}

/** The number of the top card at a state; 1, the sheet, where the state keeps none. */
export const topAt = (options: OverlayOptions, state: State | undefined): number =>
  (state === undefined ? undefined : topOf(options, state)) ?? 1;

/** What is seen in a square, by its quarters' colours, top, right, bottom, left. */
const quartersIn = (seen: Seen, cell: number): readonly (string | undefined)[] =>
  [0, 1, 2, 3].map((side) => seen.quarters.get(cell * 4 + side));

/**
 * What a state lays of the cards: what is seen through every card laid, on the sheet's squares —
 * each square's colours, each shape —; each card still to lay as given on its copy; each card laid,
 * its place dashed.
 */
export function overlayShown(
  sheet: Sheet,
  options: OverlayOptions,
  state: State,
  cells: readonly Box[],
  laid: CardsLaid,
): SheetDrawn {
  const top = topAt(options, state);
  const seen = seenThrough(sheet, options, top);
  const colours = cells.flatMap((box, cell) => colouredSquare(quartersIn(seen, cell), box));
  const shapes = [...seen.signs].flatMap(([cell, sign]) => {
    const box = cells[cell];
    return box === undefined ? [] : [cellSignStamp(sign, box)];
  });
  const cards = laid.copies.map(({ of, copy, cells: own }) =>
    of.n <= top
      ? {
          figures: [rect("flat-card-gone", copy.x, copy.y, copy.width, copy.height, 4)],
          stamps: [],
        }
      : sheetFigures(of.card, own),
  );
  return {
    figures: [...colours, ...cards.flatMap((card) => card.figures)],
    stamps: [...shapes, ...cards.flatMap((card) => card.stamps)],
  };
}

/** A tap's target of the cards: a card still to lay, by its part, and the move that lays it. */
export interface CardTarget {
  readonly id: string;
  readonly box: Box;
  readonly move: { readonly overlay: { readonly card: number } };
}

/** What a tap may land on of the cards: each card still to lay, in its order. */
export function overlayTargets(
  options: OverlayOptions,
  laid: CardsLaid,
  state: State | undefined,
): readonly CardTarget[] {
  const top = topAt(options, state);
  return laid.copies.flatMap(({ of, box }): CardTarget[] =>
    of.n <= top ? [] : [{ id: cardPart(of.n), box, move: { overlay: { card: of.n } } }],
  );
}

/** What is seen in a square, in words: its colour, its quarters' or its shape; "empty" where none. */
export function seenSaid(
  sheet: Sheet,
  options: OverlayOptions,
  state: State,
  cell: number,
  lang: Language,
): string {
  const w = flatWords(lang);
  const seen = seenThrough(sheet, options, topAt(options, state));
  const sign = seen.signs.get(cell);
  if (sign !== undefined) return w.cellSign(sign);
  const quarters = quartersIn(seen, cell);
  const [first] = quarters;
  if (first !== undefined && quarters.every((q) => q === first)) {
    return w.tile(colorName(first, lang));
  }
  const said = quartersSaid(quarters, lang);
  return said.length === 0 ? w.empty : said.join(", ");
}

/**
 * The cards' parts in their order: each card by its number, its label its number, how the
 * statement lays it and what it shows as given, its look that it is laid.
 */
export function overlayParts(
  options: OverlayOptions,
  laid: CardsLaid,
  state: State,
  lang: Language,
): readonly StagePart[] {
  const w = flatWords(lang);
  const top = topAt(options, state);
  return laid.copies.map(({ of, box }) => ({
    id: cardPart(of.n),
    label: [
      w.card(of.n),
      ...(of.lie.mirrored ? [w.over] : []),
      ...(of.lie.turn > 0 ? [w.turned[of.lie.turn] ?? ""] : []),
      ...sheetSaid(of.card, lang),
    ].join(", "),
    look: of.n <= top ? w.cardLaid : "",
    box,
  }));
}
