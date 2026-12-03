// What the canvas draws of the sheet in perspective, worked out apart from the document as a list
// in the order it is drawn — the sheet's shadow, the names of its rows and columns lying on the
// table, its cells with what lies on them, its walls, its sides cut, the marks of its nodes and
// sides, the mirror line or the centre of a turn, the path, the figures, the tabs of its lines,
// the flap turning over a line, farthest cell first, and the pieces —, and over
// it the marks and the cells' names, each item with its points already on the canvas and its
// colour a token of the look with a shade. The canvas only plays the list through `replay`. A sheet
// that folds and is painted is the prototype's, in its order, numbers and tones, which the tests
// hold — but for the flap's light and lines, which the look's tokens set by the theme, so that on a
// light stage the flap reads apart, and for a hole and a goal's cells, which read on either stage
// as the rest of what the prototype lacks does: a hole dark with a whole edge, a goal outlined in
// its colour over a band of the ink that reads on it.
import type { Mark } from "../../kinds/cells/sheet.js";
import type { GridNode, Side as GridSide } from "../../kinds/cells/side.js";
import type { Edge, GridLine } from "./geometry.js";
import { LEAST_TEXT } from "./geometry.js";
import type { Side } from "./gesture.js";
import type { Extent, Marked, Wall } from "./picture.js";
import {
  type Area,
  add,
  type Camera,
  centre,
  clamp,
  dot,
  flapTransform,
  inset,
  linePos,
  mirrorCell,
  mul,
  norm,
  project,
  sub,
  TAB,
  type TabSpot,
  tabSpots,
  type Vec2,
  type Vec3,
} from "./table.js";
import { rowLetter } from "./text.js";

/**
 * A colour: a token of the look, by its name without the dashes, and, where given, a shade — each
 * channel times it, as the prototype darkens the paper a flap shadows or turns from the light.
 */
export interface Tone {
  readonly token: string;
  readonly shade?: number;
}

/** A shape filled, its points on the canvas; alpha below 1 lets what lies under show, blur softens it. */
export interface Fill {
  readonly kind: "fill";
  readonly points: readonly Vec2[];
  readonly tone: Tone;
  readonly alpha?: number;
  readonly blur?: number;
}

/** A line drawn along points on the canvas, closed into a shape or open; dash its dashes and gaps. */
export interface Stroke {
  readonly kind: "stroke";
  readonly points: readonly Vec2[];
  readonly closed: boolean;
  readonly tone: Tone;
  readonly width: number;
  readonly dash?: readonly [number, number];
}

/**
 * A word lying on the table, centred: matrix carries the word's own space onto the canvas, where
 * a hundred of its units are a cell; size and weight are its font's.
 */
export interface Text {
  readonly kind: "text";
  readonly text: string;
  readonly matrix: readonly [number, number, number, number, number, number];
  readonly size: number;
  readonly weight: string;
  readonly tone: Tone;
}

/** A disc on the canvas, filled and ringed: a line's tab. */
export interface Disc {
  readonly kind: "disc";
  readonly centre: Vec2;
  readonly radius: number;
  readonly fill: Tone;
  readonly stroke: Tone;
  readonly width: number;
}

export type Item = Fill | Stroke | Text | Disc;

/** A number written in a cell, and the token of its ink, which reads on the paint under it. */
export interface Written {
  readonly text: string;
  readonly token: string;
  /** The sieve crossed it out: a stroke runs across it. */
  readonly crossed?: boolean;
}

/** A cell as the canvas shows it. */
export interface TableCell {
  /** The cell is cut out. */
  readonly hole: boolean;
  /** The token of the paint on it, if any. */
  readonly paint?: string;
  /** How far its paint has come onto it, from 0 to 1. */
  readonly ink: number;
  /** The token the goal outlines it in, where the goal names it. */
  readonly goal?: string;
  /** The token of the band under the goal's outline, where the goal has a colour. */
  readonly goalUnder?: string;
  /**
   * The paper on it: its own face up, the back of a part folded over, or none — the table shows
   * there; its own face where not given.
   */
  readonly paper?: "flat" | "back" | "none";
  /** The number written in its middle: a table's own, else its mark's. */
  readonly number?: Written;
  /** A mark's number on a cell of a table, written smaller in its near right corner. */
  readonly aside?: Written;
  /** Its number is a width the sieve counts out by, ringed: dashed while still to count, whole once counted. */
  readonly width?: "open" | "counted";
  /** How many layers of paper lie on it; more than one shows in a badge. */
  readonly layers?: number;
  /** A punch went through the paper here. */
  readonly punched?: boolean;
  /** The pieces whose goal is to stand here, each by its glyph's name. */
  readonly targets?: readonly string[];
  /** The goal names it for the path to pass: outlined as a goal's cell, dashed. */
  readonly through?: boolean;
}

/** The path as the canvas shows it: its points on the plane, through its cells' middles, in order. */
export interface TablePath {
  readonly points: readonly Vec3[];
  /** Closed into a route: its last point is its first, and it has no end to draw on from. */
  readonly closed: boolean;
}

/** A piece as the canvas shows it: its glyph's name, its centre on the plane and its diameter in cells. */
export interface TablePiece {
  readonly name: string;
  readonly at: Vec3;
  readonly size: number;
  /** The learner has chosen it: the next cell tapped is where it goes. */
  readonly selected: boolean;
}

/** A figure as the canvas shows it: its cells, and how it lies. */
export interface TableFigure {
  readonly cells: readonly number[];
  /** Laid on the paper; being drawn by a drag or taps; carried by the finger, moved by `by`. */
  readonly look: "laid" | "hand" | "carried";
  /** How far the finger has carried it on the plane, in cells. */
  readonly by?: Vec3;
}

/** The sheet as the canvas shows it. */
export interface TableSheet {
  readonly rows: number;
  readonly cols: number;
  /** Every cell, by its index. */
  readonly cells: readonly TableCell[];
  /** The lines whose tabs stand at the paper's edge. */
  readonly lines: readonly GridLine[];
  /** The lines marked along their length: the one under the pointer, the one chosen by keys. */
  readonly on: ReadonlySet<string>;
  /** The lines a mark of the lesson or the tutor names, whose tabs show however they crowd. */
  readonly marked?: ReadonlySet<string>;
  /** The paper's edge, where the tabs stand; the sheet's where not given. */
  readonly edge?: Edge;
  /** The rows and columns the paper covers, which its shadow and border keep to; the sheet where not given. */
  readonly extent?: Extent;
  readonly walls?: readonly Wall[];
  /** The sides cut, each a slit through the paper. */
  readonly cuts?: readonly GridSide[];
  readonly nodeMarks?: readonly Marked<GridNode>[];
  readonly sideMarks?: readonly Marked<GridSide>[];
  /** The mirror line a goal of symmetry names. */
  readonly mirror?: GridLine;
  /** The goal asks for a quarter turn about the sheet's centre. */
  readonly turn?: boolean;
  readonly pieces?: readonly TablePiece[];
  readonly path?: TablePath;
  readonly figures?: readonly TableFigure[];
}

/** The flap turning over a line: its cells and what they carried as the fold began. */
export interface TableFlap {
  readonly line: GridLine;
  readonly side: Side;
  readonly phi: number;
  readonly cells: readonly number[];
  /** The token of the paint on each of its cells that carried some. */
  readonly paint: ReadonlyMap<number, string>;
  /** The cells whose top is the back of paper folded over before. */
  readonly back?: ReadonlySet<number>;
  /** The number written on each of its cells that carried one. */
  readonly numbers?: ReadonlyMap<number, Written>;
}

/** Where the light comes from: above, from the near left. */
const LIGHT = norm([-0.4, -0.6, 1]);

/**
 * How the light falls on the flap, by the theme. The flap is opaque and drawn over the sheet; it
 * reads apart from the paper it shades and the table it left only by its tone and its lines, so
 * where the stage is light, as the prototype's light theme is, the flap keeps nearer its paper's
 * tone and the paper under it darkens more.
 */
export interface Lighting {
  /** The shade of the flap's face turned from the light; a face toward it keeps its tone. */
  readonly dim: number;
  /** How much of its tone the paper under the flap loses once the flap stands up. */
  readonly under: number;
}

/** The prototype's light, which its dark theme reads well by. */
export const LIGHTING: Lighting = { dim: 0.82, under: 0.16 };

/**
 * The lighting the look's tokens flap-dim and flap-under give, each a number from 0 to 1; one
 * missing or out of range keeps the prototype's.
 */
export function lightingOf(token: (name: string) => string): Lighting {
  const read = (name: string, fallback: number) => {
    const value = Number.parseFloat(token(name));
    return value >= 0 && value <= 1 ? value : fallback;
  };
  return { dim: read("flap-dim", LIGHTING.dim), under: read("flap-under", LIGHTING.under) };
}

/** The size of the names of rows and columns, in their own units, a hundred to a cell. */
const LABEL = 26;

/** How far the names of rows and columns lie from the sheet's edge at their own size, in cells. */
const LABEL_AWAY = 0.36;

/**
 * How far the names lie from the sheet's edge, in cells, at a size in their own units: the
 * prototype's distance at its size, and farther by half of what a name grows past it, so that a
 * name kept at the least size on a small cell keeps its gap from the edge.
 */
export function labelAway(size: number): number {
  return LABEL_AWAY + (0.5 * Math.max(0, size - LABEL)) / 100;
}

/**
 * The size and the spacing of the names of rows and columns where the least of their scales —
 * canvas pixels to a unit of their own — is so: the prototype's size while it shows them at the
 * least size of the drawing's words or more; else as large as that, and only every so many named,
 * so that the names never crowd: a name, as long as its digits run where they are numbers of
 * columns, takes no more than four fifths of the way to the next. An eye turned low along an edge
 * shortens its names across, and so lays them large.
 */
export function labelSize(scale: number, dpr: number, digits = 1): { size: number; every: number } {
  const least = (LEAST_TEXT * dpr) / scale;
  if (!(least > LABEL)) return { size: LABEL, every: 1 };
  return { size: least, every: Math.ceil((least * Math.max(1, DIGIT * digits)) / 100 / 0.8) };
}

type Matrix = Text["matrix"];

// The word's space at a point of the plane, carried by xf where it lies on a flap: a hundredth of
// a cell to its unit, its x along the rows and its y toward the near edge, as the prototype lays a
// word flat on the table.
function wordMatrix(camera: Camera, at: Vec3, xf: (v: Vec3) => Vec3 = (v) => v): Matrix {
  const e = 0.01;
  const p = project(camera, xf(at));
  const a = project(camera, xf(add(at, [e, 0, 0])));
  const b = project(camera, xf(add(at, [0, -e, 0])));
  const k = 1 / (e * 100);
  return [(a[0] - p[0]) * k, (a[1] - p[1]) * k, (b[0] - p[0]) * k, (b[1] - p[1]) * k, p[0], p[1]];
}

/** The size of a word written in a cell, a cell's name or a step's number, in a hundredth of a cell. */
const IN_CELL = 24;

/** The size of a cell's number, and of the count of layers in its badge, in a hundredth of a cell. */
const NUMBER = 45;
const LAYERS = 25;

// The least size a word lying on the table takes, in its own units, so that it never reads smaller
// than the drawing's least size.
function leastSize(matrix: Matrix, dpr: number): number {
  return (LEAST_TEXT * dpr) / (Math.hypot(matrix[0], matrix[1]) || 1);
}

// The size a word in a cell takes: no smaller than the least size, nor larger than half a cell.
function lyingSize(matrix: Matrix, base: number, dpr: number): number {
  return Math.min(50, Math.max(base, leastSize(matrix, dpr)));
}

/**
 * The width of a digit of the words' bold face, in its size: the system's faces give digits of one
 * width, a little over half their size; the widest is taken, so that a number never runs wider.
 */
const DIGIT = 0.62;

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

/** The pieces drawn as a ring round their cell's number, so that the number reads through them. */
const RINGED: ReadonlySet<string> = new Set(["counter"]);

/** Whether a piece is drawn as a ring round its cell's number: the counter of a table. */
export function ringed(name: string): boolean {
  return RINGED.has(name);
}

/** The width of a ringed piece's band, in cells. */
const RING = 0.12;

/** A circle of the plane about a centre, as points, from its right going round toward the far edge. */
function circle(at: Vec3, radius: number, n = 32): Vec3[] {
  return Array.from({ length: n }, (_, i): Vec3 => {
    const a = (i * 2 * Math.PI) / n;
    return [at[0] + radius * Math.cos(a), at[1] + radius * Math.sin(a), at[2]];
  });
}

// A shape of a glyph, in a square of side 1 about its centre, y down as the glyphs were drawn: an
// outline of lines and cubic curves, or a circle.
type Segment =
  | readonly [number, number]
  | readonly [number, number, number, number, number, number];
type Shape =
  | { readonly from: readonly [number, number]; readonly path: readonly Segment[] }
  | { readonly circle: readonly [number, number, number] };

// The pictograms of the pieces.
const GLYPHS: Readonly<Record<string, readonly Shape[]>> = {
  knight: [
    {
      from: [-0.17, 0.3],
      path: [
        [0.2, 0.3],
        [0.2, 0.18],
        [0.2, 0.02, 0.1, -0.06, 0.12, -0.2],
        [0.02, -0.3],
        [-0.06, -0.22],
        [-0.22, -0.06],
        [-0.18, 0.02],
        [-0.04, -0.04],
        [-0.12, 0.08, -0.17, 0.18, -0.17, 0.3],
      ],
    },
  ],
  bishop: [
    {
      from: [-0.18, 0.3],
      path: [
        [0.18, 0.3],
        [0.12, 0.18],
        [0.2, 0.06, 0.14, -0.12, 0, -0.22],
        [-0.14, -0.12, -0.2, 0.06, -0.12, 0.18],
      ],
    },
    { circle: [0, -0.26, 0.06] },
  ],
  step: [{ circle: [0, 0, 0.2] }],
};

/**
 * A piece's glyph as outlines of points in its square, y down, each curve cut into eight lines;
 * the plain piece's glyph for a name it lacks.
 */
export function glyph(name: string): readonly (readonly (readonly [number, number])[])[] {
  const shapes = GLYPHS[name] ?? (GLYPHS.step as readonly Shape[]);
  return shapes.map((shape) => {
    if ("circle" in shape) {
      const [cx, cy, r] = shape.circle;
      return circle([cx, cy, 0], r, 20).map((p) => [p[0], p[1]] as const);
    }
    const points: (readonly [number, number])[] = [shape.from];
    let [x0, y0] = shape.from;
    for (const segment of shape.path) {
      if (segment.length === 2) {
        points.push(segment);
        [x0, y0] = segment;
        continue;
      }
      const [x1, y1, x2, y2, x3, y3] = segment;
      for (let i = 1; i <= 8; i++) {
        const t = i / 8;
        const u = 1 - t;
        points.push([
          u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
          u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3,
        ]);
      }
      [x0, y0] = [x3, y3];
    }
    return points;
  });
}

// A glyph laid on the plane about a point, its square size cells across.
function glyphOn(name: string, at: Vec3, size: number): Vec3[][] {
  return glyph(name).map((outline) =>
    outline.map(([x, y]): Vec3 => [at[0] + x * size, at[1] - y * size, at[2]]),
  );
}

/** The width of a wall, in cells. */
export const WALL = 0.125;

/**
 * The path's look, in cells: its line's width, about a wall's, though it crosses no side; the dot
 * it starts from; the disc of its end, which a finger draws on from, and the hollow in it.
 */
export const PATH_LINE = 0.14;
export const PATH_START = 0.15;
export const PATH_END = 0.46;
const PATH_HOLLOW = 0.07;

/**
 * A band of the plane from a point to another, of a width, with round ends: a segment of the
 * path's line, whose round ends join the next one at their cell's middle. A segment of no length
 * is a disc.
 */
export function bandOutline(a: Vec3, b: Vec3, width: number): Vec3[] {
  const r = width / 2;
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const points: Vec3[] = [];
  for (const [at, from] of [
    [b, angle - Math.PI / 2],
    [a, angle + Math.PI / 2],
  ] as const) {
    for (let i = 0; i <= 8; i++) {
      const t = from + (i * Math.PI) / 8;
      points.push([at[0] + r * Math.cos(t), at[1] + r * Math.sin(t), 0]);
    }
  }
  return points;
}

/**
 * A wall's outline on the plane, between two cells side by side — below the cell at row, col, or
 * to its right —: a band of the wall's width with round ends, an end at the sheet's border drawn in
 * by half the width, so that the wall keeps to the sheet; an end inside the sheet stays where it
 * is, its round end joining the next wall.
 */
export function wallOutline(wall: Wall, rows: number, cols: number): Vec3[] {
  const r = WALL / 2;
  const along = wall.below ? cols : rows;
  const at = wall.below ? wall.col : wall.row;
  const a = at + (at === 0 ? r : 0);
  const b = at + 1 - (at + 1 === along ? r : 0);
  // The wall in its own frame, s along it from its first cell, t across it; then on the plane.
  const on = (s: number, t: number): Vec3 =>
    wall.below
      ? [s - cols / 2, rows / 2 - (wall.row + 1) + t, 0]
      : [wall.col + 1 - cols / 2 + t, rows / 2 - s, 0];
  const points: Vec3[] = [];
  for (let i = 0; i <= 8; i++) {
    const angle = Math.PI / 2 + (i * Math.PI) / 8;
    points.push(on(a + r * Math.cos(angle), r * Math.sin(angle)));
  }
  for (let i = 0; i <= 8; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 8;
    points.push(on(b + r * Math.cos(angle), r * Math.sin(angle)));
  }
  return points;
}

/**
 * The look of cuts and of the marks of nodes and sides, in cells: a cut's slit, narrower than a
 * wall, so that the two read apart; a side's mark, a band along the middle of its side; a node's
 * mark, a disc; and a mark's disc that holds its number, on a node or a side's middle.
 */
export const CUT = 0.1;
export const SIDE_MARK = 0.64;
const SIDE_BAND = 0.14;
export const NODE_MARK = 0.26;
export const MARK_DISC = 0.4;

/** A side's ends on the plane: a vertical one's from its top, a horizontal one's from its left. */
export function sideLine(rows: number, cols: number, side: GridSide): readonly [Vec3, Vec3] {
  if (side.vertical) {
    const x = side.k - cols / 2;
    return [
      [x, rows / 2 - side.at, 0],
      [x, rows / 2 - side.at - 1, 0],
    ];
  }
  const y = rows / 2 - side.k;
  return [
    [side.at - cols / 2, y, 0],
    [side.at + 1 - cols / 2, y, 0],
  ];
}

/** A node's point on the plane. */
export function nodePoint(rows: number, cols: number, node: GridNode): Vec3 {
  return [node.v - cols / 2, rows / 2 - node.h, 0];
}

// A slit in its side's own frame: s along the side from its first end, t across it, on the plane;
// each end run on by half the slit's width where it lies inside the sheet, so that cuts meeting at
// a node join with no notch, and kept flush with the sheet's border where it reaches it.
function slitFrame(rows: number, cols: number, side: GridSide) {
  const [a, b] = sideLine(rows, cols, side);
  const r = CUT / 2;
  const across = side.vertical ? rows : cols;
  const inner = [side.at > 0, side.at + 1 < across] as const;
  const s0 = inner[0] ? -r : 0;
  const s1 = 1 + (inner[1] ? r : 0);
  const on = (s: number, t: number): Vec3 =>
    side.vertical ? [a[0] + t, a[1] - s, 0] : [a[0] + s, b[1] + t, 0];
  return { r, inner, s0, s1, on };
}

/** A cut's slit on the plane: a rectangle of the slit's width along its side. */
export function slitOutline(rows: number, cols: number, side: GridSide): Vec3[] {
  const { r, s0, s1, on } = slitFrame(rows, cols, side);
  return [on(s0, -r), on(s1, -r), on(s1, r), on(s0, r)];
}

/**
 * A slit's edges, as lines of the plane: its two long sides, joined across an end inside the sheet
 * and left open at the sheet's border, where the paper's own edge runs.
 */
export function slitEdges(rows: number, cols: number, side: GridSide): Vec3[][] {
  const { r, inner, s0, s1, on } = slitFrame(rows, cols, side);
  if (inner[0] && inner[1]) return [[on(s0, -r), on(s1, -r), on(s1, r), on(s0, r), on(s0, -r)]];
  if (inner[1]) return [[on(s0, -r), on(s1, -r), on(s1, r), on(s0, r)]];
  if (inner[0]) return [[on(s1, -r), on(s0, -r), on(s0, r), on(s1, r)]];
  return [
    [on(s0, -r), on(s1, -r)],
    [on(s0, r), on(s1, r)],
  ];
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
 * A line's points where it turns, its ends among them: a run straight on is one band, since two
 * bands meeting edge to edge show a seam where the canvas smooths both edges.
 */
export function corners(points: readonly Vec3[]): Vec3[] {
  return points.filter((p, n) => {
    const a = points[n - 1];
    const b = points[n + 1];
    if (a === undefined || b === undefined) return true;
    const [ux, uy, vx, vy] = [p[0] - a[0], p[1] - a[1], b[0] - p[0], b[1] - p[1]];
    return Math.abs(ux * vy - uy * vx) > 1e-9 || ux * vx + uy * vy <= 0;
  });
}

/**
 * The sign of a quarter turn about a point of the plane: three quarters of a circle, from its
 * right going round the near side to its far side, the head of its arrow there, pointing the way
 * the arc goes, and a dot at the centre.
 */
export function turnSign(
  at: Vec3,
  radius: number,
): { readonly arc: Vec3[]; readonly head: Vec3[]; readonly dot: Vec3[] } {
  const arc = Array.from({ length: 37 }, (_, i): Vec3 => {
    const a = (-i * 1.5 * Math.PI) / 36;
    return [at[0] + radius * Math.cos(a), at[1] + radius * Math.sin(a), at[2]];
  });
  const h = 0.45 * radius;
  const top = at[1] + radius;
  const head: Vec3[] = [
    [at[0] + h, top, at[2]],
    [at[0] - 0.4 * h, top + 0.75 * h, at[2]],
    [at[0] - 0.4 * h, top - 0.75 * h, at[2]],
  ];
  return { arc, head, dot: circle(at, 0.06, 16) };
}

/**
 * The badge in a cell's far right corner that holds the count of layers there, lying on the
 * plane, wide and tall enough for its text at the size given, in a hundredth of a cell, and its
 * text's centre. Its corners are round.
 */
export function badgeOutline(
  rows: number,
  cols: number,
  index: number,
  text: string,
  size: number,
): { readonly outline: Vec3[]; readonly at: Vec3 } {
  const [x, y] = centre(rows, cols, index);
  const height = Math.max(0.3, (1.3 * size) / 100);
  const width = Math.max(0.42, (0.62 * size * text.length) / 100 + 0.1);
  const right = x + 0.44;
  const far = y + 0.44;
  const r = height / 2;
  const left = right - width;
  const near = far - height;
  const outline: Vec3[] = [];
  for (let i = 0; i <= 8; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 8;
    outline.push([right - r + r * Math.cos(a), near + r + r * Math.sin(a), 0]);
  }
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 8;
    outline.push([left + r + r * Math.cos(a), near + r + r * Math.sin(a), 0]);
  }
  return { outline, at: [(left + right) / 2, near + r, 0] };
}

/** The rectangle of the plane that points of it lie in. */
function boxOf(points: readonly Vec3[]): Area {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return { x: [Math.min(...xs), Math.max(...xs)], y: [Math.min(...ys), Math.max(...ys)] };
}

/** Whether two rectangles of the plane share more than an edge. */
function overlaps(a: Area, b: Area): boolean {
  return a.x[0] < b.x[1] && b.x[0] < a.x[1] && a.y[0] < b.y[1] && b.y[0] < a.y[1];
}

/** The count of layers a badge shows, unlike any number a cell carries. */
export function layersText(layers: number): string {
  return `×${layers}`;
}

/**
 * The list the canvas draws, in its order: the sheet's shadow, the names of the columns along the
 * near edge and of the rows along the left one, each cell with what lies on it, the paper under
 * the flap shaded, the paper's border, the walls, the cuts' slits, the marks of sides and nodes,
 * the mirror line or the turn's sign, the path, each line's
 * mark and tab — where tabs would crowd, a line's left out but while it is lit or marked —, the flap,
 * opaque, lit by lighting, and the pieces. dpr is the canvas's pixels to a CSS pixel, which
 * widths, the least size of words and the tabs' radius and gaps go by.
 */
export function tableList(
  sheet: TableSheet,
  flap: TableFlap | undefined,
  camera: Camera,
  dpr: number,
  lighting: Lighting = LIGHTING,
): Item[] {
  const { rows, cols } = sheet;
  const hw = cols / 2;
  const hh = rows / 2;
  const items: Item[] = [];
  const on = (points: readonly Vec3[]) => points.map((p) => project(camera, p));
  const fill = (points: readonly Vec3[], tone: Tone, alpha?: number): Fill =>
    alpha === undefined
      ? { kind: "fill", points: on(points), tone }
      : { kind: "fill", points: on(points), tone, alpha };
  const stroke = (
    points: readonly Vec3[],
    tone: Tone,
    width: number,
    dash?: readonly [number, number],
    closed = true,
  ): Stroke => ({
    kind: "stroke",
    points: on(points),
    closed,
    tone,
    width: width * dpr,
    ...(dash === undefined ? {} : { dash: [dash[0] * dpr, dash[1] * dpr] as const }),
  });
  const word = (text: string, matrix: Matrix, size: number, weight: string, tone: Tone): Text => ({
    kind: "text",
    text,
    matrix,
    size,
    weight,
    tone,
  });
  // The stroke across a number the sieve crossed out, about its cell's middle, carried by xf
  // where it lies on a flap.
  const strike = (at: Vec3, token: string, xf: (v: Vec3) => Vec3 = (v) => v): Stroke => {
    const [x, y] = at;
    return stroke(
      [xf([x - 0.32, y - 0.2, 0]), xf([x + 0.32, y + 0.2, 0])],
      { token },
      1.6,
      undefined,
      false,
    );
  };

  const turning = flap !== undefined && flap.phi > 0.001;
  const moving = new Set(flap?.cells ?? []);
  const under = new Set<number>();
  if (flap !== undefined) {
    for (const i of flap.cells) {
      const to = mirrorCell(rows, cols, flap.line, i);
      if (to !== undefined && !sheet.cells[i]?.hole && !sheet.cells[to]?.hole) under.add(to);
    }
  }
  // The paper's rectangle on the plane: the sheet's, or the rows and columns folded paper covers.
  const extent = sheet.extent ?? { r0: 0, r1: rows - 1, c0: 0, c1: cols - 1 };
  const x0 = extent.c0 - hw;
  const x1 = extent.c1 + 1 - hw;
  const y0 = hh - extent.r1 - 1;
  const y1 = hh - extent.r0;

  items.push({
    kind: "fill",
    points: on([
      [x0 + 0.08, y0 - 0.12, 0],
      [x1 + 0.08, y0 - 0.12, 0],
      [x1 + 0.08, y1 - 0.12, 0],
      [x0 + 0.08, y1 - 0.12, 0],
    ]),
    tone: { token: "table-shadow" },
    blur: Math.round(6 * dpr),
  });

  const labelled = (away: number) => ({
    columns: Array.from({ length: cols }, (_, c) => ({
      text: String(c + 1),
      matrix: wordMatrix(camera, [c - (cols - 1) / 2, -hh - away, 0]),
    })),
    names: Array.from({ length: rows }, (_, r) => ({
      text: rowLetter(r),
      matrix: wordMatrix(camera, [-hw - away, (rows - 1) / 2 - r, 0]),
    })),
  });
  const first = labelled(LABEL_AWAY);
  // The words' scale across, the width of their letters: up the table the perspective shortens
  // them, by as much as the eye's height takes, and so it does the prototype's own, which keep
  // their size on its sheets.
  const scale = Math.min(
    ...[...first.columns, ...first.names].map(({ matrix: m }) => Math.hypot(m[0], m[1])),
  );
  const { size, every } = labelSize(scale, dpr);
  const across = labelSize(scale, dpr, String(cols).length).every;
  const { columns, names } = size > LABEL ? labelled(labelAway(size)) : first;
  for (const [labels, step] of [
    [columns, across],
    [names, every],
  ] as const) {
    labels.forEach((label, n) => {
      if (n % step !== 0) return;
      items.push({ kind: "text", ...label, size, weight: "700", tone: { token: "muted" } });
    });
  }

  // What the goal asks of a cell, shown whether paper lies there or not: its outline, and the
  // ring of a piece's goal round the piece's pale glyph.
  const goals = (i: number, cell: TableCell, middle: Vec3) => {
    if (cell.goal !== undefined) {
      const outline = inset(rows, cols, i, cell.goalUnder === undefined ? 0.12 : 0.16);
      if (cell.goalUnder !== undefined) {
        items.push(stroke(outline, { token: cell.goalUnder }, 4.5));
        items.push(stroke(outline, { token: cell.goal }, 2, [4, 3]));
      } else items.push(stroke(outline, { token: cell.goal }, 1.2));
    }
    if (cell.through === true) {
      items.push(stroke(inset(rows, cols, i, 0.12), { token: "violet" }, 1.2, [4, 3]));
    }
    for (const target of cell.targets ?? []) {
      for (const outline of glyphOn(target, middle, 0.62)) {
        items.push(fill(outline, { token: "paper-ink" }, 0.2));
      }
      items.push(stroke(circle(middle, 0.4), { token: "amber" }, 2.4, [5, 4]));
    }
  };
  // The badges of layers, drawn once every cell is, so that no cell after covers one that grows
  // past its own cell to keep its words' least size; one that would lie over a badge laid before it,
  // on cells too small to hold it, is left out, as the names of rows and columns thin out.
  const badges: Item[] = [];
  const laid: Area[] = [];
  for (let i = 0; i < rows * cols; i++) {
    const cell = sheet.cells[i] as TableCell;
    if (cell.hole) {
      const cut = inset(rows, cols, i, 0.08);
      items.push(fill(cut, { token: "hole" }), stroke(cut, { token: "hole-edge" }, 1.4));
      continue;
    }
    if (moving.has(i) && turning) continue;
    const middle = centre(rows, cols, i);
    if (cell.paper === "none") {
      items.push(stroke(inset(rows, cols, i, 0), { token: "gridline" }, 1, [2, 3]));
      goals(i, cell, middle);
      continue;
    }
    const sh =
      under.has(i) && flap !== undefined
        ? lighting.under * Math.sin(Math.min(flap.phi, Math.PI / 2))
        : 0;
    const face = cell.paper === "back" ? "paper-folded" : "paper";
    items.push(fill(inset(rows, cols, i, 0), { token: face, shade: 1 - sh }));
    const ink = cell.paint === undefined ? 0 : cell.ink;
    if (ink > 0 && cell.paint !== undefined) {
      items.push(
        fill(
          inset(rows, cols, i, 0.04 + 0.38 * (1 - ink)),
          { token: cell.paint, shade: 1 - sh },
          0.35 + 0.65 * ink,
        ),
      );
    }
    if (cell.number !== undefined) {
      const laid = cellNumber(cell.number.text, wordMatrix(camera, middle), NUMBER, dpr);
      items.push(
        word(cell.number.text, laid.matrix, laid.size, "700", { token: cell.number.token }),
      );
      if (cell.number.crossed === true) items.push(strike(middle, cell.number.token));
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
    if (cell.punched === true) {
      const hole = circle(middle, 0.22);
      items.push(fill(hole, { token: "stage" }), stroke(hole, { token: "muted" }, 1.2));
    }
    goals(i, cell, middle);
    if ((cell.layers ?? 1) > 1) {
      const text = layersText(cell.layers as number);
      const first = badgeOutline(rows, cols, i, text, LAYERS);
      const least = Math.max(LAYERS, leastSize(wordMatrix(camera, first.at), dpr));
      const badge = badgeOutline(rows, cols, i, text, least);
      const box = boxOf(badge.outline);
      if (!laid.some((other) => overlaps(box, other))) {
        laid.push(box);
        badges.push(fill(badge.outline, { token: "badge" }));
        badges.push(word(text, wordMatrix(camera, badge.at), least, "700", { token: "badge-ink" }));
      }
    }
    items.push(stroke(inset(rows, cols, i, 0), { token: "gridline" }, 1));
  }
  items.push(...badges);
  items.push(
    stroke(
      [
        [x0, y0, 0],
        [x1, y0, 0],
        [x1, y1, 0],
        [x0, y1, 0],
      ],
      { token: "gridline", shade: 0.8 },
      1.4,
    ),
  );

  for (const wall of sheet.walls ?? [])
    items.push(fill(wallOutline(wall, rows, cols), { token: "wall" }));
  // A cut is a gap through the paper to the table, edged as the sheet's own edge is, where a wall is
  // a band on it with no edge. Every slit's edge goes before any slit's gap, so that where cuts
  // meet the gaps join, and the edge closes only round a cut's free end; the gap covers half of it.
  // A cut or a mark beside a cell the flap lifts is left out while the flap turns, rather than
  // stay over the table it left.
  const lifted = (at: readonly (readonly [number, number])[]) =>
    turning &&
    at.some(([r, c]) => r >= 0 && r < rows && c >= 0 && c < cols && moving.has(r * cols + c));
  const besideSide = (side: GridSide) =>
    lifted(
      side.vertical
        ? [
            [side.at, side.k - 1],
            [side.at, side.k],
          ]
        : [
            [side.k - 1, side.at],
            [side.k, side.at],
          ],
    );
  const cuts = (sheet.cuts ?? []).filter((side) => !besideSide(side));
  for (const side of cuts) {
    for (const edge of slitEdges(rows, cols, side)) {
      items.push(stroke(edge, { token: "gridline", shade: 0.8 }, 2.4, undefined, false));
    }
  }
  for (const side of cuts) items.push(fill(slitOutline(rows, cols, side), { token: "stage" }));
  // A mark's disc on a node or a side's middle, in its colour, its number written in the ink that
  // reads on it, the disc grown to hold the number at the words' least size.
  const markDisc = (at: Vec3, mark: Mark, across: number) => {
    const ink = mark.color === undefined ? "paper-ink" : `on-${mark.color}`;
    let size = 0;
    let wide = across;
    const text = mark.number === undefined ? undefined : String(mark.number);
    if (text !== undefined) {
      size = lyingSize(wordMatrix(camera, at), IN_CELL, dpr);
      wide = Math.max(across, (size * Math.max(1.3, DIGIT * text.length + 0.4)) / 100);
    }
    const disc = circle(at, wide / 2);
    items.push(
      fill(disc, { token: mark.color ?? "paper" }),
      stroke(disc, { token: mark.color === undefined ? "paper-ink" : "surface" }, 1.2),
    );
    if (text !== undefined)
      items.push(word(text, wordMatrix(camera, at), size, "700", { token: ink }));
  };
  // A side's colour is a band along it; a mark of a number alone is its disc, since a dark band
  // would read as a wall.
  for (const { at: side, mark } of sheet.sideMarks ?? []) {
    if (besideSide(side)) continue;
    const [a, b] = sideLine(rows, cols, side);
    if (mark.color !== undefined) {
      const k = (1 - SIDE_MARK) / 2;
      const p: Vec3 = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 0];
      const q: Vec3 = [b[0] + (a[0] - b[0]) * k, b[1] + (a[1] - b[1]) * k, 0];
      items.push(fill(bandOutline(p, q, SIDE_BAND), { token: mark.color }));
    }
    if (mark.number !== undefined) markDisc(mul(add(a, b), 0.5), mark, MARK_DISC);
  }
  for (const { at: node, mark } of sheet.nodeMarks ?? []) {
    const { v, h } = node;
    const around: readonly [number, number][] = [
      [h - 1, v - 1],
      [h - 1, v],
      [h, v - 1],
      [h, v],
    ];
    if (lifted(around)) continue;
    markDisc(nodePoint(rows, cols, node), mark, mark.number === undefined ? NODE_MARK : MARK_DISC);
  }
  if (sheet.mirror !== undefined) {
    const p = linePos(rows, cols, sheet.mirror);
    const ends: Vec3[] = sheet.mirror.vertical
      ? [
          [p, hh + 0.15, 0],
          [p, -hh - 0.15, 0],
        ]
      : [
          [-hw - 0.15, p, 0],
          [hw + 0.15, p, 0],
        ];
    items.push(stroke(ends, { token: "violet" }, 2, [8, 5], false));
  }
  if (sheet.turn === true) {
    const sign = turnSign([0, 0, 0], 0.35);
    items.push(
      stroke(sign.arc, { token: "violet" }, 2, undefined, false),
      fill(sign.head, { token: "violet" }),
      fill(sign.dot, { token: "violet" }),
    );
  }

  // The path lies on the paper as a band of the plane, narrowing with the far rows as the cells
  // and walls do, from the dot it starts on; its end is a piece, drawn with the pieces.
  if (sheet.path !== undefined) {
    const points = corners(sheet.path.points);
    for (let n = 1; n < points.length; n++) {
      items.push(
        fill(bandOutline(points[n - 1] as Vec3, points[n] as Vec3, PATH_LINE), { token: "piece" }),
      );
    }
    const [start] = points;
    if (start !== undefined) items.push(fill(circle(start, PATH_START), { token: "piece" }));
  }

  // A figure is a card lying on the paper over its cells, in one piece with an edge and a shadow,
  // over the walls, cuts, marks and path, under the pieces; one the finger carries casts its
  // shadow farther, lifted, and one being drawn is the card's tone half through with a dashed
  // outline. A card on a cell the flap lifts is left out while the flap turns.
  for (const figure of sheet.figures ?? []) {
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

  // A line whose tab crowded tabs leave out shows it while it is lit, marked or folding.
  const kept = new Set([...sheet.on, ...(sheet.marked ?? []), ...(flap ? [flap.line.name] : [])]);
  for (const { line, at: tab, shown } of tabSpots(
    camera,
    rows,
    cols,
    sheet.lines,
    dpr,
    sheet.edge,
    kept,
  )) {
    const lit = sheet.on.has(line.name) || flap?.line.name === line.name;
    const p = linePos(rows, cols, line);
    if (lit) {
      const ends: Vec3[] = line.vertical
        ? [
            [p, -hh, 0],
            [p, hh, 0],
          ]
        : [
            [-hw, p, 0],
            [hw, p, 0],
          ];
      items.push({
        kind: "stroke",
        points: on(ends),
        closed: false,
        tone: { token: "violet" },
        width: 2.2 * dpr,
        dash: [6 * dpr, 5 * dpr],
      });
    }
    if (!shown) continue;
    const t = project(camera, tab);
    const radius = TAB.radius * dpr;
    items.push({
      kind: "disc",
      centre: t,
      radius,
      fill: { token: lit ? "violet" : "surface" },
      stroke: { token: "violet" },
      width: 1.5 * dpr,
    });
    // A short tick across the tab, along its line as it runs on the canvas.
    const u = project(camera, add(tab, line.vertical ? [0, 0.18, 0] : [0.18, 0, 0]));
    const dx = u[0] - t[0];
    const dy = u[1] - t[1];
    const dl = Math.hypot(dx, dy) || 1;
    const r = radius * 0.55;
    items.push({
      kind: "stroke",
      points: [
        [t[0] - (dx / dl) * r, t[1] - (dy / dl) * r],
        [t[0] + (dx / dl) * r, t[1] + (dy / dl) * r],
      ],
      closed: false,
      tone: { token: lit ? "surface" : "violet" },
      width: 2 * dpr,
    });
  }

  if (flap !== undefined && turning) {
    const xf = flapTransform(rows, cols, flap.line, flap.side, flap.phi);
    const normal = sub(xf([0, 0, 1]), xf([0, 0, 0]));
    const order = flap.cells
      .map((i) => ({ i, depth: dot(sub(xf(centre(rows, cols, i)), camera.eye), camera.forward) }))
      .sort((x, y) => y.depth - x.depth);
    for (const { i } of order) {
      const c = xf(centre(rows, cols, i));
      const front = dot(normal, sub(camera.eye, c)) > 0;
      const k =
        lighting.dim +
        (1 - lighting.dim) * Math.max(0, dot(front ? normal : mul(normal, -1), LIGHT));
      const quad = inset(rows, cols, i, 0).map(xf);
      const face = flap.back?.has(i) === true ? "paper-folded" : "paper";
      items.push(fill(quad, { token: front ? face : "paper-back", shade: k }));
      const paint = flap.paint.get(i);
      if (paint !== undefined) {
        items.push(
          fill(inset(rows, cols, i, 0.04).map(xf), { token: paint, shade: k }, front ? 1 : 0.22),
        );
      }
      const number = flap.numbers?.get(i);
      if (number !== undefined && front) {
        const laid = cellNumber(
          number.text,
          wordMatrix(camera, centre(rows, cols, i), xf),
          NUMBER,
          dpr,
        );
        items.push(word(number.text, laid.matrix, laid.size, "700", { token: number.token }));
        if (number.crossed === true) items.push(strike(centre(rows, cols, i), number.token, xf));
      }
      items.push(
        stroke(quad, front ? { token: "flap-line" } : { token: "paper-back", shade: 0.85 }, 1),
      );
    }
  }

  for (const piece of sheet.pieces ?? []) {
    const disc = circle(piece.at, piece.size / 2);
    if (ringed(piece.name)) {
      // A band whose inner edge runs back the other way, so that the fill leaves the middle open.
      const inner = circle(piece.at, Math.max(0, piece.size / 2 - RING));
      const back = [inner[0] as Vec3, ...inner.slice(1).reverse(), inner[0] as Vec3];
      items.push(fill([...disc, disc[0] as Vec3, ...back], { token: "piece" }));
      items.push(
        piece.selected
          ? stroke(disc, { token: "amber" }, 3)
          : stroke(disc, { token: "surface" }, 1.5),
      );
      continue;
    }
    items.push(fill(disc, { token: "piece" }));
    items.push(
      piece.selected
        ? stroke(disc, { token: "amber" }, 3)
        : stroke(disc, { token: "surface" }, 1.5),
    );
    if (piece.name === "path") {
      items.push(fill(circle(piece.at, PATH_HOLLOW), { token: "paper" }));
      continue;
    }
    for (const outline of glyphOn(piece.name, piece.at, piece.size)) {
      items.push(fill(outline, { token: "piece-glyph" }));
    }
  }
  return items;
}

/** How a mark is drawn, by its kind: the token of its line, its width and its dashes, in CSS pixels. */
const MARK_LOOK: Readonly<
  Record<
    string,
    { readonly token: string; readonly width: number; readonly dash?: readonly [number, number] }
  >
> = {
  highlight: { token: "violet", width: 3 },
  lesson: { token: "violet", width: 3, dash: [6, 4] },
  hint: { token: "amber", width: 3 },
  cursor: { token: "ink", width: 2, dash: [2, 2] },
  path: { token: "violet", width: 3 },
  "outcome closer": { token: "green", width: 3 },
  "outcome same": { token: "amber", width: 3, dash: [4, 3] },
  "outcome farther": { token: "red", width: 3, dash: [4, 3] },
  "outcome unreachable": { token: "muted", width: 3, dash: [1, 4] },
};

/**
 * The list the canvas draws over the sheet for its marks and the cells' names: a mark on a cell
 * rings its square, a mark on a line runs along it and rings its tab, a mark on a piece rings it,
 * each in its kind's look; a label lies in the cell's corner or stands on the tab; names lie in
 * each cell's upper left corner. names gives each cell's name by its index, where they are shown.
 */
export function markList(
  sheet: Pick<TableSheet, "rows" | "cols" | "lines" | "edge" | "pieces">,
  cells: readonly string[],
  marks: readonly { readonly id: string; readonly kind: string; readonly label?: string }[],
  names: boolean,
  camera: Camera,
  dpr: number,
): Item[] {
  const { rows, cols } = sheet;
  const items: Item[] = [];
  if (names) {
    cells.forEach((name, i) => {
      const [x, y] = centre(rows, cols, i);
      const matrix = wordMatrix(camera, [x - 0.22, y + 0.3, 0]);
      items.push({
        kind: "text",
        text: name,
        matrix,
        size: lyingSize(matrix, IN_CELL, dpr),
        weight: "400",
        tone: { token: "paper-muted" },
      });
    });
  }
  for (const mark of marks) {
    const look = MARK_LOOK[mark.kind];
    if (look === undefined) continue;
    const line = {
      tone: { token: look.token },
      width: look.width * dpr,
      ...(look.dash === undefined
        ? {}
        : { dash: [look.dash[0] * dpr, look.dash[1] * dpr] as const }),
    };
    const index = cells.indexOf(mark.id);
    const grid = sheet.lines.find((l) => l.name === mark.id);
    const piece = sheet.pieces?.find((p) => p.name === mark.id);
    if (index >= 0) {
      items.push({
        kind: "stroke",
        points: inset(rows, cols, index, 0.05).map((p) => project(camera, p)),
        closed: true,
        ...line,
      });
      if (mark.label !== undefined) {
        const [x, y] = centre(rows, cols, index);
        const matrix = wordMatrix(camera, [x + 0.2, y - 0.28, 0]);
        items.push({
          kind: "text",
          text: mark.label,
          matrix,
          size: lyingSize(matrix, IN_CELL, dpr),
          weight: "700",
          tone: { token: look.token },
        });
      }
    } else if (grid !== undefined) {
      const p = linePos(rows, cols, grid);
      const ends: Vec3[] = grid.vertical
        ? [
            [p, -rows / 2, 0],
            [p, rows / 2, 0],
          ]
        : [
            [-cols / 2, p, 0],
            [cols / 2, p, 0],
          ];
      items.push({
        kind: "stroke",
        points: ends.map((e) => project(camera, e)),
        closed: false,
        tone: line.tone,
        width: line.width,
        dash: [6 * dpr, 5 * dpr],
      });
      const spot = tabSpots(camera, rows, cols, [grid], dpr, sheet.edge)[0] as TabSpot;
      const [tx, ty] = project(camera, spot.at);
      const r = (TAB.radius + 3) * dpr;
      items.push({
        kind: "stroke",
        points: Array.from(
          { length: 24 },
          (_, n): Vec2 => [
            tx + r * Math.cos((n * Math.PI) / 12),
            ty + r * Math.sin((n * Math.PI) / 12),
          ],
        ),
        closed: true,
        ...line,
      });
      if (mark.label !== undefined) {
        items.push({
          kind: "text",
          text: mark.label,
          matrix: [dpr, 0, 0, dpr, tx, ty - 3 * dpr],
          size: 13,
          weight: "700",
          tone: { token: look.token },
        });
      }
    } else if (piece !== undefined) {
      items.push({
        kind: "stroke",
        points: circle(piece.at, piece.size / 2 + 0.06).map((p) => project(camera, p)),
        closed: true,
        ...line,
      });
    }
  }
  return items;
}

/**
 * A colour of the look with each channel times k, as "rgb(r,g,b)"; a colour not written as
 * "#rrggbb" or "#rgb", spaces round it aside, is given back as it is.
 */
export function shade(hex: string, k: number): string {
  const match = /^#([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(hex.trim());
  if (match === null) return hex;
  const digits = match[1] as string;
  const n = Number.parseInt(digits.length === 3 ? digits.replace(/./g, "$&$&") : digits, 16);
  const f = (x: number) => Math.round(clamp(x * k, 0, 255));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

/**
 * What `replay` draws with: the part of a canvas's 2D context it calls, so that a real context
 * passes for it and a test can stand in for one. filter is there where the engine has it — not in
 * WebKit —, a shadow in every engine.
 */
export interface Pen {
  fillStyle: unknown;
  strokeStyle: unknown;
  lineWidth: number;
  lineJoin: string;
  globalAlpha: number;
  font: string;
  textAlign: string;
  textBaseline: string;
  filter?: string;
  shadowBlur: number;
  shadowColor: string;
  shadowOffsetX: number;
  shadowOffsetY: number;
  save(): void;
  restore(): void;
  setTransform(a: number, b: number, c: number, d: number, e: number, f: number): void;
  clearRect(x: number, y: number, width: number, height: number): void;
  beginPath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  closePath(): void;
  arc(x: number, y: number, radius: number, start: number, end: number): void;
  fill(): void;
  stroke(): void;
  setLineDash(segments: number[]): void;
  fillText(text: string, x: number, y: number): void;
}

/**
 * Draws the list on a canvas of the size, cleared first: tone gives each token's colour — a
 * colour written "#rrggbb" takes its shade —, family the words' fonts.
 */
export function replay(
  items: readonly Item[],
  pen: Pen,
  tone: (token: string) => string,
  family: string,
  width: number,
  height: number,
): void {
  const colour = (t: Tone) =>
    t.shade === undefined ? tone(t.token) : shade(tone(t.token), t.shade);
  const path = (points: readonly Vec2[], closed: boolean) => {
    pen.beginPath();
    points.forEach(([x, y], n) => {
      if (n === 0) pen.moveTo(x, y);
      else pen.lineTo(x, y);
    });
    if (closed) pen.closePath();
  };
  pen.setTransform(1, 0, 0, 1, 0, 0);
  pen.clearRect(0, 0, width, height);
  pen.lineJoin = "round";
  for (const item of items) {
    switch (item.kind) {
      case "fill":
        pen.save();
        pen.globalAlpha = item.alpha ?? 1;
        if (item.blur !== undefined && !("filter" in pen)) {
          // A blur without a filter: the shape drawn off the canvas, past its right edge however
          // far left it reaches, opaque, and only its shadow laid back where the shape lies — a
          // shadow's blur is twice the deviation a filter's is.
          const left = Math.min(...item.points.map(([x]) => x));
          const away = Math.max(0, width - left) + 4 * item.blur;
          path(
            item.points.map(([x, y]) => [x + away, y]),
            true,
          );
          pen.shadowBlur = 2 * item.blur;
          pen.shadowColor = colour(item.tone);
          pen.shadowOffsetX = -away;
          pen.fillStyle = "#000000";
        } else {
          if (item.blur !== undefined) pen.filter = `blur(${item.blur}px)`;
          path(item.points, true);
          pen.fillStyle = colour(item.tone);
        }
        pen.fill();
        pen.restore();
        break;
      case "stroke":
        pen.save();
        if (item.dash !== undefined) pen.setLineDash([...item.dash]);
        path(item.points, item.closed);
        pen.strokeStyle = colour(item.tone);
        pen.lineWidth = item.width;
        pen.stroke();
        pen.restore();
        break;
      case "text":
        pen.save();
        pen.setTransform(...item.matrix);
        pen.font = `${item.weight} ${item.size}px ${family}`;
        pen.fillStyle = colour(item.tone);
        pen.textAlign = "center";
        pen.textBaseline = "middle";
        pen.fillText(item.text, 0, 3);
        pen.restore();
        break;
      case "disc":
        pen.beginPath();
        pen.arc(item.centre[0], item.centre[1], item.radius, 0, Math.PI * 2);
        pen.fillStyle = colour(item.fill);
        pen.fill();
        pen.lineWidth = item.width;
        pen.strokeStyle = colour(item.stroke);
        pen.stroke();
        break;
    }
  }
}
