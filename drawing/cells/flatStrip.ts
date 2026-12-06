// The strip of arrows under the sheet of the flat panel of cells, worked out with no DOM: where its
// arrows lie, in lines of cells, with ▶ after the last of them, and Pip's box of arrows under them,
// laid as a line's box is; the frame of each arrow's cell, dashed where the learner writes the
// arrow, and the arrows the scene gives; what a state lays — the arrows put, ▶ faded while it would
// play nothing, and the figure on the cell it stands on, Pip's finger where the scene gives it no
// look —; and the strip's parts. The state changes no box here, so a tap moves nothing.
import type { Scene } from "../../kinds/cells/kind.js";
import type { Direction } from "../../kinds/cells/path.js";
import { cellName, type Sheet, type State } from "../../kinds/cells/sheet.js";
import {
  type Item,
  placeOn,
  type StripOptions,
  stripFilled,
  stripWalk,
} from "../../kinds/cells/strip.js";
import type { Box } from "../frame.js";
import { type BoxLaid, boxHairs, boxLayout } from "../line/box.js";
import { circle, type Drawn, path, rect } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { cellThingFigures, inMiddle, type Stamp } from "./flatThings.js";
import { arrowLabel, flatThingName, flatWords, type Language } from "./text.js";

/** The strip a scene plays by its own operation, or undefined where it plays none. */
export const stripOf = (scene: Scene): StripOptions | undefined =>
  scene.operations.find(({ op }) => op.name === "strip")?.options as StripOptions | undefined;

/** The parts of the strip: an arrow by its item's place from 1, ▶, Pip's box, its arrows, the figure. */
export const arrowPart = (at: number): string => `arrow-${at}`;
export const PLAY_PART = "strip-play";
export const BOX_PART = "box";
export const boxArrowPart = (arrow: Direction): string => `box-${arrow}`;
export const FIGURE_PART = "figure";

/** The room before ▶ on its line, and between two lines of the strip, in CSS px. */
export const PLAY_GAP = 8;
export const LINE_GAP = 4;
/** How far the frame of an arrow's cell stands in from the cell, and an arrow from its frame. */
export const FRAME_INSET = 2;
export const ARROW_INSET = 6;
/** The share of its cell's side the finger takes, in the cell's corner. */
export const FINGER_SHARE = 0.55;

/** An item of the strip where it lies: an arrow's one cell, or a frame's, one for each arrow of it. */
export interface LaidItem {
  /** Its place on the strip as the scene writes it, from 1. */
  readonly at: number;
  readonly box: Box;
  readonly cells: readonly Box[];
}

export interface StripLaid {
  readonly items: readonly LaidItem[];
  /** ▶, as large as an arrow's cell. */
  readonly play: Box;
  /** Pip's box of arrows, where the strip has an arrow to fill. */
  readonly box: BoxLaid | null;
  /** Where the strip's room ends. */
  readonly bottom: number;
}

const arrowsOf = (item: Item): readonly (Direction | null)[] =>
  item === null || typeof item === "string" ? [item] : item.arrows;

/**
 * The strip laid on a panel of a width from a height down, an arrow's cell of a side: its items
 * side by side, an item going on to the next line where it would pass the room between the
 * panel's edges, ▶ after the last with a gap, each line centred; Pip's box under them. A cell is
 * narrower than the side asked only where the strip's longest frame would pass the room at it.
 */
export function stripLayout(
  options: StripOptions,
  width: number,
  top: number,
  side: number,
  edge: number,
): StripLaid {
  const room = Math.max(1, width - 2 * edge);
  const longest = Math.max(1, ...options.items.map((item) => arrowsOf(item).length));
  const arrow = Math.max(1, Math.min(side, Math.floor(room / longest)));
  const placed: { readonly line: number; readonly along: number; readonly width: number }[] = [];
  let line = 0;
  let along = 0;
  const put = (wide: number, gap: number): void => {
    if (along > 0 && along + gap + wide > room) [line, along] = [line + 1, 0];
    else if (along > 0) along += gap;
    placed.push({ line, along, width: wide });
    along += wide;
  };
  for (const item of options.items) put(arrowsOf(item).length * arrow, 0);
  put(arrow, PLAY_GAP);
  const lineWidth = (n: number): number =>
    Math.max(...placed.flatMap((p) => (p.line === n ? [p.along + p.width] : [])));
  const boxes = placed.map(
    (p): Box => ({
      x: Math.floor((width - lineWidth(p.line)) / 2) + p.along,
      y: top + p.line * (arrow + LINE_GAP),
      width: p.width,
      height: arrow,
    }),
  );
  const items = options.items.map((item, i): LaidItem => {
    const box = boxes[i] as Box;
    const cells = arrowsOf(item).map((_, k) => ({ ...box, x: box.x + k * arrow, width: arrow }));
    return { at: i + 1, box, cells };
  });
  const under = top + (line + 1) * arrow + line * LINE_GAP;
  const box = options.box === undefined ? null : boxLayout(options.box.length, width, under);
  return { items, play: boxes[boxes.length - 1] as Box, box, bottom: box?.bottom ?? under };
}

// An arrow that points up in the square of 100 by 100, and each direction's turn of its points.
const UP: readonly (readonly [number, number])[] = [
  [50, 12],
  [82, 48],
  [62, 48],
  [62, 88],
  [38, 88],
  [38, 48],
  [18, 48],
];
const TURNED: Readonly<Record<Direction, (x: number, y: number) => readonly [number, number]>> = {
  up: (x, y) => [x, y],
  right: (x, y) => [100 - y, x],
  down: (x, y) => [100 - x, 100 - y],
  left: (x, y) => [y, 100 - x],
};

/** An arrow of a direction as one figure in the square of 100 by 100. */
export function arrowFigure(arrow: Direction): Drawn {
  const points = UP.map(([x, y]) => TURNED[arrow](x, y).join(" "));
  return path("sign", `M${points.join(" L")} Z`);
}

const arrowStamp = (arrow: Direction, cell: Box, side: number, look: string): Stamp => ({
  look,
  box: inMiddle(cell, side),
  figures: [arrowFigure(arrow)],
});

const glyphSide = (cell: Box): number => Math.max(0, cell.width - 2 * ARROW_INSET);

/**
 * What the strip draws that no state changes, back to front: the frame of each arrow's cell,
 * dashed where the arrow is the learner's to write, and the hairlines of Pip's box.
 */
export function stripFigures(options: StripOptions, laid: StripLaid): readonly Drawn[] {
  const frames = laid.items.flatMap((item, i) =>
    item.cells.map((cell) =>
      rect(
        options.items[i] === null ? "strip-cell empty" : "strip-cell",
        cell.x + FRAME_INSET,
        cell.y + FRAME_INSET,
        cell.width - 2 * FRAME_INSET,
        cell.height - 2 * FRAME_INSET,
        cell.width / 6,
      ),
    ),
  );
  return [...frames, ...(laid.box === null ? [] : boxHairs(laid.box, "flat-hair"))];
}

/** The arrows no state changes: those the scene gives on the strip, a frame's too, and Pip's box's. */
export function stripStamps(options: StripOptions, laid: StripLaid): readonly Stamp[] {
  const given = laid.items.flatMap((item, i) =>
    arrowsOf(options.items[i] as Item).flatMap((arrow, k) => {
      const cell = item.cells[k] as Box;
      return arrow === null ? [] : [arrowStamp(arrow, cell, glyphSide(cell), "strip-arrow")];
    }),
  );
  const boxed = (options.box ?? []).map((arrow, i) =>
    arrowStamp(arrow, laid.box?.cells[i] as Box, laid.box?.size ?? 0, "strip-arrow boxed"),
  );
  return [...given, ...boxed];
}

/** Where the strip stands in a state: the cell of its figure, and whether ▶ has an arrow to play. */
export interface StripAt {
  readonly cell: number;
  readonly ready: boolean;
  /** The arrows put on the strip's empty ones, by their places. */
  readonly put: ReadonlyMap<number, Direction>;
}

/**
 * Where a state stands on the strip. The figure stands on the cell it starts on while an arrow is
 * empty, and on a place the rules never reach; ▶ has nothing to play there, nor once every arrow
 * is done.
 */
export function stripAt(sheet: Sheet, options: StripOptions, state: State): StripAt {
  const put = stripFilled(options, state);
  const walk = stripWalk(sheet, options, state);
  const at = walk === undefined ? undefined : placeOn(walk, state);
  if (walk === undefined || at === undefined) return { cell: options.from, ready: false, put };
  return { cell: walk.way[at] as number, ready: at < walk.arrows.length, put };
}

// Pip's finger in the square of 100 by 100: a hand that points up, one outline, and two knuckles.
const FINGER: readonly Drawn[] = [
  path(
    "finger",
    "M40 17 A11 11 0 0 1 62 17 L62 44 L66 44 Q78 44 78 56 L78 80 Q78 94 64 94 L40 94 Q26 94 26 80 L26 68 L19 60 Q13 52 21 48 Q28 45 34 52 L40 58 Z",
  ),
  path("finger-line", "M62 46 L62 60 M51 62 L51 70"),
];

/**
 * The square the figure takes in a cell: a thing's, in the middle, where the scene gives it a look
 * and the cell holds no thing; else the cell's bottom right corner, so that the thing shows.
 */
function figureBox(sheet: Sheet, options: StripOptions, at: number, cell: Box, thing: number): Box {
  if (options.figure !== undefined && !sheet.holds?.has(at)) return inMiddle(cell, thing);
  const side = Math.round(cell.width * FINGER_SHARE);
  return {
    x: cell.x + cell.width - side - 1,
    y: cell.y + cell.height - side - 1,
    width: side,
    height: side,
  };
}

/**
 * What a state lays of the strip, back to front: the arrows put on its empty ones, ▶, and the
 * figure in its cell — the scene's look, at a thing's side on a cell that holds none, or Pip's
 * finger; in the cell's corner over a thing, so that the thing the cell holds still shows.
 */
export function stripShown(
  sheet: Sheet,
  options: StripOptions,
  at: StripAt,
  laid: StripLaid,
  cells: readonly Box[],
  thing: number,
): readonly Stamp[] {
  const put = [...at.put].flatMap(([place, arrow]) => {
    const cell = laid.items[place - 1]?.cells[0];
    return cell === undefined ? [] : [arrowStamp(arrow, cell, glyphSide(cell), "strip-arrow put")];
  });
  const play: Stamp = {
    look: at.ready ? "strip-play" : "strip-play off",
    box: laid.play,
    figures: [circle("button", 50, 50, 44), path("sign", "M40 30 L74 50 L40 70 Z")],
  };
  const on = cells[at.cell];
  const figure: Stamp[] =
    on === undefined
      ? []
      : [
          {
            look: options.figure === undefined ? "flat-figure" : "thing flat-figure",
            box: figureBox(sheet, options, at.cell, on, thing),
            figures: options.figure === undefined ? FINGER : cellThingFigures(options.figure),
          },
        ];
  return [...put, play, ...figure];
}

/**
 * The strip's parts in their order: each item of the strip, ▶, Pip's box and its arrows, and the
 * figure. An arrow's label says its place and what the scene gives there; its look, where the
 * arrow is the learner's to write, the arrow the state put there or that it is empty. The figure's
 * look is the cell it stands on.
 */
export function stripParts(
  sheet: Sheet,
  options: StripOptions,
  at: StripAt,
  laid: StripLaid,
  cells: readonly Box[],
  thing: number,
  lang: Language,
): readonly StagePart[] {
  const w = flatWords(lang);
  const arrows = laid.items.map((item, i): StagePart => {
    const given = options.items[i] ?? null;
    const put = at.put.get(item.at);
    const written = put === undefined ? w.empty : w.arrows[put];
    return {
      id: arrowPart(item.at),
      label: arrowLabel(item.at, given, lang),
      look: given === null ? written : "",
      box: item.box,
    };
  });
  const box: StagePart[] =
    laid.box === null
      ? []
      : [
          { id: BOX_PART, label: w.box, look: "", box: laid.box.box },
          ...(options.box ?? []).map((arrow, i) => ({
            id: boxArrowPart(arrow),
            label: w.arrows[arrow],
            look: "",
            box: laid.box?.cells[i] as Box,
          })),
        ];
  const on = cells[at.cell];
  const figure: StagePart[] =
    on === undefined
      ? []
      : [
          {
            id: FIGURE_PART,
            label: options.figure === undefined ? w.finger : flatThingName(options.figure, lang),
            look: cellName(sheet, at.cell),
            box: figureBox(sheet, options, at.cell, on, thing),
          },
        ];
  return [
    ...arrows,
    { id: PLAY_PART, label: w.play, look: at.ready ? "" : w.idle, box: laid.play },
    ...box,
    ...figure,
  ];
}
