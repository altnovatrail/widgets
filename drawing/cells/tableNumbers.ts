// The table of numbers on the canvas, worked out apart from the document: the number a cell writes in
// its middle — a table's own, else its mark's — in the ink that reads on its paint, struck through
// where the sieve crossed it out, on the face of a flap too; a mark's number aside on a cell of a
// table; the ring of a width the sieve counts out by; and the counter's way along the reading order
// as it counts.
import type { Picture } from "./picture.js";
import { add, centre, type Vec3 } from "./table.js";
import {
  circle,
  IN_CELL,
  type Lay,
  lyingSize,
  type Matrix,
  type Stroke,
  wordMatrix,
} from "./tableItems.js";

/** A number written in a cell, and the token of its ink, which reads on the paint under it. */
export interface Written {
  readonly text: string;
  readonly token: string;
  /** The sieve crossed it out: a stroke runs across it. */
  readonly crossed?: boolean;
}

/** The size of a cell's number, in a hundredth of a cell. */
const NUMBER = 45;

/**
 * The width of a digit of the words' bold face, in its size: the system's faces give digits of one
 * width, a little over half their size; the widest is taken, so that a number never runs wider.
 */
export const DIGIT = 0.62;

/** The room a number takes across its cell, in a hundredth of a cell: a gap on either side. */
const NUMBER_ROOM = 86;

/** Where a mark's number on a table lies off its cell's middle, in cells, and its room about it. */
const ASIDE: Vec3 = [0.27, -0.3, 0];
const ASIDE_ROOM = 42;

/**
 * A number written in a cell at its base size, kept to the least size and to half a cell, and,
 * where it would run wider than its room — the long numbers of a table on small cells —, narrowed
 * to its room, its height kept, so that it never reaches its neighbour's.
 */
export function cellNumber(
  text: string,
  matrix: Matrix,
  base: number,
  dpr: number,
  room: number = NUMBER_ROOM,
): { readonly matrix: Matrix; readonly size: number } {
  const size = lyingSize(matrix, base, dpr);
  const wide = DIGIT * text.length * size;
  if (wide <= room) return { matrix, size };
  const k = room / wide;
  return {
    matrix: [matrix[0] * k, matrix[1] * k, matrix[2], matrix[3], matrix[4], matrix[5]],
    size,
  };
}

/**
 * The stroke across a number the sieve crossed out, about its cell's middle, carried by xf where it
 * lies on a flap.
 */
function strike(lay: Lay, at: Vec3, token: string, xf: (v: Vec3) => Vec3 = (v) => v): Stroke {
  const [x, y] = at;
  return lay.stroke(
    [xf([x - 0.32, y - 0.2, 0]), xf([x + 0.32, y + 0.2, 0])],
    { token },
    1.6,
    undefined,
    false,
  );
}

/**
 * What a cell lying on the sheet writes about its middle: its number, struck through where the
 * sieve crossed it out, a mark's number aside, and the ring of a width the sieve counts out by —
 * dashed while still to count, whole once counted.
 */
export function layNumbers(
  lay: Lay,
  cell: {
    readonly number?: Written;
    readonly aside?: Written;
    readonly width?: "open" | "counted";
  },
  middle: Vec3,
): void {
  const { items, camera, dpr, word, stroke } = lay;
  if (cell.number !== undefined) {
    const laid = cellNumber(cell.number.text, wordMatrix(camera, middle), NUMBER, dpr);
    items.push(word(cell.number.text, laid.matrix, laid.size, "700", { token: cell.number.token }));
    if (cell.number.crossed === true) items.push(strike(lay, middle, cell.number.token));
  }
  if (cell.aside !== undefined) {
    const laid = cellNumber(
      cell.aside.text,
      wordMatrix(camera, add(middle, ASIDE)),
      IN_CELL,
      dpr,
      ASIDE_ROOM,
    );
    items.push(word(cell.aside.text, laid.matrix, laid.size, "700", { token: cell.aside.token }));
  }
  if (cell.width !== undefined) {
    const ring = circle(middle, 0.42);
    items.push(
      cell.width === "counted"
        ? stroke(ring, { token: "piece" }, 2.2)
        : stroke(ring, { token: "piece" }, 1.4, [3, 3]),
    );
  }
}

/** A number on the face of a flap, on the cell whose middle is at, carried by xf as the flap turns. */
export function layFlapNumber(lay: Lay, number: Written, at: Vec3, xf: (v: Vec3) => Vec3): void {
  const laid = cellNumber(number.text, wordMatrix(lay.camera, at, xf), NUMBER, lay.dpr);
  lay.items.push(lay.word(number.text, laid.matrix, laid.size, "700", { token: number.token }));
  if (number.crossed === true) lay.items.push(strike(lay, at, number.token, xf));
}

/**
 * How long the counter takes to count its way along a table, by the cells it counts: a piece's
 * time for one, longer by a step's time for each one more, and never longer than the longest.
 */
export const COUNT_STEP = 60;
export const COUNT_LONGEST = 1000;

/** The piece that counts its way along a table, in the reading order, as it goes to its cell. */
export const COUNTER = "counter";

/**
 * Where the counter stands on its way from a cell to another, at t from 0 to 1, on the plane: it
 * counts along the reading order through each cell between, and where it passes a row's end it
 * goes on until its middle is half a cell past the sheet's right edge, and comes in from half a
 * cell before the left edge to the next row's first cell — back the other way where it counts
 * back —, so that the learner sees the count carried into the next row.
 */
export function countedAt(rows: number, cols: number, from: number, to: number, t: number): Vec3 {
  const s = from + (to - from) * Math.min(1, Math.max(0, t));
  const row = Math.floor(s / cols);
  const along = s - row * cols;
  const [x0, y0] = centre(rows, cols, row * cols);
  if (along <= cols - 1) return [x0 + along, y0, 0];
  // Past the row's last cell, a cell's way in each half: out of this row, then into the next.
  const past = along - (cols - 1);
  return past < 0.5 ? [x0 + cols - 1 + 2 * past, y0, 0] : [x0 - 2 + 2 * past, y0 - 1, 0];
}

/**
 * The number a place shows in its middle, in the ink that reads on its paint: a table's own number,
 * the ink muted and a stroke across where the sieve crossed it out, else its mark's; none where it
 * has neither.
 */
export function written(picture: Picture, index: number): Written | undefined {
  const place = picture.places[index];
  const color = place?.mark?.color;
  const ink = color === undefined ? "paper-ink" : `on-${color}`;
  if (place?.number !== undefined) {
    return place.crossed
      ? {
          text: String(place.number),
          token: color === undefined ? "paper-muted" : ink,
          crossed: true,
        }
      : { text: String(place.number), token: ink };
  }
  const number = place?.mark?.number;
  return number === undefined ? undefined : { text: String(number), token: ink };
}

/** A mark's number on a cell of a table, which the table's own number leaves to its corner. */
export function aside(picture: Picture, index: number): Written | undefined {
  const place = picture.places[index];
  const number = place?.mark?.number;
  if (place?.number === undefined || number === undefined) return undefined;
  const color = place.mark?.color;
  return { text: String(number), token: color === undefined ? "paper-ink" : `on-${color}` };
}
