// The panel of a ratio of bars, worked out with no DOM from the scene, the state and the width: the
// two amounts named by their colours; a row before the change and a row after it, each its ratio in
// a line, its two strips one under the other, or end to end where both together stay, and under
// them into how many every part of the row is cut; between the rows the change in words; under
// them whether the parts of the two rows are one size, the place of the number the goal asks where
// that is one part, and the options. Until every part is one size a part is as wide in both rows,
// which says nothing of its size; from then on the two rows stand to one scale, the parts that came
// or went are told apart in the row after, and a brace counts them with the number told. Neither a
// cut nor the brace moves what lies under it.
import { chosenIn } from "../../kinds/bars/choice.js";
import { hiddenOptions, optionPart } from "../../kinds/bars/parts.js";
import {
  cellsAt,
  isEven,
  lineOf,
  type Pair,
  type RatioMove,
  type RatioScene,
  type RatioState,
  type Row,
  rows,
  splitIn,
  splitsOf,
} from "../../kinds/bars/ratio.js";
import { ASKED_PART, CHANGE_PART, hiddenSplits, splitPart } from "../../kinds/bars/ratioParts.js";
import type { Option } from "../../kinds/bars/scene.js";
import type { StripColor } from "../../kinds/bars/strips.js";
import { type Device, device } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { type LaidPill, type PillSizes, pillsUnder } from "../panel.js";
import {
  FIGURE,
  type LaidCard,
  type Line,
  lineIn,
  lineWidth,
  type ModeLook,
  type ModeTarget,
  type NumberPlace,
  pillTargets,
} from "./modePanel.js";
import { askedText, changeText, evenText, rowText, splitText } from "./ratioText.js";
import { STRIP_SIZES } from "./strips.js";

/** What a phone's panel and an iPad's are measured by, in CSS px. */
interface Sizes {
  readonly edge: number;
  readonly top: number;
  /** A line of words: its type, and the room it takes. */
  readonly line: { readonly size: number; readonly room: number };
  /** The square of a name's colour. */
  readonly swatch: number;
  readonly strip: number;
  /** Between two strips of a row, and between a row and the change. */
  readonly gap: number;
  readonly between: number;
  /** The brace that counts what came: its depth, its number's type, the room of both. */
  readonly brace: { readonly deep: number; readonly size: number; readonly room: number };
  /** The type of the number asked. */
  readonly number: number;
  /** The cards of a cut: the room above, their size, the room between two, the type of the words. */
  readonly card: {
    readonly above: number;
    readonly width: number;
    readonly height: number;
    readonly gap: number;
    readonly face: number;
    readonly words: number;
  };
  readonly pill: PillSizes;
}

export const RATIO_SIZES: Readonly<Record<Device, Sizes>> = {
  phone: {
    edge: 5,
    top: 8,
    line: { size: 14, room: 20 },
    swatch: 14,
    strip: 22,
    gap: 3,
    between: 6,
    brace: { deep: 7, size: 14, room: 25 },
    number: 17,
    card: { above: 6, width: 32, height: 30, gap: 6, face: 15, words: 12 },
    pill: STRIP_SIZES.phone.pill,
  },
  ipad: {
    edge: 12,
    top: 12,
    line: { size: 18, room: 27 },
    swatch: 18,
    strip: 30,
    gap: 4,
    between: 9,
    brace: { deep: 9, size: 18, room: 32 },
    number: 22,
    card: { above: 8, width: 44, height: 40, gap: 9, face: 18, words: 15 },
    pill: STRIP_SIZES.ipad.pill,
  },
};

/** What a part of a strip is: one that was there, one the change brought, or one it took away. */
export type CellIs = "kept" | "came" | "gone";

export interface LaidCell {
  readonly box: Box;
  readonly is: CellIs;
}

export interface LaidSide {
  readonly side: 0 | 1;
  /** The strip, less what the change took away. */
  readonly box: Box;
  readonly cells: readonly LaidCell[];
  /** The parts as the ratio says them, over the cells they are cut into. */
  readonly parts: readonly Box[];
}

/** The place of the number the goal asks, with the words before it. */
export interface LaidAsked {
  readonly words: Line;
  readonly number: NumberPlace;
  readonly box: Box;
}

export interface LaidRow {
  readonly row: Row;
  readonly into: number;
  readonly title: Line;
  readonly sides: readonly [LaidSide, LaidSide];
  /** The words by the cards, in two lines. */
  readonly words: readonly Line[];
  readonly cards: readonly LaidCard[];
  /** The title and the strips. */
  readonly box: Box;
}

/** A name of one of the two, with the square of its colour. */
export interface LaidName {
  readonly side: 0 | 1;
  readonly swatch: Box;
  readonly name: Line;
}

/** The brace by the parts that came or went, once every part is one size. */
export interface LaidCount {
  readonly side: "over" | "under";
  readonly curve: Box;
  readonly number: NumberPlace;
  readonly text: string;
}

export interface RatioLayout {
  readonly width: number;
  readonly height: number;
  readonly device: Device;
  readonly colors: readonly [StripColor | null, StripColor | null];
  readonly names: readonly LaidName[];
  readonly rows: readonly LaidRow[];
  readonly change: { readonly line: Line; readonly box: Box } | null;
  readonly brace: LaidCount | null;
  readonly note: Line;
  readonly asked: LaidAsked | null;
  readonly options: readonly LaidPill<Option>[];
  readonly chosen: string | null;
}

/** By how many parts of one size a strip grew through the change; below 0 it shrank. */
export function growthOf({ stays, moved }: RatioScene, side: 0 | 1): number {
  if (stays === side) return 0;
  return stays === "both" && side === 1 ? -moved : moved;
}

/** The strip the brace stands by: the first of the two that changes, over it; the second, under it. */
const bracedAt = ({ stays }: RatioScene): 0 | 1 => (stays === 0 ? 1 : 0);

/** The strips of a row from a corner, their cells `each` wide; what the change did, where told. */
function sidesOf(
  scene: RatioScene,
  of: { readonly row: Row; readonly into: number; readonly each: number; readonly told: boolean },
  { x, y }: { readonly x: number; readonly y: number },
  s: Sizes,
): [LaidSide, LaidSide] {
  const { row, into, each, told } = of;
  // The growth is of the fewest parts of one size; a finer cut has as many times more.
  const times = into / scene.split[row];
  const counts = cellsAt(scene, row, into);
  const joined = scene.stays === "both";
  const box = (at: number, top: number, width: number): Box => ({
    x: at,
    y: top,
    width,
    height: s.strip,
  });
  const laid = (side: 0 | 1): LaidSide => {
    const count = counts[side];
    const left = joined && side === 1 ? x + counts[0] * each : x;
    const top = joined || side === 0 ? y : y + s.strip + s.gap;
    const grew = told ? growthOf(scene, side) * times : 0;
    // End to end, what passed over stands where the two meet, whichever way it went.
    const came = (n: number) => grew > 0 && (joined && side === 1 ? n < grew : n >= count - grew);
    const gone = joined ? 0 : Math.max(0, -grew);
    const cells = Array.from({ length: count + gone }, (_, n): LaidCell => {
      const is = n >= count ? "gone" : came(n) ? "came" : "kept";
      return { box: box(left + n * each, top, each), is };
    });
    const parts = Array.from({ length: scene[row][side] }, (_, n) =>
      box(left + n * into * each, top, into * each),
    );
    return { side, box: box(left, top, count * each), cells, parts };
  };
  return [laid(0), laid(1)];
}

/** The parts the change brought or took away, from the first to the last, on the strip braced first. */
function changedOf(scene: RatioScene, sides: readonly [LaidSide, LaidSide]): Box | null {
  const first = bracedAt(scene);
  for (const side of [sides[first], sides[first === 0 ? 1 : 0]]) {
    const cells = side.cells.filter(({ is }) => is !== "kept").map(({ box }) => box);
    const [from, to] = [cells[0], cells.at(-1)];
    if (from !== undefined && to !== undefined) {
      return { ...from, width: to.x + to.width - from.x };
    }
  }
  return null;
}

/** The brace by the parts changed, over them or under them, with the number told of them. */
function countOf(
  scene: RatioScene,
  over: Box,
  { from, to }: { readonly from: number; readonly to: number },
  { brace: { deep, size } }: Sizes,
): LaidCount {
  const up = bracedAt(scene) === 0;
  const y = up ? over.y - 2 - deep : over.y + over.height + 2;
  const text = String(scene.change);
  const half = (FIGURE * size * text.length) / 2;
  const x = Math.min(Math.max(over.x + over.width / 2, from + half), to - half);
  return {
    side: up ? "over" : "under",
    curve: { x: over.x, y, width: over.width, height: deep },
    number: { x, y: up ? y - size / 2 - 1 : y + deep + size / 2 + 1, size, room: 2 * half },
    text,
  };
}

/** The place of the number asked, at the right end of a line of the panel at its middle height. */
function askedAt(
  scene: RatioScene,
  y: number,
  { from, to }: { readonly from: number; readonly to: number },
  s: Sizes,
  lang: ModeLook["lang"],
): LaidAsked | null {
  if (scene.goal === null) return null;
  const wide = FIGURE * s.number * Math.max(2, String(scene.answer).length) + 4;
  const text = askedText(scene.goal, scene.sides, lang);
  // The words end where the number's place begins.
  const words = lineIn(text, to - wide, y, to - from - wide, s.line.size);
  const left = to - wide - lineWidth(words);
  return {
    words,
    number: { x: to - wide / 2, y, size: s.number, room: wide - 4 },
    box: { x: left, y: y - s.line.room / 2, width: to - left, height: s.line.room },
  };
}

/** The cards that cut a row, less those a step hides, at the panel's right, their words at its left. */
function cardsOf(
  scene: RatioScene,
  { row, into }: Pick<LaidRow, "row" | "into">,
  y: number,
  { from, to }: { readonly from: number; readonly to: number },
  { card }: Sizes,
  { lang, hidden = [] }: ModeLook,
): Pick<LaidRow, "words" | "cards"> {
  const all = splitsOf(scene, row);
  const gone = hiddenSplits(scene, row, hidden);
  const first = to - all.length * (card.width + card.gap) + card.gap;
  const cards = all
    .map((n, i): LaidCard => {
      const x = first + i * (card.width + card.gap);
      const box = { x, y, width: card.width, height: card.height };
      return { id: splitPart(row, n), n, box, on: n === into };
    })
    .filter(({ id }) => !gone.has(id));
  if (cards.length === 0) return { words: [], cards };
  const line = card.height / 2;
  const words = splitText(lang).map((text, i) =>
    lineIn(text, from, y + line * (i + 0.5), first - from - card.gap, card.words),
  );
  return { words, cards };
}

/** The panel of a scene of a ratio at a state, a width and a language. */
export function ratioLayout(
  scene: RatioScene,
  state: RatioState,
  width: number,
  look: ModeLook,
): RatioLayout {
  const { lang, hidden = [], hosted = false } = look;
  const on = device(width);
  const s = RATIO_SIZES[on];
  const ends = { from: s.edge, to: width - s.edge };
  const room = ends.to - ends.from;
  const split = splitIn(scene, state);
  const even = isEven(scene, split);
  const longest = (of: (row: Row) => Pair) =>
    Math.max(...rows.map((row) => lineOf(scene, of(row))));
  // A part as wide in both rows, and, once every part is one size, a cell.
  const part = room / longest((row) => scene[row]);
  const cell = room / longest((row) => cellsAt(scene, row, split[row]));
  const goal = scene.goal !== null && !hidden.includes(ASKED_PART) ? scene.goal : null;
  const braced = bracedAt(scene);

  let y = s.top;
  /** A line of words from the panel's left, which takes its room. */
  const line = (text: string): Line => {
    const laid = lineIn(text, s.edge, y + s.line.room / 2, room, s.line.size);
    y += s.line.room;
    return laid;
  };
  const names = scene.sides.map(({ label }, i): LaidName => {
    const x = s.edge + (i * room) / 2;
    const middle = y + s.line.room / 2;
    const swatch = { x, y: middle - s.swatch / 2, width: s.swatch, height: s.swatch };
    const from = x + s.swatch + 6;
    const name = lineIn(label, from, middle, room / 2 - s.swatch - 12, s.line.size);
    return { side: i as 0 | 1, swatch, name };
  });
  y += s.line.room + 2;

  let asked: LaidAsked | null = null;
  let brace: LaidCount | null = null;
  let change: RatioLayout["change"] = null;
  const laid = rows.map((row): LaidRow => {
    const [into, top, after] = [split[row], y, row === "after"];
    const title = line(rowText(row, scene[row], lang));
    if (goal !== null && goal.of !== "part" && goal.at === row) {
      const from = s.edge + lineWidth(title) + 10;
      asked = askedAt(scene, title.y, { ...ends, from }, s, lang);
    }
    if (after && braced === 0) y += s.brace.room;
    const cells = { row, into, each: even ? cell : part / into, told: even && after };
    const sides = sidesOf(scene, cells, { x: s.edge, y }, s);
    y += scene.stays === "both" ? s.strip : 2 * s.strip + s.gap;
    const box = { x: s.edge, y: top, width: room, height: y - top };
    const over = changedOf(scene, sides);
    if (over !== null) brace = countOf(scene, over, ends, s);
    if (after && braced === 1) y += s.brace.room;
    let cards: Pick<LaidRow, "words" | "cards"> = { words: [], cards: [] };
    if (scene.cuts && !hosted) {
      y += s.card.above;
      cards = cardsOf(scene, { row, into }, y, ends, s, look);
      y += s.card.height;
    }
    y += s.between;
    if (!after) {
      const own = line(changeText(scene, lang));
      const at = { x: s.edge, y: y - s.line.room, width: lineWidth(own), height: s.line.room };
      if (!hidden.includes(CHANGE_PART)) change = { line: own, box: at };
      y += s.between;
    }
    return { row, into, title, sides, ...cards, box };
  });

  const note = line(evenText(even, lang));
  if (goal?.of === "part") {
    asked = askedAt(scene, y + s.line.room / 2, ends, s, lang);
  }
  // The room of a hidden place of the number asked is given back at the panel's foot alone.
  const foot = goal?.of === "part" ? y + s.line.room : y;
  if (scene.goal?.of === "part") y += s.line.room;
  const noOption = hiddenOptions(scene, hidden);
  const options = pillsUnder(
    scene.options,
    width,
    s.edge,
    y,
    s.pill,
    (option) => !noOption.has(optionPart(option.id)),
  ).laid;
  return {
    width,
    height: Math.max(foot, ...options.map(({ box }) => box.y + box.height)) + s.top,
    device: on,
    colors: [scene.sides[0].color, scene.sides[1].color],
    names,
    rows: laid,
    change,
    brace,
    note,
    asked,
    options,
    chosen: chosenIn(scene, state),
  };
}

/** The targets of the panel, in the order the keys walk them. */
export const ratioTargets = (l: RatioLayout): ModeTarget<RatioMove>[] => [
  ...l.rows.flatMap(({ row, cards }) =>
    cards.map(({ id, n, box }) => ({ id, box, move: { split: { row, into: n } } })),
  ),
  ...pillTargets(l.options),
];
