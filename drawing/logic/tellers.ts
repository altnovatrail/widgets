// Where the panel of logic lays the tellers of a scene, in CSS pixels, from the scene and the width
// alone, top to bottom: the rule in a band; the sentences — on an iPad each on a board over its
// teller, on a phone one under another, each after its teller's label, since a column of 58 breaks
// a sentence into scraps —; the tellers side by side; and under them, where the scene asks the
// table, a row for each case, each teller the head of its own column. Room is kept for what a state
// lays: the tick or the cross of a sentence, and the prize in the teller a case puts it in. Where the
// scene asks them, a square for each teller takes the learner's own tick or cross, beside the figure
// or at the end of the sentence's line. Tellers of two sentences each are laid by halves.ts. Nothing
// here names the DOM.
import type { Picture } from "../../kinds/line/things.js";
import {
  sentencesOf,
  type Teller,
  type TellerCase,
  type Truth,
  tellerCases,
} from "../../kinds/logic/truth.js";
import { BREAKS, type Device, partsOf } from "../cards/picture.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import { type Drawn, path, rect } from "../line/shapes.js";
import { thingFigures } from "../line/thing.js";
import { nameSize, wordsWidth } from "../line/words.js";
import type { LaidMember, LaidTable, Written } from "./layout.js";
import { cross, tellerPictured, tick } from "./picture.js";

/** The sizes of the tellers on one device, in CSS px. */
export interface TellerSizes {
  readonly side: number;
  readonly gap: number;
  /** The rule's and the sentences' type and lines, and the room round them in their frames. */
  readonly rule: number;
  readonly says: number;
  readonly line: number;
  readonly pad: number;
  /** A teller's figure and its label's type; a column with a table and the most without one. */
  readonly figure: number;
  readonly label: number;
  readonly names: number;
  readonly column: number;
  readonly wide: number;
  /** A row of the table; the sign of a sentence, and the prize a case puts in a teller. */
  readonly row: number;
  readonly badge: number;
  readonly prize: number;
  /** The side of a teller's square for the learner's mark, a target a finger fits. */
  readonly mark: number;
  /** The column of the labels before the sentences on a phone; none on an iPad. */
  readonly tag: number;
}

export const TELLER_SIZES: Readonly<Record<Device, TellerSizes>> = {
  phone: {
    side: 4,
    gap: 8,
    rule: 12,
    says: 12,
    line: 15,
    pad: 6,
    figure: 40,
    label: 12,
    names: 58,
    column: 58,
    wide: 72,
    row: 32,
    badge: 18,
    prize: 20,
    mark: 26,
    tag: 46,
  },
  ipad: {
    side: 16,
    gap: 12,
    rule: 15,
    says: 14,
    line: 18,
    pad: 8,
    figure: 64,
    label: 15,
    names: 100,
    column: 120,
    wide: 148,
    row: 44,
    badge: 22,
    prize: 28,
    mark: 36,
    tag: 0,
  },
};

/** The least height of a sentence's line on a phone, a target a finger and a mark's ring fit. */
const LEAST_LINE = 28;
/** The same of five sentences over a table, so that the panel keeps under the height a phone shows whole. */
const TIGHT_LINE = 26;
/** The most of the panel's width the table's column of cases takes, where the columns ask the rest. */
const CASES_SHARE = 0.2;
/** The room round a square in a sentence's line on a phone, and the square's corners. */
const MARK_EDGE = 4;
const MARK_CORNER = 6;
/** The room between a column's edge and its board, the board's corners, and its tip. */
const BOARD_EDGE = 4;
const CORNER = 8;
const TIP = 8;
/** How much narrower each try to even the lines of a sentence is. */
const EVEN = 4;
/** The room over the tellers in their row, and between a figure and its label. */
const HEAD_PAD = 4;
const LABEL_GAP = 2;

/** A teller as it is laid, with the room of what a state lays by it. */
export interface LaidTeller extends LaidMember {
  /** The prize a case puts here. */
  readonly prize: Box;
}

export interface LaidTellers {
  readonly rule: Box;
  readonly tellers: readonly LaidTeller[];
  /** Each sentence by its key, and the two of a teller together by the teller. */
  readonly says: readonly LaidMember[];
  /** The room of the sign that each sentence is true or false, by its key. */
  readonly signs: readonly LaidMember[];
  /** Each sentence's square for the learner's mark, by its key, or none where the scene asks none. */
  readonly marks: readonly LaidMember[];
  /** The table of the cases, its names the cases and its things none: the tellers head the columns. */
  readonly table: LaidTable | null;
  readonly bottom: number;
}

export interface Sheet {
  readonly figures: Drawn[];
  readonly stamps: Stamp[];
  readonly written: Written[];
}

/** Between two words, but where the second is a dash. */
const WORDS = new RegExp(`${BREAKS.source}(?![—–](?:\\s|$))`);
const DASH = /^[—–]$/;

/**
 * Words broken into lines of a width, by the widths the layout reckons a name's by: the drawing
 * squeezes a line whose face runs wider. A word wider than a line has one of its own. A dash stays
 * on the line of the word before it, as Russian sets it. `room`: the widest a line may be, by which a
 * word is too wide for any and is cut at the spaces that hold it.
 */
export function wordLines(text: string, width: number, size: number, room = width): string[] {
  const lines: string[] = [];
  const words = text.split(WORDS).filter((w) => w !== "");
  for (const word of words.flatMap((w) => partsOf(w, (part) => wordsWidth(part, size) <= room))) {
    const last = lines[lines.length - 1];
    // A dash cut from the word before it stays with it, however wide the two are.
    const kept = DASH.test(word);
    if (last !== undefined && (kept || wordsWidth(`${last} ${word}`, size) <= width)) {
      lines[lines.length - 1] = `${last} ${word}`;
    } else lines.push(word);
  }
  return lines;
}

/**
 * Words broken into as few lines as a width gives them, the lines as even as they come, so that a
 * centred sentence leaves no word or number alone on its last.
 */
export function evenLines(text: string, width: number, size: number): string[] {
  let lines = wordLines(text, width, size);
  for (let narrower = width - EVEN; narrower > 0; narrower -= EVEN) {
    const next = wordLines(text, narrower, size, width);
    if (next.length > lines.length) break;
    lines = next;
  }
  return lines;
}

/** Lines of words one under another round the middle of a box, centred or from its left. */
export function writeLines(
  look: string,
  lines: readonly string[],
  box: Box,
  size: number,
  leading: number,
  start = false,
): Written[] {
  const y = box.y + box.height / 2 - ((lines.length - 1) * leading) / 2;
  return lines.map((text, i) => ({
    look,
    at: { x: box.x + box.width / 2, y: y + i * leading },
    size,
    text,
    room: box.width,
    ...(start ? { start } : {}),
  }));
}

const thingStamp = (picture: Picture, box: Box): Stamp => ({
  look: "thing",
  box,
  figures: thingFigures({ picture }),
});

/** The prize a case puts in a teller: on a card of its own, so that it reads over a figure too. */
export function prizeStamp(truth: Truth, box: Box): Stamp | undefined {
  if (truth.prize === null) return undefined;
  const laid = thingStamp(truth.prize, box);
  return { ...laid, figures: [rect("card", 0, 0, 100, 100, 24), ...laid.figures] };
}

/** The rule from a height down: its band, the prize at its left where one is hidden, its words. */
export function layRule(
  truth: Truth,
  s: TellerSizes,
  width: number,
  top: number,
  sheet: Sheet,
): Box {
  const pictured = truth.prize === null ? 0 : s.prize + s.pad;
  const room = Math.max(0, width - 2 * s.side - 2 * s.pad - pictured);
  const lines = evenLines(truth.rule.text, room, s.rule);
  const height = Math.max(LEAST_LINE, s.prize + 4, lines.length * (s.line + 1) + 2 * s.pad);
  const box = { x: s.side, y: top, width: width - 2 * s.side, height };
  sheet.figures.push(rect("rule", box.x, box.y, box.width, box.height, CORNER));
  if (truth.prize !== null) {
    const y = top + (height - s.prize) / 2;
    sheet.stamps.push(
      thingStamp(truth.prize, { x: box.x + s.pad, y, width: s.prize, height: s.prize }),
    );
  }
  const at = { x: box.x + s.pad + pictured, y: top, width: room, height };
  sheet.written.push(...writeLines("rule-words", lines, at, s.rule, s.line + 1));
  return box;
}

/** A board with its tip down to the teller under it. */
function board({ x, y, width, height }: Box): Drawn {
  const [r, b, m] = [CORNER, y + height, x + width / 2];
  return path(
    "board",
    `M${x + r} ${y} L${x + width - r} ${y} A${r} ${r} 0 0 1 ${x + width} ${y + r} L${x + width} ${b - r} A${r} ${r} 0 0 1 ${x + width - r} ${b} L${m + TIP} ${b} L${m} ${b + TIP} L${m - TIP} ${b} L${x + r} ${b} A${r} ${r} 0 0 1 ${x} ${b - r} L${x} ${y + r} A${r} ${r} 0 0 1 ${x + r} ${y} Z`,
  );
}

/** The sentences on boards over the columns of an iPad, all as high as the highest. */
function layBoards(
  truth: Truth,
  s: TellerSizes,
  columns: readonly Pick<Box, "x" | "width">[],
  top: number,
  sheet: Sheet,
): { says: LaidMember[]; bottom: number } {
  const lines = sentencesOf(truth).map(({ text }, i) => {
    const { width } = columns[i] as Box;
    return evenLines(text, Math.max(0, width - 2 * BOARD_EDGE - 2 * s.pad), s.says);
  });
  const height = Math.max(...lines.map((l) => l.length)) * s.line + 2 * s.pad;
  const says = truth.tellers.map(({ id }, i) => {
    const { x, width } = columns[i] as Box;
    const box = { x: x + BOARD_EDGE, y: top, width: width - 2 * BOARD_EDGE, height };
    const inner = { ...box, x: box.x + s.pad, width: Math.max(0, box.width - 2 * s.pad) };
    sheet.figures.push(board(box));
    sheet.written.push(...writeLines("says", lines[i] as string[], inner, s.says, s.line));
    return { id, box };
  });
  return { says, bottom: top + height + TIP + 2 };
}

/** The box of a sign or a square of a side, in the middle of another. */
export const centred = (side: number, { x, y, width, height }: Box): Box => ({
  x: x + (width - side) / 2,
  y: y + (height - side) / 2,
  width: side,
  height: side,
});

/**
 * The sentences one under another on a phone, each after its teller's label, last the room of its
 * sign, or the square the scene asks, which the sign then stands in.
 */
function layList(
  truth: Truth,
  s: TellerSizes,
  width: number,
  top: number,
  sheet: Sheet,
  asked: boolean,
): { says: LaidMember[]; ends: Box[]; bottom: number } {
  let y = top;
  const ends: Box[] = [];
  const [end, edge] = truth.marks ? [s.mark, MARK_EDGE] : [s.badge, s.pad];
  const plain = asked && truth.tellers.length > 4 ? TIGHT_LINE : LEAST_LINE;
  const least = truth.marks ? s.mark + 2 * MARK_EDGE : plain;
  const says = sentencesOf(truth).map(({ key: id, text, own }) => {
    const { label } = truth.tellers[own] as Teller;
    const x = s.side + s.tag;
    const room = Math.max(0, width - s.side - x - end - 2 * edge);
    const lines = wordLines(text, room, s.says);
    const height = Math.max(least, lines.length * s.line + s.pad);
    const box = { x: s.side, y, width: width - 2 * s.side, height };
    sheet.figures.push(rect("board", box.x, box.y, box.width, box.height, CORNER));
    const tag = { x: s.side + BOARD_EDGE, y, width: s.tag - 2 * BOARD_EDGE, height };
    sheet.written.push(
      ...writeLines("name", [label], tag, nameSize(label, tag.width, s.label), s.line),
      ...writeLines("says", lines, { x, y, width: room, height }, s.says, s.line, true),
    );
    ends.push({
      x: box.x + box.width - edge - end,
      y: y + (height - end) / 2,
      width: end,
      height: end,
    });
    y += height + 4;
    return { id, box };
  });
  return { says, ends, bottom: y - 4 + s.gap };
}

/** The head of a case's row: the prize and the teller it is in, or the teller and its sentence's sign. */
export function layCase(
  truth: Truth,
  s: Pick<TellerSizes, "prize" | "label" | "line">,
  index: number,
  cell: Box,
  sheet: Sheet,
): void {
  const tried = tellerCases(truth)[index] as TellerCase;
  const { label } = truth.tellers.find((t) => t.id === tried.teller) as Teller;
  const side = Math.min(s.prize, cell.width / 2);
  const words = Math.max(0, cell.width - side - 3 * 3);
  const size = nameSize(label, words, s.label);
  // The picture and the label side by side, the two centred in the cell together.
  const room = Math.min(words, Math.ceil(wordsWidth(label, size)) + 2);
  const left = cell.x + (cell.width - side - 3 - room) / 2;
  const y = cell.y + (cell.height - side) / 2;
  const first = tried.is === "in";
  const mark = { x: first ? left : left + room + 3, y, width: side, height: side };
  if (tried.is === "in") {
    if (truth.prize !== null) sheet.stamps.push(thingStamp(truth.prize, mark));
  } else {
    sheet.figures.push(tried.is === "true" ? tick("tick head", mark) : cross("cross head", mark));
  }
  const at = { x: first ? left + side + 3 : left, y: cell.y, width: room, height: cell.height };
  sheet.written.push(...writeLines("name", [label], at, size, s.line));
}

/** The tellers of a scene from a height down, with the table of their cases where it asks one. */
export function layTellers(
  truth: Truth,
  asked: boolean,
  on: Device,
  width: number,
  top: number,
  sheet: Sheet,
): LaidTellers {
  const s = TELLER_SIZES[on];
  const { tellers } = truth;
  const n = tellers.length;
  const rule = layRule(truth, s, width, top, sheet);
  const room = width - 2 * s.side;
  const names = asked ? Math.min(s.names, Math.floor(room * CASES_SHARE)) : 0;
  const column = Math.min(asked ? s.column : s.wide, Math.floor((room - names) / n));
  const x0 = (width - names - n * column) / 2;
  const columns = tellers.map((_, i) => ({ x: x0 + names + column * i, width: column }));
  const under = top + rule.height + s.gap;
  const list = on === "phone" ? layList(truth, s, width, under, sheet, asked) : undefined;
  const { says, bottom } = list ?? layBoards(truth, s, columns, under, sheet);

  const figure = Math.max(0, Math.min(s.figure, column - 2 * BOARD_EDGE));
  const head = HEAD_PAD + figure + LABEL_GAP + s.line + HEAD_PAD;
  const cases = asked ? tellerCases(truth) : [];
  const [wide, high] = [names + n * column, head + s.row * cases.length];
  const rowY = (i: number) => bottom + head + s.row * i;
  if (asked) {
    sheet.figures.push(
      rect("sheet", x0, bottom, wide, high),
      rect("heads", x0, bottom, wide, head),
      rect("heads", x0, bottom + head, names, high - head),
      ...cases.map((_, i) => rect("grid", x0, rowY(i) - 0.5, wide, 1)),
      ...columns.map(({ x }) => rect("grid", x - 0.5, bottom, 1, high)),
      rect("frame", x0, bottom, wide, high),
    );
  }
  const marks: LaidMember[] = [];
  const signs: LaidMember[] = [];
  const laid = tellers.map((teller, i): LaidTeller => {
    const { x } = columns[i] as { x: number };
    // A square beside the figure moves it over where the column is too narrow for both in its middle.
    const beside = truth.marks && list === undefined ? figure / 2 + s.mark + 2 : 0;
    const cx = x + column / 2 - Math.max(0, beside - column / 2);
    const y = bottom + HEAD_PAD;
    const box = { x, y: bottom, width: column, height: head };
    const pictured = tellerPictured(truth.look, teller);
    sheet.stamps.push({
      look: pictured.look,
      box: { x: cx - figure / 2, y, width: figure, height: figure },
      figures: pictured.figures,
    });
    const label = { x: x + 3, y: y + figure + LABEL_GAP, width: column - 6, height: s.line };
    const size = nameSize(teller.label, label.width, s.label);
    sheet.written.push(...writeLines("name", [teller.label], label, size, s.line));
    // Beside the figure where the column has the room, over its lower corner where it has none.
    const prizeX = Math.max(x + 2, cx - figure / 2 - s.prize);
    const side = truth.marks ? s.mark : s.badge;
    const end = list?.ends[i] ?? {
      x: Math.min(x + column - side - 2, cx + figure / 2),
      y,
      width: side,
      height: side,
    };
    if (truth.marks) {
      sheet.figures.push(rect("mark-square", end.x, end.y, side, side, MARK_CORNER));
      marks.push({ id: teller.id, box: end });
    }
    signs.push({ id: teller.id, box: centred(s.badge, end) });
    return {
      id: teller.id,
      box,
      prize: { x: prizeX, y: y + figure - s.prize, width: s.prize, height: s.prize },
    };
  });
  const table: LaidTable | null = asked
    ? {
        box: { x: x0, y: bottom, width: wide, height: high },
        names: cases.map(({ id }, i) => ({
          id,
          box: { x: x0, y: rowY(i), width: names, height: s.row },
        })),
        things: [],
        rows: cases.map(({ id }, i) => ({
          id,
          box: { x: x0, y: rowY(i), width: wide, height: s.row },
        })),
        columns: tellers.map(({ id }, j) => ({
          id,
          box: { x: (columns[j] as Box).x, y: bottom, width: column, height: high },
        })),
        cells: cases.flatMap(({ id }, i) =>
          tellers.map((teller, j) => ({
            name: id,
            thing: teller.id,
            box: { x: (columns[j] as Box).x, y: rowY(i), width: column, height: s.row },
          })),
        ),
      }
    : null;
  table?.names.forEach((cell, i) => {
    layCase(truth, s, i, cell.box, sheet);
  });
  return { rule, tellers: laid, says, signs, marks, table, bottom: bottom + high };
}
