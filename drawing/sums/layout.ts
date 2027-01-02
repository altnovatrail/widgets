// Where the panel of sums lays a wall, a magic figure, a column or a number, in CSS pixels, from the scene and
// the width, top to bottom: the figure, centred — a wall's rows of bricks, each brick half over the
// two under it, or a triangle's or a cross's circles or a grid's boxes with a hairline along each
// line, a sum's tag
// beside a line where the scene gives each line its own, a star's circles at its points and at the
// corners between them, or a product in one line as productLayout.ts lays it, or a column as columnLayout.ts lays it, a
// box round each place to fill and none round a digit given, or a number's places side by side, the
// sum of its digits and its tests in rows under them —; then, past a hairline, the row of options, its
// cards in cells, in balanced lines where one line cannot hold them: a card a lesson's step hides
// leaves its cell empty, and the box hidden whole, or its lines hidden whole at the bottom, take no
// room, as nothing lies under the box; on a phone, whose panel under a column of three numbers or a
// grid of three rows would run past the sheet's fold, the cards stand at the right of a column or a
// grid, two to a line, past a hairline down the panel, and the figure keeps its place whatever a
// step hides. Each line of a figure is a part of its own, its outline the band along its circles,
// a grid's on over its sum's tag. What a state lays — the numbers, the
// "?", the card chosen, a spent card faded — is shown.ts's. A target of darts is laid by
// targetLayout.ts, which the panel's layout holds. Nothing here names the DOM.

import { isLetter } from "../../kinds/sums/column.js";
import { toFill } from "../../kinds/sums/figure.js";
import type { Scene } from "../../kinds/sums/kind.js";
import type { Shape } from "../../kinds/sums/magic.js";
import { ALTERNATING, DIGIT_SUM, type TestNumber, testPart } from "../../kinds/sums/number.js";
import { boxHidden, parts } from "../../kinds/sums/parts.js";
import { factorPart, RESULT } from "../../kinds/sums/product.js";
import type { Magic } from "../../kinds/sums/scene.js";
import { type Device, device } from "../cards/picture.js";
import { type Box, boxAround, type Point } from "../frame.js";
import {
  BOX_BOTTOM,
  BOX_EDGE,
  BOX_GAP,
  type BoxLaid,
  boxHairs,
  cellCentre,
  shownBox,
} from "../line/box.js";
import { circle, type Drawn, path, rect, words } from "../line/shapes.js";
import { type AloneLaid, aloneLaid } from "./alone.js";
import type { AlonePicture } from "./alonePicture.js";
import { type ColumnSizes, columnLaid, columnSizes } from "./columnLayout.js";
import { type ProductSizes, productLaid } from "./productLayout.js";
import { type TargetLayout, targetLayout } from "./targetLayout.js";

/** The sizes of the panel on a phone and on an iPad, in CSS px. */
export interface Sizes {
  /** The room above the figure and under all where the scene has no box. */
  readonly top: number;
  /** A brick of a wall. */
  readonly brick: { readonly width: number; readonly height: number };
  /** A circle of a magic figure, across. */
  readonly circle: number;
  /** A triangle of any side, from the outer edges of its circles. */
  readonly triangle: { readonly width: number; readonly height: number };
  /** The pitch of a cross's cells, each holding a circle. */
  readonly cross: number;
  /**
   * A star, by its points: how far its points' middles lie from its own, and its circles, across:
   * the corners of one of five lie close round its middle, so its circles are smaller.
   */
  readonly star: Readonly<Record<number, { readonly radius: number; readonly circle: number }>>;
  /**
   * The pitch of a grid's cells, each holding a box as wide as a circle: wider than a cross's, since
   * a grid's lines lie side by side and the farthest mark round one keeps off its neighbours'
   * numbers; on a phone no wider, so that the cards stand beside a grid of three by three.
   */
  readonly grid: number;
  /** The type of a number in a brick or a circle. */
  readonly type: number;
  /** A sum's tag: its pill, its room from the circle it stands beside, and its type. */
  readonly tag: {
    readonly width: number;
    readonly height: number;
    readonly gap: number;
    readonly type: number;
  };
  /** A cell of the row of options, and the side of the card drawn in it. */
  readonly cell: { readonly width: number; readonly height: number };
  readonly card: number;
  /** A column: its cells, its carry places, its sign and its rule. */
  readonly column: ColumnSizes;
  /** What stands under a number's places. */
  readonly number: NumberSizes;
  /** A product in one line. */
  readonly product: ProductSizes;
}

/** The rows under a number's places: the room over each, its height and its type. */
export interface NumberSizes {
  readonly gap: number;
  readonly sum: { readonly height: number; readonly type: number };
  /** How far under the places the strokes run that tell the digits taken by turns apart. */
  readonly turn: number;
  /** A test's pill, as wide as the longest words of either language. */
  readonly test: { readonly width: number; readonly height: number; readonly type: number };
}

/**
 * The sizes of the lesson's brief: on a phone of 390 CSS px, whose panel is 298 wide, bricks of 64
 * by 36, circles of 40 — a triangle 220 wide and 190 high, a cross of cells of 44, a grid of 50 —, the row of options in
 * cells of 46 by 40; on an iPad bricks of 96 by 52, circles of 60, a grid's cells of 80, cells of 56 by 48. A column's
 * cells are 40 by 44 on a phone, 56 by 60 on an iPad, its carry places 34 by 26 and 44 by 32, each
 * past the least side a tap acts on; a phone's column of four digits is narrower, its cells 36 wide,
 * so that the digits still stand beside it.
 */
export const SIZES: Readonly<Record<Device, Sizes>> = {
  phone: {
    top: 8,
    brick: { width: 64, height: 36 },
    circle: 40,
    triangle: { width: 220, height: 190 },
    cross: 44,
    star: { 5: { radius: 94, circle: 34 }, 6: { radius: 90, circle: 40 } },
    grid: 50,
    type: 18,
    tag: { width: 32, height: 24, gap: 6, type: 14 },
    cell: { width: 46, height: 40 },
    card: 32,
    column: {
      cell: { width: 40, height: 44 },
      gap: 6,
      carry: { width: 34, height: 26, type: 14 },
      sign: 28,
      rule: 6,
      wide: {
        cell: { width: 36, height: 44 },
        gap: 4,
        carry: { width: 32, height: 26, type: 14 },
        sign: 18,
      },
    },
    number: {
      gap: 8,
      sum: { height: 24, type: 15 },
      turn: 5,
      test: { width: 172, height: 26, type: 13 },
    },
    product: {
      cell: { width: 40, height: 44 },
      gap: 2,
      sign: 20,
      type: 18,
      over: 8,
      smaller: { height: 24, type: 14 },
      working: { width: 236, height: 32, type: 15 },
    },
  },
  ipad: {
    top: 12,
    brick: { width: 96, height: 52 },
    circle: 60,
    triangle: { width: 330, height: 285 },
    cross: 66,
    star: { 5: { radius: 141, circle: 51 }, 6: { radius: 135, circle: 60 } },
    grid: 80,
    type: 26,
    tag: { width: 44, height: 32, gap: 8, type: 18 },
    cell: { width: 56, height: 48 },
    card: 40,
    column: {
      cell: { width: 56, height: 60 },
      gap: 8,
      carry: { width: 44, height: 32, type: 18 },
      sign: 40,
      rule: 8,
    },
    number: {
      gap: 10,
      sum: { height: 32, type: 22 },
      turn: 6,
      test: { width: 240, height: 34, type: 18 },
    },
    product: {
      cell: { width: 56, height: 60 },
      gap: 4,
      sign: 32,
      type: 26,
      over: 12,
      smaller: { height: 32, type: 19 },
      working: { width: 340, height: 44, type: 21 },
    },
  },
};

/**
 * The cards beside a column, a grid or a number with digits given on a phone: their cells two to a line and the cards in them,
 * and the room either side of the hairline between the figure and the box, a grid's the narrower,
 * as three boxes and a tag leave less.
 */
export const BESIDE = {
  cell: { width: 42, height: 38 },
  card: 30,
  perLine: 2,
  gap: { column: 12, grid: 10, number: 12 },
} as const;

/** How wide a digit is, at most, as a share of its type. */
const DIGIT = 0.6;

/** The type of a number that its room holds: the type given, smaller where the digits are many. */
export const fitted = (number: number, room: number, type: number): number =>
  Math.min(type, Math.floor((10 * room) / (DIGIT * String(number).length)) / 10);

/** How far a tag's number keeps within its pill, both sides together. */
export const TAG_INSET = 3;

/** The least side of what a tap acts on. */
export const TARGET = 24;

/** How far a line's band reaches past its circles' sides. */
export const BAND = 4;

/** The roundness of a grid's box, whose side is a circle's. */
export const GRID_CORNER = 6;

/** How far a brick's face keeps within its box, so two bricks side by side read as two. */
export const BRICK_INSET = 1;

/**
 * A brick, a circle or a column's place as laid: its part, its index among the scene's places, its
 * box and middle, and the type of its number where it is not the layout's, a carry's smaller.
 */
export interface LaidPlace {
  readonly id: string;
  readonly index: number;
  readonly box: Box;
  readonly at: Point;
  readonly type?: number;
}

/**
 * A line of a magic figure, or a column, as laid: its part and name, its circles' middles from its first to its
 * last, its outline — the band along its circles, a grid's on over its tag —, and the box round the band.
 */
export interface LaidLine {
  readonly id: string;
  readonly name: string;
  readonly from: Point;
  readonly to: Point;
  readonly outline: readonly Point[];
  readonly box: Box;
  /** The room at its end for the sum written out, where every line makes one untold. */
  readonly end?: Box;
}

/** A sum's tag as laid: its part, its line's name, its sum and its pill. */
export interface LaidTag {
  readonly id: string;
  readonly line: string;
  readonly sum: number;
  readonly box: Box;
}

/** A row under a number's places or a product as laid: its part and its box, a test with its number. */
export interface LaidRow {
  readonly id: string;
  readonly by: TestNumber | null;
  readonly box: Box;
}

/** A card of the row of options as laid: its part, its number and its cell, which a tap acts on. */
export interface LaidCard {
  readonly id: string;
  readonly number: number;
  readonly cell: Box;
}

export interface Layout {
  readonly device: Device;
  readonly width: number;
  readonly height: number;
  /** The figure's form, a target where its own layout lays it, and the box round all it lays. */
  readonly form: "wall" | Shape | "column" | "product" | "number" | "target" | "alone";
  readonly figure: Box;
  /** The bricks, the circles or the column's places, in the order of the scene's places. */
  readonly places: readonly LaidPlace[];
  readonly lines: readonly LaidLine[];
  readonly tags: readonly LaidTag[];
  /**
   * The rows under a number's places, the sum of its digits, those taken by turns, then its tests;
   * or under a product, which factor is the smaller, then what is worked out.
   */
  readonly rows: readonly LaidRow[];
  /** The row of options and its cards in the order it shows them; null and none where the scene has none. */
  readonly box: BoxLaid | null;
  readonly cards: readonly LaidCard[];
  /** The side a card is drawn at. */
  readonly card: number;
  /** The type of a place's number. */
  readonly type: number;
  /** What no state changes: the bricks and circles, the lines' hairlines, the tags, the box's hairlines. */
  readonly figures: readonly Drawn[];
  /** A target of darts as its own layout lays it; null for a wall or a magic figure. */
  readonly target: TargetLayout | null;
  /** A picture of its own as its module lays it; null for a figure or a target. */
  readonly alone: AlonePicture | null;
}

/** Whether a scene is a figure, which this layout lays, not a target or a picture of its own. */
export const inFigure = (scene: Scene): boolean => scene.targets === null && scene.alone === null;

const boxAt = (at: Point, width: number, height: number): Box => ({
  x: at.x - width / 2,
  y: at.y - height / 2,
  width,
  height,
});

/** The box round boxes and points. */
function bounds(boxes: readonly Box[], points: readonly Point[]): Box {
  const corners = boxes.flatMap((b) => [b, { x: b.x + b.width, y: b.y + b.height }]);
  return boxAround([...corners, ...points], 0);
}

/** Where each brick's middle lies, by its row from the bottom and its place from the left. */
function wallCentres(scene: Scene, s: Sizes): Point[] {
  const { width, height } = s.brick;
  const rows = Math.max(0, ...parts(scene).flatMap((p) => (p.of === "brick" ? [p.row] : [])));
  return parts(scene).flatMap((p) =>
    p.of === "brick"
      ? [
          {
            x: (p.place - 1) * width + ((p.row - 1) * width) / 2 + width / 2,
            y: (rows - p.row) * height + height / 2,
          },
        ]
      : [],
  );
}

/**
 * Where each circle's middle lies: a triangle's corners at its top and its bottom corners, the
 * other circles evenly along each side, clockwise from the top; a cross's in cells of the device's
 * pitch, its arm's cells each side of the middle, row by row from the top; a star's points round
 * its middle, clockwise from the top, each corner between two of them where the lines cross; a
 * grid's boxes in cells of its own pitch, row by row.
 */
function magicCentres(magic: Magic, s: Sizes): Point[] {
  const r = s.circle / 2;
  const c = magic.shape === "grid" ? s.grid : s.cross;
  const cell = (column: number, row: number): Point => ({
    x: (column + 0.5) * c,
    y: (row + 0.5) * c,
  });
  if (magic.shape === "grid") {
    return Array.from({ length: magic.size * magic.columns }, (_, i) =>
      cell(i % magic.columns, Math.floor(i / magic.columns)),
    );
  }
  if (magic.shape === "cross") {
    const arm = magic.size;
    const along = Array.from({ length: arm }, (_, i) => i);
    return [
      ...along.map((i) => cell(arm, i)),
      ...Array.from({ length: 2 * arm + 1 }, (_, i) => cell(i, arm)),
      ...along.map((i) => cell(arm, arm + 1 + i)),
    ];
  }
  if (magic.shape === "star") {
    const count = magic.size;
    const { radius } = s.star[count] as { radius: number };
    const turn = Math.PI / count;
    // Where the line of two points past one meets the next such line, half way between them.
    const inner = (radius * Math.cos(2 * turn)) / Math.cos(turn);
    return Array.from({ length: 2 * count }, (_, i) => {
      const far = i % 2 === 0 ? radius : inner;
      return { x: far * Math.sin(i * turn), y: -far * Math.cos(i * turn) };
    });
  }
  const { width, height } = s.triangle;
  const top = { x: width / 2, y: r };
  const right = { x: width - r, y: height - r };
  const left = { x: r, y: height - r };
  const step = magic.size - 1;
  const side = (a: Point, b: Point): Point[] =>
    Array.from({ length: step }, (_, k) => ({
      x: a.x + ((b.x - a.x) * k) / step,
      y: a.y + ((b.y - a.y) * k) / step,
    }));
  return [...side(top, right), ...side(right, left), ...side(left, top)];
}

const unit = (from: Point, to: Point): Point => {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  return { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
};

/**
 * The band along a line's circles: from its first to its last, past each by a circle's half and as
 * wide as a circle and its band; on over the line's tag, to its far edge, where one is given.
 */
function bandOf(from: Point, to: Point, r: number, tag?: Box): Point[] {
  const d = unit(from, to);
  const n = { x: -d.y, y: d.x };
  const reach = r + BAND;
  const a = { x: from.x - d.x * r, y: from.y - d.y * r };
  const past =
    tag === undefined
      ? r
      : (tag.x + tag.width / 2 - to.x) * d.x +
        (tag.y + tag.height / 2 - to.y) * d.y +
        (Math.abs(d.x) * tag.width + Math.abs(d.y) * tag.height) / 2;
  const b = { x: to.x + d.x * past, y: to.y + d.y * past };
  return [
    { x: a.x + n.x * reach, y: a.y + n.y * reach },
    { x: b.x + n.x * reach, y: b.y + n.y * reach },
    { x: b.x - n.x * reach, y: b.y - n.y * reach },
    { x: a.x - n.x * reach, y: a.y - n.y * reach },
  ];
}

/**
 * Where a line's tag stands: on a triangle beside the side's middle, out from the figure along the
 * side's normal; on a cross and a star past the line's last circle, along the line, since the
 * circles in its middle stand on another line too; on a grid at the line's end, a row's to the right of its last box, a
 * column's under it, a diagonal's past both, at the corner that the rows' and the columns' tags
 * leave free. Its room from the circle is the device's gap.
 */
function tagAt(shape: Shape, centres: readonly Point[], slots: readonly number[], s: Sizes): Box {
  const { width, height, gap } = s.tag;
  const first = centres[slots[0] as number] as Point;
  const last = centres[slots.at(-1) as number] as Point;
  const room = s.circle / 2 + gap;
  if (shape === "grid") {
    const x = Math.sign(Math.round(last.x - first.x));
    const y = Math.sign(Math.round(last.y - first.y));
    const at = { x: last.x + x * (room + width / 2), y: last.y + y * (room + height / 2) };
    return boxAt(at, width, height);
  }
  let anchor = last;
  let dir = unit(first, last);
  if (shape === "triangle") {
    anchor = { x: (first.x + last.x) / 2, y: (first.y + last.y) / 2 };
    const middle = {
      x: centres.reduce((sum, c) => sum + c.x, 0) / centres.length,
      y: centres.reduce((sum, c) => sum + c.y, 0) / centres.length,
    };
    const n = { x: -dir.y, y: dir.x };
    const out = (anchor.x - middle.x) * n.x + (anchor.y - middle.y) * n.y >= 0 ? 1 : -1;
    dir = { x: n.x * out, y: n.y * out };
  }
  const reach = room + Math.abs(dir.x) * (width / 2) + Math.abs(dir.y) * (height / 2);
  return boxAt({ x: anchor.x + dir.x * reach, y: anchor.y + dir.y * reach }, width, height);
}

// A hundredth of a pixel is finer than the screen shows, and keeps a path short.
const hundredth = (value: number): number => Math.round(value * 100) / 100;

const moved = (b: Box, dx: number, dy: number): Box => ({ ...b, x: b.x + dx, y: b.y + dy });
const shifted = (p: Point, dx: number, dy: number): Point => ({ x: p.x + dx, y: p.y + dy });

/**
 * The look of a place by what the scene gives it: a number; nothing to fill, or a star, a digit
 * hidden; the "?"; or a letter.
 */
const placeLook = (base: string, holds: unknown): string => {
  if (typeof holds === "number") return base;
  if (holds === "?") return `${base} asked`;
  return isLetter(holds as string | null) ? `${base} letter` : `${base} open`;
};

/**
 * The row of options of a count of cards under a top: a hairline across the panel, then the cards
 * in cells of the device's size — in one line where it holds them, else in as few lines as hold
 * them, each as long as the others or one shorter, the longer first, so nine on a phone's panel lie in lines of five and four. Each line is centred.
 */
export function boxLayout(count: number, width: number, top: number, s: Sizes): BoxLaid {
  const room = Math.max(0, width - 2 * BOX_EDGE);
  const cell = Math.min(s.cell.width, room);
  const row = s.cell.height;
  const perLine = Math.max(1, Math.floor(room / cell));
  const used = count === 0 ? 0 : Math.ceil(count / perLine);
  // Each line holds the share, the first `extra` lines one card more.
  const share = Math.floor(count / Math.max(1, used));
  const extra = count - share * used;
  const per = share + (extra > 0 ? 1 : 0);
  const widest = per * cell;
  const ruleY = top + BOX_GAP;
  const rowTop = ruleY + BOX_GAP;
  const left = (width - widest) / 2;
  const cells: Box[] = [];
  for (let line = 0; line < used; line++) {
    const inLine = share + (line < extra ? 1 : 0);
    for (let k = 0; k < inLine; k++) {
      cells.push({
        x: left + ((per - inLine) * cell) / 2 + k * cell,
        y: rowTop + line * row,
        width: cell,
        height: row,
      });
    }
  }
  return {
    rule: { y: ruleY, from: BOX_EDGE + 7, to: width - BOX_EDGE - 7 },
    cells,
    size: Math.max(0, Math.min(s.card, row - 8, cell - 4)),
    lift: 0,
    box: { x: left, y: rowTop, width: widest, height: used * row },
    bottom: rowTop + used * row + BOX_BOTTOM,
  };
}

/**
 * The box of a count of cards at the right of a column or a grid, on a phone: its lines of two from
 * the left, half way down the figure where the figure is the taller, a line's cells touching; and
 * the hairline down the panel between the two, a pixel wide, the gap either side of it.
 */
export function besideLayout(count: number, figure: Box, gap: number): { box: BoxLaid; hair: Box } {
  const { cell, card, perLine } = BESIDE;
  const height = Math.ceil(count / perLine) * cell.height;
  const x = figure.x + figure.width + 2 * gap;
  const y = figure.y + Math.max(0, (figure.height - height) / 2);
  const cells = Array.from(
    { length: count },
    (_, i): Box => ({
      x: x + (i % perLine) * cell.width,
      y: y + Math.floor(i / perLine) * cell.height,
      ...cell,
    }),
  );
  const hairX = figure.x + figure.width + gap;
  const down = Math.max(figure.height, height);
  return {
    box: {
      rule: { y: figure.y, from: hairX, to: hairX },
      cells,
      size: card,
      lift: 0,
      box: { x, y, width: perLine * cell.width, height },
      bottom: y + height + BOX_BOTTOM,
    },
    hair: { x: hairX - 0.5, y: figure.y, width: 1, height: down },
  };
}

/** What a figure lays, centred on the panel, before the row of options. */
type FigureLaid = Pick<Layout, "form" | "figure" | "places" | "lines" | "tags" | "rows"> & {
  readonly figures: Drawn[];
};

/**
 * A column centred in a width, its top the device's room down: each place in its box, a given digit
 * with none, each column's band, the sign and the rule.
 */
function columnFigure(scene: Scene, width: number, s: Sizes): FigureLaid {
  const round = columnLaid(scene, s.column, s.type).round;
  const at = { x: (width - round.width) / 2 - round.x, y: s.top - round.y };
  const laid = columnLaid(scene, s.column, s.type, at);
  const figures: Drawn[] = [];
  const places = laid.places.map(({ index, box, type }): LaidPlace => {
    const spot = scene.places[index] as { id: string; holds: unknown };
    if (typeof spot.holds !== "number") {
      const base = type === undefined ? "cell" : "carry";
      figures.push(rect(placeLook(base, spot.holds), box.x, box.y, box.width, box.height, 4));
    }
    const centre = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    return { id: spot.id, index, box, at: centre, ...(type === undefined ? {} : { type }) };
  });
  figures.push(...laid.figures);
  const lines = laid.bands.map(({ id, outline }): LaidLine => {
    const [a, , c] = outline as [Point, Point, Point, Point];
    const x = (a.x + c.x) / 2;
    return {
      id,
      name: id,
      from: { x, y: a.y },
      to: { x, y: c.y },
      outline,
      box: bounds([], outline),
    };
  });
  return {
    form: "column",
    figure: laid.round,
    places,
    lines,
    tags: [],
    rows: [],
    figures,
  };
}

/**
 * A product centred in a width, its top the device's room down: each cell in its box, a digit given
 * with none, each number's band, the signs, and the lines under it.
 */
function productFigure(scene: Scene, width: number, s: Sizes): FigureLaid {
  const laid = productLaid(scene, width, s.top, s.product);
  const figures: Drawn[] = [];
  const places = laid.places.map((box, index): LaidPlace => {
    const { id, holds } = scene.places[index] as { id: string; holds: unknown };
    if (typeof holds !== "number") {
      figures.push(rect(placeLook("cell", holds), box.x, box.y, box.width, box.height, 4));
    }
    return { id, index, box, at: cellCentre(box) };
  });
  figures.push(...laid.figures);
  const names = [factorPart(1), factorPart(2), RESULT];
  const lines = laid.bands.map((outline, i): LaidLine => {
    const box = bounds([], outline);
    const y = box.y + box.height / 2;
    return {
      id: names[i] as string,
      name: names[i] as string,
      from: { x: box.x, y },
      to: { x: box.x + box.width, y },
      outline,
      box,
    };
  });
  const rows = laid.rows.map(({ id, box }): LaidRow => ({ id, by: null, box }));
  return { form: "product", figure: laid.round, places, lines, tags: [], rows, figures };
}

/** The most a digit's sum may take: a digit for each place and two of the sum, the signs between. */
const sumWidth = (places: number, type: number): number =>
  Math.ceil(type * (2 * DIGIT * places + 2 * DIGIT + 2 * DIGIT * places));

/** How long the stroke is before a row of the digits taken by turns. */
const TURN = 18;

/** The stroke of the digits taken by turns: plain for the first, the third and so on, else dashed. */
const turnStroke = (turn: number, from: number, to: number, y: number): Drawn =>
  path(turn === 0 ? "turn" : "turn other", `M${from} ${y}L${to} ${y}`);

/**
 * A number's places side by side from the first, centred in a width, each the size of a column's
 * cell, a digit given with no box, its top the device's room down; under them the sum of its digits,
 * a row, the sums of those taken by turns and their gap, three, and its tests, a row each.
 */
function numberFigure(scene: Scene, width: number, s: Sizes): FigureLaid {
  const number = scene.number;
  const count = scene.places.length;
  // Its cards under it, a pool's number keeps the wide cells; the digits stand beside one given.
  const { cell, gap } = number?.given === true ? columnSizes(s.column, count) : s.column;
  const across = count * (cell.width + gap) - gap;
  const places = scene.places.map(({ id }, index): LaidPlace => {
    const x = (width - across) / 2 + index * (cell.width + gap);
    const box = { x, y: s.top, ...cell };
    return { id, index, box, at: { x: x + cell.width / 2, y: s.top + cell.height / 2 } };
  });
  const figures = places.flatMap(({ index, box }) => {
    const holds = (scene.places[index] as { holds: unknown }).holds;
    return typeof holds === "number"
      ? []
      : [rect(placeLook("cell", holds), box.x, box.y, box.width, box.height, 4)];
  });
  const { sum, test, gap: over } = s.number;
  const rows: LaidRow[] = [];
  let bottom = s.top + cell.height;
  const row = (id: string, by: TestNumber | null, wide: number, height: number) => {
    const box = { x: (width - wide) / 2, y: bottom + over, width: wide, height };
    rows.push({ id, by, box });
    bottom = box.y + height;
    return box;
  };
  if (number?.alternating === true) {
    // Every second digit is told apart by the stroke under it, and its row by the same stroke.
    for (const [i, { box }] of places.entries()) {
      const y = box.y + box.height + s.number.turn;
      figures.push(turnStroke(i % 2, box.x + 2, box.x + box.width - 2, y));
    }
    bottom += s.number.turn;
  }
  if (number?.digitSum === true) row(DIGIT_SUM, null, sumWidth(count, sum.type), sum.height);
  if (number?.alternating === true) {
    // Of four places each row adds two digits, and so does the gap of the two at most.
    const wide = sumWidth(2, sum.type) + 2 * TURN;
    const { x, y } = row(ALTERNATING, null, wide, 3 * sum.height);
    for (const turn of [0, 1]) {
      figures.push(turnStroke(turn, x, x + TURN, y + (turn + 0.5) * sum.height));
    }
  }
  for (const by of number?.by ?? []) {
    const { x, y } = row(testPart(by), by, test.width, test.height);
    figures.push(rect("tag", x, y, test.width, test.height, test.height / 2));
  }
  const widest = Math.max(across, ...rows.map(({ box }) => box.width));
  const figure: Box = {
    x: (width - widest) / 2,
    y: s.top,
    width: widest,
    height: bottom - s.top,
  };
  return { form: "number", figure, places, lines: [], tags: [], rows, figures };
}

/** The figure of a scene centred in a width. */
const figureIn = (scene: Scene, width: number, s: Sizes): FigureLaid => {
  if (scene.column !== null) return columnFigure(scene, width, s);
  if (scene.product !== null) return productFigure(scene, width, s);
  return scene.number !== null ? numberFigure(scene, width, s) : figureLaid(scene, width, s);
};

/**
 * The panel laid for a scene of a wall, a magic figure, a column or a number at a width, without the box or
 * the cards of it that a lesson's step hides by their parts: each part shown lies where it would
 * with nothing hidden.
 */
export function layout(scene: Scene, width: number, hidden: readonly string[] = []): Layout {
  const on = device(width);
  const s = SIZES[on];
  const laid = (within: number): FigureLaid => figureIn(scene, within, s);
  const gap = on === "phone" && scene.box !== null ? besideGap(scene) : null;
  const alone = laid(width);
  // The cards stand beside the figure on a phone whose panel holds the two side by side.
  const room = gap === null ? 0 : 2 * gap + BESIDE.perLine * BESIDE.cell.width;
  return gap !== null && alone.figure.width + room <= width - 2 * BOX_EDGE
    ? boxLaid(scene, width, hidden, s, on, gap, laid(width - room))
    : boxLaid(scene, width, hidden, s, on, null, alone);
}

/** The room either side of the hairline where the cards may stand beside the figure; null where never. */
const besideGap = (scene: Scene): number | null => {
  if (scene.column !== null) return BESIDE.gap.column;
  if (scene.number?.given === true) return BESIDE.gap.number;
  return scene.magic?.shape === "grid" ? BESIDE.gap.grid : null;
};

/** A wall or a magic figure centred in a width, its top the device's room down. */
function figureLaid(scene: Scene, width: number, sizes: Sizes): FigureLaid {
  const magic = scene.magic;
  const star = magic?.shape === "star" ? sizes.star[magic.size] : undefined;
  const s = star === undefined ? sizes : { ...sizes, circle: star.circle };
  const r = s.circle / 2;
  const form = magic === null ? "wall" : magic.shape;
  const centres = magic === null ? wallCentres(scene, s) : magicCentres(magic, s);
  const own = (at: Point): Box =>
    magic === null ? boxAt(at, s.brick.width, s.brick.height) : boxAt(at, s.circle, s.circle);
  // Where every line makes one untold sum, each keeps room at its end for the sum written out, so
  // that nothing moves when it is.
  const tags = (magic?.lines ?? []).flatMap((line) =>
    magic === null || (line.tag === null && !magic.equal)
      ? []
      : [{ line, box: tagAt(magic.shape, centres, line.slots, s) }],
  );
  const lines = (magic?.lines ?? []).map((line) => {
    const from = centres[line.slots[0] as number] as Point;
    const to = centres[line.slots.at(-1) as number] as Point;
    // A grid's rows and columns meet on every box, so a line's own ground is its sum's tag: the
    // band runs on over it, and a tap there lands on the one line. A diagonal's tag stands off its
    // slope, where a band would cross the tag beside it, and its hairline ties the two.
    const tag = /^(row|column)-/.test(line.name)
      ? tags.find((t) => t.line === line)?.box
      : undefined;
    const end = magic?.equal === true ? tags.find((t) => t.line === line)?.box : undefined;
    return { line, from, to, outline: bandOf(from, to, r, tag), end };
  });
  const round = bounds(
    [...centres.map(own), ...tags.map((t) => t.box)],
    lines.flatMap((l) => l.outline),
  );
  const dx = (width - round.width) / 2 - round.x;
  const dy = s.top - round.y;
  const places = scene.places.map(
    (spot, index): LaidPlace => ({
      id: spot.id,
      index,
      box: moved(own(centres[index] as Point), dx, dy),
      at: shifted(centres[index] as Point, dx, dy),
    }),
  );
  const figures: Drawn[] = [];
  // A grid's diagonal runs its hairline on to its tag, which stands in the row of the columns'
  // tags and would read as one of them.
  const reach = new Map(
    tags.flatMap(({ line, box }) =>
      magic?.shape === "grid" && line.tag !== null && line.name.startsWith("diagonal")
        ? [[line.id, { x: box.x + box.width / 2, y: box.y + box.height / 2 }] as const]
        : [],
    ),
  );
  const laidLines = lines.map(({ line, from, to, outline, end: room }): LaidLine => {
    const moves = outline.map((p) => shifted(p, dx, dy));
    const a = shifted(from, dx, dy);
    const b = shifted(to, dx, dy);
    const end = shifted(reach.get(line.id) ?? to, dx, dy);
    figures.push(
      path("side", `M${hundredth(a.x)} ${hundredth(a.y)}L${hundredth(end.x)} ${hundredth(end.y)}`),
    );
    return {
      id: line.id,
      name: line.name,
      from: a,
      to: b,
      outline: moves,
      box: bounds([], moves),
      ...(room === undefined ? {} : { end: moved(room, dx, dy) }),
    };
  });
  for (const place of places) {
    const holds = (scene.places[place.index] as { holds: unknown }).holds;
    if (magic === null) {
      const { x, y, width: w, height: h } = place.box;
      const i = BRICK_INSET;
      figures.push(rect(placeLook("brick", holds), x + i, y + i, w - 2 * i, h - 2 * i, 3));
    } else if (magic.shape === "grid") {
      const { x, y, width: w } = place.box;
      figures.push(rect(placeLook("slot", holds), x + 1, y + 1, w - 2, w - 2, GRID_CORNER));
    } else {
      figures.push(circle(placeLook("slot", holds), place.at.x, place.at.y, r - 1));
    }
  }
  const laidTags = tags.flatMap(({ line, box }): LaidTag[] => {
    if (line.tag === null || line.sum === null) return [];
    const b = moved(box, dx, dy);
    figures.push(
      rect("tag", b.x, b.y, b.width, b.height, b.height / 2),
      words(
        "tag-sum",
        b.x + b.width / 2,
        b.y + b.height / 2,
        fitted(line.sum, b.width - TAG_INSET, s.tag.type),
        String(line.sum),
      ),
    );
    return [{ id: line.tag, line: line.name, sum: line.sum, box: b }];
  });
  return {
    form,
    figure: moved(round, dx, dy),
    places,
    lines: laidLines,
    tags: laidTags,
    rows: [],
    figures,
  };
}

/** The panel with the row of options under its figure or beside it, the cards a lesson's step hides left out. */
function boxLaid(
  scene: Scene,
  width: number,
  hidden: readonly string[],
  s: Sizes,
  on: Device,
  beside: number | null,
  { form, figure, places, lines, tags, rows, figures }: FigureLaid,
): Layout {
  const bottom = figure.y + figure.height;
  const count = scene.box?.length ?? 0;
  const aside = beside === null ? null : besideLayout(count, figure, beside);
  const laid = scene.box === null ? null : (aside?.box ?? boxLayout(count, width, bottom, s));
  const cards = parts(scene).flatMap((p) => (p.of === "card" ? [p] : []));
  const veiled = boxHidden(scene, hidden);
  const shows = (i: number) => !veiled.whole && !veiled.members.has(cards[i]?.id ?? "");
  const box = laid === null ? null : shownBox(laid, shows);
  if (box !== null) {
    const [across, ...between] = boxHairs(box, "rule", shows) as [Drawn, ...Drawn[]];
    // Beside the figure the hairline runs down the panel, in place of the one across it.
    const hair = aside?.hair;
    figures.push(
      hair === undefined ? across : rect("rule", hair.x, hair.y, hair.width, hair.height),
      ...between,
    );
  }
  return {
    device: on,
    width,
    height: Math.max(box === null || beside !== null ? bottom + s.top : 0, box?.bottom ?? 0),
    form,
    figure,
    places,
    lines,
    tags,
    rows,
    box,
    cards: cards.flatMap((c, i) =>
      shows(i) ? [{ id: c.id, number: c.number, cell: box?.cells[i] as Box }] : [],
    ),
    card: box?.size ?? 0,
    type: s.type,
    figures,
    target: null,
    alone: null,
  };
}

/**
 * The panel laid for any scene at a width: a wall or a magic figure as `layout` lays it; a target
 * as `targetLayout` lays it and a picture of its own as `aloneLaid` does, with no place, line, tag
 * or card of a figure; each without the parts a lesson's step hides.
 */
export function panelLayout(scene: Scene, width: number, hidden: readonly string[] = []): Layout {
  if (inFigure(scene)) return layout(scene, width, hidden);
  const alone = scene.alone === null ? null : aloneLaid(scene.alone, width, hidden);
  const target = alone === null ? targetLayout(scene, width, hidden) : null;
  const { device: on, height } = (alone ?? target) as AloneLaid | TargetLayout;
  return {
    device: on,
    width,
    height,
    form: alone === null ? "target" : "alone",
    figure: { x: 0, y: 0, width, height },
    places: [],
    lines: [],
    tags: [],
    rows: [],
    box: null,
    cards: [],
    card: 0,
    type: SIZES[on].type,
    figures: [],
    target,
    alone: alone?.picture ?? null,
  };
}

/** Whether a laid place is one to fill: empty, or the "?". */
export const fillable = (scene: Scene, place: LaidPlace): boolean =>
  toFill(scene.places[place.index] as { holds: number | null | "?" });
