// Where the panel of logic lays tellers of two sentences each, one true and one false, in CSS pixels,
// from the scene and the width alone, top to bottom: the rule in its band; a row for each teller, its
// figure and its label at the left and its two sentences side by side after them, each with the room
// of its sign or the learner's square at its end, so that the pair is read along one line and
// compared; and under the rows, where the scene asks the table, a row for each case with a column for
// each sentence, a teller's two under its label. A teller who says nothing has its row, since the
// prize may be there, a dash in place of the sentences and no column. What tellers of one sentence
// lay alike is tellers.ts's. Nothing here names the DOM.
import { sentencesOf, type Teller, type Truth, tellerCases } from "../../kinds/logic/truth.js";
import type { Device } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { rect } from "../line/shapes.js";
import { nameSize } from "../line/words.js";
import type { LaidMember, LaidTable } from "./layout.js";
import { tellerPictured } from "./picture.js";
import {
  centred,
  type LaidTeller,
  type LaidTellers,
  layCase,
  layRule,
  type Sheet,
  TELLER_SIZES,
  wordLines,
  writeLines,
} from "./tellers.js";

/** The sizes of tellers of two sentences on one device, in CSS px, beside those of tellers. */
interface HalfSizes {
  /** The room of a teller at the left of its row, its figure, and the least height of the row. */
  readonly head: number;
  readonly figure: number;
  readonly least: number;
  /** The room between two rows, before a sentence's words, over them, and round its sign or its square. */
  readonly gap: number;
  readonly pad: number;
  readonly over: number;
  readonly edge: number;
  /** Whether a teller's label stands beside its figure, or under it. */
  readonly beside: boolean;
  /** A sentence's column of the table at its widest, and the height of the tellers' labels over them. */
  readonly column: number;
  readonly heads: number;
}

export const HALF_SIZES: Readonly<Record<Device, HalfSizes>> = {
  phone: {
    head: 46,
    figure: 26,
    least: 44,
    gap: 4,
    pad: 5,
    over: 4,
    edge: 3,
    beside: false,
    column: 36,
    heads: 24,
  },
  ipad: {
    head: 124,
    figure: 40,
    least: 52,
    gap: 6,
    pad: 10,
    over: 6,
    edge: 7,
    beside: true,
    column: 60,
    heads: 32,
  },
};

const CORNER = 8;
const MARK_CORNER = 6;
/** The room of a figure and of a label from the edges of the teller's own. */
const INSET = 3;

/** A teller's figure and its label in the room at the left of its row, and the prize's over the figure. */
function layHead(truth: Truth, on: Device, teller: Teller, box: Box, sheet: Sheet): LaidTeller {
  const [s, h] = [TELLER_SIZES[on], HALF_SIZES[on]];
  const label = h.beside
    ? {
        x: box.x + 2 * INSET + h.figure + INSET,
        y: box.y,
        width: box.width - 4 * INSET - h.figure,
        height: box.height,
      }
    : {
        x: box.x + INSET,
        y: box.y + (box.height + h.figure - s.line) / 2,
        width: box.width - 2 * INSET,
        height: s.line,
      };
  const figure = {
    x: h.beside ? box.x + 2 * INSET : box.x + (box.width - h.figure) / 2,
    y: h.beside ? box.y + (box.height - h.figure) / 2 : label.y - h.figure,
    width: h.figure,
    height: h.figure,
  };
  const pictured = tellerPictured(truth.look, teller);
  sheet.stamps.push({ look: pictured.look, box: figure, figures: pictured.figures });
  const size = nameSize(teller.label, label.width, s.label);
  sheet.written.push(...writeLines("name", [teller.label], label, size, s.line));
  // Over the figure's lower corner, away from the sentences on a phone and from the label on an iPad.
  const prize = {
    x: h.beside ? figure.x + figure.width - 0.7 * s.prize : box.x + 1,
    y: figure.y + figure.height - s.prize,
    width: s.prize,
    height: s.prize,
  };
  return { id: teller.id, box, prize };
}

/** The table of the cases from a height down: a column for each sentence, a teller's two under its label. */
function layCases(truth: Truth, on: Device, width: number, top: number, sheet: Sheet): LaidTable {
  const [s, h] = [TELLER_SIZES[on], HALF_SIZES[on]];
  const [cases, all] = [tellerCases(truth), sentencesOf(truth)];
  const room = width - 2 * s.side - s.names;
  const column = Math.min(h.column, Math.floor(room / all.length));
  const [wide, high] = [s.names + column * all.length, h.heads + s.row * cases.length];
  const x0 = (width - wide) / 2;
  const columnX = (j: number) => x0 + s.names + column * j;
  const rowY = (i: number) => top + h.heads + s.row * i;
  sheet.figures.push(
    rect("sheet", x0, top, wide, high),
    rect("heads", x0, top, wide, h.heads),
    rect("heads", x0, top + h.heads, s.names, high - h.heads),
    ...cases.map((_, i) => rect("grid", x0, rowY(i) - 0.5, wide, 1)),
    // Between two tellers a line through the heads too, heavier, so that a pair reads as one.
    ...all.map((_, j) =>
      j % 2 === 0
        ? rect("grid pair", columnX(j) - 1, top, 2, high)
        : rect("grid", columnX(j) - 0.5, rowY(0), 1, high - h.heads),
    ),
    rect("frame", x0, top, wide, high),
  );
  for (const [j, { own }] of all.entries()) {
    if (j % 2 === 1) continue;
    const { label } = truth.tellers[own] as Teller;
    const cell = { x: columnX(j) + INSET, y: top, width: 2 * column - 2 * INSET, height: h.heads };
    const size = nameSize(label, cell.width, s.label);
    sheet.written.push(...writeLines("name", [label], cell, size, s.line));
  }
  const names = cases.map(({ id }, i) => ({
    id,
    box: { x: x0, y: rowY(i), width: s.names, height: s.row },
  }));
  names.forEach(({ box }, i) => {
    layCase(truth, s, i, box, sheet);
  });
  return {
    box: { x: x0, y: top, width: wide, height: high },
    names,
    things: [],
    rows: cases.map(({ id }, i) => ({
      id,
      box: { x: x0, y: rowY(i), width: wide, height: s.row },
    })),
    columns: all.map(({ key }, j) => ({
      id: key,
      box: { x: columnX(j), y: top, width: column, height: high },
    })),
    cells: cases.flatMap(({ id }, i) =>
      all.map(({ key }, j) => ({
        name: id,
        thing: key,
        box: { x: columnX(j), y: rowY(i), width: column, height: s.row },
      })),
    ),
  };
}

/** Tellers of two sentences each from a height down, with the table of their cases where it is asked. */
export function layHalves(
  truth: Truth,
  asked: boolean,
  on: Device,
  width: number,
  top: number,
  sheet: Sheet,
): LaidTellers {
  const [s, h] = [TELLER_SIZES[on], HALF_SIZES[on]];
  const rule = layRule(truth, s, width, top, sheet);
  const wide = width - 2 * s.side;
  const half = (wide - h.head) / 2;
  const end = truth.marks ? s.mark : s.badge;
  const room = Math.max(0, half - h.pad - end - 2 * h.edge);
  const says: LaidMember[] = [];
  const signs: LaidMember[] = [];
  const marks: LaidMember[] = [];
  let y = top + rule.height + s.gap;
  const tellers = truth.tellers.map((teller): LaidTeller => {
    const lines = teller.sentences.map(({ text }) => wordLines(text, room, s.says));
    const words = Math.max(0, ...lines.map((l) => l.length)) * s.line + 2 * h.over;
    const height = Math.max(h.least, words, end + 2 * h.edge);
    const x = s.side + h.head;
    sheet.figures.push(rect("board", s.side, y, wide, height, CORNER));
    if (teller.sentences.length === 0) {
      const none = { x, y, width: 2 * half, height };
      sheet.written.push(...writeLines("words", ["—"], none, s.says, s.line));
    } else says.push({ id: teller.id, box: { x, y, width: 2 * half, height } });
    teller.sentences.forEach(({ key }, i) => {
      const box = { x: x + half * i, y, width: half, height };
      sheet.figures.push(rect("grid", box.x - 0.5, y, 1, height));
      const inner = { x: box.x + h.pad, y, width: room, height };
      sheet.written.push(...writeLines("says", lines[i] as string[], inner, s.says, s.line, true));
      const last = { x: box.x + half - end - h.edge, y: y + (height - end) / 2 };
      const square = { ...last, width: end, height: end };
      says.push({ id: key, box });
      signs.push({ id: key, box: centred(s.badge, square) });
      if (!truth.marks) return;
      sheet.figures.push(rect("mark-square", square.x, square.y, end, end, MARK_CORNER));
      marks.push({ id: key, box: square });
    });
    const laid = layHead(truth, on, teller, { x: s.side, y, width: h.head, height }, sheet);
    y += height + h.gap;
    return laid;
  });
  const bottom = y - h.gap;
  const table = asked ? layCases(truth, on, width, bottom + s.gap, sheet) : null;
  const under = table === null ? bottom : table.box.y + table.box.height;
  return { rule, tellers, says, signs, marks, table, bottom: under };
}
