// Where the panel of sums lays a target of darts, in CSS pixels, from the scene and the width, top
// to bottom: the boards in lines of two at most, the longer line first, each centred — a board's
// label over its rings, the rings from the centre out with each one's score at its top, the darts
// given in their rings, on the board the darts are thrown at the darts still to throw in a row
// under it, and under every board its total, an open box the child writes in —; then the options
// as pills, an option a lesson's step hides leaving its room empty, the last lines hidden whole
// taking none; and, where the tutor shows them, the totals the darts can score in rows under all
// that is shown. What
// a state lays — the darts thrown, the option chosen — is targetShown.ts's. Nothing here names the
// DOM.

import type { Scene } from "../../kinds/sums/kind.js";
import { optionsHidden } from "../../kinds/sums/parts.js";
import type { DartTotal } from "../../kinds/sums/showings.js";
import { type Board, boardPart, dartPart, optionPart, ringPart } from "../../kinds/sums/targets.js";
import { type Device, device, reckon } from "../cards/picture.js";
import { type Box, boxAround, boxRound, type Point } from "../frame.js";
import { circle, type Drawn, rect, words } from "../line/shapes.js";
import { type LaidPill, type PillSizes, pillsUnder } from "../panel.js";

/** The sizes of a target's panel on a phone and on an iPad, in CSS px. */
export interface TargetSizes {
  /** The room the panel keeps at its sides, and above all and under all. */
  readonly edge: number;
  readonly top: number;
  /** A board across: one of those compared or added up, and the one the darts are thrown at. */
  readonly board: number;
  readonly thrown: number;
  /** The room between two boards of a line, and between two lines. */
  readonly between: number;
  readonly lines: number;
  /** A board's label: its row over the board and its type. */
  readonly label: { readonly height: number; readonly type: number };
  /** The type of a ring's score. */
  readonly score: number;
  /** A dart's radius. */
  readonly dart: number;
  /** The row of darts still to throw: its room above, and the pitch of its darts. */
  readonly quiver: { readonly above: number; readonly pitch: number };
  /** A board's total: its room above, and its box. */
  readonly total: { readonly above: number; readonly width: number; readonly height: number };
  readonly option: PillSizes;
  /** The rows of show_totals: their room above, a row's height, its type, the room between columns. */
  readonly totals: {
    readonly above: number;
    readonly row: number;
    readonly type: number;
    readonly gap: number;
  };
}

/**
 * The sizes of the lesson's brief: on a phone's panel of 298, four boards in two lines of two, 130
 * across each; the board the darts are thrown at, alone in its scene, 180, so each ring a tap
 * throws into is at least 27 wide. On an iPad each half as large again, the options as `boxes`'s.
 */
export const TARGET_SIZES: Readonly<Record<Device, TargetSizes>> = {
  phone: {
    edge: 0,
    top: 8,
    board: 130,
    thrown: 180,
    between: 16,
    lines: 12,
    label: { height: 22, type: 16 },
    score: 13,
    dart: 5,
    quiver: { above: 6, pitch: 18 },
    total: { above: 6, width: 48, height: 32 },
    option: { above: 10, height: 36, least: 44, pad: 10, size: 15, gap: 6 },
    totals: { above: 10, row: 20, type: 14, gap: 24 },
  },
  ipad: {
    edge: 8,
    top: 12,
    board: 195,
    thrown: 270,
    between: 24,
    lines: 18,
    label: { height: 32, type: 22 },
    score: 18,
    dart: 7.5,
    quiver: { above: 8, pitch: 26 },
    total: { above: 8, width: 64, height: 44 },
    option: { above: 14, height: 44, least: 56, pad: 14, size: 18, gap: 12 },
    totals: { above: 14, row: 26, type: 18, gap: 32 },
  },
};

/**
 * Each ring's outer edge as a share of the board's radius, from the centre out: the centre wider
 * than the rings round it, so the darts it holds stand clear of its score.
 */
const RADII: Readonly<Record<number, readonly number[]>> = { 2: [0.5, 1], 3: [0.4, 0.7, 1] };

/** The share of the centre's radius its score stands above the middle, the darts left under it. */
const SCORE_UP = 0.45;

/** The angle between two darts of one ring, which lie on the lower half of their ring. */
const DART_STEP = Math.PI / 4.5;

/**
 * How many corners a quarter of a ring's outline has: a half of a ring is two arcs of a half
 * circle, each of twice this and one more, which the protocol's 32 corners of a polygon hold.
 */
const QUARTER = 7;

/** A ring as laid: its part, its number from 1, the centre, its score, its edges and outline. */
export interface LaidRing {
  readonly id: string;
  readonly ring: number;
  readonly score: number;
  readonly inner: number;
  readonly outer: number;
  readonly box: Box;
  /** The centre a disc, any other ring its two halves, left and right. */
  readonly outline: readonly (readonly Point[])[];
}

/** A dart as laid: its part, the ring it is in — null for one still to throw —, its middle and box. */
export interface LaidDart {
  readonly id: string;
  readonly ring: number | null;
  readonly at: Point;
  readonly box: Box;
}

/** A board as laid. */
export interface LaidBoard {
  readonly id: string;
  readonly board: Board;
  /** The board's place among the scene's, from 1. */
  readonly index: number;
  /** The box round its label and its rings. */
  readonly box: Box;
  readonly centre: Point;
  readonly radius: number;
  readonly label: { readonly at: Point; readonly size: number; readonly text: string } | null;
  readonly rings: readonly LaidRing[];
  /** The darts given, in their rings. */
  readonly darts: readonly LaidDart[];
  /** On the board the darts are thrown at, a slot under it for each dart to throw; else none. */
  readonly quiver: readonly LaidDart[];
  readonly total: Box;
}

/** An option of the task as a pill: its number and its label. */
export interface TargetOption {
  readonly number: number;
  readonly label: string;
}

export interface TargetLayout {
  readonly device: Device;
  readonly width: number;
  readonly height: number;
  readonly boards: readonly LaidBoard[];
  readonly options: readonly LaidPill<TargetOption>[];
  /** A dart's radius. */
  readonly dart: number;
  /** What no state changes: the rings and their scores, the labels, the darts given, the totals' boxes, the options. */
  readonly figures: readonly Drawn[];
}

const hundredth = (value: number): number => Math.round(value * 100) / 100;

const pointAt = (centre: Point, radius: number, angle: number): Point => ({
  x: hundredth(centre.x + radius * Math.cos(angle)),
  y: hundredth(centre.y + radius * Math.sin(angle)),
});

const arc = (centre: Point, radius: number, from: number, to: number): Point[] =>
  Array.from({ length: 2 * QUARTER + 1 }, (_, k) =>
    pointAt(centre, radius, from + ((to - from) * k) / (2 * QUARTER)),
  );

/**
 * A ring's outline: the centre a disc of corners on its edge; any other ring its two halves, right
 * and left, each its outer edge one way and its inner edge back, so neither has a hole.
 */
function ringOutline(centre: Point, inner: number, outer: number): Point[][] {
  const up = -Math.PI / 2;
  const down = Math.PI / 2;
  if (inner === 0) return [arc(centre, outer, up, up + 2 * Math.PI).slice(0, -1)];
  return [
    [...arc(centre, outer, up, down), ...arc(centre, inner, down, up)],
    [...arc(centre, outer, down, down + Math.PI), ...arc(centre, inner, up + 2 * Math.PI, down)],
  ];
}

const square = (at: Point, half: number): Box => ({
  x: at.x - half,
  y: at.y - half,
  width: 2 * half,
  height: 2 * half,
});

/**
 * Where darts lie in their rings, in their order: each on the lower half of its ring, the darts of
 * one ring a step apart about the bottom, so they keep clear of the scores at the top; in the
 * centre on a circle within its edge, in any other ring midway across it.
 */
export function dartsIn(
  rings: readonly LaidRing[],
  centre: Point,
  dart: number,
  hits: readonly number[],
): Point[] {
  const count = new Map<number, number>();
  for (const ring of hits) count.set(ring, (count.get(ring) ?? 0) + 1);
  const seen = new Map<number, number>();
  return hits.map((ring) => {
    const k = seen.get(ring) ?? 0;
    seen.set(ring, k + 1);
    const n = count.get(ring) as number;
    const laid = rings[ring - 1] as LaidRing;
    const radius = laid.inner === 0 ? laid.outer - dart - 2 : (laid.inner + laid.outer) / 2;
    return pointAt(centre, radius, Math.PI / 2 + (k - (n - 1) / 2) * DART_STEP);
  });
}

/** A dart's box: its disc and a pixel round it. */
export const dartBox = (at: Point, dart: number): Box => square(at, dart + 1);

/** The boards in lines of two at most, the longer first: 1, 2, 2 + 1, 2 + 2. */
const linesOf = <T>(items: readonly T[]): T[][] =>
  Array.from({ length: Math.ceil(items.length / 2) }, (_, i) => items.slice(2 * i, 2 * i + 2));

/** Lays one board, its label over it where the scene gives labels, its total under it. */
function boardAt(
  board: Board,
  index: number,
  across: number,
  x: number,
  y: number,
  labelled: boolean,
  throws: number,
  s: TargetSizes,
): LaidBoard {
  const radius = across / 2;
  const labelRow = labelled ? s.label.height : 0;
  const centre = { x: x + radius, y: y + labelRow + radius };
  const shares = RADII[board.rings.length] as readonly number[];
  const rings = board.rings.map((score, r): LaidRing => {
    const inner = r === 0 ? 0 : hundredth(radius * (shares[r - 1] as number));
    const outer = hundredth(radius * (shares[r] as number));
    const outline = ringOutline(centre, inner, outer);
    return {
      id: ringPart(board.id, r + 1),
      ring: r + 1,
      score,
      inner,
      outer,
      // Its corners rounded to a hundredth may pass the square round the circle.
      box: boxRound(square(centre, outer), boxAround(outline.flat(), 0)),
      outline,
    };
  });
  const darts = dartsIn(rings, centre, s.dart, board.hits).map(
    (at, d): LaidDart => ({
      id: dartPart(board.id, d + 1),
      ring: board.hits[d] as number,
      at,
      box: dartBox(at, s.dart),
    }),
  );
  let under = centre.y + radius;
  const quiver: LaidDart[] = [];
  if (throws > 0) {
    const row = under + s.quiver.above + s.dart + 1;
    for (let d = 0; d < throws; d++) {
      const at = {
        x: hundredth(centre.x + (d - (throws - 1) / 2) * s.quiver.pitch),
        y: hundredth(row),
      };
      quiver.push({ id: dartPart(board.id, d + 1), ring: null, at, box: dartBox(at, s.dart) });
    }
    under = row + s.dart + 1;
  }
  const text = board.label;
  const size = text === null ? 0 : Math.min(s.label.type, across / Math.max(1, reckon(text)));
  return {
    id: boardPart(board.id),
    board,
    index,
    box: { x, y, width: across, height: labelRow + across },
    centre,
    radius,
    label: text === null ? null : { at: { x: centre.x, y: y + labelRow / 2 }, size, text },
    rings,
    darts,
    quiver,
    total: {
      x: centre.x - s.total.width / 2,
      y: under + s.total.above,
      width: s.total.width,
      height: s.total.height,
    },
  };
}

/** What a board lays that no state changes: its rings, outer first, their scores, its label, its darts given and its total's box. */
function boardFigures(b: LaidBoard, s: TargetSizes): Drawn[] {
  const figures: Drawn[] = [];
  for (const ring of [...b.rings].reverse()) {
    figures.push(circle(`ring ring-${ring.ring}`, b.centre.x, b.centre.y, ring.outer));
  }
  for (const ring of b.rings) {
    const y =
      ring.inner === 0
        ? b.centre.y - ring.outer * SCORE_UP
        : b.centre.y - (ring.inner + ring.outer) / 2;
    figures.push(words("ring-score", b.centre.x, y, s.score, String(ring.score)));
  }
  if (b.label !== null) {
    figures.push(words("board-label", b.label.at.x, b.label.at.y, b.label.size, b.label.text));
  }
  for (const dart of b.darts) figures.push(circle("dart", dart.at.x, dart.at.y, s.dart));
  const t = b.total;
  figures.push(rect("total", t.x, t.y, t.width, t.height, 4));
  return figures;
}

/**
 * The panel laid for a scene of a target at a width, without the options a lesson's step hides by
 * their parts; a scene of no target lays nothing.
 */
export function targetLayout(
  scene: Scene,
  width: number,
  hidden: readonly string[] = [],
): TargetLayout {
  const on = device(width);
  const s = TARGET_SIZES[on];
  const all = scene.targets ?? [];
  const labelled = all.some((b) => b.label !== null);
  const across = scene.throws > 0 ? s.thrown : s.board;
  const boards: LaidBoard[] = [];
  let y = s.top;
  let bottom = s.top;
  let index = 0;
  for (const line of linesOf(all)) {
    const span = line.length * across + (line.length - 1) * s.between;
    let x = (width - span) / 2;
    for (const board of line) {
      index += 1;
      const throws = index === 1 ? scene.throws : 0;
      const laid = boardAt(board, index, across, x, y, labelled, throws, s);
      boards.push(laid);
      bottom = Math.max(bottom, laid.total.y + laid.total.height);
      x += across + s.between;
    }
    y = bottom + s.lines;
  }
  const figures = boards.flatMap((b) => boardFigures(b, s));
  const veiled = optionsHidden(scene, hidden);
  const options = pillsUnder(
    scene.options === null
      ? null
      : scene.options.map((number) => ({ number, label: String(number) })),
    width,
    s.edge,
    bottom,
    s.option,
    // An option hidden keeps its room; the panel ends under the last option shown, or under the
    // boards where the step shows none.
    (option) => !veiled.members.has(optionPart(option.number)),
  );
  figures.push(...options.figures);
  return {
    device: on,
    width,
    height: options.bottom + s.top,
    boards,
    options: options.laid,
    dart: s.dart,
    figures,
  };
}

/** A row of show_totals: its darts' scores added, and the total, "1 + 4 = 5". */
export const totalText = (row: DartTotal): string => `${row.darts.join(" + ")} = ${row.total}`;

/**
 * The rows of show_totals under all the panel lays, small totals first: in as many columns as the
 * panel holds at the widest row's width, the rows shared among them as evenly as they go, read down
 * each column, then across; the rows' figures in the showing's green and the panel's height with
 * them. No row, and the height as it was, where there is none.
 */
export function totalRows(
  l: TargetLayout,
  rows: readonly DartTotal[],
): { figures: Drawn[]; height: number } {
  if (rows.length === 0) return { figures: [], height: l.height };
  const s = TARGET_SIZES[l.device];
  const texts = rows.map(totalText);
  const widest = Math.max(...texts.map((t) => reckon(t) * s.totals.type));
  const room = l.width - 2 * s.edge;
  const fits = Math.max(1, Math.floor((room + s.totals.gap) / (widest + s.totals.gap)));
  const down = Math.ceil(rows.length / fits);
  const columns = Math.ceil(rows.length / down);
  const span = columns * widest + (columns - 1) * s.totals.gap;
  const left = (l.width - span) / 2;
  const top = l.height - s.top + s.totals.above;
  const figures = texts.map((text, i) =>
    words(
      "total-row shown",
      left + Math.floor(i / down) * (widest + s.totals.gap) + widest / 2,
      top + (i % down) * s.totals.row + s.totals.row / 2,
      s.totals.type,
      text,
    ),
  );
  return { figures, height: top + down * s.totals.row + s.top };
}
