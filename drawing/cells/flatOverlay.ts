// Clear cards on the flat panel of cells, worked out with no DOM: "lay the cards on the sheet; what
// is seen". The sheet is card 1, and what is seen through every card laid on it lies on its
// squares — a colour a tile, a half of a square its two quarters, a shape in its square in its
// colour. The cards still to lay lie under the sheet as small copies, each drawn as given, its
// number under it with how the statement lays it: ⇆ where it is turned over, its left and right
// changed, and ↻ for each quarter it is turned by, as clock hands go. Where a line holds them all in
// cells a tap may land on, the cards lie beside the sheet instead, in cells as large as its own, so
// that they read as the statement's row of cards; the sheet has its number, 1, under it either way.
// A tap on a card lays it, the next in its order; a card laid leaves its place dashed. A task's
// options, the pictures of what may be seen, lie under the cards.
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

/** The cards laid out, and the sheet, card 1, whose number is under it. */
export type CardsLaid = Copies<CardToLay> & { readonly sheet: Box };

const cardsToLay = (options: OverlayOptions): readonly CardToLay[] =>
  options.cards.map((card, i) => ({ n: i + 2, card, lie: options.lies[i] ?? upright }));

/**
 * The sheet and the cards in one line: the most a cell's side is, the least, at which a tap still
 * lands on a square, and the gap between two of them, in CSS px, on one device.
 */
export const LINE_SIZES: Readonly<
  Record<Device, { readonly cell: number; readonly least: number; readonly gap: number }>
> = {
  phone: { cell: 32, least: 24, gap: 12 },
  ipad: { cell: 56, least: 24, gap: 24 },
};

/** A cell's side in the line is a multiple of this, so that a quarter's middle is on a whole pixel. */
const LINE_STEP = 4;

/** How wide the sheet and its cards stand in one line at a cell's side. */
const lineWidth = (
  options: OverlayOptions,
  sheet: Pick<Sheet, "cols">,
  side: number,
  on: Device,
): number =>
  (options.cards.length + 1) * sheet.cols * side + options.cards.length * LINE_SIZES[on].gap;

/** The side of a cell where one line of a room holds the sheet and its cards; undefined where none. */
export function lineCell(
  options: OverlayOptions,
  sheet: Pick<Sheet, "cols">,
  room: number,
  on: Device,
): number | undefined {
  const { cell, least } = LINE_SIZES[on];
  const spare = room - lineWidth(options, sheet, 0, on);
  const fits =
    Math.floor(spare / ((options.cards.length + 1) * sheet.cols) / LINE_STEP) * LINE_STEP;
  const side = Math.min(cell, fits);
  return side < least ? undefined : side;
}

/** Where the sheet's left side stands on a panel of a width, before its cards in one line. */
export const lineLeft = (
  options: OverlayOptions,
  sheet: Pick<Sheet, "cols">,
  side: number,
  width: number,
  on: Device,
): number => Math.floor((width - lineWidth(options, sheet, side, on)) / 2);

/** The cards laid out after the sheet in its line, each as large as it, its number under it. */
export function cardsLine(
  options: OverlayOptions,
  { rows, cols }: Pick<Sheet, "rows" | "cols">,
  sheet: Box,
  side: number,
  on: Device,
): CardsLaid {
  const { letter } = PICTURE_SIZES[on];
  const copies = cardsToLay(options).map((of, i) => {
    const copy = { ...sheet, x: sheet.x + (i + 1) * (sheet.width + LINE_SIZES[on].gap) };
    const cells = Array.from(
      { length: rows * cols },
      (_, c): Box => ({
        x: copy.x + (c % cols) * side,
        y: copy.y + Math.floor(c / cols) * side,
        width: side,
        height: side,
      }),
    );
    return { of, copy, cells, box: { ...copy, height: copy.height + letter } };
  });
  return { cell: side, letter, pad: 0, copies, bottom: sheet.y + sheet.height + letter, sheet };
}

/**
 * The cards laid out under the sheet and its number, a gap down, within a room, as the pictures
 * are.
 */
export function cardsLayout(
  options: OverlayOptions,
  size: Pick<Sheet, "rows" | "cols">,
  sheet: Box,
  width: number,
  gap: number,
  room: number,
  on: Device,
): CardsLaid {
  const spacing = PICTURE_SIZES[on];
  const top = sheet.y + sheet.height + spacing.letter + gap;
  return { ...copiesOf(cardsToLay(options), size, width, top, room, spacing), sheet };
}

/** How a card is laid, in signs: ⇆ turned over, then ↻ for each quarter turn. */
export const lieSigns = (lie: Lie): string =>
  [...(lie.mirrored ? ["⇆"] : []), ...(lie.turn > 0 ? ["↻".repeat(lie.turn)] : [])].join(" ");

/**
 * What the cards lay that no state changes: the sheet's number, 1, under it, and each card's under
 * it, with how it is laid.
 */
export function cardsFigures(laid: CardsLaid): readonly Drawn[] {
  const under = (box: Box, said: string): Drawn =>
    words(
      "flat-piece-name",
      box.x + box.width / 2,
      box.y + box.height + laid.letter / 2,
      Math.round(laid.letter * LETTER_TYPE),
      said,
    );
  return [
    under(laid.sheet, "1"),
    ...laid.copies.map(({ of, copy }) =>
      under(copy, [String(of.n), lieSigns(of.lie)].filter((said) => said !== "").join(" ")),
    ),
  ];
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
