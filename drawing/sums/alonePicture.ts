// What the pictures of sums that take the whole panel are made of — weights, a window, a tally —: a
// picture bound to its scene and the panel's width, what a tap on it means, and the tray of cards
// they share, in one line or two. Their figures, their buttons of words and a text squeezed into its
// room are those of the pictures of cells.
import type { Move, State } from "../../kinds/sums/kind.js";
import { BOX, boxHidden, cardPart } from "../../kinds/sums/parts.js";
import type { Device } from "../cards/picture.js";
import { type Fitted, type Margins, reckoned, said } from "../cells/alonePicture.js";
import type { Box } from "../frame.js";
import { rect } from "../line/shapes.js";
import type { Aimed, StagePart } from "../panel.js";
import type { PictureWords } from "./aloneText.js";
import type { Language } from "./text.js";

/** What a tap does: a move, a place it chooses for the next tap, or why it does neither. */
export interface PictureTap {
  readonly plays?: Move;
  readonly chooses?: string;
  readonly refused?: string;
}

export interface PictureTarget extends Aimed {
  readonly tap: PictureTap;
}

/** What a picture is drawn from beside its scene. */
export interface PictureView {
  readonly state: State;
  readonly lang: Language;
  /** The place chosen for the next tap, by its part. */
  readonly chosen?: string | undefined;
  /** The state the picture's frame last moved from, where this panel has seen it move. */
  readonly from?: State | undefined;
  /** The numbers a showing of the solver lays, by their places' parts. */
  readonly shows?: ReadonlyMap<string, number> | undefined;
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
}

/** The looks of a number in its place: put there, supposed by a fork, or shown by the solver. */
export type NumberLook = "" | " laid" | " supposed" | " shown";

/** A tray of number cards: its box, each card shown, and where it ends. */
export interface Tray {
  readonly box: Box | null;
  readonly cards: readonly { readonly id: string; readonly number: number; readonly box: Box }[];
  readonly type: number;
  readonly bottom: number;
}

const TRAY = {
  phone: { most: 44, tall: 36, gap: 3, type: 17, pad: 8 },
  ipad: { most: 64, tall: 48, gap: 8, type: 23, pad: 14 },
} as const;

/** A tray's card is no narrower than a finger finds. */
const leastCard = 24;

/**
 * The tray laid from a height on, its cards centred, in two lines where the widest number leaves one
 * no room; a card the step hides leaves its place empty, and a tray hidden whole takes no room.
 */
export function trayAt(
  numbers: readonly number[] | null,
  y: number,
  { width, on, margins, hidden }: PictureRoom,
): Tray {
  const z = TRAY[on];
  const section = boxHidden({ box: numbers }, hidden);
  if (numbers === null || section.whole) {
    return { box: null, cards: [], type: z.type, bottom: y };
  }
  const room = width - 2 * margins.edge;
  const needs = Math.max(
    leastCard,
    ...numbers.map((number) => reckoned(String(number), z.type) + z.pad),
  );
  const fits = (count: number): number => (room - (count - 1) * z.gap) / count;
  const lines = fits(numbers.length) < needs ? 2 : 1;
  const inLine = Math.ceil(numbers.length / lines);
  const wide = Math.min(z.most, fits(inLine));
  const left = (width - inLine * wide - (inLine - 1) * z.gap) / 2;
  const cards = numbers.map((number, i) => ({
    id: cardPart(number, 1),
    number,
    box: {
      x: left + (i % inLine) * (wide + z.gap),
      y: y + Math.floor(i / inLine) * (z.tall + z.gap),
      width: wide,
      height: z.tall,
    },
  }));
  const height = lines * z.tall + (lines - 1) * z.gap;
  return {
    box: { x: left, y, width: inLine * wide + (inLine - 1) * z.gap, height },
    cards: cards.filter(({ id }) => !section.members.has(id)),
    type: z.type,
    bottom: y + height,
  };
}

/** The cards of a tray; those of `spent` are in their places, and faint. */
export const trayShown = (tray: Tray, spent: readonly number[] = []): readonly Fitted[] =>
  tray.cards.flatMap(({ number, box }): readonly Fitted[] => {
    const look = spent.includes(number) ? " spent" : "";
    return [
      rect(`pic-card${look}`, box.x, box.y, box.width, box.height, 6),
      said(`pic-card-number${look}`, box, tray.type, String(number)),
    ];
  });

export const trayParts = (tray: Tray, w: PictureWords): readonly StagePart[] =>
  tray.box === null
    ? []
    : [
        { id: BOX, label: w.tray, look: "", box: tray.box },
        ...tray.cards.map(
          ({ id, number, box }): StagePart => ({ id, label: w.card(number), look: "", box }),
        ),
      ];

/**
 * What a tap on each card means with a place chosen or none: the number goes there, or, where the
 * place holds that very number, out of it.
 */
export const trayTargets = (
  tray: Tray,
  chosen: string | undefined,
  put: (place: string, number: number) => PictureTap,
): readonly PictureTarget[] =>
  tray.cards.map(({ id, number, box }) => ({
    id,
    box,
    tap: chosen === undefined ? { refused: "place-first" } : put(chosen, number),
  }));

/** A place a number goes into: a box, dashed while it is empty, and its number. */
export function placeShown(
  b: Box,
  type: number,
  number: number | string | undefined,
  look: NumberLook | " given" | " asked",
  chosen: boolean,
  round = 7,
): readonly Fitted[] {
  const state = number === undefined || look === " asked" ? " empty" : look;
  const picked = chosen ? " chosen" : "";
  return [
    rect(`pic-place${state}${picked}`, b.x, b.y, b.width, b.height, round),
    ...(number === undefined ? [] : [said(`pic-number${look}`, b, type, String(number))]),
  ];
}
