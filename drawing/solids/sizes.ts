// The sizes of the panel of solids on a phone and on an iPad, in CSS px, as spec's brief of the
// lesson of views lays them: a phone's up to 480 CSS px wide, its sheet of 306 beside the tool bar.
// Nothing here names the DOM.

import type { Device } from "../cards/picture.js";

export { type Device, device } from "../cards/picture.js";

/** A cell of Pip's box: its width and height. */
export interface Cell {
  readonly width: number;
  readonly height: number;
}

/** The arrow at a building's front: how far off its edge, how long, its head, its stroke and its word. */
export interface Arrow {
  readonly off: number;
  readonly length: number;
  readonly head: number;
  readonly width: number;
  /** The type of its word, and how far the word's middle stands past the arrow's tail. */
  readonly size: number;
  readonly below: number;
}

export interface Sizes {
  /** A cube's edge in a building. */
  readonly cube: number;
  /** A square of a view's grid, and the type of a view's caption, its gap above it and its least width. */
  readonly square: number;
  readonly caption: number;
  readonly captionGap: number;
  readonly captionLeast: number;
  /** How far a view's ground reaches past its grid, and its width. */
  readonly groundOver: number;
  readonly ground: number;
  readonly arrow: Arrow;
  /** Pip's box: its cells for up to three things, for four or more, and for number cards. */
  readonly few: Cell;
  readonly many: Cell;
  readonly card: Cell;
  /** A square of a picture in the box, the most a building's cube there, and the room inside a cell. */
  readonly boxSquare: number;
  readonly boxCube: number;
  readonly pad: number;
  /** The type of a side's words in the box and of a card's number. */
  readonly sideWords: number;
  readonly cardNumber: number;
  /** The room above the box's cells under its hairline, and below them. */
  readonly boxGap: number;
}

/**
 * The brief's phone: cubes of 26, squares of 26, so a grid of three columns by three squares is 78
 * wide; Pip's box of three things in cells of 64 by 64, its views at squares of 12, five things in
 * cells of 56 by 56, six number cards in cells of 46 by 40, their numbers 20 px. An iPad: cubes of
 * 44, squares of 36, cells of 96 by 88, the rest grown alike.
 */
export const SIZES: Readonly<Record<Device, Sizes>> = {
  phone: {
    cube: 26,
    square: 26,
    caption: 12,
    captionGap: 4,
    captionLeast: 112,
    groundOver: 4,
    ground: 2.5,
    arrow: { off: 5, length: 22, head: 7, width: 2.5, size: 12, below: 9 },
    few: { width: 64, height: 64 },
    many: { width: 56, height: 56 },
    card: { width: 46, height: 40 },
    boxSquare: 12,
    boxCube: 12,
    pad: 4,
    sideWords: 12,
    cardNumber: 20,
    boxGap: 6,
  },
  ipad: {
    cube: 44,
    square: 36,
    caption: 15,
    captionGap: 6,
    captionLeast: 150,
    groundOver: 6,
    ground: 3,
    arrow: { off: 8, length: 34, head: 10, width: 3, size: 15, below: 12 },
    few: { width: 96, height: 88 },
    many: { width: 84, height: 80 },
    card: { width: 70, height: 60 },
    boxSquare: 18,
    boxCube: 18,
    pad: 6,
    sideWords: 15,
    cardNumber: 30,
    boxGap: 10,
  },
};
