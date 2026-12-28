// The cuts of the flat panel of cells, worked out with no DOM: "which cut shares the cake fairly".
// A task's options that each set a cut lie under the sheet as small copies of it, each with its
// things drawn small, its parts tinted apart, its cut a thick line and its letter under it; a copy
// is its option's part and a tap's target. On the sheet itself the learner cuts a side by a tap
// near it, where the scene allows a cut: each side a cut may part is a target, a band across it,
// and a side cut is a slit through the paper to the table, edged as the sheet is, so the parts it
// makes read as pieces of paper with nothing moved. A part of the sheet laid over another lies
// faded on the sheet where it covers that part the most, the squares left over and left bare
// ringed. The tutor tints the parts of the sheet apart, as it is cut or as an option would cut it.
// No state moves a box here.
import { type CutOptions, cut, cutsOf, partsOf, sidesBetween } from "../../kinds/cells/cut.js";
import type { Scene } from "../../kinds/cells/kind.js";
import { LAY_ON, type LayOn, laidOver, partLaidOn } from "../../kinds/cells/lay.js";
import { chosenOption, optionPart } from "../../kinds/cells/options.js";
import { cellName, type Sheet, type State, wallKey } from "../../kinds/cells/sheet.js";
import { gridSides, type Side, sideCells, sideName } from "../../kinds/cells/side.js";
import { thingPart } from "../../kinds/cells/things.js";
import type { Device } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { type Drawn, path, rect, words } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { optionLetters } from "./flatOptions.js";
import { chosenRing, LETTER_TYPE, overFigures } from "./flatPieces.js";
import { type Stamp, THING_INSET, thingStamps } from "./flatThings.js";
import { wallFigures } from "./flatWalls.js";
import { flatThingName, flatWords, type Language } from "./text.js";

/** An option that sets a cut: its ID, its letter, the sides it cuts, and each cell's part. */
export interface OptionCut {
  readonly id: string;
  readonly letter: string;
  readonly sides: readonly string[];
  /** The part of each cell as the cut leaves the sheet, -1 for a hole. */
  readonly parts: readonly number[];
  /** How many parts the cut leaves. */
  readonly count: number;
}

/**
 * The cuts of a scene's options, in the options' order, where every option sets a cut and no other
 * operation; undefined where the scene has no options or one of them sets anything else.
 */
export function optionCuts(scene: Scene): readonly OptionCut[] | undefined {
  const options = scene.options;
  if (options === undefined) return undefined;
  const letters = optionLetters(options.ids);
  const cuts = options.ids.flatMap((id, i): OptionCut[] => {
    const set = options.sets.get(id);
    const given = set?.get(cut.name) as CutOptions | undefined;
    if (given === undefined || set?.size !== 1) return [];
    const { of, sizes } = partsOf(scene.sheet, new Set(given.sides ?? []));
    const names = sidesBetween(scene.sheet);
    const sides = (given.sides ?? []).flatMap((at) => names[at] ?? []);
    return [{ id, letter: letters[i] as string, sides, parts: of, count: sizes.length }];
  });
  return cuts.length === options.ids.length ? cuts : undefined;
}

/**
 * The sizes of the copies in CSS px, on one device, by the brief of the lesson of cutting: on a
 * phone a cell of 14, so the key's bar, its four cuts in one line 278 wide, each 62 by 64 with its
 * letter, and a statement of four lines fit the sheet above the tutor's panel, and five copies lie three
 * and two; a cell smaller, down to `least`, where that lays them in fewer lines; on an iPad a cell
 * of 28 at most, every copy in one line, its cell smaller where they would pass the room, and in
 * two lines where it would then be under `least`, a phone's cell: five copies of a sheet seven
 * columns wide, at 12 a cell, hid where a cut runs. A program's mark rings a copy, never the pen,
 * so the gaps only keep the copies apart to the eye.
 */
export const COPY_SIZES: Readonly<Record<Device, CopySpacing & { readonly least: number }>> = {
  phone: { cell: 14, least: 11, letter: 16, pad: 3, gap: 10, line: 10 },
  ipad: { cell: 28, least: 14, letter: 20, pad: 8, gap: 20, line: 14, row: true },
};

/**
 * On a phone, the tallest a sheet stands with its copies under it: about what the sheet of paper
 * shows below a statement, so the cuts to choose among are seen with no scroll. Taller, the copies
 * lie beside the sheet, in `columns`, `apart` from it and from each other by `gap`, the two within
 * the panel's sides by `edge`, a copy's cell no smaller than `least`. So a cake of 4 by 4 in
 * cells of 40 has its cuts beside it on a panel of 270 and wider: `app` gives the panel the
 * screen's width less 100, 290 on a phone of 390 and 275 on one of 375.
 */
export const BESIDE = { tall: 230, columns: 2, edge: 4, apart: 6, gap: 4, least: 10 } as const;

/**
 * Where no copy fits beside the sheet and the copies under it make a panel taller than `tall`, about
 * what a phone shows of a task's panel under its statement, the sheet's own cell is smaller, by
 * `step` so that it stays even, down to `least`, whose side is still a target of a finger's 24. So a
 * garden of 5 by 5 with five cuts, 418 high at cells of 40, is 250 at cells of 32 on a panel of 290.
 */
export const SMALLER = { tall: 340, step: 2, least: 32 } as const;

/** The width of a copy's cut, its thick line, as a share of its cell, and the least it is. */
export const CUT_LINE = { share: 0.15, least: 3 } as const;

/** A copy where it lies: its option, the copy's own box, each cell's square, and the part's box. */
export interface LaidCopy {
  readonly cut: OptionCut;
  readonly copy: Box;
  readonly cells: readonly Box[];
  readonly box: Box;
}

export interface CopiesLaid {
  readonly cell: number;
  readonly letter: number;
  /** How far a copy's box stands out of the copy and its letter's room. */
  readonly pad: number;
  readonly copies: readonly LaidCopy[];
  /** Where the copies' room ends. */
  readonly bottom: number;
}

/** How copies of the sheet are spaced: a copy's cell at most, its letter's room, and the gaps. */
export interface CopySpacing {
  readonly cell: number;
  readonly letter: number;
  /** How far a copy's box stands out of the copy and its letter's room. */
  readonly pad: number;
  /** The room between two boxes of a line, and between two lines. */
  readonly gap: number;
  readonly line: number;
  /** Every copy in one line, a copy's cell made smaller where they would pass the room. */
  readonly row?: true;
  /** At least so many copies on a line, one where left out, a copy's cell made smaller for them. */
  readonly columns?: number;
}

/** A copy of the sheet where it lies: what it shows, its own box, each cell's square, its part's box. */
export interface Copy<T> {
  readonly of: T;
  readonly copy: Box;
  readonly cells: readonly Box[];
  readonly box: Box;
}

/** Copies of the sheet laid apart, with their cell, their letter's room and where their room ends. */
export interface Copies<T> {
  readonly cell: number;
  readonly letter: number;
  readonly pad: number;
  readonly copies: readonly Copy<T>[];
  readonly bottom: number;
}

/** The side of a cell at which so many copies fill a line of the room. */
const cellAcross = (
  each: number,
  cols: number,
  room: number,
  { pad, gap }: Pick<CopySpacing, "pad" | "gap">,
): number => Math.floor((room - each * 2 * pad - (each - 1) * gap) / (each * cols));

/**
 * The side of a cell of so many copies of a sheet within a room: the spacing's, or a smaller one
 * where that lays them in fewer lines — the largest that gives the fewest lines a cell no smaller
 * than a floor can give —, so that the copies and the sheet they are told from stand in sight
 * together.
 */
export function fewestLines(
  n: number,
  cols: number,
  room: number,
  spacing: Pick<CopySpacing, "cell" | "pad" | "gap">,
  floor: number,
): number {
  const { cell, pad, gap } = spacing;
  const fits = Math.max(1, Math.floor((room + gap) / (cols * cell + 2 * pad + gap)));
  const lines = Math.ceil(n / fits);
  for (let fewer = 1; fewer < lines; fewer++) {
    const side = cellAcross(Math.ceil(n / fewer), cols, room, spacing);
    if (side >= floor) return side;
  }
  return cell;
}

/**
 * Small copies of the sheet laid on a panel of a width from a height down, within a room: as many
 * on a line as the room holds, the lines as even as that many lines allow — four copies two and
 * two, five three and two —, each line centred; a copy's cell smaller than the spacing's only
 * where one copy would pass the room, or, where the spacing lays them in one line or asks as many
 * columns, where they would.
 */
export function copiesOf<T>(
  items: readonly T[],
  sheet: Pick<Sheet, "rows" | "cols">,
  width: number,
  top: number,
  room: number,
  spacing: CopySpacing,
): Copies<T> {
  const { letter, pad, gap } = spacing;
  const n = Math.max(1, items.length);
  const least = spacing.row === true ? n : (spacing.columns ?? 1);
  const cell = Math.max(1, Math.min(spacing.cell, cellAcross(least, sheet.cols, room, spacing)));
  const [wide, tall] = [sheet.cols * cell, sheet.rows * cell];
  const boxWidth = wide + 2 * pad;
  const boxHeight = tall + letter + 2 * pad;
  const fits = Math.max(1, Math.floor((room + gap) / (boxWidth + gap)));
  const lines = Math.ceil(items.length / fits);
  const each = Math.ceil(items.length / Math.max(1, lines));
  const copies = items.map((of, i): Copy<T> => {
    const [line, at] = [Math.floor(i / each), i % each];
    const inLine = Math.min(each, items.length - line * each);
    const left = Math.floor((width - (inLine * boxWidth + (inLine - 1) * gap)) / 2);
    const box: Box = {
      x: left + at * (boxWidth + gap),
      y: top + line * (boxHeight + spacing.line),
      width: boxWidth,
      height: boxHeight,
    };
    const copy: Box = { x: box.x + pad, y: box.y + pad, width: wide, height: tall };
    const cells = Array.from(
      { length: sheet.rows * sheet.cols },
      (_, c): Box => ({
        x: copy.x + (c % sheet.cols) * cell,
        y: copy.y + Math.floor(c / sheet.cols) * cell,
        width: cell,
        height: cell,
      }),
    );
    return { of, copy, cells, box };
  });
  const bottom = lines === 0 ? top : top + lines * boxHeight + (lines - 1) * spacing.line;
  return { cell, letter, pad, copies, bottom };
}

/**
 * The copies of the options' cuts laid on a panel of a width from a height down, within a room,
 * at the device's sizes and the gaps that keep a loop round one copy off its neighbour.
 */
export function copiesLayout(
  cuts: readonly OptionCut[],
  sheet: Pick<Sheet, "rows" | "cols">,
  width: number,
  top: number,
  room: number,
  on: Device,
): CopiesLaid {
  const sizes = COPY_SIZES[on];
  const { cell, row, ...gaps } = sizes;
  const n = cuts.length;
  if (row !== true) {
    const side = fewestLines(n, sheet.cols, room, sizes, sizes.least);
    return ofCuts(copiesOf(cuts, sheet, width, top, room, { ...gaps, cell: side }));
  }
  const spacing: CopySpacing =
    n > 0 && cellAcross(n, sheet.cols, room, sizes) < sizes.least
      ? { ...gaps, cell, columns: Math.ceil(n / 2) }
      : sizes;
  return ofCuts(copiesOf(cuts, sheet, width, top, room, spacing));
}

/** Copies laid as the options' cuts keep them. */
const ofCuts = (laid: Copies<OptionCut>): CopiesLaid => ({
  ...laid,
  copies: laid.copies.map(({ of, ...rest }) => ({ cut: of, ...rest })),
});

/** The copies beside the sheet: how far from the panel's left the sheet then stands, and they. */
interface CopiesBeside {
  readonly left: number;
  readonly laid: CopiesLaid;
}

/**
 * The copies of the options' cuts laid beside the sheet, at its right, the two centred on the
 * panel, where the sheet as it lies and the copies under it would stand taller than a phone shows
 * under a statement; none on an iPad, where the copies under the sheet stand low enough, and where
 * no cell of the least side fits beside it or the panel would be no lower for it. `under` is the
 * height the copies under the sheet would begin at, and `bottom` the room below them.
 */
function copiesBeside(
  cuts: readonly OptionCut[],
  sheet: Pick<Sheet, "rows" | "cols">,
  laid: { readonly side: number; readonly top: number; readonly under: number },
  width: number,
  room: number,
  bottom: number,
  on: Device,
): CopiesBeside | undefined {
  if (on !== "phone") return undefined;
  const below = copiesLayout(cuts, sheet, width, laid.under, room, on).bottom;
  if (below + bottom <= BESIDE.tall) return undefined;
  const wide = sheet.cols * laid.side;
  const sizes = COPY_SIZES[on];
  const { columns, edge, gap, apart, least } = BESIDE;
  const spacing = { ...sizes, columns, gap };
  const free = width - 2 * edge - wide - apart;
  const cell = Math.min(sizes.cell, cellAcross(columns, sheet.cols, free, spacing));
  if (cell < least) return undefined;
  const across = columns * (sheet.cols * cell + 2 * sizes.pad) + (columns - 1) * gap;
  const beside = copiesOf(cuts, sheet, across, laid.top, across, spacing);
  if (beside.bottom >= below) return undefined;
  const left = Math.floor((width - (wide + apart + across)) / 2);
  const shift = left + wide + apart;
  const right = (box: Box): Box => ({ ...box, x: box.x + shift });
  const copies = beside.copies.map((copy) => ({
    ...copy,
    copy: right(copy.copy),
    cells: copy.cells.map(right),
    box: right(copy.box),
  }));
  return { left, laid: ofCuts({ ...beside, copies }) };
}

/**
 * The copies of the options' cuts beside the sheet and the side of the sheet's cell there: the side
 * it has, or, where none fits beside it so and the copies under it would stand past `SMALLER.tall`,
 * the largest smaller one that leaves them room; none where they lie under the sheet. `top` is where
 * the sheet begins, and `gap` the room between it and the copies under it.
 */
export function sheetBeside(
  cuts: readonly OptionCut[],
  sheet: Pick<Sheet, "rows" | "cols">,
  laid: { readonly side: number; readonly top: number; readonly gap: number },
  width: number,
  room: number,
  bottom: number,
  on: Device,
): (CopiesBeside & { readonly side: number }) | undefined {
  const under = (side: number): number => laid.top + sheet.rows * side + laid.gap;
  const at = (side: number) => {
    const place = { side, top: laid.top, under: under(side) };
    const beside = copiesBeside(cuts, sheet, place, width, room, bottom, on);
    return beside === undefined ? undefined : { ...beside, side };
  };
  const whole = at(laid.side);
  if (whole !== undefined || on !== "phone") return whole;
  const below = copiesLayout(cuts, sheet, width, under(laid.side), room, on).bottom;
  if (below + bottom <= SMALLER.tall) return undefined;
  for (let side = laid.side - SMALLER.step; side >= SMALLER.least; side -= SMALLER.step) {
    const beside = at(side);
    if (beside !== undefined) return beside;
  }
  return undefined;
}

/** How many tones tell a copy's parts apart; a part takes the tone of its place, over again. */
export const TONES = 4;

/** A side between two cells by its name: the band of a width along it on the cells' squares. */
function sideBand(
  sheet: Sheet,
  cells: readonly Box[],
  side: Side,
  wide: number,
  area: Box,
  look: string,
): Drawn | undefined {
  const [a, b] = sideCells(sheet, side);
  const [first, second] = [cells[a ?? -1], cells[b ?? -1]];
  if (first === undefined || second === undefined) return undefined;
  const half = wide / 2;
  // Inside the sheet a band runs half its width past each end, so bands that meet read as one;
  // at the sheet's border it stops flush.
  if (side.vertical) {
    const start = Math.max(area.y, first.y - half);
    const end = Math.min(area.y + area.height, first.y + first.height + half);
    return rect(look, second.x - half, start, wide, end - start);
  }
  const start = Math.max(area.x, first.x - half);
  const end = Math.min(area.x + area.width, first.x + first.width + half);
  return rect(look, start, second.y - half, end - start, wide);
}

/** A side by its name on a sheet; none where the name is not a side between two of its cells. */
const sideNamed = (sheet: Sheet, name: string): Side | undefined =>
  cuttable(sheet).find((side) => sideName(side) === name);

/** The box round cells' squares in reading order. */
const around = (cells: readonly Box[], rows: number, cols: number): Box => {
  const [first, last] = [cells[0], cells[rows * cols - 1]];
  return first === undefined || last === undefined
    ? { x: 0, y: 0, width: 0, height: 0 }
    : {
        x: first.x,
        y: first.y,
        width: last.x + last.width - first.x,
        height: last.y + last.height - first.y,
      };
};

/**
 * What the copies draw that no state changes, back to front: each cell's square but a hole's,
 * tinted by its part, the walls' bands, the cut's thick line on each side it cuts, and the letter
 * under each copy.
 */
export function copiesFigures(sheet: Sheet, laid: CopiesLaid): readonly Drawn[] {
  const wide = Math.max(CUT_LINE.least, Math.round(laid.cell * CUT_LINE.share));
  return laid.copies.flatMap(({ cut: option, copy, cells }) => [
    ...cells.flatMap((box, c) =>
      sheet.holes.has(c)
        ? []
        : [
            rect(
              `flat-copy part-${(option.parts[c] ?? 0) % TONES}`,
              box.x,
              box.y,
              box.width,
              box.height,
            ),
          ],
    ),
    ...wallFigures(sheet, cells, copy),
    ...option.sides.flatMap((name) => {
      const side = sideNamed(sheet, name);
      const band =
        side === undefined ? undefined : sideBand(sheet, cells, side, wide, copy, "flat-copy-cut");
      return band === undefined ? [] : [band];
    }),
    words(
      "flat-piece-name",
      copy.x + copy.width / 2,
      copy.y + copy.height + laid.pad / 2 + laid.letter / 2,
      Math.round(laid.letter * LETTER_TYPE),
      option.letter,
    ),
  ]);
}

/**
 * The side a thing is drawn at in a copy's cell: a seventh of the cell clear on each side, no more
 * than a thing keeps on the sheet, so that on a phone's small copy a strawberry is still told.
 */
export const copyThing = (cell: number): number =>
  Math.max(0, cell - 2 * Math.min(THING_INSET, Math.ceil(cell / 7)));

/** The things of each copy, small in their cells. */
export function copiesStamps(sheet: Sheet, laid: CopiesLaid): readonly Stamp[] {
  return laid.copies.flatMap(({ cells }) => thingStamps(sheet, cells, copyThing(laid.cell)));
}

/** The ring of the option a state has chosen, round its box among the options' boxes. */
export function optionRing(
  scene: Scene,
  state: State,
  boxes: readonly { readonly id: string; readonly box: Box }[],
): readonly Drawn[] {
  const chosen = scene.options === undefined ? undefined : chosenOption(scene.options, state);
  return boxes.flatMap(({ id, box }) => {
    if (id !== chosen) return [];
    const ring = chosenRing(box);
    return [rect("flat-chosen", ring.x, ring.y, ring.width, ring.height, ring.r)];
  });
}

/** What a state lays of the copies: the ring of the option chosen, round its box. */
export const copiesShown = (scene: Scene, state: State, laid: CopiesLaid): readonly Drawn[] =>
  optionRing(
    scene,
    state,
    laid.copies.map(({ cut: option, box }) => ({ id: option.id, box })),
  );

/**
 * The copies' parts, in their order: each the part a key names, "option-<id>", its box its copy
 * and its letter, its label its letter and how many parts its cut leaves, its look that it is
 * chosen and that the tutor shows it the answer, where the option named the answer is it.
 */
export function copiesParts(
  scene: Scene,
  state: State,
  laid: CopiesLaid,
  lang: Language,
  answer?: string,
): readonly StagePart[] {
  const w = flatWords(lang);
  const chosen = scene.options === undefined ? undefined : chosenOption(scene.options, state);
  return laid.copies.map(({ cut: option, box }) => ({
    id: optionPart(option.id),
    label: w.cutOption(option.letter, option.count),
    look: [
      ...(option.id === chosen ? [w.chosen] : []),
      ...(option.id === answer ? [w.answer] : []),
    ].join(", "),
    box,
  }));
}

// The sides a cut may part, for each sheet: a sheet never changes once read.
const cuttableBySheet = new WeakMap<Sheet, readonly Side[]>();

/**
 * The sides a cut may part, in the kind's order: each between two cells of the sheet, neither a
 * hole, with no wall on it.
 */
function cuttable(sheet: Sheet): readonly Side[] {
  let found = cuttableBySheet.get(sheet);
  if (found === undefined) {
    found = gridSides(sheet).filter((side) => {
      const [a, b] = sideCells(sheet, side);
      return (
        a !== undefined &&
        b !== undefined &&
        !sheet.holes.has(a) &&
        !sheet.holes.has(b) &&
        !sheet.walls.has(wallKey(a, b))
      );
    });
    cuttableBySheet.set(sheet, found);
  }
  return found;
}

/** Whether the scene allows the learner a cut of its own: a sketch, or a cut a goal reads. */
export const cuts = (scene: Scene): boolean =>
  scene.operations.some(({ op }) => op.name === cut.name);

/**
 * How wide a side's target is, across it, at most: a square of 24 CSS px about its middle reaches
 * 12 to either side, and on a cell of 40 the middle 16 is left to no side. A cell of 32, the least
 * a sheet takes for its copies to lie beside it, still has it and a middle of 8; on a smaller cell
 * the band is that share of it, so that its middle stays no side's.
 */
export const SIDE_REACH = 24;
export const SIDE_SHARE = 0.75;

/** A side a tap cuts, by its name, with the band across it that takes the tap. */
export interface SideAt {
  readonly name: string;
  readonly cells: readonly [string, string];
  readonly box: Box;
}

/**
 * The sides a tap cuts on the sheet, in the kind's order, where the scene allows a cut: each that
 * a cut may part, its target the band across it, as long as the side and reaching half the band's
 * width into each cell. None where the scene allows no cut.
 */
export function sidesAt(scene: Scene, cells: readonly Box[]): readonly SideAt[] {
  if (!cuts(scene)) return [];
  const { sheet } = scene;
  const reach = Math.min(SIDE_REACH, Math.floor((cells[0]?.width ?? 0) * SIDE_SHARE));
  const half = reach / 2;
  return cuttable(sheet).flatMap((side): SideAt[] => {
    const [a, b] = sideCells(sheet, side) as [number, number];
    const [first, second] = [cells[a], cells[b]];
    if (first === undefined || second === undefined) return [];
    const box: Box = side.vertical
      ? { x: second.x - half, y: first.y, width: reach, height: first.height }
      : { x: first.x, y: second.y - half, width: first.width, height: reach };
    return [{ name: sideName(side), cells: [cellName(sheet, a), cellName(sheet, b)], box }];
  });
}

/** A side a tap has just cut or mended, and when, by a clock in ms. */
export interface SideTapped {
  readonly side: string;
  readonly at: number;
}

/**
 * How long after a tap on a side a second one there is taken for the same touch, in ms: a finger
 * that bounces, or a child's double tap, would cut the side and mend it at once.
 */
export const SIDE_REST = 300;

/** Whether a tap on a side is the bounce of the tap before, on the same side just now. */
export const bounced = (last: SideTapped | undefined, side: string, now: number): boolean =>
  last?.side === side && now - last.at < SIDE_REST;

/** The sides a state has cut, by their names; none where its cuts are none the rules make. */
export function sidesCut(sheet: Sheet, state: State): readonly string[] {
  return cutsOf(sheet, state) === undefined ? [] : (state.cut as readonly string[]);
}

/** The width of a slit, as a share of a cell's side, and the least it is. */
export const SLIT = { share: 0.1, least: 3 } as const;

/**
 * The slits of the sides a state has cut on the sheet: each a gap of the table's tone along its
 * side, edged as the sheet is, the edges of every slit under the gaps of all, so slits that meet at
 * a node join with no edge across them.
 */
export function slitFigures(sheet: Sheet, state: State, cells: readonly Box[]): readonly Drawn[] {
  const area = around(cells, sheet.rows, sheet.cols);
  const side = cells[0]?.width ?? 0;
  const wide = Math.max(SLIT.least, Math.round(side * SLIT.share));
  const gaps = sidesCut(sheet, state).flatMap((name) => {
    const at = sideNamed(sheet, name);
    const band = at === undefined ? undefined : sideBand(sheet, cells, at, wide, area, "flat-slit");
    return band?.el === "rect" ? [band] : [];
  });
  const edges = gaps.flatMap((gap) => {
    if (gap.el !== "rect") return [];
    const { x, y, width, height } = gap;
    // The edges run along the slit's length, never across its ends.
    const d =
      width < height
        ? `M${x} ${y}V${y + height}M${x + width} ${y}V${y + height}`
        : `M${x} ${y}H${x + width}M${x} ${y + height}H${x + width}`;
    return [path("flat-slit-edge", d)];
  });
  return [...edges, ...gaps];
}

/**
 * The sides' parts, in their order: each by its name, its label its two cells, its look that it is
 * cut.
 */
export function sidesParts(
  scene: Scene,
  state: State,
  cells: readonly Box[],
  lang: Language,
): readonly StagePart[] {
  const w = flatWords(lang);
  const cut = new Set(sidesCut(scene.sheet, state));
  return sidesAt(scene, cells).map(({ name, cells: [a, b], box }) => ({
    id: name,
    label: w.side(a, b),
    look: cut.has(name) ? w.cut : "",
    box,
  }));
}

/** What the scene's `lay_on` reads where it lays the parts of its sheet; none for pieces. */
function partsLaid(scene: Scene): LayOn | undefined {
  const options = scene.operations.find(({ op }) => op.name === LAY_ON)?.options as
    | LayOn
    | undefined;
  return options?.parts === undefined ? undefined : options;
}

/**
 * A part of the sheet a state lays over another: faded where it covers that part the most, its
 * edge dashed, each square left over and each left bare ringed; nothing where it lays none.
 */
export function partOverFigures(
  scene: Scene,
  state: State,
  cells: readonly Box[],
): readonly Drawn[] {
  const options = partsLaid(scene);
  const lay = options === undefined ? undefined : laidOver(scene.sheet, options, state);
  const corner = cells[0];
  if (lay === undefined || corner === undefined) return [];
  return overFigures(
    { piece: "flat-over", ring: "flat-left" },
    lay,
    { x: corner.x, y: corner.y },
    corner.width,
  );
}

/**
 * The look of the thing that names the part a state lays over another: what it is laid over, by
 * the other part's thing; none where the state lays no part.
 */
export function partLaidLook(
  scene: Scene,
  state: State,
  lang: Language,
): ReadonlyMap<string, string> {
  const options = partsLaid(scene);
  const laid = options === undefined ? undefined : partLaidOn(scene.sheet, options, state);
  const under = laid === undefined ? undefined : scene.sheet.things?.get(laid.on);
  if (laid === undefined || under === undefined) return new Map();
  return new Map([[thingPart(laid.part), flatWords(lang).laidOn(flatThingName(under, lang))]]);
}

/**
 * What the tutor shows of the parts of the sheet, which the cells under it say: the part of each
 * cell, -1 for a hole, each part tinted in a tone of its own.
 */
export interface CutsTold {
  readonly tints?: readonly number[];
}

/**
 * The parts of the sheet the tutor tints, the child's "colour each piece", or why there is nothing
 * to tint: as the state's cuts, the walls and the holes leave the sheet, or, an option named, as
 * that option's cut would leave it, its cut not made. Refused on the table, where no part is drawn,
 * `not-seen-flat`; for an option the scene lacks or whose cut the panel lays no copy of,
 * `not-an-option`; where the sheet left is one part, `nothing-to-show`; and where it is more parts
 * than there are tints, which would tint two parts alike, `too-many-parts`. No count is said.
 */
export function partsShown(scene: Scene, state: State, option?: unknown): CutsTold | string {
  if (scene.view !== "flat") return "not-seen-flat";
  let laid: { readonly tints: readonly number[]; readonly count: number };
  if (option === undefined) {
    const { of, sizes } = partsOf(scene.sheet, cutsOf(scene.sheet, state) ?? new Set<number>());
    laid = { tints: of, count: sizes.length };
  } else {
    const named = optionCuts(scene)?.find((cut) => cut.id === option);
    if (named === undefined) return "not-an-option";
    laid = { tints: named.parts, count: named.count };
  }
  if (laid.count < 2) return "nothing-to-show";
  return laid.count > TINTS ? "too-many-parts" : { tints: laid.tints };
}

/**
 * How many tones tell the parts of the sheet apart, each part its own, so that the child counts
 * the colours: the copies' four and four more.
 */
export const TINTS = 8;

/** The tint of each cell of the sheet by its part, each part its own tone; none on a hole. */
export function tintFigures(tints: readonly number[], cells: readonly Box[]): readonly Drawn[] {
  return tints.flatMap((part, c) => {
    const box = cells[c];
    return part < 0 || box === undefined
      ? []
      : [rect(`flat-tint part-${part}`, box.x, box.y, box.width, box.height)];
  });
}
