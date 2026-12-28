// The lines of a grid on the flat panel of cells, worked out with no DOM: "how many rectangles are
// there?". Every line of the grid stands out of it by an end with its number, the upright ones over
// the grid from the left, the level ones beside it from the top; a tap on an end chooses the line or
// lets it go. Two upright lines and two level ones have the rectangle between them tinted. Under the
// grid the scene may ask two small tables, each pair of upright lines and each pair of level ones
// once, a row for the pairs that begin with one line, and the pair chosen is marked in its table.
import type { Move, Scene } from "../../kinds/cells/kind.js";
import {
  LINES,
  type LinesOptions,
  linesChosen,
  linesOfGrid,
  rectangleOf,
} from "../../kinds/cells/lines.js";
import { PAIRS_PARTS } from "../../kinds/cells/parts.js";
import type { Sheet, State } from "../../kinds/cells/sheet.js";
import type { Device } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { circle, type Drawn, rect, words } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { flatWords, type Language } from "./text.js";

/** The parameters of the scene's lines to choose, where it allows them. */
export const linesIn = (scene: Scene): LinesOptions | undefined =>
  scene.operations.find(({ op }) => op.name === LINES)?.options as LinesOptions | undefined;

/** The sizes of the ends of the lines and of the tables of pairs, in CSS px, on one device. */
interface LinesSizes {
  /** The side of an end's target, its circle as wide, and how far it stands from the grid. */
  readonly end: number;
  readonly off: number;
  readonly type: number;
  /** The most a cell's side is, and the most the grid with its ends and the tables stands tall. */
  readonly cell: number;
  readonly tall: number;
  /** A pair of a table: its most width, its height and its type; and the room of a table's name. */
  readonly pair: number;
  readonly row: number;
  readonly small: number;
  readonly name: number;
  /** The least a table is wide, so that its name fits over it. */
  readonly least: number;
}

/**
 * On a phone six pairs beside six pairs, of a grid of 6 by 6, are 264 wide with 12 between the two
 * tables; an end is a target of 26, and a cell never stands closer than that.
 */
export const LINES_SIZES: Readonly<Record<Device, LinesSizes>> = {
  phone: {
    ...{ end: 26, off: 6, type: 13, cell: 40, tall: 340 },
    ...{ pair: 28, row: 16, small: 10.5, name: 18, least: 90 },
  },
  ipad: {
    ...{ end: 34, off: 8, type: 17, cell: 64, tall: 430 },
    ...{ pair: 44, row: 21, small: 14, name: 24, least: 122 },
  },
};

/** The room between the two tables of pairs. */
const BETWEEN = 12;

/** A cell's side is a multiple of this, in CSS px. */
const STEP = 2;

/** A pair of lines in its table, by their places from 0. */
export interface PairLaid {
  readonly pair: readonly [number, number];
  readonly box: Box;
}

/** A table of the pairs of one kind of line: its part, its room, its name's and its pairs. */
export interface TableLaid {
  readonly kind: "upright" | "level";
  readonly part: string;
  readonly box: Box;
  readonly name: Box;
  readonly pairs: readonly PairLaid[];
}

/** Where the grid, the ends of its lines and the tables lie. */
export interface LinesLaid {
  readonly sizes: LinesSizes;
  readonly side: number;
  readonly sheet: Box;
  /** The end of each line, by the line's name. */
  readonly ends: ReadonlyMap<string, Box>;
  readonly tables: readonly TableLaid[];
  readonly bottom: number;
}

const middleOf = (b: Box): readonly [number, number] => [b.x + b.width / 2, b.y + b.height / 2];

/** The two tables under the grid, side by side, each as wide as its longest row and its name. */
function tablesLaid(
  sheet: Sheet,
  sizes: LinesSizes,
  width: number,
  room: number,
  top: number,
): readonly TableLaid[] {
  const most = Math.floor((room - BETWEEN) / (sheet.cols + sheet.rows));
  const wide = Math.min(sizes.pair, most);
  const slot = (gaps: number) => Math.max(sizes.least, gaps * wide);
  const all = slot(sheet.cols) + slot(sheet.rows) + BETWEEN;
  const left = Math.floor((width - all) / 2);
  const table = (kind: "upright" | "level", gaps: number, from: number): TableLaid => {
    const x = from + (slot(gaps) - gaps * wide) / 2;
    const [name, box] = [
      { x: from, y: top, width: slot(gaps), height: sizes.name },
      { x: from, y: top, width: slot(gaps), height: sizes.name + gaps * sizes.row },
    ];
    // The pairs of a line stand in its row, under the later line's column, so the rows step in.
    const pairs = Array.from({ length: gaps }, (_, a) =>
      Array.from({ length: gaps - a }, (__, k): PairLaid => {
        const b = a + 1 + k;
        const at = { x: x + (b - 1) * wide, y: top + sizes.name + a * sizes.row };
        return { pair: [a, b], box: { ...at, width: wide, height: sizes.row } };
      }),
    ).flat();
    return { kind, part: PAIRS_PARTS[kind], box, name, pairs };
  };
  return [
    table("upright", sheet.cols, left),
    table("level", sheet.rows, left + slot(sheet.cols) + BETWEEN),
  ];
}

/** The grid with the ends of its lines, and the tables where the scene asks them. */
export function linesLayout(
  options: LinesOptions,
  sheet: Sheet,
  width: number,
  on: Device,
  s: { readonly top: number; readonly edge: number; readonly gap: number },
): LinesLaid {
  const sizes = LINES_SIZES[on];
  const { end, off } = sizes;
  const { rows, cols } = sheet;
  const tabled = options.table === true;
  const tables = tabled ? s.gap + sizes.name + Math.max(rows, cols) * sizes.row : 0;
  // An end reaches half its side past the first and the last line.
  const room = width - 2 * s.edge - end - off - end / 2;
  const tall = sizes.tall - s.top - end - off - end / 2 - tables;
  const most = Math.min(sizes.cell, room / cols, tall / rows);
  const side = Math.max(end, Math.floor(most / STEP) * STEP);
  const whole = end + off + cols * side + end / 2;
  const grid: Box = {
    x: Math.floor((width - whole) / 2) + end + off,
    y: s.top + end + off,
    width: cols * side,
    height: rows * side,
  };
  const ends = new Map(
    linesOfGrid(sheet).map((name): [string, Box] => {
      const at = Number(name.slice(1)) * side - end / 2;
      const box = name.startsWith("v")
        ? { x: grid.x + at, y: s.top }
        : { x: grid.x - off - end, y: grid.y + at };
      return [name, { ...box, width: end, height: end }];
    }),
  );
  const foot = grid.y + grid.height + end / 2;
  const laid = tabled ? tablesLaid(sheet, sizes, width, width - 2 * s.edge, foot + s.gap) : [];
  const bottom = Math.max(foot, ...laid.map(({ box }) => box.y + box.height));
  return { sizes, side, sheet: grid, ends, tables: laid, bottom };
}

/** Whether a table's pair is the two lines chosen of its kind. */
const isPair = (pair: readonly [number, number], chosen: readonly number[]): boolean =>
  chosen.length === 2 && chosen[0] === pair[0] && chosen[1] === pair[1];

/** What a state lays under the numbers: the rectangle between four lines, tinted, over the cells. */
export function linesGround(sheet: Sheet, laid: LinesLaid, state: State): readonly Drawn[] {
  const found = rectangleOf(linesChosen(sheet, state));
  if (found === undefined) return [];
  const { side, sheet: grid } = laid;
  return [
    rect(
      "flat-between",
      grid.x + found.left * side,
      grid.y + found.top * side,
      (found.right - found.left) * side,
      (found.bottom - found.top) * side,
    ),
  ];
}

/**
 * What a state lays of the lines: the rectangle, each line chosen drawn thick from its end across
 * the grid, the ends with their numbers, and the tables, the pair chosen marked in each.
 */
export function linesShown(
  sheet: Sheet,
  laid: LinesLaid,
  state: State,
  lang: Language,
): readonly Drawn[] {
  const { sizes, sheet: grid } = laid;
  const w = flatWords(lang).lines;
  const chosen = linesChosen(sheet, state) ?? { upright: [], level: [] };
  const holds = (name: string): boolean =>
    chosen[name.startsWith("v") ? "upright" : "level"].includes(Number(name.slice(1)));
  const ends = [...laid.ends];
  const strokes = ends.map(([name, b]) => {
    const [x, y] = middleOf(b);
    const on = holds(name) ? " chosen" : "";
    const wide = holds(name) ? 4 : 1.5;
    // Two lines chosen meet at a full corner.
    const past = wide / 2;
    // From the end to the grid's far side; a line at rest only joins its end to the grid.
    const far = holds(name);
    return name.startsWith("v")
      ? rect(
          `flat-line${on}`,
          x - wide / 2,
          y,
          wide,
          (far ? grid.y + grid.height + past : grid.y) - y,
        )
      : rect(
          `flat-line${on}`,
          x,
          y - wide / 2,
          (far ? grid.x + grid.width + past : grid.x) - x,
          wide,
        );
  });
  const numbers = ends.flatMap(([name, b]) => {
    const [x, y] = middleOf(b);
    const on = holds(name) ? " chosen" : "";
    return [
      circle(`flat-end${on}`, x, y, sizes.end / 2 - 1),
      words(`flat-end-number${on}`, x, y, sizes.type, String(Number(name.slice(1)) + 1)),
    ];
  });
  const tables = laid.tables.flatMap(({ kind, name, pairs }) => [
    words("flat-pairs-name", ...middleOf(name), sizes.small + 1, w[kind]),
    ...pairs.flatMap(({ pair, box }) => {
      const on = isPair(pair, chosen[kind]);
      const said = `${pair[0] + 1}–${pair[1] + 1}`;
      return [
        ...(on ? [rect("flat-pair chosen", box.x, box.y, box.width, box.height, 4)] : []),
        words(`flat-pair-lines${on ? " chosen" : ""}`, ...middleOf(box), sizes.small, said),
      ];
    }),
  ]);
  return [...linesGround(sheet, laid, state), ...strokes, ...numbers, ...tables];
}

/** What a tap may land on: the end of each line, whose tap chooses it or lets it go. */
export const linesTargets = (
  laid: LinesLaid,
): readonly { readonly id: string; readonly box: Box; readonly plays: Move }[] =>
  [...laid.ends].map(([line, box]) => ({ id: line, box, plays: { [LINES]: { line } } }));

/**
 * The parts after the grid's cells: each line, by its name, its box its end's, its look that it is
 * chosen; and the tables of pairs, each its look the pair chosen.
 */
export function linesParts(
  sheet: Sheet,
  laid: LinesLaid,
  state: State,
  lang: Language,
): readonly StagePart[] {
  const w = flatWords(lang);
  const chosen = linesChosen(sheet, state) ?? { upright: [], level: [] };
  const lines = [...laid.ends].map(([name, box]): StagePart => {
    const kind = name.startsWith("v") ? "upright" : "level";
    const at = Number(name.slice(1));
    return {
      id: name,
      label: w.lines.line(kind, at + 1),
      look: chosen[kind].includes(at) ? w.chosen : "",
      box,
    };
  });
  const tables = laid.tables.map(({ kind, part, box }): StagePart => {
    const [a, b] = chosen[kind];
    return {
      id: part,
      label: w.lines.pairs(kind),
      look: a === undefined || b === undefined ? "" : `${a + 1}–${b + 1}`,
      box,
    };
  });
  return [...lines, ...tables];
}

/** The parts a move of the lines acts on: the line tapped, or every line supposed. */
export function linesMoveParts(
  sheet: Sheet,
  move: Readonly<Record<string, unknown>>,
): readonly string[] {
  const named = Array.isArray(move.suppose) ? move.suppose : [move.line];
  const lines = linesOfGrid(sheet);
  return named.filter((name): name is string => typeof name === "string" && lines.includes(name));
}
