// Where the panel of balance lays rows of shapes and numbers, in CSS pixels, from the scene, the width
// and the device alone, as the task writes them: each row its items in a line — a
// thing, a number, the "?" — with "+" between two on a side and "=" between its sides, a thin beam
// under it with its pivot under the "=", and its number at the left; the "?" of a goal that asks a
// number its last row; under the rows, past a hairline, Pip's box of numbers as pills. A row is a
// level balance, so it is laid as the balances' panel lays one only where the scene lays numbers on
// its pans or a box. The state changes nothing here: a number is written inside its shape and what
// is taken off keeps its box, so no item moves under a mark; the beam alone tips, drawn from the
// state. Nothing here names the DOM.

import {
  askedNumbersOf,
  askedOf,
  type Item,
  numberPart,
  type Scene,
} from "../../kinds/balance/scene.js";
import type { Look, Picture } from "../../kinds/line/things.js";
import type { Device } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { bar, type Drawn, path, rect, words } from "../line/shapes.js";
import { eqLabel, type Language, rowLabel, type Side, said, sideLabel, thingWord } from "./text.js";

/** The sizes of the rows and the box on a phone and on an iPad, in CSS px. */
export interface RowSizes {
  /** A thing's, a number's and the "?"'s square, and the room of a "+" or an "=" between two. */
  readonly item: number;
  readonly sign: number;
  /** The stroke of a sign's bars, and their length across the sign's room. */
  readonly stroke: number;
  readonly arm: number;
  /** The column of the rows' numbers at the left, and their type. */
  readonly label: number;
  readonly labelSize: number;
  /** A row from the top of its items to the foot of its pivot, and the room between two rows. */
  readonly height: number;
  readonly between: number;
  /** The beam's width, and how far a tipped beam's end rises or falls at most. */
  readonly beam: number;
  readonly tip: number;
  /** The pivot's height and its foot's width. */
  readonly pivot: number;
  readonly foot: number;
  /** The panel's room above, beside and below, and between the rows and the box. */
  readonly top: number;
  readonly side: number;
  readonly bottom: number;
  readonly section: number;
  /** A number of Pip's box: its pill, the gap between two, between two lines, and its type. */
  readonly pill: {
    readonly width: number;
    readonly height: number;
    readonly gap: number;
    readonly line: number;
    readonly size: number;
  };
}

/**
 * The sizes of the lesson's brief for a phone of 390 CSS px, whose sheet is 306 wide: a shape and a
 * number 28, a "+" and an "=" 14, so a row of ten items, six of them shapes and numbers, takes 224;
 * a row 44 high with its beam; Pip's box of six numbers as pills of 40 by 36 with gaps of 6, 270
 * wide. On an iPad a shape is 44, the rest grown alike.
 */
export const ROW_SIZES: Readonly<Record<Device, RowSizes>> = {
  phone: {
    item: 28,
    sign: 14,
    stroke: 2,
    arm: 9,
    label: 18,
    labelSize: 13,
    height: 44,
    between: 8,
    beam: 2.5,
    tip: 5,
    pivot: 8,
    foot: 10,
    top: 6,
    side: 0,
    bottom: 8,
    section: 8,
    pill: { width: 40, height: 36, gap: 6, line: 6, size: 16 },
  },
  ipad: {
    item: 44,
    sign: 22,
    stroke: 3,
    arm: 14,
    label: 28,
    labelSize: 18,
    height: 68,
    between: 12,
    beam: 4,
    tip: 8,
    pivot: 12,
    foot: 16,
    top: 12,
    side: 16,
    bottom: 14,
    section: 14,
    pill: { width: 56, height: 48, gap: 10, line: 10, size: 22 },
  },
};

/** What an item of a row is: a thing, by its ID, a number, or the "?". */
export type Token =
  | { readonly thing: string }
  | { readonly number: number }
  | { readonly asked: true };

/** An item of a row, with no place yet: its part, its row and side, and its place on the side from 1. */
export interface RowItem {
  readonly id: string;
  readonly row: number;
  readonly side: Side;
  readonly at: number;
  readonly token: Token;
}

/** A row as the task writes it: its number from 1, whether it is the "?", and its sides' items. */
export interface Written {
  readonly n: number;
  readonly asked: boolean;
  readonly left: readonly RowItem[];
  readonly right: readonly RowItem[];
}

/**
 * Whether the scene is drawn as rows of shapes and numbers: it lays a number on a pan, as every row
 * of the topic of shape sums does, or Pip's box beside its rows. The balances of things alone stay
 * balances.
 */
export const isRows = (scene: Scene): boolean =>
  scene.box.length > 0 ||
  scene.balances.some((b) => b.numbers.left.length > 0 || b.numbers.right.length > 0);

/** The items of a side, each copy of a thing one, then its numbers in the scene's order. */
function sideItems(
  n: number,
  side: Side,
  things: readonly Item[],
  numbers: readonly number[],
): RowItem[] {
  const tokens: Token[] = [
    ...things.flatMap((item) => Array.from({ length: item.count }, () => ({ thing: item.thing }))),
    ...numbers.map((number) => ({ number })),
  ];
  return tokens.map((token, i) => ({
    id: `row-${n}-${side}-${i + 1}`,
    row: n,
    side,
    at: i + 1,
    token,
  }));
}

/**
 * The rows of a scene as the task writes them: each balance in the scene's order, then, where the
 * goal asks a number, the "?" row — the things and numbers asked before its "=", the "?" after it.
 */
export function writtenRows(scene: Scene): readonly Written[] {
  const rows: Written[] = scene.balances.map((b, i) => ({
    n: i + 1,
    asked: false,
    left: sideItems(i + 1, "left", b.left, b.numbers.left),
    right: sideItems(i + 1, "right", b.right, b.numbers.right),
  }));
  const asked = askedOf(scene.goal);
  if (asked !== undefined && scene.goal !== null && !("as" in scene.goal)) {
    const n = rows.length + 1;
    rows.push({
      n,
      asked: true,
      left: sideItems(n, "left", asked, askedNumbersOf(scene.goal)),
      right: [{ id: `row-${n}-right-1`, row: n, side: "right", at: 1, token: { asked: true } }],
    });
  }
  return rows;
}

/** The items of every row in order: each row's left side, then its right. */
export const rowItemsOf = (scene: Scene): readonly RowItem[] =>
  writtenRows(scene).flatMap((r) => [...r.left, ...r.right]);

/** An item where it lies. */
export interface LaidItem extends RowItem {
  readonly box: Box;
}

/** A row where it lies: its sides, items and "=", and its beam level as laid. */
export interface LaidShapeRow {
  readonly id: string;
  readonly n: number;
  readonly asked: boolean;
  /** From its number at the left to its last item, and from its items' top to its pivot's foot. */
  readonly box: Box;
  readonly sides: readonly [
    { readonly id: string; readonly side: Side; readonly box: Box },
    { readonly id: string; readonly side: Side; readonly box: Box },
  ];
  readonly items: readonly LaidItem[];
  readonly eq: { readonly id: string; readonly box: Box };
  /**
   * The beam from the first item's left edge to the last's right, or across the room under a row in
   * lines; its middle's height and its pivot.
   */
  readonly beam: {
    readonly x0: number;
    readonly x1: number;
    readonly y: number;
    readonly pivot: number;
  };
}

/** The rows laid, the numbers of Pip's box, and what stays as drawn whatever the state. */
export interface LaidRows {
  readonly sizes: RowSizes;
  /**
   * The scale of the items and the signs, below 1 only where the widest row would not fit, and never
   * so low an item is less than a target's least side.
   */
  readonly scale: number;
  readonly rows: readonly LaidShapeRow[];
  readonly numbers: readonly { readonly id: string; readonly n: number; readonly box: Box }[];
  /**
   * Each row's number, its "+" and "=" as bars, with no type, and its pivot; the hairline above the
   * box and its pills with their numbers, back to front.
   */
  readonly figures: readonly Drawn[];
  readonly height: number;
}

/** A row's width: its items and a sign's room between each two. */
const rowWidth = (r: Written, s: { readonly item: number; readonly sign: number }): number => {
  const count = r.left.length + r.right.length;
  return count * s.item + (count - 1) * s.sign;
};

/** A "+" or an "=" in the room of a sign, as bars, about its middle. */
function sign(kind: "plus" | "eq", cx: number, cy: number, s: RowSizes, k: number): Drawn[] {
  const arm = (s.arm * k) / 2;
  const w = s.stroke * k;
  if (kind === "plus") {
    return [
      bar("row-sign", cx - arm, cy, cx + arm, cy, w),
      bar("row-sign", cx, cy - arm, cx, cy + arm, w),
    ];
  }
  const gap = arm * 0.6;
  return [
    bar("row-sign", cx - arm, cy - gap, cx + arm, cy - gap, w),
    bar("row-sign", cx - arm, cy + gap, cx + arm, cy + gap, w),
  ];
}

/** The least side of a target a touch makes a move on, in CSS px. */
const TARGET = 24;

/** The box round boxes. */
const around = (boxes: readonly Box[]): Box => {
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  const r = Math.max(...boxes.map((b) => b.x + b.width));
  const b = Math.max(...boxes.map((b) => b.y + b.height));
  return { x, y, width: r - x, height: b - y };
};

/**
 * The rows and the box laid at a width on a device, from the panel's top. A row too wide for the
 * width shrinks, items and signs alike, but never an item below a target's least side: a row still
 * too wide goes on in further lines under its first, each line led by its sign, and its beam runs
 * under its last line across the room, its pivot at the middle.
 */
export function layRows(scene: Scene, width: number, on: Device): LaidRows {
  const s = ROW_SIZES[on];
  const written = writtenRows(scene);
  const inner = width - 2 * s.side;
  const room = inner - s.label;
  const widest = Math.max(...written.map((r) => rowWidth(r, s)));
  const scale = Math.max(Math.min(1, TARGET / s.item), Math.min(1, room / widest));
  const item = s.item * scale;
  const signRoom = s.sign * scale;
  const block = s.label + Math.min(widest * scale, room);
  const x0 = s.side + Math.max(0, (inner - block) / 2);
  const start = x0 + s.label;
  const limit = start + room + 0.01;
  const figures: Drawn[] = [];
  let top = s.top;
  const rows = written.map((r): LaidShapeRow => {
    const rowTop = top;
    let line = rowTop;
    let x = start;
    const items: LaidItem[] = [];
    let eq = { id: `row-${r.n}-eq`, box: { x: 0, y: line, width: signRoom, height: item } };
    const lay = (list: readonly RowItem[], first: "eq" | null) =>
      list.forEach((it, j) => {
        const kind = j > 0 ? "plus" : first;
        if (kind !== null && x + item > limit) {
          line += item + s.between;
          x = start + signRoom;
        }
        if (kind === "eq") eq = { ...eq, box: { ...eq.box, x: x - signRoom, y: line } };
        if (kind !== null) figures.push(...sign(kind, x - signRoom / 2, line + item / 2, s, scale));
        items.push({ ...it, box: { x, y: line, width: item, height: item } });
        x += item + signRoom;
      });
    lay(r.left, null);
    lay(r.right, "eq");
    const wrapped = line > rowTop;
    const left = items.filter((it) => it.side === "left");
    const right = items.filter((it) => it.side === "right");
    const all = around(items.map((it) => it.box));
    const beamY = line + item + s.tip + s.beam / 2 + 1;
    const beam = wrapped
      ? { x0: start, x1: start + room, y: beamY, pivot: start + room / 2 }
      : { x0: all.x, x1: all.x + all.width, y: beamY, pivot: eq.box.x + signRoom / 2 };
    const { pivot } = beam;
    figures.push(
      words("row-label", x0 + s.label / 2, rowTop + item / 2, s.labelSize, String(r.n)),
      path(
        "row-pivot",
        `M${pivot} ${beamY} L${pivot + s.foot / 2} ${beamY + s.pivot} L${pivot - s.foot / 2} ${beamY + s.pivot} Z`,
      ),
    );
    const height = s.height + (line - rowTop);
    top = rowTop + height + s.between;
    return {
      id: `row-${r.n}`,
      n: r.n,
      asked: r.asked,
      box: { x: x0, y: rowTop, width: Math.max(all.x + all.width, beam.x1) - x0, height },
      sides: [
        { id: `row-${r.n}-left`, side: "left", box: around(left.map((it) => it.box)) },
        { id: `row-${r.n}-right`, side: "right", box: around(right.map((it) => it.box)) },
      ],
      items,
      eq,
      beam,
    };
  });
  let bottom = top - s.between;
  const numbers: { id: string; n: number; box: Box }[] = [];
  if (scene.box.length > 0) {
    const hair = bottom + s.section;
    figures.push(rect("hair", s.side, hair, inner, 1));
    const p = s.pill;
    const perLine = Math.max(1, Math.floor((inner + p.gap) / (p.width + p.gap)));
    let y = hair + 1 + s.section;
    for (let start = 0; start < scene.box.length; start += perLine) {
      const line = scene.box.slice(start, start + perLine);
      const total = line.length * p.width + (line.length - 1) * p.gap;
      line.forEach((n, j) => {
        const box = {
          x: (width - total) / 2 + j * (p.width + p.gap),
          y,
          width: p.width,
          height: p.height,
        };
        figures.push(
          rect("pill", box.x, box.y, box.width, box.height, p.height / 2),
          words("box-number", box.x + box.width / 2, box.y + box.height / 2, p.size, String(n)),
        );
        numbers.push({ id: numberPart(n), n, box });
      });
      y += p.height + p.line;
    }
    bottom = y - p.line;
  }
  return { sizes: s, scale, rows, numbers, figures, height: bottom + s.bottom };
}

/**
 * Where a row's beam runs, its ends' heights: level, or tipped about its pivot down on the side
 * named, its longer arm's end moving by the sizes' tip and the shorter's as much less.
 */
export function beamEnds(
  row: LaidShapeRow,
  lower: Side | null,
  s: RowSizes,
): { readonly left: number; readonly right: number } {
  const { x0, x1, y, pivot } = row.beam;
  if (lower === null) return { left: y, right: y };
  const [armL, armR] = [pivot - x0, x1 - pivot];
  const t = s.tip / Math.max(armL, armR);
  const sign = lower === "left" ? 1 : -1;
  return { left: y + sign * armL * t, right: y - sign * armR * t };
}

/** A row's beam, level or tipped down on the side named. */
export function beamFigure(row: LaidShapeRow, lower: Side | null, s: RowSizes): Drawn {
  const ends = beamEnds(row, lower, s);
  return bar("row-beam", row.beam.x0, ends.left, row.beam.x1, ends.right, s.beam);
}

/** A part as the widget reports it. */
interface Part {
  readonly id: string;
  readonly label: string;
  readonly box: Box;
}

/**
 * Every part of the rows in order, with its label in the interface language: each row, then its
 * left side and its items, its "=", its right side and its items; then the numbers of the box. A
 * thing is labelled by its word, a number by its digits and the "?" by its name.
 */
export function rowParts(scene: Scene, laid: LaidRows, lang: Language): Part[] {
  const w = said(lang);
  const label = (token: Token): string => {
    if ("asked" in token) return w.asked;
    if ("number" in token) return String(token.number);
    return thingWord(scene.things.get(token.thing) as Look<Picture>, lang);
  };
  const items = (row: LaidShapeRow, side: Side) =>
    row.items
      .filter((it) => it.side === side)
      .map((it) => ({ id: it.id, label: label(it.token), box: it.box }));
  return [
    ...laid.rows.flatMap((row) => [
      { id: row.id, label: rowLabel(row.n, lang), box: row.box },
      { id: row.sides[0].id, label: sideLabel(row.n, "left", lang), box: row.sides[0].box },
      ...items(row, "left"),
      { id: row.eq.id, label: eqLabel(row.n, lang), box: row.eq.box },
      { id: row.sides[1].id, label: sideLabel(row.n, "right", lang), box: row.sides[1].box },
      ...items(row, "right"),
    ]),
    ...laid.numbers.map((n) => ({ id: n.id, label: String(n.n), box: n.box })),
  ];
}
