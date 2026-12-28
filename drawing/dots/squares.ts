// Where the panel of dots lays a figure on squared paper, in CSS pixels, from the scene and the
// width alone: the sheet's cells, each a whole number of pixels so that its lines are sharp, as
// large as the panel's width and the device's room let them; the figure over them, its fill under
// the sheet's lines and its outline over, and its letter where four of its cells meet, clear of a
// number in any; and, where the scene joins halves, a tray under the sheet
// whose room stands from the start, so that a square made there moves nothing. A cell is a part by
// its square, and one the figure takes half of by its half, though a finger that taps it has the
// whole cell, as half a cell is less than a finger. What a state lays on it is worked out here too:
// the halves joined, and the squares they make in the tray; and the count of an option or of the
// tutor, each square counted by its number, two halves that make one by the same. Nothing here
// names the DOM.

import type { Scene } from "../../kinds/dots/kind.js";
import type { Place } from "../../kinds/dots/pieces.js";
import { type HalvesAs, maxHalves, type SquaresFigure } from "../../kinds/dots/squares.js";
import { cellPart } from "../../kinds/dots/sticks.js";
import type { Device } from "../cards/picture.js";
import { type Box, boxAround, type Point } from "../frame.js";
import { circle, type Drawn, path, rect, words } from "../line/shapes.js";

/** The most a cell may be, and the tray's room above it, by the device. */
export const CELL: Readonly<Record<Device, { readonly most: number; readonly gap: number }>> = {
  phone: { most: 44, gap: 8 },
  ipad: { most: 56, gap: 12 },
};

/** The most a square of the tray may be, and the room round it in the tray. */
const MADE = 36;
const MADE_GAP = 6;

/** What a cell holds of the figure. */
export type CellOf = "whole" | "half" | "rest" | "none";

export interface LaidSquare {
  /** Its part, `cell-3.0`. */
  readonly id: string;
  readonly of: CellOf;
  /** The figure it is of, by its number; null where it is of none. */
  readonly figure: number | null;
  readonly box: Box;
  /** The half of it in the figure, where it is one. */
  readonly half?: readonly Point[] | undefined;
}

export interface LaidFigure {
  readonly number: number;
  readonly color: SquaresFigure["color"];
  readonly corners: readonly Point[];
  readonly box: Box;
  /** The box round each side of another slope than a cell's corner to corner, half of which it cuts off. */
  readonly halved: readonly Box[];
}

export interface LaidSquares {
  /** A cell's side. */
  readonly cell: number;
  readonly sheet: Box;
  readonly shapes: readonly LaidFigure[];
  /** Every cell of the sheet, in rows from the top. */
  readonly cells: readonly LaidSquare[];
  /** Whether a tap joins halves: the scene plays join, and a cell holds a finger. */
  readonly joins: boolean;
  /** The tray of the squares made, and a square's side in it; null where the scene joins none. */
  readonly tray: { readonly box: Box; readonly size: number } | null;
  /** The sheet and the figure, which no state changes. */
  readonly figures: readonly Drawn[];
  readonly bottom: number;
}

/** What the sheet is laid within: the device's room, the panel's edge and the least cell a finger taps. */
export interface SquaresRoom {
  readonly room: { readonly width: number; readonly height: number };
  readonly edge: number;
  readonly target: number;
}

// A hundredth of a pixel is finer than the screen shows, and keeps a path short.
const r = (value: number): string => String(Math.round(value * 100) / 100);
const closed = (points: readonly Point[]): string =>
  `M${points.map((p) => `${r(p.x)} ${r(p.y)}`).join(" L")} Z`;

/** What a cell holds of a figure. */
function cellOf(figure: SquaresFigure, id: string): CellOf {
  if (figure.wholes.includes(id)) return "whole";
  if (figure.rest.includes(id)) return "rest";
  return figure.halves.some((half) => half.cell === id) ? "half" : "none";
}

/**
 * Where a figure's letter stands: on the crossing of the sheet's lines round which its four cells
 * lie whole in the figure, the nearest to the middle of its box, or in the whole cell nearest there
 * where no crossing is, or at that middle.
 */
function letterAt(figure: SquaresFigure): Point {
  const box = boxAround(figure.corners, 0);
  const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const far = (p: Point) => Math.hypot(p.x - middle.x, p.y - middle.y);
  const nearest = (points: readonly Point[]): Point | undefined =>
    [...points].sort((a, b) => far(a) - far(b))[0];
  const whole = (x: number, y: number) => figure.wholes.includes(cellPart(x, y));
  const crossings: Point[] = [];
  const cells: Point[] = [];
  for (let x = box.x; x < box.x + box.width; x++) {
    for (let y = box.y; y < box.y + box.height; y++) {
      if (!whole(x, y)) continue;
      cells.push({ x: x + 0.5, y: y + 0.5 });
      if (whole(x - 1, y) && whole(x, y - 1) && whole(x - 1, y - 1)) crossings.push({ x, y });
    }
  }
  return nearest(crossings) ?? nearest(cells) ?? middle;
}

/** The boxes, in cells, of the sides that cut a cell elsewhere than from corner to corner. */
const slopedOf = (corners: readonly Place[]): Box[] =>
  corners.flatMap((from, i) => {
    const to = corners[(i + 1) % corners.length] as Place;
    const [wide, high] = [Math.abs(to.x - from.x), Math.abs(to.y - from.y)];
    return wide === 0 || high === 0 || wide === high ? [] : [boxAround([from, to], 0)];
  });

/** The look of a figure's fill: the colour the scene paints it in, or every figure's pale one. */
export const fillLook = (color: SquaresFigure["color"]): string =>
  color === null ? "figure-fill" : `painted ${color}`;

/** The sheet of a scene from a height down, centred; null on any other scene. */
export function laySquares(
  scene: Scene,
  device: Device,
  s: SquaresRoom,
  width: number,
  top: number,
): LaidSquares | null {
  const { squares } = scene;
  if (squares === null) return null;
  const { across, down } = squares;
  const { most, gap } = CELL[device];
  const cell = Math.max(
    1,
    Math.floor(Math.min(most, (width - 2 * s.edge) / across, s.room.height / down)),
  );
  const left = Math.round((width - across * cell) / 2);
  const at = (p: Place): Point => ({ x: left + p.x * cell, y: top + p.y * cell });
  const sheet: Box = { x: left, y: top, width: across * cell, height: down * cell };
  const cells: LaidSquare[] = [];
  for (let y = 0; y < down; y++) {
    for (let x = 0; x < across; x++) {
      const id = cellPart(x, y);
      const { x: cx, y: cy } = at({ x, y });
      const box = { x: cx, y: cy, width: cell, height: cell };
      const figure = squares.figures.find((one) => cellOf(one, id) !== "none");
      const half = figure?.halves.find((one) => one.cell === id)?.corners.map(at);
      cells.push({
        id,
        of: figure === undefined ? "none" : cellOf(figure, id),
        figure: figure?.number ?? null,
        box,
        ...(half === undefined ? {} : { half }),
      });
    }
  }
  const lines = [
    ...Array.from({ length: across + 1 }, (_, i) => {
      const x = left + i * cell;
      return `M${x} ${top} V${top + down * cell}`;
    }),
    ...Array.from({ length: down + 1 }, (_, i) => {
      const y = top + i * cell;
      return `M${left} ${y} H${left + across * cell}`;
    }),
  ];
  const shapes = squares.figures.map((figure): LaidFigure => {
    const corners = figure.corners.map(at);
    const halved = slopedOf(figure.corners).map((box) => ({
      ...at(box),
      width: box.width * cell,
      height: box.height * cell,
    }));
    const { number, color } = figure;
    return { number, color, corners, box: boxAround(corners, 0), halved };
  });
  const letters = squares.figures.flatMap((figure): Drawn[] => {
    if (figure.label === null) return [];
    const { x, y } = at(letterAt(figure));
    const size = Math.round(cell * 0.5);
    // The disc has the stage's colour and then the figure's, as a figure's tint lets the lines through.
    return [
      circle("letter-room", x, y, size * 0.7),
      circle(fillLook(figure.color), x, y, size * 0.7),
      words("letter", x, y, size, figure.label),
    ];
  });
  const plays = scene.plays.has("join");
  const size = Math.min(MADE, cell);
  const foot = top + down * cell;
  // Room for the most squares any scene makes, so that the tray says nothing of how many this one does.
  const wide = Math.max(sheet.width, (maxHalves / 2) * (size + MADE_GAP) + MADE_GAP);
  const tray = plays
    ? {
        size,
        box: {
          x: Math.round((width - wide) / 2),
          y: foot + gap,
          width: wide,
          height: size + 2 * MADE_GAP,
        },
      }
    : null;
  return {
    cell,
    sheet,
    shapes,
    cells,
    joins: plays && cell >= s.target,
    tray,
    figures: [
      ...shapes.map(({ corners, color }) => path(fillLook(color), closed(corners))),
      path("sheet", lines.join(" ")),
      ...shapes.map(({ corners }) => path("figure-line", closed(corners))),
      ...letters,
      ...(tray === null
        ? []
        : [rect("tray", tray.box.x, tray.box.y, tray.box.width, tray.box.height, 8)]),
    ],
    bottom: tray === null ? foot : tray.box.y + tray.box.height,
  };
}

/** How much further from the cell's middle than its half's own a number of two digits stands. */
const TWO_DIGITS_OUT = 1.32;

/**
 * Where a cell's number stands: at its middle, or at the middle of the half of it in the figure,
 * and one of two digits nearer that half's square corner, clear of the slanting line.
 */
function numberAt({ box, half }: LaidSquare, text: string): Point {
  const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  if (half === undefined) return middle;
  const out = text.length > 1 ? TWO_DIGITS_OUT : 1;
  const mean = (of: (p: Point) => number) => half.reduce((sum, p) => sum + of(p), 0) / half.length;
  return {
    x: middle.x + (mean((p) => p.x) - middle.x) * out,
    y: middle.y + (mean((p) => p.y) - middle.y) * out,
  };
}

/**
 * The count of a figure's squares, each tinted with its number: its whole squares first, where
 * they are counted, then its halves as an option takes them — each a whole cell with a number of
 * its own, none, struck through, or two and two with one number, a last one alone marked ½. A
 * half's number stands on its own side of the slanting line, which would cross it out otherwise.
 */
export function countFigures(
  laid: LaidSquares,
  figure: number,
  as: HalvesAs,
  wholes: boolean,
  look = "",
): Drawn[] {
  const size = Math.max(10, Math.round(laid.cell * 0.42));
  const figures: Drawn[] = [];
  const cells = laid.cells.filter((one) => one.figure === figure);
  let count = 0;
  const number = (square: LaidSquare, text: string) => {
    const at = numberAt(square, text);
    const small = square.half === undefined ? size : Math.max(9, Math.round(size * 0.85));
    figures.push(words(`counted${look}`, at.x, at.y, small, text));
  };
  const cellOf = ({ box }: LaidSquare) =>
    rect(`count${look}`, box.x + 1, box.y + 1, box.width - 2, box.height - 2, 3);
  for (const square of wholes ? cells.filter((one) => one.of === "whole") : []) {
    figures.push(cellOf(square));
    number(square, String(++count));
  }
  const halves = cells.filter((one) => one.of === "half");
  for (const [i, square] of halves.entries()) {
    const half = square.half as readonly Point[];
    if (as === "as-wholes") {
      figures.push(cellOf(square));
      number(square, String(++count));
    } else if (as === "left-out") {
      figures.push(path(`count-out${look}`, closed(half)));
    } else if (i % 2 === 0 && i === halves.length - 1) {
      // A half with no other to join it is half a square, as in one of two figures compared.
      figures.push(path(`count${look}`, closed(half)));
      number(square, "½");
    } else {
      if (i % 2 === 0) count++;
      figures.push(path(`count${look}`, closed(half)));
      number(square, String(count));
    }
  }
  return figures;
}

/**
 * What a state lays on the sheet: each half joined tinted, and in the tray a square for every two,
 * cut from corner to corner as its halves lie in it; and how an option takes the halves.
 */
export function squaresLaid(
  laid: LaidSquares,
  joined: readonly string[],
  supposed: HalvesAs | null,
): Drawn[] {
  const halves = laid.cells
    .filter((square) => joined.includes(square.id))
    .map((square) => path("half-joined", closed(square.half ?? [])));
  const { tray } = laid;
  const made =
    tray === null
      ? []
      : Array.from({ length: joined.length / 2 }, (_, i): Drawn[] => {
          const x = tray.box.x + MADE_GAP + i * (tray.size + MADE_GAP);
          const y = tray.box.y + MADE_GAP;
          return [
            rect("made-square", x, y, tray.size, tray.size),
            path("made-cut", `M${x} ${y + tray.size} L${x + tray.size} ${y}`),
          ];
        }).flat();
  return [...halves, ...made, ...(supposed === null ? [] : countFigures(laid, 1, supposed, true))];
}

/**
 * What the tutor shows of the figures asked: the count of each, or, of one with a side of another
 * slope, which no count of wholes and halves gives, a box round each such side, half of which it
 * cuts off.
 */
export const answerFigures = (laid: LaidSquares, figures: readonly number[]): Drawn[] =>
  laid.shapes
    .filter((shape) => figures.includes(shape.number))
    .flatMap((shape) =>
      shape.halved.length === 0
        ? countFigures(laid, shape.number, "in-twos", true, " shown")
        : shape.halved.map((box) => rect("halved", box.x, box.y, box.width, box.height)),
    );
