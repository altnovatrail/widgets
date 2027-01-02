// What the panels of the modes of cards with a root member of their own share, worked out with no
// DOM: what such a mode gives the drawing — its size, which no state changes, and for a state its
// figures, its parts and what a tap on each does —, a number on a card, a place for one, a button of
// words and a list of what was found, whose every entry has a place of its own from the start.
import type { ModeMove } from "../../kinds/cards/modes.js";
import { type Fitted, reckoned, said } from "../cells/alonePicture.js";
import type { Box, Size } from "../frame.js";
import { rect } from "../line/shapes.js";
import type { Aimed, StagePart } from "../panel.js";
import type { ModeText } from "./modeText.js";
import type { Device } from "./picture.js";

/** What a tap on a target does: a move, a card taken up for the next tap, or words that say why not. */
export type Tap =
  { readonly play: ModeMove } | { readonly take: string } | { readonly tell: string };

export interface ModeTarget extends Aimed {
  readonly tap: Tap;
}

/** What a panel is laid for beside its scene and its width. */
export interface ModeLook {
  readonly says: ModeText;
  /** The parts a lesson's step hides, by their IDs. */
  readonly hidden: readonly string[];
  /** Whether the host takes every touch of a child's task: no button that makes a move is laid. */
  readonly hosted: boolean;
}

/** The tutor's showing of a mode: its answer. */
export interface ModeShowing {
  readonly answered: true;
}

/** What a panel shows beside its state: the card taken up, by its part, and the tutor's answer. */
export interface ModeNow {
  readonly taken: string | null;
  readonly answered: boolean;
}

/** What a panel lays for a state, back to front, its parts in the kind's order, its targets the first on top. */
export interface ModeLaid {
  readonly figures: readonly Fitted[];
  readonly parts: readonly StagePart[];
  readonly targets: readonly ModeTarget[];
}

/** A panel of a mode: all the drawing asks of it. */
export interface ModePanel<Scene, State> {
  size(scene: Scene, width: number, look: ModeLook): Size;
  laid(scene: Scene, state: State, width: number, look: ModeLook, now: ModeNow): ModeLaid;
  /** The parts the taps of a move land on in a state; none, for a move no tap makes. */
  tapped(scene: Scene, move: ModeMove, state: State): readonly string[];
  /** Whether a tap on the scene may be refused, so that the panel keeps a line to say why. */
  refuses(scene: Scene): boolean;
  /** The part the tutor's answer stands in, or null for a scene that lays nothing of the kind. */
  answered(scene: Scene): string | null;
}

/** The sizes of a panel of a mode, in CSS px: the same parts on a phone and on an iPad. */
export interface ModeSizes {
  /** The room at the panel's sides, its top and its foot. */
  readonly edge: number;
  /** The widest a panel's picture grows, in the middle of a wider one. */
  readonly widest: number;
  /** Between two rows of the picture, and between two cards. */
  readonly row: number;
  readonly gap: number;
  /** A card's widest and its height, and its number's type. */
  readonly card: { readonly width: number; readonly height: number; readonly size: number };
  /** A line of words, and its type. */
  readonly words: number;
  readonly type: number;
  /** A button of words. */
  readonly button: { readonly height: number; readonly size: number; readonly pad: number };
  /** An entry of a list: the height of its line, and its type. */
  readonly entry: { readonly height: number; readonly size: number };
}

export const MODE: Readonly<Record<Device, ModeSizes>> = {
  phone: {
    edge: 8,
    widest: 340,
    row: 8,
    gap: 4,
    card: { width: 44, height: 32, size: 17 },
    words: 16,
    type: 12,
    button: { height: 32, size: 13, pad: 8 },
    entry: { height: 22, size: 13 },
  },
  ipad: {
    edge: 20,
    widest: 600,
    row: 16,
    gap: 10,
    card: { width: 72, height: 52, size: 26 },
    words: 24,
    type: 16,
    button: { height: 46, size: 17, pad: 16 },
    entry: { height: 32, size: 19 },
  },
};

/** The picture's left end and its width on a panel: the middle of a panel wider than it grows. */
export function across(width: number, { edge, widest }: ModeSizes): { x: number; width: number } {
  const room = Math.min(widest, width - 2 * edge);
  return { x: (width - room) / 2, width: room };
}

/** Boxes of one size in a row, their middle the middle of a room. */
export function row(
  count: number,
  box: { readonly width: number; readonly height: number },
  gap: number,
  room: { readonly x: number; readonly width: number },
  y: number,
): Box[] {
  const whole = count * box.width + (count - 1) * gap;
  const left = room.x + (room.width - whole) / 2;
  return Array.from({ length: count }, (_, i) => ({ x: left + i * (box.width + gap), y, ...box }));
}

/** The widest a row's boxes may be so that so many stand in a room, no wider than told. */
export const fitting = (count: number, widest: number, gap: number, room: number): number =>
  Math.min(widest, (room - (count - 1) * gap) / count);

export const face = (look: string, { x, y, width, height }: Box, r: number): Fitted =>
  rect(look, x, y, width, height, r);

/** How a card shows: as it lies, taken up, laid in its place elsewhere, right, or out of the game. */
export type CardLook = "" | "taken" | "on" | "away" | "right" | "off";

/** A number on a card. */
export const card = (box: Box, size: number, text: string, look: CardLook = ""): Fitted[] => [
  face(`play-card ${look}`.trim(), box, 7),
  said(`play-number ${look}`.trim(), { ...box, x: box.x + 2, width: box.width - 4 }, size, text),
];

/** A place for a card, empty. */
export const place = (box: Box, look = ""): Fitted => face(`play-place ${look}`.trim(), box, 7);

/** A box as much smaller on every side. */
export const inset = ({ x, y, width, height }: Box, by: number): Box => ({
  x: x + by,
  y: y + by,
  width: width - 2 * by,
  height: height - 2 * by,
});

/** A button of words, its width by them. */
export const buttonWidth = (words: string, { button }: ModeSizes): number =>
  Math.ceil(reckoned(words, button.size)) + 2 * button.pad;

export const button = (box: Box, words: string, { button: b }: ModeSizes): Fitted[] => [
  face("play-button", box, box.height / 2),
  said("play-button-words", inset(box, 4), b.size, words),
];

/** An entry of a list: what it says, and its box. */
export interface Entry {
  readonly id: string;
  readonly text: string;
  readonly box: Box;
}

/** How an entry shows: not found yet, and then only the list's ground; found; the tutor's; missed. */
export type EntryLook = "none" | "found" | "right" | "missed";

export const entry = ({ text, box }: Entry, size: number, look: EntryLook): Fitted[] =>
  look === "none"
    ? []
    : [
        ...(look === "missed" ? [face("play-missed", inset(box, 1), 4)] : []),
        said(`play-entry ${look}`, box, size, text),
      ];

/** The list's ground. */
export const sheet = (box: Box): Fitted => face("play-sheet", box, 8);

/** A part that a panel reports. */
export const part = (
  id: string,
  label: string,
  box: Box,
  ...looks: readonly string[]
): StagePart => ({
  id,
  label,
  look: looks.filter((look) => look !== "").join(", "),
  box,
});
