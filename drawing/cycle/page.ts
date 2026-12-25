// Where the panel of cycle lays a month's page or a strip of dates, in CSS pixels, from the scene
// and the width alone. A page heads its seven columns with the days' short names, a "?" over each
// name hidden, and lays its dates under them in rows of weeks, the 1st under its day; a strip lays
// its dates in one row on an iPad and in rows of seven on a phone, with no heading. A date is a
// cell: the room of the peg and of a hop's number along its top, and under it the date's number,
// with its mark's picture beside it; a colour fills the cell; a blot hides the number; the date
// asked is a "?". Under the dates, where the scene plays the hop, the buttons «−1», «+1» and «+7»;
// their room is kept where it plays the hop or asks something, so that a lesson's steps of the pen,
// laid with no hop, lay every date where its step of taps does. The state changes nothing here:
// where the peg stands and the hops' trail are pageShowing.ts's. Two pages alone lay their dates by
// the state, in a room no state changes: one whose 1st a learner lays, its headings tiles to tap
// and its cells empty until then, the dates then following the 1st; and one whose month may be
// supposed of another length, its dates past that length, or past the month's own, in the paint of
// a supposition that fails. Nothing here names the DOM.

import {
  datePart,
  headPart,
  type Mark,
  type Page,
  placeOf,
  weekPart,
} from "../../kinds/cycle/page.js";
import { firstOf, lengthSupposed, pageStart } from "../../kinds/cycle/pagePlay.js";
import type { PageScene } from "../../kinds/cycle/pageScene.js";
import type { Day } from "../../kinds/cycle/wheel.js";
import { type Device, device, reckon } from "../cards/picture.js";
import { inMiddle, type Stamp } from "../cells/flatThings.js";
import type { Box, Point } from "../frame.js";
import { PICTURES } from "../line/pictures.js";
import { circle, type Drawn, path, rect, words } from "../line/shapes.js";
import { BUTTON, EDGE, type PanelPart, TARGET } from "./layout.js";
import { dateLabel, headLabel, type Language, weekLabel } from "./text.js";
import { buttonFigures, buttonsAt, type WheelLayout } from "./wheel.js";

/**
 * The page of the lesson's brief: on a phone seven columns of 40 by 32 CSS px under headings 24
 * high, the page 280 wide; on an iPad, at the test host's 640, columns 64 wide and all of it as
 * much larger. A strip's dates are the page's cells.
 */
export const PAGE_SIZES: Readonly<
  Record<
    Device,
    {
      readonly column: number;
      readonly row: number;
      readonly heading: number;
      readonly top: number;
      readonly under: number;
    }
  >
> = {
  phone: { column: 40, row: 32, heading: 24, top: 8, under: 8 },
  ipad: { column: 64, row: 51.2, heading: 38.4, top: 12, under: 12 },
};

/** The columns of a page, and the dates of a line of a strip on a phone. */
export const COLUMNS = 7;

/**
 * The shares of a date's cell height its figures are laid by: the peg and a hop's number along the
 * cell's top, the peg at the left and the number at the right, each `inset` from the cell's sides;
 * the date's number, a picture beside it and a blot in its place lower down, so that the top's two
 * never meet them and stay readable on a date under a blot. A heading's name is written at half the
 * heading's height.
 */
export const CELL = {
  inset: 0.06,
  peg: 0.36,
  hop: 0.3,
  number: { y: 0.64, size: 0.42 },
  beside: { x: 0.28, size: 0.38 },
  picture: { x: 0.76, side: 0.46 },
  blot: { y: 0.7, side: 0.56 },
  heading: 0.5,
} as const;

/** A date where the page lays it: its cell, where its number is written and what the cell shows. */
export interface LaidDate {
  readonly date: number;
  readonly box: Box;
  /** The middle of the date's number or a "?", and its size: smaller beside a picture. */
  readonly number: Point;
  readonly size: number;
  readonly mark: Mark | null;
  readonly blot: boolean;
  readonly asked: boolean;
  /** What a month supposed of another length does to the date: it is left out, or is no date of it. */
  readonly off: "missing" | "extra" | null;
}

/** A column's heading: its day, its box, and whether its name is hidden behind a "?". */
export interface LaidHead {
  readonly day: Day;
  readonly column: number;
  readonly box: Box;
  readonly hidden: boolean;
  /** The size its name is written at, within its box. */
  readonly size: number;
  /** Where a tap lays the 1st under the day: the heading and the cell under it; null where none does. */
  readonly tile: Box | null;
  /** Whether a learner laid the 1st under it. */
  readonly begun: boolean;
}

/** What a state lays of a page's dates: the day the 1st stands under, and the days supposed. */
export interface Laying {
  readonly first: string | null;
  readonly supposed: number | null;
}

const layingOf = (scene: PageScene, state: unknown): Laying => ({
  first: firstOf(scene, state),
  supposed: lengthSupposed(scene, state),
});

export interface PageLayout {
  readonly device: Device;
  readonly width: number;
  readonly height: number;
  readonly mode: PageScene["mode"];
  /** Whether the host takes the touches, and the panel lays nothing to tap. */
  readonly hosted: boolean;
  /** A date's cell, the peg's size across and the size a hop's number is written at. */
  readonly cell: { readonly width: number; readonly height: number };
  readonly peg: number;
  readonly hopSize: number;
  readonly heads: readonly LaidHead[];
  readonly dates: readonly LaidDate[];
  /** The dates a month supposed longer lays past its own, which are no parts. */
  readonly extra: readonly LaidDate[];
  /** A page's rows of weeks, from 1 at the top, each across the seven columns; none on a strip. */
  readonly weeks: readonly { readonly week: number; readonly box: Box }[];
  /** The buttons drawn, where the scene plays the hop. */
  readonly buttons: WheelLayout["buttons"];
  /** What no state changes, in the order it is laid: the cells, the numbers, the headings, the buttons. */
  readonly figures: readonly Drawn[];
  /** The marks' pictures and the blots, each scaled to its square, laid over the figures. */
  readonly stamps: readonly Stamp[];
}

/**
 * Whether the panel keeps the buttons' room: the scene hops, or asks a day or a date; where the 1st
 * is laid by the headings no step has buttons.
 */
export const pageKeepsRoom = (scene: PageScene): boolean =>
  !scene.begins && (scene.hop !== null || scene.goal !== null);

/** An ink blot in a square of 100 by 100: a round splash wider than high, with two drops. */
const BLOT: readonly Drawn[] = [
  path(
    "blot-ink",
    "M50 16 Q66 8 74 22 Q94 22 88 42 Q100 58 84 68 Q84 88 62 82 Q50 96 38 82 Q16 88 16 68 Q0 56 14 42 Q8 22 28 22 Q36 8 50 16 Z",
  ),
  circle("blot-ink", 92, 86, 4),
  circle("blot-ink", 8, 84, 3),
];

/** Where a date stands among a strip's or a page's cells: its column and its line, from 0. */
function placeIn(page: Page, strip: boolean, perLine: number, date: number) {
  if (!strip) {
    const { column, week } = placeOf(page, date);
    return { column, line: week - 1 };
  }
  const i = date - page.first;
  return { column: i % perLine, line: Math.floor(i / perLine) };
}

/** A date of the page in its cell, with what it shows. */
function dateIn(page: Page, date: number, box: Box, supposed: number | null): LaidDate {
  const left = supposed !== null && date > supposed;
  const mark = page.marks.find((m) => m.date === date) ?? null;
  const pictured = mark !== null && "picture" in mark;
  const h = box.height;
  return {
    date,
    box,
    number: {
      x: box.x + box.width * (pictured ? CELL.beside.x : 0.5),
      y: box.y + h * CELL.number.y,
    },
    size: h * (pictured ? CELL.beside.size : CELL.number.size),
    mark,
    blot: page.blots.includes(date),
    asked: page.ask === date,
    off: date > page.last ? "extra" : left ? "missing" : null,
  };
}

/** What a date lays that no state changes: its cell, its colour, its number or "?". */
function dateFigures(d: LaidDate): Drawn[] {
  const { box, size } = d;
  const color = d.mark !== null && "color" in d.mark ? d.mark.color : null;
  const filled =
    color === null
      ? []
      : [rect(`date-fill ${color}`, box.x + 1, box.y + 1, box.width - 2, box.height - 2, 2)];
  // A number on a colour is written in the paint that stands out on it.
  const painted = color === null ? "date-number" : `date-number on-${color}`;
  const number = d.off === null ? painted : `date-number ${d.off}`;
  const written = d.blot
    ? []
    : [
        d.asked
          ? words("date-asked", d.number.x, d.number.y, size, "?")
          : words(number, d.number.x, d.number.y, size, String(d.date)),
      ];
  const edge =
    d.off === null
      ? []
      : [rect(`date-off ${d.off}`, box.x + 1.5, box.y + 1.5, box.width - 3, box.height - 3, 3)];
  return [rect("date", box.x, box.y, box.width, box.height, 0), ...filled, ...edge, ...written];
}

/** What a date lays scaled to a square: its mark's picture beside its number, or a blot over it. */
function dateStamps(d: LaidDate): Stamp[] {
  const { box } = d;
  const h = box.height;
  const stamps: Stamp[] = [];
  if (d.mark !== null && "picture" in d.mark) {
    const side = h * CELL.picture.side;
    const at = { x: box.x + box.width * CELL.picture.x, y: box.y + h * CELL.number.y };
    stamps.push({
      look: "thing",
      box: { x: at.x - side / 2, y: at.y - side / 2, width: side, height: side },
      figures: PICTURES[d.mark.picture],
    });
  }
  if (d.blot) {
    const side = h * CELL.blot.side;
    const middle = inMiddle({ ...box, y: box.y + h * CELL.blot.y - h / 2 }, side);
    stamps.push({ look: "blot", box: middle, figures: BLOT });
  }
  return stamps;
}

/** The room between two tiles to tap, half of it on each side of a heading. */
const TILE_GAP = 2;

/** Where a tap lays the 1st: a heading with the cell under it, no narrower than a finger needs. */
function tileAt(
  x: number,
  y: number,
  cell: { readonly width: number; readonly height: number },
  heading: number,
): Box {
  const width = Math.max(Math.min(TARGET, cell.width), cell.width - 2 * TILE_GAP);
  return { x: x + (cell.width - width) / 2, y, width, height: heading + cell.height };
}

/** A heading's look of a button: a plate in its own box, over the cell the tap takes too. */
const headTile = (h: LaidHead): Drawn => {
  const tile = h.tile as Box;
  return rect("button", tile.x, h.box.y, tile.width, h.box.height - TILE_GAP, 6);
};

/**
 * The panel laid for a page's or a strip's scene at a width: the brief's sizes where the panel
 * holds them, and all of it smaller by one share where it does not; a strip on an iPad in one row
 * of cells as wide as the panel holds, at most a page's columns. `hosted`, on a child's task whose
 * touches the host takes, neither the buttons nor their room is laid. The dates stand as the state
 * lays them, or as they start; the panel's room is the same for every state.
 */
export function pageLayout(
  scene: PageScene,
  width: number,
  hosted = false,
  laying: Laying = layingOf(scene, pageStart(scene)),
): PageLayout {
  const on = device(width);
  const sizes = PAGE_SIZES[on];
  // The page with its 1st where the state lays it, which every date's place follows.
  const page: Page = { ...scene.page, firstDay: laying.first };
  const strip = scene.mode === "strip";
  const count = page.last - page.first + 1;
  const perLine = strip && on === "ipad" ? count : COLUMNS;
  const room = width - 2 * EDGE;
  const share = Math.max(0.01, Math.min(1, room / (perLine * sizes.column)));
  const cell = { width: sizes.column * share, height: sizes.row * share };
  const tiled = scene.begins && !hosted;
  const lines = strip ? Math.ceil(count / perLine) : scene.weeks;
  const across = Math.min(count, perLine) * cell.width;
  const left = (width - (strip ? across : COLUMNS * cell.width)) / 2;
  const heading = strip ? 0 : sizes.heading * share;
  const top = sizes.top + heading;
  const heads: LaidHead[] = strip
    ? []
    : (page.days ?? []).map((day, column) => {
        const hidden = page.askDays.includes(day.id);
        const text = hidden ? "?" : day.short;
        return {
          day,
          column,
          box: { x: left + column * cell.width, y: sizes.top, width: cell.width, height: heading },
          hidden,
          size: Math.min(heading * CELL.heading, (cell.width - 4 * share) / reckon(text)),
          tile: tiled ? tileAt(left + column * cell.width, sizes.top, cell, heading) : null,
          begun: scene.begins && day.id === laying.first,
        };
      });
  const last = Math.max(page.last, laying.supposed ?? 0);
  const all: LaidDate[] = [];
  for (let date = page.first; date <= last; date++) {
    // A page whose 1st is laid under no day has no place for a date.
    if (!strip && laying.first === null) break;
    const { column, line } = placeIn(page, strip, perLine, date);
    const box = { x: left + column * cell.width, y: top + line * cell.height, ...cell };
    all.push(dateIn(page, date, box, laying.supposed));
  }
  const dates = all.filter((d) => d.date <= page.last);
  const extra = all.filter((d) => d.date > page.last);
  const weeks = strip
    ? []
    : Array.from({ length: lines }, (_, i) => ({
        week: i + 1,
        box: {
          x: left,
          y: top + i * cell.height,
          width: COLUMNS * cell.width,
          height: cell.height,
        },
      }));
  let bottom = top + lines * cell.height;
  const buttonsY = bottom + sizes.under;
  if (!hosted && pageKeepsRoom(scene)) bottom = buttonsY + BUTTON.height;
  const buttons = hosted ? [] : buttonsAt(scene, width, buttonsY);
  // The cells a page keeps for the dates wherever its 1st is laid.
  const blanks = scene.begins
    ? weeks.flatMap(({ box }) =>
        heads.map((h) => rect("date blank", h.box.x, box.y, cell.width, cell.height, 0)),
      )
    : [];
  const figures: Drawn[] = [
    ...blanks,
    ...all.flatMap(dateFigures),
    ...heads.flatMap((h) => (h.tile === null ? [] : [headTile(h)])),
    ...heads.map((h) =>
      words(
        h.hidden ? "head head-asked" : h.tile === null ? "head" : "head head-face",
        h.box.x + h.box.width / 2,
        h.box.y + h.box.height / 2,
        h.size,
        h.hidden ? "?" : h.day.short,
      ),
    ),
    ...buttonFigures(buttons),
  ];
  return {
    device: on,
    width,
    height: bottom + sizes.top,
    mode: scene.mode,
    hosted,
    cell,
    peg: cell.height * CELL.peg,
    hopSize: cell.height * CELL.hop,
    heads,
    dates,
    extra,
    weeks,
    buttons,
    figures,
    stamps: dates.flatMap(dateStamps),
  };
}

/**
 * The panel of a page as a state lays its dates, in the room the layout keeps: another layout only
 * where a learner lays the 1st or the month may be supposed of another length.
 */
export const pageAt = (scene: PageScene, l: PageLayout, state: unknown): PageLayout =>
  scene.begins || scene.supposes ? pageLayout(scene, l.width, l.hosted, layingOf(scene, state)) : l;

/** Whether a panel's layout is a page's or a strip's. */
export const laysPage = (l: object): l is PageLayout => "dates" in l;

/** A date of a layout by its number. */
export const laidDate = (l: PageLayout, date: number): LaidDate =>
  l.dates.find((d) => d.date === date) as LaidDate;

/** The box of the peg on a date: a disc at the left of the cell's top. */
export function datePegBox(l: PageLayout, date: number): Box {
  const { box } = laidDate(l, date);
  const inset = box.height * CELL.inset;
  return { x: box.x + inset, y: box.y + inset, width: l.peg, height: l.peg };
}

/** The box of a hop's number on a date: at the right of the cell's top. */
export function dateHopBox(l: PageLayout, date: number, text: string): Box {
  const { box } = laidDate(l, date);
  const inset = box.height * CELL.inset;
  const wide = reckon(text) * l.hopSize;
  return { x: box.x + box.width - inset - wide, y: box.y + inset, width: wide, height: l.hopSize };
}

/** What a date shows, as its part's label says it. */
export const shownDate = (d: LaidDate, lang: Language): string => dateLabel(d.date, d, lang);

/**
 * The parts of a page or a strip no state moves, in the order the keys walk them: the dates, the
 * columns' headings and the rows of weeks. The peg's part is pageShowing.ts's.
 */
export function pageParts(l: PageLayout, lang: Language): PanelPart[] {
  return [
    ...l.dates.map((d) => ({ id: datePart(d.date), label: shownDate(d, lang), box: d.box })),
    ...l.heads.map((h) => ({
      id: headPart(h.day.id),
      label: headLabel(h.hidden ? null : h.day.label, h.column + 1, lang),
      box: h.box,
    })),
    ...l.weeks.map((w) => ({ id: weekPart(w.week), label: weekLabel(w.week, lang), box: w.box })),
  ];
}
