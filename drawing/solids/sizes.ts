// The sizes of the panel of solids on a phone and on an iPad, in CSS px, as spec's briefs of the
// lessons of views and of cubes and dice lay them: a phone's up to 480 CSS px wide, its sheet of 306 beside the tool bar.
// Nothing here names the DOM.

import type { Device } from "../cards/picture.js";

export { type Device, device } from "../cards/picture.js";

/** A cell of the row of options: its width and height. */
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
  /**
   * A square of a view's grid, and the type of a view's caption, its gap above it, its least width,
   * and the most a word of it widens that before it is broken.
   */
  readonly square: number;
  readonly caption: number;
  readonly captionGap: number;
  readonly captionLeast: number;
  readonly captionWord: number;
  /** How far a view's ground reaches past its grid, and its width. */
  readonly groundOver: number;
  readonly ground: number;
  readonly arrow: Arrow;
  /** The row of options: its cells for up to three things, for four or more, and for number cards. */
  readonly few: Cell;
  readonly many: Cell;
  readonly card: Cell;
  /** A square of a picture in the box, the most a building's cube there, and the room inside a cell. */
  readonly boxSquare: number;
  readonly boxCube: number;
  readonly pad: number;
  /**
   * The letter of a picture or a building of the box, its ID upper-cased: its type, and its middle
   * from its cell's top left corner.
   */
  readonly letter: { readonly size: number; readonly x: number; readonly y: number };
  /** The type of a side's words in the box and of a card's number. */
  readonly sideWords: number;
  readonly cardNumber: number;
  /** The room above the box's cells under its hairline, and below them. */
  readonly boxGap: number;
  /** A square of the plan, and the type of the number written on it. */
  readonly planSquare: number;
  readonly planNumber: number;
  /** How far a die in view reaches across, a flat face's side, and the room between them in a line. */
  readonly die: number;
  readonly flatFace: number;
  readonly diceGap: number;
  /** The most a block of cubes is high as drawn, every layer lifted, its cubes smaller past it. */
  readonly blockHeight: number;
  /**
   * A cube of a block sawn apart, seen from above, the least and the most it is wide, and the room
   * between its layers; and the most a cube of a block a learner saws is drawn at whole.
   */
  readonly sawnSquare: { readonly least: number; readonly most: number };
  readonly sawnGap: number;
  readonly sawCube: number;
  /**
   * The most a die's edge is on a track, in the row of dice under it and in a tower, and the type
   * of a track square's number.
   */
  readonly trackEdge: number;
  readonly logEdge: number;
  readonly towerEdge: number;
  readonly trackNumber: number;
  /**
   * A button under the figures: its width and height, the type of its words, the least room beside
   * them within it, and the room between two.
   */
  readonly button: {
    readonly pad: number;
    readonly width: number;
    readonly height: number;
    readonly size: number;
    readonly gap: number;
  };
  /** A square of a net on the sheet; the edge of the cube beside it, and how far its hidden faces stand off it. */
  readonly netSquare: number;
  readonly foldEdge: number;
  readonly foldGap: number;
  /**
   * A tank in depth: the most it takes across and up, the least a side of it is drawn, the width of
   * the column right of it, the stone's side and the room between the two.
   */
  readonly tank: {
    readonly width: number;
    readonly height: number;
    readonly least: number;
    readonly column: number;
    readonly stone: number;
    readonly gap: number;
  };
  /** The most a cube of two blocks is drawn at, and the room between the two. */
  readonly pairCube: number;
  readonly pairGap: number;
  /**
   * A closed box: the line of a way over it, the dot at its start, how far a number stands off an
   * edge and the least an edge is drawn; the room between the box and its faces laid flat, which is
   * the room above the pairs too, and the most the two faces are high; and of a pair's cell, the
   * height of its small box, the type of its short sides and of its squares, on how many lines the
   * squares stand, the room within it and the room between two.
   */
  readonly cuboid: {
    readonly line: number;
    readonly dot: number;
    readonly off: number;
    readonly least: number;
    readonly gap: number;
    readonly tall: number;
    readonly icon: number;
    readonly sides: number;
    readonly squares: number;
    readonly rows: 1 | 2;
    readonly pad: number;
    readonly cellGap: number;
  };
  /** How far a cube a showing brings out stands off its building's left. */
  readonly outGap: number;
  /** The disc of a number a showing counts a cube as: its radius, and the type of its number. */
  readonly countDisc: number;
  readonly countNumber: number;
}

/**
 * The brief's phone: cubes of 26, squares of 26, so a grid of three columns by three squares is 78
 * wide; the row of options of three things in cells of 64 by 64, its views at squares of 12, five
 * things in cells of 56 by 56, six number cards in cells of 46 by 40, their numbers 20 px; the
 * plan's squares 36 by 36, a die 90 across and its flat face 44; a picture's letter 12 px, as on an
 * iPad, the least a child reads, its picture clear of it. A net's squares are 28, over the least a
 * tap takes, so that one of five columns and the cube beside it stand on one line. An iPad: cubes
 * of 44, squares of 36, cells of 96 by 88, the plan's squares 56, a die 140 across, the rest grown
 * alike. A cube of a block sawn apart is 24 square at least on a phone, the least a tap takes. A
 * counted cube's disc is as wide as a cube's top is high, half its edge, so it lies within a top in
 * sight.
 */
export const SIZES: Readonly<Record<Device, Sizes>> = {
  phone: {
    cube: 26,
    square: 26,
    caption: 12,
    captionGap: 4,
    captionLeast: 112,
    captionWord: 112,
    groundOver: 4,
    ground: 2.5,
    arrow: { off: 5, length: 22, head: 7, width: 2.5, size: 12, below: 9 },
    few: { width: 64, height: 64 },
    many: { width: 56, height: 56 },
    card: { width: 46, height: 40 },
    boxSquare: 12,
    boxCube: 12,
    pad: 4,
    letter: { size: 12, x: 7, y: 9 },
    sideWords: 12,
    cardNumber: 20,
    boxGap: 6,
    planSquare: 36,
    planNumber: 20,
    die: 90,
    flatFace: 44,
    diceGap: 16,
    blockHeight: 190,
    sawnSquare: { least: 24, most: 32 },
    sawnGap: 14,
    sawCube: 39,
    trackEdge: 48,
    logEdge: 30,
    towerEdge: 56,
    trackNumber: 15,
    button: { width: 136, height: 36, size: 15, pad: 10, gap: 12 },
    netSquare: 28,
    foldEdge: 36,
    foldGap: 6,
    tank: { width: 155, height: 118, least: 12, column: 78, stone: 46, gap: 10 },
    pairCube: 26,
    pairGap: 16,
    cuboid: {
      line: 3,
      dot: 5,
      off: 6,
      least: 14,
      gap: 12,
      tall: 106,
      icon: 28,
      sides: 13,
      squares: 13,
      rows: 2,
      pad: 5,
      cellGap: 6,
    },
    outGap: 6,
    countDisc: 6.5,
    countNumber: 11,
  },
  ipad: {
    cube: 44,
    square: 36,
    caption: 15,
    captionGap: 6,
    captionLeast: 150,
    captionWord: 150,
    groundOver: 6,
    ground: 3,
    arrow: { off: 8, length: 34, head: 10, width: 3, size: 15, below: 12 },
    few: { width: 96, height: 88 },
    many: { width: 84, height: 80 },
    card: { width: 70, height: 60 },
    boxSquare: 18,
    boxCube: 18,
    pad: 6,
    letter: { size: 12, x: 9, y: 11 },
    sideWords: 15,
    cardNumber: 30,
    boxGap: 10,
    planSquare: 56,
    planNumber: 30,
    die: 140,
    flatFace: 68,
    diceGap: 24,
    blockHeight: 300,
    sawnSquare: { least: 36, most: 56 },
    sawnGap: 28,
    sawCube: 60,
    trackEdge: 84,
    logEdge: 48,
    towerEdge: 90,
    trackNumber: 24,
    button: { width: 180, height: 44, size: 17, pad: 14, gap: 16 },
    netSquare: 56,
    foldEdge: 72,
    foldGap: 12,
    tank: { width: 350, height: 194, least: 20, column: 150, stone: 84, gap: 18 },
    pairCube: 40,
    pairGap: 32,
    cuboid: {
      line: 4,
      dot: 7,
      off: 8,
      least: 20,
      gap: 18,
      tall: 150,
      icon: 40,
      sides: 18,
      squares: 16,
      rows: 1,
      pad: 7,
      cellGap: 14,
    },
    outGap: 10,
    countDisc: 11,
    countNumber: 17,
  },
};

/**
 * A phone's sizes for a building larger than the lessons' two rows of three, or its plan given,
 * whose figures the sizes above would break into lines: cubes of 22, squares of 24 — the least a
 * tap takes —, the plan's squares of 30, a caption in more lines rather than wider, so that a plan
 * of three places stands beside two grids of three columns on a panel 298 wide; the disc of a
 * count as wide as half the smaller edge. The row of options keeps its cells.
 */
export const COMPACT: Sizes = {
  ...SIZES.phone,
  cube: 22,
  square: 24,
  captionLeast: 80,
  arrow: { ...SIZES.phone.arrow, length: 18 },
  planSquare: 30,
  planNumber: 18,
  countDisc: 5.5,
  countNumber: 9,
};

/**
 * The compact sizes of a scene that looks and paints none: its two views, which take no tap, at
 * squares of 16, its captions and the arrow's word smaller, so that they and the cubes a showing brings out stand
 * on the building's line in Russian too.
 */
export const COMPACT_LOOK: Sizes = {
  ...COMPACT,
  square: 16,
  caption: 11,
  outGap: 4,
  arrow: { ...COMPACT.arrow, size: 11 },
};

/**
 * The sizes of a scene whose building a learner builds: the views told, which take no tap, at
 * smaller squares, so that they stand abreast over the building, its cubes small too, and its
 * floor from above, whose squares are the targets; a caption in more lines rather than wider.
 */
export const BUILD: Readonly<Record<Device, Sizes>> = {
  phone: {
    ...SIZES.phone,
    cube: 14,
    square: 16,
    captionLeast: 80,
    planSquare: 28,
    planNumber: 16,
  },
  ipad: {
    ...SIZES.ipad,
    cube: 28,
    square: 24,
    captionLeast: 96,
    planSquare: 40,
    planNumber: 22,
  },
};

/** An iPad's for a floor or views that pass its line at the sizes above. */
export const BUILD_LARGE: Sizes = { ...BUILD.ipad, cube: 24, planSquare: 36, planNumber: 20 };

/** The sizes of two blocks: a caption in more lines rather than wider than its block. */
export const pairSizes = (on: Device): Sizes => ({ ...SIZES[on], captionLeast: 60 });

/** The width of a phone's panel that the sizes of a tank and its column fill. */
const PHONE = 298;

/** The sizes a scene of a tank takes: on a phone's panel narrower than the usual the tank gives the width up, never its column. */
export const tankSizes = (on: Device, width: number): Sizes => {
  const { tank } = SIZES[on];
  const short = on === "phone" ? Math.max(0, PHONE - width) : 0;
  return { ...SIZES[on], tank: { ...tank, width: tank.width - short } };
};
