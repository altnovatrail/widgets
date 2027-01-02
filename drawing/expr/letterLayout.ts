// Where the panel of expr lays a scene with a letter, in CSS pixels, from the scene and the width
// alone: the line that says what to do next; the picture; and the row of options. Every box of the
// picture is a number over an expression — what it comes to, and the ones and letters it holds. In a
// row and in a machine the ones and the letters stand one over the other, so that ones add with ones
// along the row and letters with letters; a brick is wide and low, its expression on one line. Of
// two machines each is a line of its own, both starting and both ending under one another, for they
// make one amount. Nothing a state says moves a part.
import { type Card, cardPart } from "../../kinds/expr/chain.js";
import { type Cell, machineOp } from "../../kinds/expr/letter.js";
import type { LetterScene } from "../../kinds/expr/letterScene.js";
import { hiddenBox } from "../../kinds/expr/parts.js";
import { type Device, device } from "../cards/picture.js";
import type { Box, Size } from "../frame.js";
import { type BoxLaid, boxHairs, boxLayout } from "../line/box.js";
import { type Drawn, rect, words } from "../line/shapes.js";
import { arrow, type LaidCard, LONG_CARD, LONGEST_CARD, SIZES } from "./layout.js";

/** The sizes of a picture with a letter on a device, in CSS px. */
export interface LetterSizes {
  /** The line over the picture, its type, and the room under it. */
  readonly line: { readonly height: number; readonly size: number; readonly gap: number };
  /** A box of a row at most, and the room between two. */
  readonly tile: number;
  readonly apart: number;
  /** The number over an expression, and each of the expression's two lines. */
  readonly number: number;
  readonly slot: number;
  /** A brick of a wall at most, its height, and the room between two. */
  readonly brick: { readonly width: number; readonly height: number; readonly apart: number };
  /** A machine's tile, box and arrow at most, and the room between two machines. */
  readonly machine: {
    readonly tile: number;
    readonly op: number;
    readonly arrow: number;
    readonly apart: number;
  };
  /** The type of the numbers, of the expressions and of the sign between two machines' ends. */
  readonly type: { readonly number: number; readonly expr: number; readonly sign: number };
}

export const LETTER: Readonly<Record<Device, LetterSizes>> = {
  phone: {
    line: { height: 22, size: 14, gap: 8 },
    ...{ tile: 46, apart: 5, number: 34, slot: 26 },
    brick: { width: 92, height: 46, apart: 4 },
    machine: { tile: 48, op: 46, arrow: 12, apart: 26 },
    type: { number: 17, expr: 16, sign: 20 },
  },
  ipad: {
    line: { height: 30, size: 18, gap: 12 },
    ...{ tile: 74, apart: 10, number: 46, slot: 36 },
    brick: { width: 140, height: 66, apart: 6 },
    machine: { tile: 78, op: 74, arrow: 26, apart: 34 },
    type: { number: 24, expr: 22, sign: 28 },
  },
};

/** A box of the picture: the whole of it, which a tap lands on, and the rooms of what it says. */
export interface LaidCell {
  readonly id: string;
  readonly cell: Cell;
  readonly box: Box;
  /** What it comes to. */
  readonly number: Box;
  /** Its ones and its letters, one over the other, or the one line both stand on. */
  readonly expr: { readonly ones: Box; readonly letters: Box } | { readonly line: Box };
}

/** A box of a machine, between two tiles. */
export interface LaidOp {
  readonly id: string;
  readonly line: number;
  readonly place: number;
  readonly box: Box;
}

export interface LetterLayout extends Size {
  readonly of: "letter";
  readonly device: Device;
  /** The line of words; none on a child's task, whose touches the host takes. */
  readonly line: Box | null;
  readonly cells: readonly LaidCell[];
  readonly ops: readonly LaidOp[];
  /** Between the last tiles of two machines, where the sign stands that says they are the same. */
  readonly sign: Box | null;
  readonly box: BoxLaid | null;
  readonly cards: readonly LaidCard[];
  /** What no state changes: the arrows of the machines, the hairlines and the cards' numbers. */
  readonly figures: readonly Drawn[];
}

/** A box of a number over an expression of two lines. */
function column(cell: Cell, x: number, y: number, width: number, s: LetterSizes): LaidCell {
  const at = (top: number, height: number): Box => ({ x, y: y + top, width, height });
  return {
    id: cell.id,
    cell,
    box: at(0, s.number + 2 * s.slot),
    number: at(0, s.number),
    expr: { ones: at(s.number, s.slot), letters: at(s.number + s.slot, s.slot) },
  };
}

interface Picture {
  readonly cells: readonly LaidCell[];
  readonly ops: readonly LaidOp[];
  readonly sign: Box | null;
  readonly arrows: readonly Drawn[];
  readonly bottom: number;
}

function inRow(cells: readonly Cell[], left: number, room: number, top: number, s: LetterSizes) {
  const count = cells.length;
  const width = Math.min(s.tile, (room - (count - 1) * s.apart) / count);
  const from = left + (room - count * width - (count - 1) * s.apart) / 2;
  const laid = cells.map((cell, i) => column(cell, from + i * (width + s.apart), top, width, s));
  return { cells: laid, ops: [], sign: null, arrows: [], bottom: top + s.number + 2 * s.slot };
}

function inWall(cells: readonly Cell[], left: number, room: number, top: number, s: LetterSizes) {
  const rows = Math.max(...cells.map(({ line }) => line));
  const { brick } = s;
  const width = Math.min(brick.width, (room - (rows - 1) * brick.apart) / rows);
  const laid = cells.map((cell): LaidCell => {
    const count = rows - cell.line + 1;
    const along = cell.place - 1 - (count - 1) / 2;
    const x = left + room / 2 - width / 2 + along * (width + brick.apart);
    const y = top + (rows - cell.line) * (brick.height + brick.apart);
    const half = brick.height / 2;
    return {
      id: cell.id,
      cell,
      box: { x, y, width, height: brick.height },
      number: { x, y: y + 1, width, height: half },
      expr: { line: { x, y: y + half - 1, width, height: half } },
    };
  });
  const bottom = top + rows * brick.height + (rows - 1) * brick.apart;
  return { cells: laid, ops: [], sign: null, arrows: [], bottom };
}

function inMachines(
  scene: LetterScene,
  left: number,
  room: number,
  top: number,
  s: LetterSizes,
  on: Device,
): Picture {
  const { machine: m } = s;
  const most = Math.max(...scene.ops.map((ops) => ops.length));
  const whole = (most + 1) * m.tile + most * (m.op + 2 * m.arrow);
  const k = Math.min(1, room / whole);
  const [tile, op, gap] = [m.tile * k, m.op * k, m.arrow * k];
  const from = left + (room - whole * k) / 2;
  const end = from + whole * k - tile;
  const tall = s.number + 2 * s.slot;
  const cells: LaidCell[] = [];
  const ops: LaidOp[] = [];
  const arrows: Drawn[] = [];
  const point = (a: number, b: number, y: number) =>
    arrows.push(...arrow(a, b, y, SIZES[on], m.tile));
  scene.ops.forEach((line, i) => {
    const y = top + i * (tall + m.apart);
    // A machine's boxes stand on the middle of what the letter has come to, under the numbers.
    const height = 2 * s.slot - 8;
    const mid = y + s.number + s.slot;
    const own = [...scene.cells.values()].filter((cell) => cell.line === i + 1);
    own.forEach((cell, j) => {
      const last = j === line.length;
      const x = last ? end : from + j * (tile + op + 2 * gap);
      cells.push(column(cell, x, y, tile, s));
      if (last) return;
      const at = { x: x + tile + gap, y: mid - height / 2, width: op, height };
      ops.push({ id: machineOp(i + 1, j + 1), line: i + 1, place: j + 1, box: at });
      point(x + tile, at.x, mid);
      // The last box of a shorter machine has a longer way to the end both share.
      point(at.x + op, j + 1 === line.length ? end : at.x + op + gap, mid);
    });
  });
  const sign = { x: end, y: top + tall, width: tile, height: m.apart };
  return { cells, ops, sign, arrows, bottom: top + 2 * tall + m.apart };
}

/**
 * The panel laid for a scene with a letter at a width. In a lesson the cards a step hides keep their
 * room, as a chain's do; outside one, `closed`, a row of options hidden whole takes none. `hosted`,
 * on a child's task, leaves the line of words out.
 */
export function letterLayout(
  scene: LetterScene,
  width: number,
  hidden: readonly string[] = [],
  closed = false,
  hosted = false,
): LetterLayout {
  const on = device(width);
  const { top: head, side, bottom: foot } = SIZES[on];
  const s = LETTER[on];
  const room = width - 2 * side;
  const line = hosted ? null : { x: side, y: head, width: room, height: s.line.height };
  const top = head + (hosted ? 0 : s.line.height + s.line.gap);
  const all = [...scene.cells.values()];
  const picture =
    scene.form === "row"
      ? inRow(all, side, room, top, s)
      : scene.form === "wall"
        ? inWall(all, side, room, top, s)
        : inMachines(scene, side, room, top, s, on);
  const figures: Drawn[] = [...picture.arrows];
  const gone = hiddenBox(scene.box, hidden);
  const isShown = (i: number) => !gone.whole && !gone.members.has(cardPart(scene.box[i] as Card));
  const longest = Math.max(0, ...scene.box.map((n) => String(n).length));
  const own = longest > 3 ? LONGEST_CARD[on] : LONG_CARD[on];
  const wide = longest < 3 ? [] : scene.box.map((_, index) => ({ index, width: own }));
  const laid =
    scene.box.length === 0 ? null : boxLayout(scene.box.length, width, picture.bottom, wide);
  const box = laid === null || !scene.box.some((_, i) => isShown(i)) ? null : laid;
  const cards: LaidCard[] = [];
  if (box !== null) {
    figures.push(...boxHairs(box, "hair", isShown));
    scene.box.forEach((card, i) => {
      if (!isShown(i)) return;
      const at = box.cells[i] as Box;
      cards.push({ id: cardPart(card), card, box: at });
      const [x, y] = [at.x + at.width / 2, at.y + at.height / 2];
      figures.push(words("card", x, y, SIZES[on].card, String(card)));
    });
  }
  return {
    of: "letter",
    device: on,
    width,
    height: laid === null || (closed && box === null) ? picture.bottom + foot : laid.bottom,
    line,
    cells: picture.cells,
    ops: picture.ops,
    sign: picture.sign,
    box,
    cards,
    figures,
  };
}

/** A frame of the picture, its corners as a chain's tiles have them. */
export const frame = (look: string, { x, y, width, height }: Box, round = 7): Drawn =>
  rect(look, x, y, width, height, round);
