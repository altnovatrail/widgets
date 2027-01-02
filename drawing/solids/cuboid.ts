// A closed box and its faces laid flat, in CSS pixels: the box in depth at the left with its three
// lengths, and at its right, at one scale with it, the two faces a learner has laid flat, seen from
// outside, the one fold between them dashed; on both, the straight line between the two corners,
// which on the box turns at the fold. Under them the three pairs of faces there are to lay flat,
// each a small box with its two faces coloured, and what the pair writes: its short sides, and the
// square of its way once the line is drawn. A face keeps its colour on all of them, so that a child
// sees which faces lie flat. The left face is out of sight: where it is laid flat it shows through
// the box, its piece of the way dashed. A way a fork's option supposes is drawn on the box, or with
// the pair it names laid flat. A box that only stands is drawn alone, larger. An edge too short to
// be told from its neighbour is drawn longer, by as much on every picture. Nothing here names the
// DOM.
import {
  type Cuboid,
  cuboidPart,
  type Detour,
  flatPart,
  type Laying,
  layingPart,
  layings,
  rootOf,
  sidesPart,
  squaresPart,
} from "../../kinds/solids/cuboid.js";
import type { State } from "../../kinds/solids/kind.js";
import { layingHidden } from "../../kinds/solids/parts.js";
import { LEADING, reckon, wrap } from "../cards/picture.js";
import { usual } from "../cards/task.js";
import type { Box, Point } from "../frame.js";
import { bar, circle, type Drawn, rect, words } from "../line/shapes.js";
import { boxOf, DEPTH, polygon } from "./building.js";
import {
  cuboidLabel,
  cuboidSaid,
  edgeWords,
  sidesWords,
  squaresLines,
  squaresWords,
  wayLook,
} from "./cuboidText.js";
import { captionUnder } from "./grid.js";
import type { Sizes } from "./sizes.js";
import type { Language } from "./text.js";

/** A part of the figure as laid. */
export interface LaidCuboidPart {
  readonly id: string;
  readonly label: string;
  readonly look: string;
  readonly box: Box;
}

/** A pair of faces to lay flat: the part a tap lands on, and the pair. */
export interface LaidPair {
  readonly id: string;
  readonly box: Box;
  readonly laying: Laying;
}

export interface LaidCuboid {
  readonly box: Box;
  readonly figures: readonly Drawn[];
  readonly parts: readonly LaidCuboidPart[];
  /** The pairs shown, none on a box that only stands. */
  readonly pairs: readonly LaidPair[];
}

/** What the figure reads of a state. */
export type CuboidNow = Pick<State, "opened" | "shown" | "way" | "supposed">;

/** What the panel keeps off the figure: the parts a step hides, and every pair on a task the host plays. */
export interface CuboidKept {
  readonly hidden: readonly string[];
  readonly hosted: boolean;
}

/** The three edges as drawn. */
type Edges = Pick<Cuboid, "long" | "wide" | "high">;
type Side = "front" | "top" | "right" | "left";

/** A corner or a point of the box: along its length, its width from the front, its height. */
type Spot = readonly [number, number, number];

/** The edges as they are drawn at a scale, none shorter than its number's place beside it. */
const drawnAt = ({ long, wide, high }: Edges, k: number, least: number): Edges => ({
  long: Math.max(least, long * k),
  wide: Math.max(least, wide * k),
  high: Math.max(least, high * k),
});

/** The largest scale at which the edges fit, found by halving, as the least edge bends the sum. */
function scaleOf(box: Edges, least: number, fits: (edges: Edges) => boolean): Edges {
  let [low, high] = [0, 200];
  for (let i = 0; i < 24; i++) {
    const k = (low + high) / 2;
    if (fits(drawnAt(box, k, least))) low = k;
    else high = k;
  }
  return drawnAt(box, low, least);
}

/** The box's points on the page, its front's lower left corner at a point. */
const placed =
  ({ x, y }: Point) =>
  ([a, b, c]: Spot): Point => ({ x: x + a + DEPTH * b, y: y - c - DEPTH * b });

/** The corners of each face of the box, round it. */
function facesOf({ long: l, wide: w, high: h }: Edges): Record<Side, readonly Spot[]> {
  return {
    front: [
      [0, 0, 0],
      [l, 0, 0],
      [l, 0, h],
      [0, 0, h],
    ],
    top: [
      [0, 0, h],
      [l, 0, h],
      [l, w, h],
      [0, w, h],
    ],
    right: [
      [l, 0, 0],
      [l, w, 0],
      [l, w, h],
      [l, 0, h],
    ],
    left: [
      [0, 0, 0],
      [0, w, 0],
      [0, w, h],
      [0, 0, h],
    ],
  };
}

/** The two faces of a pair, the one the way starts on first. */
const facesOfPair = (laying: Laying) => laying.split("-") as [Side, Side];

/** Where the straight line over a pair crosses the edge the two faces share. */
function crossing({ long: l, wide: w, high: h }: Edges, laying: Laying): Spot {
  if (laying === "front-top") return [(l * h) / (h + w), 0, h];
  if (laying === "front-right") return [l, 0, (h * l) / (l + w)];
  return [0, (w * h) / (h + l), h];
}

/** The corners a way that turns on the box goes by, between its start and its end. */
function turnsOf({ long: l, high: h }: Edges, along: Detour): readonly Spot[] {
  if (along === "edges") {
    return [
      [l, 0, 0],
      [l, 0, h],
    ];
  }
  if (along === "front") return [[l, 0, h]];
  return along === "top" ? [[0, 0, h]] : [[l, 0, 0]];
}

/** A line of a width in dashes, each a band of its own, as every figure is a shape filled. */
function dashed(look: string, a: Point, b: Point, width: number, dash: number): Drawn[] {
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  const count = Math.max(1, Math.round(length / (1.75 * dash)));
  const at = (t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  const on = Math.min(1, dash / (length / count)) / count;
  return Array.from({ length: count }, (_, i) => {
    const [from, to] = [at(i / count), at(i / count + on)];
    return bar(look, from.x, from.y, to.x, to.y, width);
  });
}

/** The way through points, on a light ground so that it reads on a face of any colour. */
function wayFigures(points: readonly Point[], s: Sizes, hidden = -1): Drawn[] {
  const { line } = s.cuboid;
  const pieces = points.slice(1).map((to, i) => [points[i] as Point, to] as const);
  return [
    ...pieces.flatMap(([a, b], i) =>
      i === hidden ? [] : [bar("way-ground", a.x, a.y, b.x, b.y, line + 3)],
    ),
    ...pieces.flatMap(([a, b], i) =>
      i === hidden ? dashed("way", a, b, line, 2 * line) : [bar("way", a.x, a.y, b.x, b.y, line)],
    ),
    // A joint is as wide as the line, so that no notch shows where it turns.
    ...points.slice(1, -1).map((p) => circle("way", p.x, p.y, line / 2)),
  ];
}

/** The two corners: the start a disc, the end a ring. */
const ends = (from: Point, to: Point, s: Sizes): Drawn[] => [
  circle("way-start", from.x, from.y, s.cuboid.dot),
  circle("way-end", to.x, to.y, s.cuboid.dot - 1),
];

/** A number on a face: how long a whole straight piece of a way over it is. */
function pieceWords(a: Point, b: Point, text: string, s: Sizes): Drawn {
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const off = s.caption * 0.85;
  // Right of the line and under it, within the face, as the edge over the line is the nearer one.
  const x = a.x + 0.6 * (b.x - a.x) - ((b.y - a.y) / length) * off;
  const y = a.y + 0.6 * (b.y - a.y) + ((b.x - a.x) / length) * off;
  return words("way-words", x, y, s.caption, text);
}

/** The box as drawn from its front's lower left corner, with a way over it. */
function boxFigures(
  box: Cuboid,
  edges: Edges,
  foot: Point,
  s: Sizes,
  way: { readonly shown: Laying | null; readonly over: Detour | Laying | null },
): Drawn[] {
  const at = placed(foot);
  const faces = facesOf(edges);
  const figures: Drawn[] = (["front", "top", "right"] as const).map((side) =>
    polygon(`cuboid-face ${side}`, faces[side].map(at)),
  );
  const { shown, over } = way;
  const through = shown === "left-top" || over === "left-top";
  if (through) figures.push(polygon("cuboid-through", faces.left.map(at)));
  const [start, end] = [at([0, 0, 0]), at([edges.long, edges.wide, edges.high])];
  if (over !== null) {
    const pair = layings.find((laying) => laying === over);
    const turns = pair === undefined ? turnsOf(edges, over as Detour) : [crossing(edges, pair)];
    const points = [start, ...turns.map(at), end];
    figures.push(...wayFigures(points, s, pair === "left-top" ? 0 : -1));
    const piece = pair === undefined ? pieceOf(box, over as Detour) : null;
    if (piece !== null) {
      const [a, b] = over === "front" ? [0, 1] : [1, 2];
      figures.push(pieceWords(points[a] as Point, points[b] as Point, String(piece), s));
    }
  }
  return [...figures, ...ends(start, end, s)];
}

/** The straight piece over a face of a way that turns at a corner, where it is a whole number. */
function pieceOf({ long, wide, high }: Cuboid, along: Detour): number | null {
  if (along === "edges") return null;
  const other = along === "right" ? long : along === "front" ? wide : high;
  return rootOf(long * long + wide * wide + high * high - other * other);
}

/** The two faces of a pair laid flat from their lower left corner, as rectangles, and the fold. */
function flatOf({ long: l, wide: w, high: h }: Edges, laying: Laying, foot: Point) {
  const box = (x: number, y: number, width: number, height: number): Box => ({
    x: foot.x + x,
    y: foot.y - y - height,
    width,
    height,
  });
  if (laying === "front-top") {
    return { first: box(0, 0, l, h), second: box(0, h, l, w), fold: [0, h, l, h] as const };
  }
  const [a, b, up] = laying === "front-right" ? [l, w, h] : [h, l, w];
  return { first: box(0, 0, a, up), second: box(a, 0, b, up), fold: [a, 0, a, up] as const };
}

/** The pair laid flat, its lengths beside it and the line over it. */
function flatFigures(
  box: Cuboid,
  edges: Edges,
  laying: Laying,
  foot: Point,
  s: Sizes,
  way: boolean,
): { readonly box: Box; readonly figures: readonly Drawn[] } {
  const { first, second, fold } = flatOf(edges, laying, foot);
  const [one, two] = facesOfPair(laying);
  const whole = boxOf(
    [first, second].flatMap((b) => [
      { x: b.x, y: b.y },
      { x: b.x + b.width, y: b.y + b.height },
    ]),
  );
  const { caption } = s;
  const off = s.cuboid.off;
  const [x0, y0, x1, y1] = fold;
  const under = (b: Box, length: number) =>
    words("caption", b.x + b.width / 2, foot.y + off + caption * 0.6, caption, String(length));
  const beside = (b: Box, length: number) => {
    const text = String(length);
    const x = b.x - off - (reckon(text) * caption) / 2;
    return words("caption", x, b.y + b.height / 2, caption, text);
  };
  const numbers =
    laying === "front-top"
      ? [under(first, box.long), beside(first, box.high), beside(second, box.wide)]
      : laying === "front-right"
        ? [under(first, box.long), under(second, box.wide), beside(first, box.high)]
        : [under(first, box.high), under(second, box.long), beside(first, box.wide)];
  const end = { x: whole.x + whole.width, y: whole.y };
  return {
    box: whole,
    figures: [
      rect(`cuboid-flat ${one}`, first.x, first.y, first.width, first.height),
      rect(`cuboid-flat ${two}`, second.x, second.y, second.width, second.height),
      rect("cuboid-sheet", whole.x, whole.y, whole.width, whole.height),
      ...dashed(
        "cuboid-fold",
        { x: foot.x + x0, y: foot.y - y0 },
        { x: foot.x + x1, y: foot.y - y1 },
        2,
        5,
      ),
      ...numbers,
      ...(way ? wayFigures([foot, end], s) : []),
      ...ends(foot, end, s),
    ],
  };
}

/** The lengths of the box: along its foot, at its left, and along its edge to the back. */
function lengthFigures(box: Cuboid, edges: Edges, foot: Point, s: Sizes): Drawn[] {
  const { caption } = s;
  const { off } = s.cuboid;
  const [long, high, wide] = [box.long, box.high, box.wide].map((n) => edgeWords(n, box.unit));
  const half = (text: string) => (reckon(text) * caption) / 2;
  const line = foot.y + off + caption * 0.6;
  const [l, h, w] = [long as string, high as string, wide as string];
  return [
    words("caption", foot.x + edges.long / 2, line, caption, l),
    words("caption", foot.x - off - half(h), foot.y - edges.high / 2, caption, h),
    words(
      "caption",
      foot.x + edges.long + (DEPTH * edges.wide) / 2 + off + half(w),
      foot.y - (DEPTH * edges.wide) / 2 + caption / 3,
      caption,
      w,
    ),
  ];
}

/** The room a box takes with its lengths: left of its front, right of it, and under its foot. */
function roomOf(box: Cuboid, edges: Edges, s: Sizes) {
  const { off, dot } = s.cuboid;
  const size = s.caption;
  const wide = reckon(edgeWords(box.wide, box.unit)) * size;
  return {
    left: reckon(edgeWords(box.high, box.unit)) * size + off,
    right: Math.max(
      edges.long + DEPTH * edges.wide + dot,
      edges.long + (DEPTH * edges.wide) / 2 + off + wide,
    ),
    under: off + size * LEADING,
  };
}

/** A pair's cell: a small box with its two faces coloured, and the numbers it writes. */
function pairFigures(
  box: Cuboid,
  laying: Laying,
  cell: Box,
  s: Sizes,
  lang: Language,
  now: {
    readonly shown: boolean;
    readonly sides: boolean;
    readonly squares: boolean;
    /** Whether the pair has yet to be laid flat on a step that shows its numbers. */
    readonly asked: boolean;
  },
): Drawn[] {
  const { icon, sides, squares, rows, pad } = s.cuboid;
  const edges = scaleOf(
    box,
    icon / 6,
    ({ long, wide, high }) => long + DEPTH * wide <= 1.5 * icon && high + DEPTH * wide <= icon,
  );
  const across = edges.long + DEPTH * edges.wide;
  const up = edges.high + DEPTH * edges.wide;
  const middle = cell.x + cell.width / 2;
  const at = placed({ x: middle - across / 2, y: cell.y + pad + icon / 2 + up / 2 });
  const faces = facesOf(edges);
  const pair = facesOfPair(laying);
  const line = cell.y + pad + icon + pad + (sides * LEADING) / 2;
  const under = line + ((sides + squares) * LEADING) / 2;
  return [
    rect(`pair${now.shown ? " shown" : ""}`, cell.x, cell.y, cell.width, cell.height, 8),
    ...(["front", "top", "right"] as const).map((side) =>
      polygon(`cuboid-face small ${pair.includes(side) ? side : "plain"}`, faces[side].map(at)),
    ),
    ...(pair.includes("left") ? [polygon("cuboid-through small", faces.left.map(at))] : []),
    ...(now.sides ? [words("pair-sides", middle, line, sides, sidesWords(box, laying, lang))] : []),
    ...(now.asked ? [words("pair-sides quiet", middle, line, sides, "?")] : []),
    ...(now.squares
      ? squaresLines(box, laying, rows).map((text, i) =>
          words("pair-squares", middle, under + i * squares * LEADING, squares, text),
        )
      : []),
  ];
}

/** The box as the state has it, from its figure's top left corner, within a width. */
export function layCuboid(
  box: Cuboid,
  state: CuboidNow,
  s: Sizes,
  width: number,
  at: Point,
  lang: Language,
  { hidden, hosted }: CuboidKept = { hidden: [], hosted: false },
): LaidCuboid {
  const flat = box.flat && !hosted;
  const { off, dot, least, gap, tall } = s.cuboid;
  const supposed = state.supposed ?? null;
  const along = supposed !== null && "along" in supposed ? supposed.along : null;
  const pair = layings.find((laying) => laying === along) ?? null;
  const shown = flat ? (pair ?? state.shown ?? null) : null;
  const drawn = along !== null ? pair !== null : state.way === true;
  const over = along ?? (drawn ? shown : null);
  const number = (n: number) => reckon(String(n)) * s.caption;
  const beside = Math.max(number(box.wide), number(box.high)) + off;
  const flatWide = ({ long, wide, high }: Edges) => beside + long + Math.max(wide, high) + dot;
  const edges = scaleOf(box, least, (e) => {
    const room = roomOf(box, e, s);
    const wide = room.left + room.right;
    return flat
      ? wide + gap + flatWide(e) <= width && e.high + e.wide <= tall
      : wide <= width && e.high + DEPTH * e.wide <= 1.1 * tall;
  });
  const room = roomOf(box, edges, s);
  const up = edges.high + (flat ? 1 : DEPTH) * edges.wide;
  const across = room.left + room.right + (flat ? gap + flatWide(edges) : 0);
  const size = { width: flat ? width : across, height: dot + up + room.under };
  const left = at.x + (size.width - across) / 2;
  const foot = { x: left + room.left, y: at.y + dot + up };
  const figures: Drawn[] = [
    ...boxFigures(box, edges, foot, s, { shown, over }),
    ...lengthFigures(box, edges, foot, s),
  ];
  const label = cuboidLabel(box, lang);
  const look = wayLook(along, over !== null, lang);
  const bounds = boxOf(Object.values(facesOf(edges)).flatMap((face) => face.map(placed(foot))));
  const parts: LaidCuboidPart[] = [{ id: cuboidPart, label, look, box: bounds }];
  const captioned = captionUnder({ x: at.x, y: at.y, ...size }, box.label, s);
  figures.push(...captioned.figures);
  if (!flat) return { box: captioned.box, figures, parts, pairs: [] };

  const w = cuboidSaid(lang);
  const flatAt = { x: foot.x + room.right + gap + beside, y: foot.y };
  const flatRoom = edges.long + Math.max(edges.wide, edges.high);
  if (shown === null) {
    const lines = wrap(w.lay, flatRoom + beside, s.caption, usual);
    const lead = s.caption * LEADING;
    const middle = { x: flatAt.x - beside / 2 + flatRoom / 2, y: foot.y - up / 2 };
    lines.forEach((line, i) => {
      const y = middle.y + (i - (lines.length - 1) / 2) * lead;
      figures.push(words("caption quiet", middle.x, y, s.caption, line));
    });
  } else {
    const laidWide =
      edges.long + { "front-top": 0, "front-right": edges.wide, "left-top": edges.high }[shown];
    const from = { x: flatAt.x + (flatRoom - laidWide) / 2, y: flatAt.y };
    const laid = flatFigures(box, edges, shown, from, s, drawn);
    figures.push(...laid.figures);
    parts.push({
      id: flatPart,
      label: `${w.flat}: ${w.pair[shown].toLowerCase()}`,
      look: drawn ? w.line : "",
      box: laid.box,
    });
  }

  const { cellGap, icon, sides, pad } = s.cuboid;
  const cellWide = (width - (layings.length - 1) * cellGap) / layings.length;
  const squaresHigh = s.cuboid.rows * s.cuboid.squares;
  const cellHigh = 3 * pad + icon + (sides + squaresHigh) * LEADING;
  const top = captioned.box.y + captioned.box.height + gap;
  const pairs: LaidPair[] = [];
  layings.forEach((laying, i) => {
    const cell = {
      x: at.x + i * (cellWide + cellGap),
      y: top,
      width: cellWide,
      height: cellHigh,
    };
    const kept = layingHidden(laying, hidden);
    if (kept.whole) return;
    const open = laying === pair || (state.opened ?? []).includes(laying);
    const squares = open && (laying === pair || state.way === true);
    const now = {
      shown: laying === shown,
      sides: open && !kept.sides,
      squares: squares && !kept.squares,
      asked: !open && !kept.sides,
    };
    figures.push(...pairFigures(box, laying, cell, s, lang, now));
    const id = layingPart(laying);
    pairs.push({ id, box: cell, laying });
    const says = [open ? w.opened : "", now.shown ? w.shown : ""].filter((x) => x !== "");
    parts.push({ id, label: w.pair[laying], look: says.join(", "), box: cell });
    const line = (y: number, high: number): Box => ({
      x: cell.x,
      y,
      width: cellWide,
      height: high * LEADING,
    });
    const first = top + 2 * pad + icon;
    if (!kept.sides) {
      const look = now.sides ? sidesWords(box, laying, lang) : "";
      parts.push({ id: sidesPart(laying), label: w.sides, look, box: line(first, sides) });
    }
    if (!kept.squares) {
      const look = now.squares ? squaresWords(box, laying) : "";
      const y = first + sides * LEADING;
      parts.push({
        id: squaresPart(laying),
        label: w.squares,
        look,
        box: line(y, squaresHigh),
      });
    }
  });
  const height = top + cellHigh - at.y;
  return { box: { x: at.x, y: at.y, width, height }, figures, parts, pairs };
}
