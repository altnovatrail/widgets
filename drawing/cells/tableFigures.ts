// The figures on the canvas, worked out apart from the document: a card lying on the paper over its
// cells, in one piece with an edge and a shadow, one the finger carries lifted, one being drawn half
// through with a dashed outline; which figures lie, are carried or are being drawn; and the cells a
// drag passes, which draw a figure.
import type { Picture } from "./picture.js";
import { add, cellAt, centre, type Vec3 } from "./table.js";
import type { Lay } from "./tableItems.js";

/** A figure as the canvas shows it: its cells, and how it lies. */
export interface TableFigure {
  readonly cells: readonly number[];
  /** Laid on the paper; being drawn by a drag or taps; carried by the finger, moved by `by`. */
  readonly look: "laid" | "hand" | "carried";
  /** How far the finger has carried it on the plane, in cells. */
  readonly by?: Vec3;
}

/** How far a figure's card keeps in from its cells' outer sides, in cells: two cards side by side lie apart. */
export const FIGURE_INSET = 0.07;
/** The width of a card's edge, in cells. */
export const FIGURE_EDGE = 0.05;
/** How far a card's shadow falls, on the plane, in cells: toward the near right, as the sheet's does. */
const FIGURE_SHADOW: Vec3 = [0.04, -0.06, 0];
/** How far a card the finger carries casts its shadow, lifted off the paper. */
const CARRIED_SHADOW: Vec3 = [0.12, -0.18, 0];

/**
 * The outline of a figure's cells on the plane, kept in from its outer sides by inset and joined
 * across the sides its own cells share: a loop round the figure, and one the other way round each
 * hole in it. Each loop runs with the figure on its right as the grid's rows run down.
 */
export function figureLoops(
  rows: number,
  cols: number,
  cells: readonly number[],
  inset: number,
): Vec3[][] {
  const set = new Set(cells);
  const has = (r: number, c: number) =>
    r >= 0 && r < rows && c >= 0 && c < cols && set.has(r * cols + c);
  // The sides of the figure's outline, each from a corner of the grid, x its column and y its row,
  // to the next corner round its cell, kept by the corner it starts from.
  const ends = new Map<string, Corner[]>();
  const side = (from: Corner, to: Corner) => {
    const key = `${from[0]},${from[1]}`;
    ends.set(key, [...(ends.get(key) ?? []), to]);
  };
  for (const i of [...set].sort((a, b) => a - b)) {
    const [r, c] = [Math.floor(i / cols), i % cols];
    if (!has(r - 1, c)) side([c, r], [c + 1, r]);
    if (!has(r, c + 1)) side([c + 1, r], [c + 1, r + 1]);
    if (!has(r + 1, c)) side([c + 1, r + 1], [c, r + 1]);
    if (!has(r, c - 1)) side([c, r + 1], [c, r]);
  }
  const loops: Vec3[][] = [];
  for (const [key, left] of ends) {
    // Where two of its cells meet only at a corner, the corner starts a side of each.
    while (left.length > 0) {
      const start = key.split(",").map(Number) as unknown as Corner;
      loops.push(
        insetLoop(loopFrom(ends, start), inset).map(([x, y]) => [x - cols / 2, rows / 2 - y, 0]),
      );
    }
  }
  return loops;
}

/** A corner of the grid: x its column, y its row, counted from the top left. */
type Corner = readonly [number, number];

// The corners where the outline turns, followed from a corner along the sides kept, each side
// taken once: where two of the figure's cells meet only at a corner, the turn to the right keeps
// each loop round its own cells.
function loopFrom(ends: ReadonlyMap<string, Corner[]>, start: Corner): Corner[] {
  const corners: Corner[] = [];
  let at = start;
  let into: Corner | undefined;
  do {
    const from = at;
    const came = into;
    const out = ends.get(`${from[0]},${from[1]}`) as Corner[];
    const turn = (to: Corner) =>
      came === undefined ? 0 : came[0] * (to[1] - from[1]) - came[1] * (to[0] - from[0]);
    const pick = out.reduce((best, to, n) => (turn(to) > turn(out[best] as Corner) ? n : best), 0);
    const [to] = out.splice(pick, 1) as [Corner];
    const dir: Corner = [to[0] - from[0], to[1] - from[1]];
    if (came === undefined || came[0] !== dir[0] || came[1] !== dir[1]) corners.push(from);
    into = dir;
    at = to;
  } while (at[0] !== start[0] || at[1] !== start[1]);
  // The start is a corner only where the outline turns there.
  const [a, b, z] = [corners[0], corners[1], corners[corners.length - 1]] as [
    Corner,
    Corner,
    Corner,
  ];
  if ((a[0] === b[0] && a[0] === z[0]) || (a[1] === b[1] && a[1] === z[1])) corners.shift();
  return corners;
}

// Each corner moved in along the normals of its two sides, into the figure on their right.
function insetLoop(corners: readonly Corner[], inset: number): Corner[] {
  return corners.map((corner, n) => {
    const before = corners[(n + corners.length - 1) % corners.length] as Corner;
    const after = corners[(n + 1) % corners.length] as Corner;
    const a = [Math.sign(corner[0] - before[0]), Math.sign(corner[1] - before[1])] as const;
    const b = [Math.sign(after[0] - corner[0]), Math.sign(after[1] - corner[1])] as const;
    return [corner[0] - inset * (a[1] + b[1]), corner[1] + inset * (a[0] + b[0])];
  });
}

/**
 * The loops of an outline as one list of points, each loop after the first reached from the first
 * one's start and back, so that the fill's nonzero rule fills the figure and leaves its holes.
 */
export function joined(loops: readonly (readonly Vec3[])[]): Vec3[] {
  const [first, ...rest] = loops;
  if (first === undefined) return [];
  const home = first[0] as Vec3;
  const points: Vec3[] = [...first, home];
  for (const loop of rest) points.push(...loop, loop[0] as Vec3, home);
  return points;
}

/**
 * A figure is a card lying on the paper over its cells, in one piece with an edge and a shadow, over
 * the walls, cuts, marks and path, under the pieces; one the finger carries casts its shadow
 * farther, lifted, and one being drawn is the card's tone half through with a dashed outline. A
 * card on a cell the flap lifts is left out while the flap turns.
 */
export function layFigures(lay: Lay, figures: readonly TableFigure[]): void {
  const { rows, cols, dpr, items, fill, stroke, lifted } = lay;
  for (const figure of figures) {
    if (figure.look === "laid" && lifted(figure.cells.map((i) => [Math.floor(i / cols), i % cols])))
      continue;
    const by = figure.by ?? [0, 0, 0];
    const loops = (inset: number) =>
      figureLoops(rows, cols, figure.cells, inset).map((loop) => loop.map((p) => add(p, by)));
    const outline = loops(FIGURE_INSET);
    if (figure.look === "hand") {
      items.push(fill(joined(outline), { token: "figure" }, 0.5));
      for (const loop of outline) items.push(stroke(loop, { token: "amber" }, 2, [5, 4]));
      continue;
    }
    const shadow = figure.look === "carried" ? CARRIED_SHADOW : FIGURE_SHADOW;
    items.push({
      ...fill(
        joined(outline).map((p) => add(p, shadow)),
        { token: "table-shadow" },
      ),
      ...(figure.look === "carried" ? { blur: Math.round(4 * dpr) } : {}),
    });
    items.push(fill(joined(outline), { token: "figure-edge" }));
    items.push(fill(joined(loops(FIGURE_INSET + FIGURE_EDGE)), { token: "figure" }));
  }
}

/** How near a cell's centre a drag comes, in cells either way, for the cell to count as passed. */
const PASSED = 0.3;

/**
 * Adds to passed, in order and each once, the cells whose middles a drag comes near on its way from
 * one point of the table to the next: a quick drag that skips a cell between two of the pointer's
 * moves passes it still, and one that only crosses a cell's corner or overshoots into the next
 * cell's edge does not.
 */
export function passing(rows: number, cols: number, from: Vec3, to: Vec3, passed: number[]): void {
  const steps = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.1));
  for (let i = 1; i <= steps; i++) {
    const at: Vec3 = [
      from[0] + ((to[0] - from[0]) * i) / steps,
      from[1] + ((to[1] - from[1]) * i) / steps,
      0,
    ];
    const index = cellAt(rows, cols, at);
    if (index === undefined || passed.includes(index)) continue;
    const [x, y] = centre(rows, cols, index);
    if (Math.abs(at[0] - x) <= PASSED && Math.abs(at[1] - y) <= PASSED) passed.push(index);
  }
}

/**
 * A drag gone far enough to lift what it took: the piece, if any; the cells of the figure it
 * carries, if any; the cells it has passed; where on the table it went down and where it is now.
 */
export interface FigureDrag {
  readonly piece?: string;
  readonly carry?: readonly number[];
  readonly passed: readonly number[];
  readonly from: Vec3;
  readonly to: Vec3;
}

/**
 * The figures as they lie — laid, those of the state shown —, the one a drag carries where the
 * finger has it, and the one being drawn: by a drag through the cells it passed, where the scene
 * lays figures, draws, else by the cells taps or keys added, hand.
 */
export function figuresOf(
  laid: Picture["figures"],
  draws: boolean,
  drag: FigureDrag | undefined,
  hand: readonly number[],
): TableFigure[] {
  const carried = drag?.carry;
  const figures: TableFigure[] = (laid ?? [])
    .filter((cells) => cells[0] !== carried?.[0])
    .map((cells) => ({ cells, look: "laid" }));
  const drawn =
    drag !== undefined && drag.piece === undefined && carried === undefined && draws
      ? drag.passed
      : hand;
  if (drawn.length > 0) figures.push({ cells: drawn, look: "hand" });
  if (drag !== undefined && carried !== undefined) {
    const by: Vec3 = [drag.to[0] - drag.from[0], drag.to[1] - drag.from[1], 0];
    figures.push({ cells: carried, look: "carried", by });
  }
  return figures;
}
