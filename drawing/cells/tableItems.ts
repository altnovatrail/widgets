// The items of the list the canvas draws — shapes filled, lines, words lying on the table and the
// tabs' discs —, each with its points already on the canvas and its colour a token of the look with
// a shade; what a part of the list lays them with; and their replay on a canvas's context, which is
// all the canvas does with the list.
import { type Box, boxAround } from "../frame.js";
import { LEAST_TEXT } from "./geometry.js";
import { add, type Camera, clamp, project, type Vec2, type Vec3 } from "./table.js";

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

/** A word's own space onto the canvas, as a word's matrix carries it. */
export type Matrix = Text["matrix"];

/** A word's room along its line, a letter in its size — the widest digit of the bold faces —, and across. */
const LETTER = 0.62;
const TALL = 0.8;

/**
 * The boxes of the words of a list on the canvas, each by its letters' reckoned width: what is
 * painted is no element, so nothing measures it.
 */
export const wordBoxes = (items: readonly Item[]): readonly Box[] =>
  items.flatMap((item) => {
    if (item.kind !== "text") return [];
    const [a, b, c, d, e, f] = item.matrix;
    const [x, y] = [(item.text.length * item.size * LETTER) / 2, (item.size * TALL) / 2];
    const corners = [
      [-x, -y],
      [x, -y],
      [x, y],
      [-x, y],
    ] as const;
    return boxAround(
      corners.map(([u, v]) => ({ x: a * u + c * v + e, y: b * u + d * v + f })),
      0,
    );
  });

/**
 * The word's space at a point of the plane, carried by xf where it lies on a flap: a hundredth of
 * a cell to its unit, its x along the rows and its y toward the near edge, as the prototype lays a
 * word flat on the table.
 */
export function wordMatrix(camera: Camera, at: Vec3, xf: (v: Vec3) => Vec3 = (v) => v): Matrix {
  const e = 0.01;
  const p = project(camera, xf(at));
  const a = project(camera, xf(add(at, [e, 0, 0])));
  const b = project(camera, xf(add(at, [0, -e, 0])));
  const k = 1 / (e * 100);
  return [(a[0] - p[0]) * k, (a[1] - p[1]) * k, (b[0] - p[0]) * k, (b[1] - p[1]) * k, p[0], p[1]];
}

/** The size of a word written in a cell, a cell's name or a step's number, in a hundredth of a cell. */
export const IN_CELL = 24;

/**
 * The least size a word lying on the table takes, in its own units, so that it never reads smaller
 * than the drawing's least size.
 */
export function leastSize(matrix: Matrix, dpr: number): number {
  return (LEAST_TEXT * dpr) / (Math.hypot(matrix[0], matrix[1]) || 1);
}

/** The size a word in a cell takes: no smaller than the least size, nor larger than half a cell. */
export function lyingSize(matrix: Matrix, base: number, dpr: number): number {
  return Math.min(50, Math.max(base, leastSize(matrix, dpr)));
}

/** A circle of the plane about a centre, as points, from its right going round toward the far edge. */
export function circle(at: Vec3, radius: number, n = 32): Vec3[] {
  return Array.from({ length: n }, (_, i): Vec3 => {
    const a = (i * 2 * Math.PI) / n;
    return [at[0] + radius * Math.cos(a), at[1] + radius * Math.sin(a), at[2]];
  });
}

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
 * What a part of the list lays its items with, on a sheet of rows by cols as the camera sees it, at
 * dpr canvas pixels to a CSS pixel: the list so far, which each part adds to in its turn; points of
 * the plane carried onto the canvas; a shape filled, a line drawn — its width and dashes in CSS
 * pixels — and a word, each with its points on the canvas; and whether any of some cells, each by
 * its row and column, lies on a flap in flight, so that what lies on or beside it is left out while
 * the flap turns, rather than stay over the table it left.
 */
export interface Lay {
  readonly rows: number;
  readonly cols: number;
  readonly camera: Camera;
  readonly dpr: number;
  readonly items: Item[];
  on(points: readonly Vec3[]): Vec2[];
  fill(points: readonly Vec3[], tone: Tone, alpha?: number): Fill;
  stroke(
    points: readonly Vec3[],
    tone: Tone,
    width: number,
    dash?: readonly [number, number],
    closed?: boolean,
  ): Stroke;
  word(text: string, matrix: Matrix, size: number, weight: string, tone: Tone): Text;
  lifted(at: readonly (readonly [number, number])[]): boolean;
}

/** An empty list to lay on a sheet, lifted telling the cells a flap in flight carries. */
export function layOn(
  rows: number,
  cols: number,
  camera: Camera,
  dpr: number,
  lifted: (at: readonly (readonly [number, number])[]) => boolean,
): Lay {
  const on = (points: readonly Vec3[]) => points.map((p) => project(camera, p));
  return {
    rows,
    cols,
    camera,
    dpr,
    items: [],
    on,
    fill: (points, tone, alpha) =>
      alpha === undefined
        ? { kind: "fill", points: on(points), tone }
        : { kind: "fill", points: on(points), tone, alpha },
    stroke: (points, tone, width, dash, closed = true) => ({
      kind: "stroke",
      points: on(points),
      closed,
      tone,
      width: width * dpr,
      ...(dash === undefined ? {} : { dash: [dash[0] * dpr, dash[1] * dpr] as const }),
    }),
    word: (text, matrix, size, weight, tone) => ({
      kind: "text",
      text,
      matrix,
      size,
      weight,
      tone,
    }),
    lifted,
  };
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
