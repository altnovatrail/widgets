// What the canvas draws of the sheet in perspective, worked out apart from the document as a list
// in the order it is drawn — the sheet's shadow, the names of its rows and columns lying on the
// table, its cells with their paint, the tabs of its lines, and the flap turning over a line,
// farthest cell first —, and over it the marks and the cells' names, each item with its points
// already on the canvas and its colour a token of the look with a shade. The canvas only plays the
// list through `replay`, so the order, the numbers and the tones of the sheet are the prototype's,
// which the tests hold — but for the flap's light and lines, which the look's tokens set by the
// theme, so that on a light stage the flap reads apart —; the marks, which the prototype lacks,
// take the flat drawing's look.
import type { GridLine } from "./geometry.js";
import { LEAST_TEXT } from "./geometry.js";
import type { Side } from "./gesture.js";
import {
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
  tabPoint,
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
}

/** The sheet as the canvas shows it. */
export interface TableSheet {
  readonly rows: number;
  readonly cols: number;
  /** Every cell, by its index. */
  readonly cells: readonly TableCell[];
  /** The lines whose tabs stand at the sheet's edge. */
  readonly lines: readonly GridLine[];
  /** The lines marked along their length: the one under the pointer, the one chosen by keys. */
  readonly on: ReadonlySet<string>;
}

/** The flap turning over a line: its cells and the paint they carried as the fold began. */
export interface TableFlap {
  readonly line: GridLine;
  readonly side: Side;
  readonly phi: number;
  readonly cells: readonly number[];
  /** The token of the paint on each of its cells that carried some. */
  readonly paint: ReadonlyMap<number, string>;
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

/**
 * The size and the spacing of the names of rows and columns where the least of their scales —
 * canvas pixels to a unit of their own — is so: the prototype's size while it shows them at the
 * least size of the drawing's words or more; else as large as that, and only every so many named,
 * so that the names never crowd.
 */
export function labelSize(scale: number, dpr: number): { size: number; every: number } {
  const least = (LEAST_TEXT * dpr) / scale;
  if (!(least > LABEL)) return { size: LABEL, every: 1 };
  return { size: least, every: Math.ceil(least / 100 / 0.8) };
}

// The word's space at a point of the plane: a hundredth of a cell to its unit, its x along the
// rows and its y toward the near edge, as the prototype lays a word flat on the table.
function wordMatrix(camera: Camera, at: Vec3): Text["matrix"] {
  const e = 0.01;
  const p = project(camera, at);
  const a = project(camera, add(at, [e, 0, 0]));
  const b = project(camera, add(at, [0, -e, 0]));
  const k = 1 / (e * 100);
  return [(a[0] - p[0]) * k, (a[1] - p[1]) * k, (b[0] - p[0]) * k, (b[1] - p[1]) * k, p[0], p[1]];
}

/**
 * The list the canvas draws, in its order: the sheet's shadow, the names of the columns along the
 * near edge and of the rows along the left one, each cell, the paper under the flap shaded,
 * the sheet's border, each line's mark and tab, and last the flap, opaque, lit by lighting. dpr is
 * the canvas's pixels to a CSS pixel, which widths and the tabs' radius go by.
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
  const stroke = (points: readonly Vec3[], tone: Tone, width: number): Stroke => ({
    kind: "stroke",
    points: on(points),
    closed: true,
    tone,
    width: width * dpr,
  });

  const turning = flap !== undefined && flap.phi > 0.001;
  const moving = new Set(flap?.cells ?? []);
  const under = new Set<number>();
  if (flap !== undefined) {
    for (const i of flap.cells) {
      const to = mirrorCell(rows, cols, flap.line, i);
      if (to !== undefined && !sheet.cells[i]?.hole && !sheet.cells[to]?.hole) under.add(to);
    }
  }

  items.push({
    kind: "fill",
    points: on([
      [-hw + 0.08, -hh - 0.12, 0],
      [hw + 0.08, -hh - 0.12, 0],
      [hw + 0.08, hh - 0.12, 0],
      [-hw + 0.08, hh - 0.12, 0],
    ]),
    tone: { token: "table-shadow" },
    blur: Math.round(6 * dpr),
  });

  const columns = Array.from({ length: cols }, (_, c) => ({
    text: String(c + 1),
    matrix: wordMatrix(camera, [c - (cols - 1) / 2, -hh - 0.36, 0]),
  }));
  const names = Array.from({ length: rows }, (_, r) => ({
    text: rowLetter(r),
    matrix: wordMatrix(camera, [-hw - 0.36, (rows - 1) / 2 - r, 0]),
  }));
  // The words' scale across, the width of their letters: up the table the perspective shortens
  // them, by as much as the eye's height takes, and so it does the prototype's own, which keep
  // their size on its sheets.
  const scale = Math.min(...[...columns, ...names].map(({ matrix: m }) => Math.hypot(m[0], m[1])));
  const { size, every } = labelSize(scale, dpr);
  for (const labels of [columns, names]) {
    labels.forEach((label, n) => {
      if (n % every !== 0) return;
      items.push({ kind: "text", ...label, size, weight: "700", tone: { token: "muted" } });
    });
  }

  for (let i = 0; i < rows * cols; i++) {
    const cell = sheet.cells[i] as TableCell;
    if (cell.hole) {
      items.push(stroke(inset(rows, cols, i, 0.06), { token: "gridline", shade: 0.85 }, 1.2));
      continue;
    }
    if (moving.has(i) && turning) continue;
    const sh =
      under.has(i) && flap !== undefined
        ? lighting.under * Math.sin(Math.min(flap.phi, Math.PI / 2))
        : 0;
    items.push(fill(inset(rows, cols, i, 0), { token: "paper", shade: 1 - sh }));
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
    if (cell.goal !== undefined)
      items.push(stroke(inset(rows, cols, i, 0.12), { token: cell.goal }, 1.2));
    items.push(stroke(inset(rows, cols, i, 0), { token: "gridline" }, 1));
  }
  items.push(
    stroke(
      [
        [-hw, -hh, 0],
        [hw, -hh, 0],
        [hw, hh, 0],
        [-hw, hh, 0],
      ],
      { token: "gridline", shade: 0.8 },
      1.4,
    ),
  );

  for (const line of sheet.lines) {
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
    const tab = tabPoint(rows, cols, line);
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
      items.push(fill(quad, { token: front ? "paper" : "paper-back", shade: k }));
      const paint = flap.paint.get(i);
      if (paint !== undefined) {
        items.push(
          fill(inset(rows, cols, i, 0.04).map(xf), { token: paint, shade: k }, front ? 1 : 0.22),
        );
      }
      items.push(
        stroke(quad, front ? { token: "flap-line" } : { token: "paper-back", shade: 0.85 }, 1),
      );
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

/** The size of a word written in a cell, a cell's name or a step's number, in a hundredth of a cell. */
const IN_CELL = 24;

// The size a word lying on the table takes so that it never reads smaller than the drawing's least
// size, nor grows past half a cell.
function lyingSize(matrix: Text["matrix"], base: number, dpr: number): number {
  const scale = Math.hypot(matrix[0], matrix[1]);
  return Math.min(50, Math.max(base, (LEAST_TEXT * dpr) / (scale || 1)));
}

/**
 * The list the canvas draws over the sheet for its marks and the cells' names: a mark on a cell
 * rings its square, a mark on a line runs along it and rings its tab, each in its kind's look; a
 * label lies in the cell's corner or stands on the tab; names lie in each cell's upper left corner.
 * names gives each cell's name by its index, where they are shown.
 */
export function markList(
  sheet: Pick<TableSheet, "rows" | "cols" | "lines">,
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
      const [tx, ty] = project(camera, tabPoint(rows, cols, grid));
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
 * passes for it and a test can stand in for one. filter is there where the engine has it.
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
        if (item.blur !== undefined && "filter" in pen) pen.filter = `blur(${item.blur}px)`;
        pen.globalAlpha = item.alpha ?? 1;
        path(item.points, true);
        pen.fillStyle = colour(item.tone);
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
