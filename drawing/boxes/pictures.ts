// The pictures of boxes, worked out with no DOM before its layout: a ball of any of the kind's
// eleven colours, a bead of the line's with its colour's mark, so two colours differ by more than
// their hue, the three colours the kind adds by a slash, three dots and a triangle; the dashed ring
// a ball taken leaves in its row, which an empty slot of a box is too; a box on the table, a tray
// with a flat square tag of its colour at its left end and a slot for each ball of its colour; and the
// button that takes a ball without looking, a hidden ball's "?" beside its words. A ball, a ring and
// the "?" are a thing's square, painted by the look of a thing, `drawing/things.css`; the bag is a
// holder, `drawing/holders.ts`; the tray and the button are the panel's own looks, `tray`,
// `button` and `button-face`.

import type { Color, Look } from "../../kinds/boxes/scene.js";
import { type Device, reckon } from "../cards/picture.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box, Point } from "../frame.js";
import { type Holder, holderFigures } from "../holders.js";
import { circle, type Drawn, rect, words } from "../line/shapes.js";
import { beadFigures, MARKS, type Mark, markFigures, type Paint, paint } from "../line/thing.js";

/** The paint of a ball's body: a line's colour its own, brown, black and gray the pictures'. */
export const BALL_PAINTS: Readonly<Record<Color, Paint>> = {
  red: "red",
  orange: "orange",
  yellow: "yellow",
  green: "green",
  blue: "blue",
  purple: "purple",
  pink: "pink",
  white: "white",
  brown: "brown",
  black: "dark",
  gray: "grey",
};

/** The mark a ball carries: a line's colour its bead's, and the three the kind adds their own. */
export const BALL_MARKS: Readonly<Record<Color, Mark>> = {
  ...MARKS,
  brown: "slash",
  black: "three dots",
  gray: "triangle",
};

/** What a ball of a colour carries: its colour's mark, or, of a left or a right one, its letter. */
const carried = (color: Color, letter: string | undefined): readonly Drawn[] =>
  letter === undefined
    ? markFigures(BALL_MARKS[color], `m-${color}`, 50, 50, 1)
    : [words(`m-${color} hand-letter`, 50, 53, 62, letter)];

/** A ball's figures in the square of 100: a bead of its colour with its mark, or its hand's letter. */
export const ballFigures = (color: Color, letter?: string): readonly Drawn[] =>
  beadFigures(BALL_PAINTS[color], carried(color, letter));

/**
 * A box's tag in the square of 100: a flat square of its colour with what its balls carry. No ball,
 * round and shining, since a child counts every ball drawn on the table.
 */
export const tagFigures = (color: Color, letter?: string): readonly Drawn[] => [
  rect(paint(BALL_PAINTS[color]), 6, 6, 88, 88, 14),
  ...carried(color, letter),
];

/** The dashed ring of a ball's size: a ball taken from its row, and an empty slot of a box. */
export const EMPTY_BALL: readonly Drawn[] = [circle("empty", 50, 50, 44)];

/** A ball not seen yet, on the button: the asked thing's dashed violet ring and its "?". */
export const HIDDEN_BALL: readonly Drawn[] = [
  circle("asked", 50, 50, 44),
  words("asked-sign", 50, 53, 56, "?"),
];

/** A ball of a colour in a square box — a row's or a slot's —, or the dashed ring where none is. */
export const ballAt = (box: Box, color: Color | null, letter?: string): Stamp => ({
  look: "thing",
  box,
  figures: color === null ? EMPTY_BALL : ballFigures(color, letter),
});

/** The bag's figures in its box: the shared holder of its look, a jar, a box or a basket. */
export const bagFigures = (look: Look, box: Box, edge: number): readonly Drawn[] =>
  holderFigures(look satisfies Holder, box, { edge, trunk: 0 });

/** A box on the table: a slot's side and pitch, the tray's height and its colour's tag. */
export interface TraySizes {
  readonly slot: number;
  readonly pitch: number;
  readonly height: number;
  readonly chip: number;
}

/**
 * The brief's sizes of a box: on a phone slots of 22 at 24 in a tray 26 high, on an iPad 36 at 40,
 * each with its colour's tag at its left end.
 */
export const TRAY: Readonly<Record<Device, TraySizes>> = {
  phone: { slot: 22, pitch: 24, height: 26, chip: 14 },
  ipad: { slot: 36, pitch: 40, height: 42, chip: 24 },
};

/** A box laid on the table: its frame, its colour's tag and its slots, from the left. */
export interface LaidTray {
  readonly box: Box;
  readonly slots: readonly Box[];
  readonly figures: readonly Drawn[];
  readonly chip: Stamp;
}

/**
 * A box of a colour for a count of balls from a point, its top left: a tray with round ends, its
 * colour's tag in the cell of its left end, and its slots in a row after it; the room is the width
 * it may take from its left. Where the row at its pitch would pass the room it narrows, never below
 * a slot's side, so a box of twelve keeps within a phone's 298 CSS px at a pitch of 23.
 */
export function layTray(
  color: Color,
  count: number,
  at: Point,
  s: TraySizes,
  room: number,
  letter?: string,
): LaidTray {
  const pad = (s.height - s.slot) / 2;
  const cell = s.chip + 2 * pad;
  const fits = count < 2 ? s.pitch : (room - cell - s.slot - pad) / (count - 1);
  const pitch = Math.max(s.slot, Math.min(s.pitch, Math.floor(fits * 2) / 2));
  const slots = Array.from(
    { length: count },
    (_, i): Box => ({ x: at.x + cell + i * pitch, y: at.y + pad, width: s.slot, height: s.slot }),
  );
  const width = cell + (count - 1) * pitch + s.slot + pad;
  const box = { x: at.x, y: at.y, width, height: s.height };
  const chip = { x: at.x + pad, y: at.y + (s.height - s.chip) / 2, width: s.chip, height: s.chip };
  return {
    box,
    slots,
    figures: [rect("tray", box.x, box.y, box.width, box.height, s.height / 2)],
    chip: { look: "thing", box: chip, figures: tagFigures(color, letter) },
  };
}

/**
 * The button that takes a ball without looking: its height, its words' size, its pad and hidden
 * ball, and its width, whatever its words.
 */
export interface ButtonSizes {
  readonly height: number;
  readonly words: number;
  readonly pad: number;
  readonly icon: number;
  readonly width: number;
}

/**
 * The brief's button: 36 high on a phone and as wide as a phone's stage, 298; 44 high and 400 wide
 * on an iPad.
 */
export const BUTTON: Readonly<Record<Device, ButtonSizes>> = {
  phone: { height: 36, words: 15, pad: 10, icon: 24, width: 298 },
  ipad: { height: 44, words: 17, pad: 12, icon: 30, width: 400 },
};

/** The button laid: its box, its frame and words, and the hidden ball at its left. */
export interface LaidButton {
  readonly box: Box;
  readonly figures: readonly Drawn[];
  readonly icon: Stamp;
}

/**
 * The button's width in a room: its own, whatever its words, so that how wide the words are
 * reckoned, which is more than any face writes them, never sets it; wider only where the words at
 * their size pass it, as long Cyrillic ones on an iPad; never past the room, nor narrower than its
 * hidden ball with its pads.
 */
export function buttonWidth(label: string, s: ButtonSizes, room: number): number {
  const need = 3 * s.pad + s.icon + reckon(label) * s.words;
  return Math.max(3 * s.pad + s.icon, Math.min(room, Math.max(s.width, need)));
}

/**
 * The button from a point, its top left, as wide as `buttonWidth` gives in the room, the width it
 * may take from its left: its hidden ball at its left, its words centred in the rest, smaller only
 * where they would pass it, and gone where the room holds no more than the hidden ball.
 */
export function layButton(label: string, at: Point, s: ButtonSizes, room: number): LaidButton {
  const width = buttonWidth(label, s, room);
  const across = Math.max(1, reckon(label));
  const free = width - 3 * s.pad - s.icon;
  const size = Math.max(0, Math.min(s.words, Math.floor((free / across) * 10) / 10));
  const box = { x: at.x, y: at.y, width, height: s.height };
  const middle = at.y + s.height / 2;
  const textLeft = at.x + 2 * s.pad + s.icon;
  return {
    box,
    figures: [
      rect("button", box.x, box.y, box.width, box.height, 8),
      words("button-face", textLeft + (box.x + width - s.pad - textLeft) / 2, middle, size, label),
    ],
    icon: {
      look: "thing button-icon",
      box: { x: at.x + s.pad, y: middle - s.icon / 2, width: s.icon, height: s.icon },
      figures: HIDDEN_BALL,
    },
  };
}
