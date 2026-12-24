// The strip of arrows under the sheet of the flat panel of cells, worked out with no DOM: where its
// arrows lie, in lines of cells, with ▶ after the last of them, and the row of options of arrows under them,
// laid as a line's box is; the frame of each arrow's cell, dashed where the learner writes the
// arrow, a frame's bracket round its arrows with its count, and the arrows the scene gives; what a
// state lays — the arrows put, and ▶ faded while it would play nothing —; where its figure stands;
// and the strip's parts. A strip only shown has no ▶ and keeps its room, so that its arrows lie
// where they do once a lesson's step plays the strip; a program of commands alone moves down then,
// by the bar of the learner's undo that comes over the sheet. The state changes no box here, so a tap moves nothing. A row of items is
// laid and drawn here for the strips of a task's options too, flatOptions.ts.
import type { Scene } from "../../kinds/cells/kind.js";
import {
  arrowPart,
  BOX_PART,
  boxPart as boxArrowPart,
  framedPart,
  PLAY_PART,
  runPart,
} from "../../kinds/cells/parts.js";
import type { Direction } from "../../kinds/cells/path.js";
import type { Sheet, State } from "../../kinds/cells/sheet.js";
import {
  type Arrow,
  type Command,
  type Frame,
  type Item,
  placeOn,
  type StripOptions,
  stripFilled,
  stripWalk,
} from "../../kinds/cells/strip.js";
import type { Box } from "../frame.js";
import { type BoxLaid, boxHairs, boxLayout } from "../line/box.js";
import { circle, type Drawn, path, rect, words } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { inMiddle, type Stamp } from "./flatThings.js";
import { arrowLabel, flatWords, framedLabel, type Language, stripWords } from "./text.js";

/** The strip a scene plays by its own operation, or undefined where it plays none. */
export const stripOf = (scene: Scene): StripOptions | undefined =>
  scene.operations.find(({ op }) => op.name === "strip")?.options as StripOptions | undefined;

/**
 * Whether the panel lays the learner's undo and reset over a scene: over a program of commands ▶
 * plays, where a step asks to stop at a place on it and no tap takes a command back. A program
 * only shown keeps no room for them: on a phone the sheet's height is worth more than two scenes
 * that lie alike, and a lesson's step hides ▶ and the bar with their room by the host's taps.
 */
export function undoesCommands(scene: Scene): boolean {
  const strip = stripOf(scene);
  return strip?.faces !== undefined && strip.shown !== true;
}

export { arrowPart, BOX_PART, boxArrowPart, framedPart, PLAY_PART, runPart };

/** The room before ▶ on its line, and between two lines of the strip, in CSS px. */
export const PLAY_GAP = 8;
export const LINE_GAP = 4;
/** How far the frame of an arrow's cell stands in from the cell, and an arrow from its frame. */
export const FRAME_INSET = 2;
export const ARROW_INSET = 6;
/** The share of an arrow's cell a frame's count takes after its arrows, and its type's of the cell. */
export const COUNT_SHARE = 0.6;
export const COUNT_TYPE = 0.34;
/**
 * A run of a frame under it, a square of a target's 24 CSS px, by the brief of the lesson of paths
 * of grade 2; the room between two runs, and between the frame and its runs.
 */
export const RUN = { size: 24, gap: 6, off: 6 } as const;

/**
 * An item of the strip where it lies: an arrow's one cell, or a frame's, one for each arrow of it
 * and after them the room of its count.
 */
export interface LaidItem {
  /** Its place on the strip as the scene writes it, from 1. */
  readonly at: number;
  readonly box: Box;
  readonly cells: readonly Box[];
  /** The room of a frame's count, after its arrows. */
  readonly count?: Box;
  /** The runs of a frame laid under it, the first at the left, where the strip lays them. */
  readonly runs?: readonly Box[];
}

export interface StripLaid {
  readonly items: readonly LaidItem[];
  /** ▶, as large as an arrow's cell: its room alone on a strip only shown. */
  readonly play: Box;
  /** Whether ▶ is laid in its room: never on a strip only shown, which no tap plays. */
  readonly plays: boolean;
  /** The row of options of arrows, where the strip has an arrow to fill. */
  readonly box: BoxLaid | null;
  /** Where the strip's room ends. */
  readonly bottom: number;
}

const frameOf = (item: Item): Frame | undefined =>
  item !== null && typeof item === "object" ? item : undefined;

const arrowsOf = (item: Item): readonly (Arrow | null)[] =>
  item === null || typeof item === "string" ? [item] : item.arrows;

/** How many cells of an arrow an item takes along its line: a frame's arrows and its count's room. */
const cellsWide = (item: Item): number =>
  arrowsOf(item).length + (frameOf(item) === undefined ? 0 : COUNT_SHARE);

/**
 * The side of an arrow's cell of a row of items in a room: the side asked, narrower only where the
 * longest item, a frame with its count, would pass the room at it, with so many cells more beside
 * it on its line, as the letter of an option's row.
 */
export function arrowSide(items: readonly Item[], side: number, room: number, beside = 0): number {
  const longest = Math.max(1, ...items.map(cellsWide));
  return Math.max(1, Math.min(side, Math.floor(room / (longest + beside))));
}

/** How wide the runs of a frame lie in a row under it. */
const runsWidth = (frame: Frame): number => frame.repeat * RUN.size + (frame.repeat - 1) * RUN.gap;

/** How wide an item lies at an arrow's side: its arrows' cells, and a frame's count in whole pixels. */
export const itemWidth = (item: Item, arrow: number): number =>
  arrowsOf(item).length * arrow +
  (frameOf(item) === undefined ? 0 : Math.floor(arrow * COUNT_SHARE));

/** A piece of a row where it lies once the row is broken into lines: its line and how far along. */
export interface Along {
  readonly line: number;
  readonly along: number;
  readonly width: number;
}

/**
 * The pieces of a row, each of a width after a gap, broken into lines of a room: a piece goes on
 * to the next line where it would pass the room, and no gap leads a line.
 */
export function inLines(
  pieces: readonly { readonly width: number; readonly gap: number }[],
  room: number,
): readonly Along[] {
  const placed: Along[] = [];
  let line = 0;
  let along = 0;
  for (const piece of pieces) {
    if (along > 0 && along + piece.gap + piece.width > room) [line, along] = [line + 1, 0];
    else if (along > 0) along += piece.gap;
    placed.push({ line, along, width: piece.width });
    along += piece.width;
  }
  return placed;
}

/** How wide a line of a row broken into lines is. */
export const lineWidth = (placed: readonly Along[], line: number): number =>
  Math.max(0, ...placed.flatMap((p) => (p.line === line ? [p.along + p.width] : [])));

/** An item in its box: a cell of the arrow's side for each of its arrows, then a frame's count. */
export function laidItem(item: Item, at: number, box: Box, arrow: number): LaidItem {
  const cells = arrowsOf(item).map((_, k) => ({ ...box, x: box.x + k * arrow, width: arrow }));
  if (frameOf(item) === undefined) return { at, box, cells };
  const taken = cells.length * arrow;
  return { at, box, cells, count: { ...box, x: box.x + taken, width: box.width - taken } };
}

/**
 * The strip laid on a panel of a width from a height down, an arrow's cell of a side: its items
 * side by side, an item going on to the next line where it would pass the room between the
 * panel's edges, ▶ after the last with a gap, each line centred; the row of options under them. A cell is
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
  const arrow = arrowSide(options.items, side, room);
  // Where the strip lays a frame's runs, the frame takes the room of its runs where they are wider.
  const runsOf = (item: Item): Frame | undefined =>
    options.runs === true ? frameOf(item) : undefined;
  const own = options.items.map((item) => itemWidth(item, arrow));
  const placed = inLines(
    [
      ...options.items.map((item, i) => {
        const frame = runsOf(item);
        const w = own[i] as number;
        // Two frames side by side keep their runs a run's gap apart, so the rows read as two.
        const before = i > 0 && frame !== undefined && runsOf(options.items[i - 1] as Item);
        return {
          width: frame === undefined ? w : Math.max(w, runsWidth(frame)),
          gap: before ? RUN.gap : 0,
        };
      }),
      { width: arrow, gap: PLAY_GAP },
    ],
    room,
  );
  const lines = (placed[placed.length - 1]?.line ?? 0) + 1;
  // A line that holds a frame's runs keeps their room under its arrows.
  const tall = Array.from(
    { length: lines },
    (_, line) =>
      arrow +
      (options.items.some((item, i) => placed[i]?.line === line && runsOf(item) !== undefined)
        ? RUN.off + RUN.size
        : 0),
  );
  const lineTop = (line: number): number =>
    top + tall.slice(0, line).reduce((sum, h) => sum + h + LINE_GAP, 0);
  const boxes = placed.map(
    (p, i): Box => ({
      x:
        Math.floor((width - lineWidth(placed, p.line)) / 2) +
        p.along +
        Math.floor((p.width - (own[i] ?? p.width)) / 2),
      y: lineTop(p.line),
      width: own[i] ?? p.width,
      height: arrow,
    }),
  );
  const items = options.items.map((item, i) => {
    const box = boxes[i] as Box;
    const laid = laidItem(item, i + 1, box, arrow);
    const frame = runsOf(item);
    if (frame === undefined) return laid;
    const left = Math.round(box.x + (box.width - runsWidth(frame)) / 2);
    const runs = Array.from({ length: frame.repeat }, (_, k) => ({
      x: left + k * (RUN.size + RUN.gap),
      y: box.y + arrow + RUN.off,
      width: RUN.size,
      height: RUN.size,
    }));
    return { ...laid, runs };
  });
  const under = lineTop(lines - 1) + (tall[lines - 1] ?? arrow);
  const box = options.box === undefined ? null : boxLayout(options.box.length, width, under);
  return {
    items,
    play: boxes[boxes.length - 1] as Box,
    plays: options.shown !== true,
    box,
    bottom: box?.bottom ?? under,
  };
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

const pointing = (arrow: Direction): string =>
  `M${UP.map(([x, y]) => TURNED[arrow](x, y).join(" ")).join(" L")} Z`;

/** An arrow of a direction as one figure in the square of 100 by 100. */
export const arrowFigure = (arrow: Direction): Drawn => path("sign", pointing(arrow));

// An arrow that goes up and bends to the left, its head at the left, in the square of 100 by 100.
const BENT = [
  ...["M62 92 L86 92 L86 50 Q86 21 57 21 L48 21 L48 7 L14 33 L48 59 L48 45"],
  ...["L55 45 Q62 45 62 52 Z"],
].join(" ");

/**
 * A command of a figure that turns, as one figure in the square of 100 by 100, of the colour and the
 * bend a task's picture and its words give it, "a green arrow", "a bent arrow": a step an arrow up
 * whatever way the figure faces, a turn an arrow that goes up and bends to its side, a turn to the
 * right the left one mirrored. Their looks part them from an arrow of the page, which is in the ink.
 */
export function commandFigure(command: Command): Drawn {
  return command === "step" ? path("command step", pointing("up")) : path("command turn", BENT);
}

/** The figures of an arrow or a command, with the transform of its square where it is mirrored. */
const arrowFigures = (arrow: Arrow): Pick<Stamp, "figures" | "within"> => {
  if (arrow === "step" || arrow === "turn-left") return { figures: [commandFigure(arrow)] };
  if (arrow === "turn-right") {
    return { figures: [commandFigure(arrow)], within: "translate(100 0) scale(-1 1)" };
  }
  return { figures: [arrowFigure(arrow)] };
};

const arrowStamp = (arrow: Arrow, cell: Box, side: number, look: string): Stamp => ({
  look,
  box: inMiddle(cell, side),
  ...arrowFigures(arrow),
});

const glyphSide = (cell: Box): number => Math.max(0, cell.width - 2 * ARROW_INSET);

/** What a frame's count says: how many times its arrows are done. */
export const countSaid = (repeat: number): string => `×${repeat}`;

/**
 * What a row of items draws that no state changes, back to front: a frame's bracket, a band round
 * its arrows and its count, under the frame of each arrow's cell, dashed where the arrow is the
 * learner's to write, and the count after a frame's arrows.
 */
export function itemFigures(items: readonly Item[], laid: readonly LaidItem[]): readonly Drawn[] {
  return laid.flatMap((item, i) => {
    const given = items[i] ?? null;
    const frame = frameOf(given);
    const side = item.cells[0]?.width ?? 0;
    const cells = item.cells.map((cell) =>
      rect(
        given === null ? "strip-cell empty" : "strip-cell",
        cell.x + FRAME_INSET,
        cell.y + FRAME_INSET,
        cell.width - 2 * FRAME_INSET,
        cell.height - 2 * FRAME_INSET,
        cell.width / 6,
      ),
    );
    if (frame === undefined || item.count === undefined) return cells;
    const { box, count } = item;
    // Each run of the frame a small box with its number, under the frame's band.
    const runs = (item.runs ?? []).flatMap((run, k) => [
      rect("strip-run", run.x + 0.5, run.y + 0.5, run.width - 1, run.height - 1, run.width / 4),
      words(
        "strip-count",
        run.x + run.width / 2,
        run.y + run.height / 2,
        Math.round(run.height / 2),
        String(k + 1),
      ),
    ]);
    return [
      rect("strip-frame", box.x + 0.5, box.y + 0.5, box.width - 1, box.height - 1, side / 5),
      ...cells,
      words(
        "strip-count",
        count.x + count.width / 2 - FRAME_INSET / 2,
        count.y + count.height / 2,
        Math.max(8, Math.round(side * COUNT_TYPE)),
        countSaid(frame.repeat),
      ),
      ...runs,
    ];
  });
}

/** The arrows a row of items gives, a frame's too, each in its cell under a class of the look. */
export function itemStamps(
  items: readonly Item[],
  laid: readonly LaidItem[],
  look: string,
): readonly Stamp[] {
  return laid.flatMap((item, i) =>
    arrowsOf(items[i] ?? null).flatMap((arrow, k) => {
      const cell = item.cells[k] as Box;
      return arrow === null ? [] : [arrowStamp(arrow, cell, glyphSide(cell), look)];
    }),
  );
}

/**
 * What the strip draws that no state changes, back to front: its items' figures and the hairlines
 * of the row of options, none beside an arrow a lesson's step hides, by `shown` of its place.
 */
export function stripFigures(
  options: StripOptions,
  laid: StripLaid,
  shown: (index: number) => boolean = () => true,
): readonly Drawn[] {
  return [
    ...itemFigures(options.items, laid.items),
    ...(laid.box === null ? [] : boxHairs(laid.box, "flat-hair", shown)),
  ];
}

/**
 * The arrows no state changes: those the scene gives on the strip, a frame's too, and those of the row of options,
 * but those a lesson's step hides, by `shown` of their places.
 */
export function stripStamps(
  options: StripOptions,
  laid: StripLaid,
  shown: (index: number) => boolean = () => true,
): readonly Stamp[] {
  const box = laid.box;
  const boxed = (options.box ?? []).flatMap((arrow, i) => {
    const cell = box?.cells[i];
    return box === null || cell === undefined || !shown(i)
      ? []
      : [arrowStamp(arrow, cell, box.size, "strip-arrow boxed")];
  });
  return [...itemStamps(options.items, laid.items, "strip-arrow"), ...boxed];
}

/** Where the strip stands in a state: the cell of its figure, and whether ▶ has an arrow to play. */
export interface StripAt {
  readonly cell: number;
  /** The way its figure faces there, on a strip that says which way it starts. */
  readonly faces?: Direction;
  readonly ready: boolean;
  /** The arrows put on the strip's empty ones, by their places. */
  readonly put: ReadonlyMap<number, Arrow>;
}

/**
 * Where a state stands on the strip. The figure stands on the cell it starts on while an arrow is
 * empty, on a place the rules never reach, and on a strip only shown, whatever place a state from
 * outside names; ▶ has nothing to play there, nor once every arrow is done.
 */
export function stripAt(sheet: Sheet, options: StripOptions, state: State): StripAt {
  const put = stripFilled(options, state);
  const walk = options.shown ? undefined : stripWalk(sheet, options, state);
  const at = walk === undefined ? undefined : placeOn(walk, state);
  const facing = (faces: Direction | undefined) => (faces === undefined ? {} : { faces });
  if (walk === undefined || at === undefined) {
    return { cell: options.from, ...facing(options.faces?.[0]), ready: false, put };
  }
  return {
    cell: walk.way[at] as number,
    ...facing(walk.faces?.[at]),
    ready: at < walk.arrows.length,
    put,
  };
}

/**
 * What a state lays of the strip, back to front: the arrows put on its empty ones, and ▶, faded
 * while it would play nothing, and none on a strip only shown.
 */
export function stripShown(at: StripAt, laid: StripLaid): readonly Stamp[] {
  const put = [...at.put].flatMap(([place, arrow]) => {
    const cell = laid.items[place - 1]?.cells[0];
    return cell === undefined ? [] : [arrowStamp(arrow, cell, glyphSide(cell), "strip-arrow put")];
  });
  const play: Stamp = {
    look: at.ready ? "strip-play" : "strip-play off",
    box: laid.play,
    figures: [circle("button", 50, 50, 44), path("sign", "M40 30 L74 50 L40 70 Z")],
  };
  return laid.plays ? [...put, play] : put;
}

/**
 * The strip's parts in their order: each item of the strip, a frame followed by each of its
 * arrows, then ▶ where the strip is played, the row of options and its arrows. An arrow's label says its place and what the scene
 * gives there; its look, where the arrow is the learner's to write, the arrow the state put there
 * or that it is empty. An arrow of a frame is a part by the frame's place and its own, its box its
 * own cell.
 */
export function stripParts(
  options: StripOptions,
  at: StripAt,
  laid: StripLaid,
  lang: Language,
): readonly StagePart[] {
  const w = flatWords(lang);
  const faced = options.faces !== undefined;
  const own = stripWords(lang, faced);
  const arrows = laid.items.flatMap((item, i): StagePart[] => {
    const given = options.items[i] ?? null;
    const put = at.put.get(item.at);
    const written = put === undefined ? w.empty : w.arrows[put];
    const framed = (frameOf(given)?.arrows ?? []).map(
      (arrow, k): StagePart => ({
        id: framedPart(item.at, k + 1),
        label: framedLabel(item.at, k + 1, arrow, lang, faced),
        look: "",
        box: item.cells[k] as Box,
      }),
    );
    const runs = (item.runs ?? []).map(
      (run, k): StagePart => ({
        id: runPart(item.at, k + 1),
        label: w.run(k + 1, item.runs?.length ?? 0, item.at),
        look: "",
        box: run,
      }),
    );
    return [
      {
        id: arrowPart(item.at),
        label: arrowLabel(item.at, given, lang, faced),
        look: given === null ? written : "",
        box: item.box,
      },
      ...framed,
      ...runs,
    ];
  });
  const box: StagePart[] =
    laid.box === null
      ? []
      : [
          { id: BOX_PART, label: w.box, look: "", box: laid.box.box },
          // A box a lesson's step cuts to its lines with an arrow shown has no cell past them.
          ...(options.box ?? []).flatMap((arrow, i) => {
            const cell = laid.box?.cells[i];
            return cell === undefined
              ? []
              : [{ id: boxArrowPart(arrow), label: w.arrows[arrow], look: "", box: cell }];
          }),
        ];
  const play: StagePart[] = laid.plays
    ? [{ id: PLAY_PART, label: own.play, look: at.ready ? "" : own.idle, box: laid.play }]
    : [];
  return [...arrows, ...play, ...box];
}
