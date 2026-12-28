// Where the panel of balance lays rows of shapes and numbers, in CSS pixels, from the scene, the width
// and the device alone, as the task writes them: each row its items in a line — a
// thing, a number, the "?" — with "+" between two on a side, "−" before what a side takes away,
// and "=" between its sides, a thin beam
// under it with its pivot under the "=", and its number at the left; the "?" of a goal that asks a
// number its last row; under the rows, past a hairline, the row of options of numbers as pills. A row is a
// level balance, so it is laid as the balances' panel lays one only where the scene lays numbers on
// its pans or a box. The state changes nothing here: a number is written inside its shape and what
// is taken off keeps its box, so no item moves under a mark; the beam alone tips, drawn from the
// state. A number of the box a lesson's step hides leaves its room empty among those shown, and
// the box's last lines hidden whole, the whole box with its hairline once every number is, take
// none, so the panel grows at its bottom alone. Where the scene joins its rows, the place of the new
// row lies between its rows and the "?" row, as wide and as high from the first state as every row
// added takes, so that what the state has in it moves no other part, and its button, which halves it
// or shares it, after the "?" row, or under it where the row leaves no room, or where a fork may write
// beside it what a supposition of one of each makes of the new row. Nothing here names the DOM.

import { canShare, isShared, type Joined, joinedOf, sharesSum } from "../../kinds/balance/join.js";
import {
  buttonLaid,
  buttonPart,
  fullSum,
  hiddenNumbers,
  type RowItem,
  SUM,
  type Token,
  type Written,
  writtenRows,
  writtenSum,
} from "../../kinds/balance/parts.js";
import { numberPart, type Scene, type ThingLook } from "../../kinds/balance/scene.js";
import type { Device } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { bar, circle, type Drawn, path, rect, words } from "../line/shapes.js";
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
  /**
   * The word beside a row that a shape's number supposed breaks: its gap after the row, past the
   * tutor's highlight of the row, and its type.
   */
  readonly note: { readonly gap: number; readonly size: number };
  /** A number of the row of options: its pill, the gap between two, between two lines, and its type. */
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
 * a row 44 high with its beam; the row of options of six numbers as pills of 40 by 36 with gaps of 6, 270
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
    note: { gap: 14, size: 12 },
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
    note: { gap: 16, size: 17 },
    pill: { width: 56, height: 48, gap: 10, line: 10, size: 22 },
  },
};

/** What a scene that joins its rows lays beside them, in CSS px. */
export interface JoinSizes {
  /** The disc behind the number of a row that is in the new row. */
  readonly badge: number;
  /** How far the place of the new row reaches past its items, at their sides and above them. */
  readonly out: number;
  readonly over: number;
  /**
   * The new row's button, its gap after the "?" row, how much of the panel's right it
   * leaves free on a task outside a lesson, and its type.
   */
  readonly half: {
    readonly width: number;
    readonly height: number;
    readonly gap: number;
    readonly clear: number;
    readonly size: number;
  };
  /** The type of the words on the place while it is empty. */
  readonly words: number;
}

/**
 * The sizes of a scene that joins its rows: on a phone its lines, two or three of the task's, the new
 * one and the "?", lie closer than a scene's without it, a shape 26, a line 35 with 3 between, so that
 * five lines, the button and the row of options take 250 and stand in sight together under a
 * statement; on an iPad they are the rows' own, the column of their numbers wider by the disc.
 */
export const JOIN_SIZES: Readonly<Record<Device, RowSizes & { readonly join: JoinSizes }>> = {
  phone: {
    ...ROW_SIZES.phone,
    item: 26,
    sign: 13,
    arm: 8,
    label: 20,
    height: 35,
    between: 3,
    beam: 2,
    tip: 2,
    pivot: 5,
    foot: 8,
    top: 7,
    bottom: 7,
    section: 7,
    pill: { ...ROW_SIZES.phone.pill, height: 34 },
    join: {
      badge: 18,
      out: 5,
      over: 2,
      half: { width: 100, height: 32, gap: 24, clear: 72, size: 14 },
      words: 12.5,
    },
  },
  ipad: {
    ...ROW_SIZES.ipad,
    label: 34,
    join: {
      badge: 28,
      out: 5,
      over: 2,
      half: { width: 150, height: 48, gap: 40, clear: 0, size: 18 },
      words: 16,
    },
  },
};

/**
 * The rows from which on a scene that shares their sum lies closer on an iPad too, and its sizes there:
 * its sum of twelve shapes takes the panel's whole width, so the shapes are smaller in any case, and
 * four rows, the sum, the "?" and the row of options stand in sight under a step's words.
 */
const LONG = 4;
const LONG_IPAD: typeof JOIN_SIZES.ipad = {
  ...JOIN_SIZES.ipad,
  item: 36,
  sign: 18,
  arm: 12,
  height: 52,
  between: 8,
  beam: 3,
  tip: 6,
  pivot: 9,
  foot: 13,
  pill: { ...JOIN_SIZES.ipad.pill, height: 44 },
  join: { ...JOIN_SIZES.ipad.join, half: { ...JOIN_SIZES.ipad.join.half, height: 44 } },
};

/** The sizes of a scene that joins its rows on a device. */
const joinSizes = (scene: Scene, on: Device) =>
  on === "ipad" && scene.joinShare && scene.balances.length >= LONG ? LONG_IPAD : JOIN_SIZES[on];

/** The width of a digit in bold, in its type's size: a little more than the widest system face's. */
const DIGIT = 0.62;

/**
 * How many items' squares wide a number of a row stands: past three digits a third of one more for
 * each, so that a phone reads it as it reads three.
 */
export const spanOf = (n: number): number => Math.max(3, String(n).length) / 3;

/**
 * The side of a shape on a phone, and the least it shrinks to on any device, where a number of four
 * digits may be written in it, so that its digits are read.
 */
const WIDE_ITEM = 36;
const LEAST_WIDE = 32;

/** The most a number's type may be, at most `size`, for its digits to lie within a width. */
export const typeWithin = (n: number, width: number, size: number): number =>
  Math.min(size, width / (DIGIT * String(n).length));

/**
 * The room of the word beside a row that does not fit, in its type's size: a little more than the
 * wider, the Russian, takes in Apple's own face, the widest of the systems'.
 */
const NOTE_ROOM = 7;

/** The room past the end of a row as wide as a phone's panel, whose own side has none. */
const CLEAR = 5;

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
   * Where the word beside the row begins, half way down its first line, and the room it has, none
   * where the scene supposes no number.
   */
  readonly note: { readonly x: number; readonly y: number; readonly width: number };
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

/** A number among the options where it lies. */
export interface LaidNumber {
  readonly id: string;
  readonly n: number;
  readonly box: Box;
}

/** The place of the new row where it lies, what the state has in it, a row or none, and its button. */
export interface LaidSum {
  readonly id: string;
  readonly box: Box;
  readonly row: LaidShapeRow | null;
  readonly sizes: JoinSizes;
  /** Whether a row comes off a row in it, so that it begins as one row. */
  readonly less: boolean;
  /**
   * Where what a supposition makes of the new row is written, the middle of its lines, and their room;
   * null where the scene supposes nothing of it.
   */
  readonly note: { readonly x: number; readonly y: number; readonly width: number } | null;
  /** The rows in it, the rows off it, and its halves or its share, as the state holds them. */
  readonly joined: Joined;
  /** The button that halves or shares it, or null where the step hides it, and what a tap on it finds. */
  readonly button: { readonly id: string; readonly box: Box; readonly look: ButtonLook } | null;
}

/** The button: a half or a share taken, that a tap changes, one that may be taken, or no tap now. */
export type ButtonLook = "done" | "can" | "cannot";

/** The classes a button's look adds to its figures': none where a tap may take a half or a share. */
export const looksOf = (look: ButtonLook): string => (look === "can" ? "" : ` ${look}`);

/** The rows laid, the numbers among the options, and what stays as drawn whatever the state. */
export interface LaidRows {
  readonly sizes: RowSizes;
  /**
   * The scale of the items and the signs, below 1 only where the widest row would not fit, and never
   * so low an item is less than a target's least side.
   */
  readonly scale: number;
  readonly rows: readonly LaidShapeRow[];
  /** The place of the new row, where the scene joins its rows. */
  readonly sum: LaidSum | null;
  readonly numbers: readonly LaidNumber[];
  /**
   * Each row's number, its "+" and "=" as bars, with no type, and its pivot; the hairline above the
   * box and its pills with their numbers, back to front.
   */
  readonly figures: readonly Drawn[];
  readonly height: number;
}

/** Every row with items, the new one last. */
export const rowsLaid = (laid: Pick<LaidRows, "rows" | "sum">): readonly LaidShapeRow[] =>
  laid.sum === null || laid.sum.row === null ? laid.rows : [...laid.rows, laid.sum.row];

/** A row's width: its items, each as wide as its token, and a sign's room between each two. */
const rowWidth = (
  r: Written,
  s: { readonly item: number; readonly sign: number },
  span: (token: Token) => number,
): number => {
  const items = [...r.left, ...r.right];
  const wide = items.reduce((sum, { token }) => sum + span(token), 0);
  return wide * s.item + (items.length - 1) * s.sign;
};

/**
 * The sizes of a scene's rows, a shape larger where a number of four digits of the box may be written
 * in it, and the least an item may shrink to.
 */
function sizesOf(scene: Scene, on: Device): { readonly s: RowSizes; readonly least: number } {
  if (scene.join) return { s: joinSizes(scene, on), least: TARGET };
  const s = ROW_SIZES[on];
  if (Math.max(0, ...scene.box) < 1000) return { s, least: TARGET };
  const item = Math.max(s.item, WIDE_ITEM);
  return { s: { ...s, item, height: s.height + item - s.item }, least: LEAST_WIDE };
}

/** A "+", a "−" or an "=" in the room of a sign, as bars, about its middle. */
function sign(
  kind: "plus" | "minus" | "eq",
  cx: number,
  cy: number,
  s: RowSizes,
  k: number,
): Drawn[] {
  const arm = (s.arm * k) / 2;
  const w = s.stroke * k;
  if (kind === "minus") return [bar("row-sign", cx - arm, cy, cx + arm, cy, w)];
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
 * The row of options of numbers from a hairline at `hair` down: pills in centred lines, those in
 * `gone` not laid, their room left empty. `bottom` is that of the last line with a number laid,
 * `end` that of every line.
 */
export function layNumbers(
  box: readonly number[],
  gone: ReadonlySet<string>,
  width: number,
  hair: number,
  s: Pick<RowSizes, "side" | "section" | "pill">,
): {
  readonly numbers: readonly LaidNumber[];
  readonly figures: readonly Drawn[];
  readonly bottom: number;
  readonly end: number;
} {
  const inner = width - 2 * s.side;
  const p = s.pill;
  const perLine = Math.max(1, Math.floor((inner + p.gap) / (p.width + p.gap)));
  const figures: Drawn[] = [];
  const numbers: LaidNumber[] = [];
  let y = hair + 1 + s.section;
  let bottom = hair;
  for (let start = 0; start < box.length; start += perLine) {
    const line = box.slice(start, start + perLine);
    const total = line.length * p.width + (line.length - 1) * p.gap;
    line.forEach((n, j) => {
      if (gone.has(numberPart(n))) return;
      bottom = y + p.height;
      const x = (width - total) / 2 + j * (p.width + p.gap);
      figures.push(
        rect("pill", x, y, p.width, p.height, p.height / 2),
        words(
          "box-number",
          x + p.width / 2,
          y + p.height / 2,
          typeWithin(n, p.width - 8, p.size),
          String(n),
        ),
      );
      numbers.push({ id: numberPart(n), n, box: { x, y, width: p.width, height: p.height } });
    });
    y += p.height + p.line;
  }
  // Numbers hidden whole have no hairline of their own.
  if (numbers.length > 0) figures.unshift(rect("hair", s.side, hair, inner, 1));
  return { numbers, figures, bottom, end: y - p.line };
}

/**
 * The rows and the box laid at a width on a device, from the panel's top. A row too wide for the
 * width shrinks, items and signs alike, but never an item below a target's least side: a row still
 * too wide goes on in further lines under its first, each line led by its sign, and its beam runs
 * under its last line across the room, its pivot at the middle. `hidden` is a lesson's step's
 * hidden parts, by their IDs: a number of the box hidden is not laid, and no part shown moves.
 * Where the scene supposes a shape's number the rows leave room at their right for the word of a
 * row it breaks, moved left of the middle by no more than that takes. Where it joins its rows, the
 * state fills the place of the new row, and nothing else of the layout reads it. Outside a
 * lesson, `closed`, its button leaves the panel's right free on a phone, where a host
 * lays the answer's own; `hosted`, where the host takes every touch of the task, the button is not
 * laid, nor its room.
 */
export function layRows(
  scene: Scene,
  width: number,
  on: Device,
  hidden: readonly string[] = [],
  state?: unknown,
  { hosted = false, closed = false }: { readonly hosted?: boolean; readonly closed?: boolean } = {},
): LaidRows {
  const { s, least } = sizesOf(scene, on);
  // The "?" keeps room for any number of the box, one of which answers it.
  const askedSpan = spanOf(Math.max(1, ...scene.box));
  const span = (token: Token): number =>
    "asked" in token ? askedSpan : "number" in token ? spanOf(token.number) : 1;
  const written = writtenRows(scene);
  const full = fullSum(scene);
  const { join } = joinSizes(scene, on);
  const inner = width - 2 * s.side;
  const word = scene.supposeNumber ? NOTE_ROOM * s.note.size : 0;
  const tail = word > 0 ? s.note.gap + word : 0;
  const widest = Math.max(
    ...(full === null ? written : [...written, full]).map((r) => rowWidth(r, s, span)),
  );
  const lowest = Math.min(1, least / s.item);
  const kept = tail + (full === null ? 0 : join.out);
  // Never so much that a row that fits in one line goes on in a second for it.
  const clear =
    kept + s.side > 0 ? 0 : Math.max(0, Math.min(CLEAR, inner - s.label - widest * lowest));
  const beyond = kept + clear;
  const room = inner - s.label - beyond;
  const scale = Math.max(lowest, Math.min(1, room / widest));
  const item = s.item * scale;
  const signRoom = s.sign * scale;
  const block = s.label + Math.min(widest * scale, room);
  const x0 = s.side + Math.max(0, Math.min((inner - block) / 2, inner - beyond - block));
  const start = x0 + s.label;
  const limit = start + room + 0.01;
  const figures: Drawn[] = [];
  // A row laid from a top down, its figures pushed; only the scene's own rows have a number.
  const layRow = (r: Written, rowTop: number, out: Drawn[]): LaidShapeRow => {
    let line = rowTop;
    let x = start;
    const items: LaidItem[] = [];
    let eq = { id: `${r.id}-eq`, box: { x: 0, y: line, width: signRoom, height: item } };
    const lay = (list: readonly RowItem[], first: "eq" | null) =>
      list.forEach((it, j) => {
        const taken = "minus" in it.token && it.token.minus === true;
        const kind = j > 0 ? (taken ? "minus" : "plus") : first;
        const wide = item * span(it.token);
        if (kind !== null && x + wide > limit) {
          line += item + s.between;
          x = start + signRoom;
        }
        if (kind === "eq") eq = { ...eq, box: { ...eq.box, x: x - signRoom, y: line } };
        if (kind !== null) out.push(...sign(kind, x - signRoom / 2, line + item / 2, s, scale));
        items.push({ ...it, box: { x, y: line, width: wide, height: item } });
        x += wide + signRoom;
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
    out.push(
      path(
        "row-pivot",
        `M${pivot} ${beamY} L${pivot + s.foot / 2} ${beamY + s.pivot} L${pivot - s.foot / 2} ${beamY + s.pivot} Z`,
      ),
    );
    const height = s.height + (line - rowTop);
    return {
      id: r.id,
      n: r.n,
      asked: r.asked,
      box: { x: x0, y: rowTop, width: Math.max(all.x + all.width, beam.x1) - x0, height },
      sides: [
        { id: `${r.id}-left`, side: "left", box: around(left.map((it) => it.box)) },
        { id: `${r.id}-right`, side: "right", box: around(right.map((it) => it.box)) },
      ],
      items,
      eq,
      note: { x: all.x + all.width + s.note.gap, y: rowTop + item / 2, width: word },
      beam,
    };
  };
  const joined = scene.join ? joinedOf(scene, state) : null;
  const inSum = joined?.rows.filter((n) => !joined.off.includes(n)) ?? [];
  // Off a row or a share, a ring tells the row taken off from those the new row is made of.
  const offSum = sharesSum(scene) && joined !== null ? joined.off : [];
  let top = s.top;
  const rows: LaidShapeRow[] = [];
  const layGiven = (r: Written) => {
    const row = layRow(r, top, figures);
    const [x, y] = [x0 + (full === null ? s.label : join.badge) / 2, top + item / 2];
    const held = inSum.includes(r.n);
    if (held) figures.push(circle("row-badge", x, y, join.badge / 2));
    if (offSum.includes(r.n)) figures.push(circle("row-badge off", x, y, join.badge / 2 - 1));
    figures.push(words(`row-label${held ? " held" : ""}`, x, y, s.labelSize, String(r.n)));
    top += row.box.height + s.between;
    rows.push(row);
  };
  written.filter((r) => !r.asked).forEach(layGiven);
  let sum: LaidSum | null = null;
  if (full !== null && joined !== null) {
    // The place is laid for the most it may hold, in as many lines as that takes.
    const { height } = layRow(full, top, []).box;
    const box = {
      x: start - join.out,
      y: top - join.over,
      width: Math.min(widest * scale, room) + 2 * join.out,
      height: height + join.over,
    };
    const held = writtenSum(scene, state);
    figures.push(
      rect(`sum-place${held === null ? " empty" : ""}`, box.x, box.y, box.width, box.height, 10),
    );
    const row = held === null ? null : layRow(held, top, figures);
    sum = {
      id: SUM,
      box,
      row,
      sizes: join,
      less: scene.joinLess,
      note: null,
      joined,
      button: null,
    };
    top += height + s.between;
  }
  written.filter((r) => r.asked).forEach(layGiven);
  if (sum !== null && (!hosted || scene.supposeTogether)) {
    // After the "?" row, or a line lower where the row is long or a supposition is written there.
    const { width: w, height: h } = join.half;
    // A supposition is a lesson's, where no host lays an answer of its own beside the button.
    const free = closed && !scene.supposeTogether ? width - join.half.clear : width;
    const last = Math.min(sum.box.x + sum.box.width, free) - w;
    const asked = rows.find((r) => r.asked);
    const end = asked === undefined ? last : asked.box.x + asked.box.width;
    const beside = asked !== undefined && !scene.supposeTogether && end + signRoom <= last;
    const x = beside ? Math.min(last, end + join.half.gap) : last;
    const y = beside ? asked.box.y + (asked.box.height - h) / 2 : top;
    if (!beside) top += h + s.between;
    if (scene.supposeTogether) {
      const width = (hosted ? sum.box.x + sum.box.width : x - signRoom) - start;
      sum = { ...sum, note: { x: start, y: y + h / 2, width } };
    }
    if (!hosted && buttonLaid(scene, hidden)) {
      const done = isShared(sum.joined) ? "done" : "can";
      const look = canShare(scene, sum.joined) ? done : "cannot";
      sum = { ...sum, button: { id: buttonPart(scene), box: { x, y, width: w, height: h }, look } };
      figures.push(rect(`pill halve${looksOf(look)}`, x, y, w, h, h / 2));
    }
  }
  let bottom = top - s.between;
  const gone = hiddenNumbers(scene, hidden);
  let numbers: readonly LaidNumber[] = [];
  if (scene.box.length > gone.size) {
    const laid = layNumbers(scene.box, gone, width, bottom + s.section, s);
    figures.push(...laid.figures);
    numbers = laid.numbers;
    bottom = laid.bottom;
  }
  return {
    sizes: s,
    scale,
    rows,
    sum,
    numbers,
    figures,
    height: bottom + s.bottom,
  };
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
 * Every part of the rows in order, with its label in the text language: each row, then its
 * left side and its items, its "=", its right side and its items, the place of the new row before the
 * "?" row and its button after it; then the numbers of the box. A
 * thing is labelled by its word, a number by its digits and the "?" by its name.
 */
export function rowParts(scene: Scene, laid: LaidRows, lang: Language): Part[] {
  const w = said(lang);
  const label = (token: Token): string => {
    if ("asked" in token) return w.asked;
    const minus = token.minus === true ? `${w.minus} ` : "";
    if ("number" in token) return `${minus}${token.number}`;
    return `${minus}${thingWord(scene.things.get(token.thing) as ThingLook, lang)}`;
  };
  const items = (row: LaidShapeRow, side: Side) =>
    row.items
      .filter((it) => it.side === side)
      .map((it) => ({ id: it.id, label: label(it.token), box: it.box }));
  const within = (row: LaidShapeRow): Part[] => [
    { id: row.sides[0].id, label: sideLabel(row.n, "left", lang), box: row.sides[0].box },
    ...items(row, "left"),
    { id: row.eq.id, label: eqLabel(row.n, lang), box: row.eq.box },
    { id: row.sides[1].id, label: sideLabel(row.n, "right", lang), box: row.sides[1].box },
    ...items(row, "right"),
  ];
  const rowOf = (row: LaidShapeRow): Part[] => [
    { id: row.id, label: rowLabel(row.n, lang), box: row.box },
    ...within(row),
  ];
  const { sum } = laid;
  return [
    ...laid.rows.filter((row) => !row.asked).flatMap(rowOf),
    ...(sum === null ? [] : [{ id: sum.id, label: w.newRow, box: sum.box }]),
    ...(sum === null || sum.row === null ? [] : within(sum.row)),
    ...laid.rows.filter((row) => row.asked).flatMap(rowOf),
    ...(sum === null || sum.button === null
      ? []
      : [{ id: sum.button.id, label: sharesSum(scene) ? w.share : w.half, box: sum.button.box }]),
    ...laid.numbers.map((n) => ({ id: n.id, label: String(n.n), box: n.box })),
  ];
}
