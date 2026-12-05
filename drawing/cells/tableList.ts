// What the canvas draws of the sheet in perspective, worked out apart from the document as a list
// in the order it is drawn — the sheet's shadow, the names of its rows and columns lying on the
// table, its cells with what lies on them, its walls, its sides cut, the marks of its nodes and
// sides, the mirror line or the centre of a turn, the path, the figures, the rectangle, the tabs of
// its lines, the flap turning over a line, farthest cell first, and the pieces —, and over it the
// marks and the cells' names, each item with its points already on the canvas and its
// colour a token of the look with a shade. The canvas only plays the list through `replay`. A sheet
// that folds and is painted is the prototype's, in its order, numbers and tones, which the tests
// hold — but for the flap's light and lines, which the look's tokens set by the theme, so that on a
// light stage the flap reads apart, and for a hole and a goal's cells, which read on either stage
// as the rest of what the prototype lacks does: a hole dark with a whole edge, a goal outlined in
// its colour over a band of the ink that reads on it.
// What an operation lays — the numbers, the walls, cuts and marks of sides and nodes, the path, the
// figures, the rectangle, the pieces, the badges of layers — is its own module's part of the list,
// laid here in its turn; the items and their replay are `tableItems.ts`'s.
import type { GridNode, Side as GridSide } from "../../kinds/cells/side.js";
import type { Edge, GridLine } from "./geometry.js";
import { LEAST_TEXT } from "./geometry.js";
import type { Side } from "./gesture.js";
import type { Extent, Marked, Wall } from "./picture.js";
import {
  add,
  type Camera,
  centre,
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
import { layFigures, type TableFigure } from "./tableFigures.js";
import { circle, IN_CELL, type Item, layOn, lyingSize, wordMatrix } from "./tableItems.js";
import { DIGIT, layFlapNumber, layNumbers, type Written } from "./tableNumbers.js";
import { badges } from "./tablePaper.js";
import { layPath, type TablePath } from "./tablePath.js";
import { glyphOn, layPieces, type TablePiece } from "./tablePieces.js";
import { layRectangles, type TableRectangle } from "./tableRectangle.js";
import { laySides } from "./tableSides.js";
import { rowLetter } from "./text.js";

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
  /** The rectangle drawn and the one being drawn. */
  readonly rectangles?: readonly TableRectangle[];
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
 * The list the canvas draws, in its order: the sheet's shadow, the names of the columns along the
 * near edge and of the rows along the left one, each cell with what lies on it, the paper under
 * the flap shaded, the paper's border, the walls, the cuts' slits, the marks of sides and nodes,
 * the mirror line or the turn's sign, the path, the figures, the rectangle, each line's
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

  const turning = flap !== undefined && flap.phi > 0.001;
  const moving = new Set(flap?.cells ?? []);
  const under = new Set<number>();
  if (flap !== undefined) {
    for (const i of flap.cells) {
      const to = mirrorCell(rows, cols, flap.line, i);
      if (to !== undefined && !sheet.cells[i]?.hole && !sheet.cells[to]?.hole) under.add(to);
    }
  }
  const lay = layOn(
    rows,
    cols,
    camera,
    dpr,
    (at) =>
      turning &&
      at.some(([r, c]) => r >= 0 && r < rows && c >= 0 && c < cols && moving.has(r * cols + c)),
  );
  const { items, on, fill, stroke } = lay;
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
  const layers = badges(lay);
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
    layNumbers(lay, cell, middle);
    if (cell.punched === true) {
      const hole = circle(middle, 0.22);
      items.push(fill(hole, { token: "stage" }), stroke(hole, { token: "muted" }, 1.2));
    }
    goals(i, cell, middle);
    if ((cell.layers ?? 1) > 1) layers.add(i, cell.layers as number);
    items.push(stroke(inset(rows, cols, i, 0), { token: "gridline" }, 1));
  }
  items.push(...layers.items);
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

  laySides(lay, sheet);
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
  if (sheet.path !== undefined) layPath(lay, sheet.path);
  layFigures(lay, sheet.figures ?? []);
  layRectangles(lay, sheet.rectangles ?? []);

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
      if (number !== undefined && front) layFlapNumber(lay, number, centre(rows, cols, i), xf);
      items.push(
        stroke(quad, front ? { token: "flap-line" } : { token: "paper-back", shade: 0.85 }, 1),
      );
    }
  }

  layPieces(lay, sheet.pieces ?? []);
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
