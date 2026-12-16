// Where Pip's box lies on the stage of line, under the row or the ring, in CSS pixels: a hairline
// across the stage above it, its caption, and its things in lines of cells split by hairlines, each
// cell a thing's target — the option "It cannot be told" in a cell as wide as its words, and a name
// under its picture in a taller cell. Nothing here names the DOM.
import type { Box, Point } from "../frame.js";
import { type Drawn, rect } from "./shapes.js";
import { BOX_THING } from "./thing.js";
import { NAME, NAME_AFTER, NAME_GAP, UNTOLD, untoldCell } from "./words.js";

/** A cell of the box, and the least it narrows to before its caption goes above it. */
export const CELL = 46;
export const LEAST_CELL = 36;
/** The room the caption takes beside the cells, its words ending 10 px before them. */
export const CAPTION = 100;
/** The height of the line of cells, and the room above the hairline, below it and under the box. */
export const BOX_ROW = 40;
export const BOX_GAP = 8;
export const BOX_BOTTOM = 10;
/** How far a thing stands below its cell's top where a name is written under it. */
export const NAMED_TOP = 3;
/** The height of a line of cells where a thing of the box has a name, written under its picture. */
export const NAMED_ROW = NAMED_TOP + BOX_THING + NAME_GAP + NAME + NAME_AFTER;
/** The height of the caption where it stands above the cells. */
export const CAPTION_ROW = 18;
/** How far the box keeps from either side of the stage. */
export const BOX_EDGE = 5;

export interface BoxLaid {
  /** The hairline above the box, across the stage. */
  readonly rule: { readonly y: number; readonly from: number; readonly to: number };
  /** Where the caption's words stand, and whether they end there, beside the cells, or start there, above them. */
  readonly caption: Point & { readonly anchor: "end" | "start" };
  /** Each thing's cell, in the box's order: its target. */
  readonly cells: readonly Box[];
  /** The side a thing of the box is drawn at. */
  readonly size: number;
  /** How far a thing's middle stands above its cell's, to leave room for a name under it. */
  readonly lift: number;
  /** The whole box, round its lines of cells. */
  readonly box: Box;
  /** Where the box's room ends, its bottom. */
  readonly bottom: number;
}

/** A cell of its own width, as the option "It cannot be told" takes: its index in the box and its width. */
export interface Wide {
  readonly index: number;
  readonly width: number;
}

/**
 * Pip's box of a count of things, laid on a stage of a width from a height down: the cells as wide
 * as they fit up to `CELL`, in one line beside the caption while each cell keeps `LEAST_CELL`; else
 * the caption above them, in one line where each still keeps `LEAST_CELL`, or in as many lines as
 * keep each `LEAST_CELL` wide, a line going on to the next where its next cell would pass the
 * stage. A cell `wide` keeps its own width, no wider than the stage, and a box may have several, as
 * the two options in words of a box of logic; a box with names has lines of `NAMED_ROW`; the
 * things `BOX_THING` on their side, smaller only in a cell too narrow for it. A cell whose index
 * `breaks` names starts a line of its own, as the operations of `expr` under its numbers, and the
 * cells are then as wide as keeps the fullest of the lines so cut to that rule.
 */
export function boxLayout(
  count: number,
  width: number,
  top: number,
  wide?: Wide | readonly Wide[],
  named = false,
  breaks: readonly number[] = [],
): BoxLaid {
  const room = Math.max(0, width - 2 * BOX_EDGE);
  const wides = wide === undefined ? [] : "index" in wide ? [wide] : wide;
  const own = new Map(wides.map((w) => [w.index, Math.min(w.width, room)]));
  // The stretches the breaks cut the cells into, each with its cells' own widths and its plain ones.
  const starts = [0, ...breaks.filter((i) => i > 0 && i < count)].sort((a, b) => a - b);
  const stretches = starts.map((from, k) => {
    const to = starts[k + 1] ?? count;
    const owns = [...own].filter(([i]) => i >= from && i < to).map(([, w]) => w);
    return { fixed: owns.reduce((sum, w) => sum + w, 0), plain: to - from - owns.length };
  });
  const fixed = Math.max(...stretches.map((s) => s.fixed));
  // The width of each plain cell where every stretch shares a room among its own; where a stretch
  // has none, a cell's most.
  const share = (stretch: number) =>
    Math.min(...stretches.map((s) => (s.plain === 0 ? CELL : (stretch - s.fixed) / s.plain)));
  const beside = room - CAPTION - fixed >= 0 && share(room - CAPTION) >= LEAST_CELL;
  const oneLine = share(room) >= LEAST_CELL;
  let cell = room / Math.max(1, Math.floor(room / LEAST_CELL));
  if (beside) cell = share(room - CAPTION);
  else if (oneLine) cell = share(room);
  cell = Math.min(CELL, cell);
  const row = named ? NAMED_ROW : BOX_ROW;
  const widths = Array.from({ length: count }, (_, i) => own.get(i) ?? cell);
  // Each cell's line and its place along it, a line going on where its next cell would pass or
  // where a break starts one.
  const placed: { line: number; along: number }[] = [];
  let line = 0;
  let along = 0;
  for (const [i, w] of widths.entries()) {
    if (along > 0 && (along + w > room + 1e-9 || starts.includes(i))) [line, along] = [line + 1, 0];
    placed.push({ line, along });
    along += w;
  }
  const lines = count === 0 ? 0 : line + 1;
  const widest = Math.max(0, ...placed.map((p, i) => p.along + (widths[i] as number)));
  const ruleY = top + BOX_GAP;
  const rowTop = ruleY + BOX_GAP + (beside ? 0 : CAPTION_ROW);
  const left = (width - widest - (beside ? CAPTION : 0)) / 2 + (beside ? CAPTION : 0);
  // Each line centred under the widest by its own width.
  const lineWidth = (n: number) =>
    Math.max(...placed.flatMap((p, i) => (p.line === n ? [p.along + (widths[i] as number)] : [])));
  const cells = placed.map((p, i) => ({
    x: left + (widest - lineWidth(p.line)) / 2 + p.along,
    y: rowTop + p.line * row,
    width: widths[i] as number,
    height: row,
  }));
  return {
    rule: { y: ruleY, from: BOX_EDGE + 7, to: width - BOX_EDGE - 7 },
    caption: beside
      ? { x: left - 10, y: rowTop + row / 2, anchor: "end" }
      : { x: left, y: ruleY + BOX_GAP + CAPTION_ROW / 2 - 2, anchor: "start" },
    cells,
    size: Math.max(0, Math.min(BOX_THING, Math.floor(cell - 4))),
    lift: named ? row / 2 - NAMED_TOP - BOX_THING / 2 : 0,
    box: { x: left, y: rowTop, width: widest, height: lines * row },
    bottom: rowTop + lines * row + BOX_BOTTOM,
  };
}

/** The centre of a box's cell. */
export const cellCentre = (cell: Box): Point => ({
  x: cell.x + cell.width / 2,
  y: cell.y + cell.height / 2,
});

/** Where a thing of the box stands, by its index: its cell's centre, lifted for a name under it. */
export function thingCentre(laid: BoxLaid, index: number): Point {
  const at = cellCentre(laid.cells[index] as Box);
  return { x: at.x, y: at.y - laid.lift };
}

/** Where the name under a thing of the box lies, by the thing's index: its words' middle. */
export function nameCentre(laid: BoxLaid, index: number): Point {
  const at = thingCentre(laid, index);
  return { x: at.x, y: at.y + laid.size / 2 + NAME_GAP + NAME / 2 };
}

/** The width a name under a thing of the box may take, by the thing's index: its cell less 4 px. */
export const nameRoom = (laid: BoxLaid, index: number): number =>
  Math.max(0, (laid.cells[index]?.width ?? 0) - 4);

/**
 * The lines of the option "It cannot be told" in its cell: each line's middle, one under another
 * round the cell's middle, a pixel apart, and the width it may take, the cell less `pad` each side.
 */
export function untoldLines(
  cell: Box,
  words: string,
): readonly { readonly at: Point; readonly text: string; readonly room: number }[] {
  const { lines } = untoldCell(words);
  const at = cellCentre(cell);
  return lines.map((text, k) => ({
    at: { x: at.x, y: at.y + (k - (lines.length - 1) / 2) * (UNTOLD.size + 1) },
    text,
    room: Math.max(0, cell.width - 2 * UNTOLD.pad),
  }));
}

/**
 * The cell of a row of cells — the things of the box, or the ways of the panel under gears — that
 * holds a point on the stage, by its index; none where none does.
 */
export function cellAt(laid: { readonly cells: readonly Box[] }, p: Point): number | undefined {
  const index = laid.cells.findIndex(
    (c) => p.x >= c.x && p.x <= c.x + c.width && p.y >= c.y && p.y <= c.y + c.height,
  );
  return index < 0 ? undefined : index;
}

/**
 * The hairlines of the box as rectangles a pixel wide, of the look given: the rule above it, and
 * one before each cell that follows another on its line, where both are shown. A cell a lesson's
 * step hides, by `shown` of its index, has no hairline of its own: its room stays empty.
 */
export function boxHairs(
  laid: BoxLaid,
  look: string,
  shown: (index: number) => boolean = () => true,
): Drawn[] {
  const { rule } = laid;
  return [
    rect(look, rule.from, rule.y - 0.5, rule.to - rule.from, 1),
    ...laid.cells.flatMap((cell, i) =>
      laid.cells[i - 1]?.y === cell.y && shown(i - 1) && shown(i)
        ? [rect(look, cell.x - 0.5, cell.y + 4, 1, cell.height - 8)]
        : [],
    ),
  ];
}

/**
 * Pip's box as the cells a lesson's step shows lay it, by `shown` of each cell's index: its lines
 * down to the last that holds a cell shown, each with every cell of it — a hidden cell keeps its
 * room, so no cell shown moves —, and its bottom under them; or null where the step shows no cell,
 * so the box, its rule and its caption go and take no room. A line of cells hidden whole at the
 * bottom goes, so the panel grows at its bottom alone once the step shows them.
 */
export function shownBox(laid: BoxLaid, shown: (index: number) => boolean): BoxLaid | null {
  const kept = laid.cells.filter((_, i) => shown(i));
  if (kept.length === 0) return null;
  const end = Math.max(...kept.map((cell) => cell.y + cell.height));
  const cut = laid.box.y + laid.box.height - end;
  return {
    ...laid,
    cells: laid.cells.filter((cell) => cell.y + cell.height <= end),
    box: { ...laid.box, height: laid.box.height - cut },
    bottom: laid.bottom - cut,
  };
}
