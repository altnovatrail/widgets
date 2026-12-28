// Where the panel of cycle lays two clocks that part, in CSS pixels, from the scene and the width
// alone: the right clock and the wrong one, or two wrong ones, each named under its face — one over
// the other at the left on a phone, side by side on an iPad —, and at their right the buttons «◀ 1
// h» and «1 h ▶», which hop both, over the table: its heading over the hours, each clock's time and
// of two wrong clocks the minutes they are apart, with the true time where the scene tells it or
// asks it, and a line for each hour from the start to the last the clocks go, every line's room
// kept from the first, so that nothing moves as the table fills. So a phone's panel holds the
// clocks, the buttons and a table of seven hours in the some 230 px a statement leaves of the
// sheet. A child's task whose touches the host takes lays no buttons and no room for them. The
// hands and the lines written are driftShowing.ts's. Nothing here names the DOM.
import { type Button, type Clock, hourMinutes } from "../../kinds/cycle/dial.js";
import { type DriftClock, isPair, linePart } from "../../kinds/cycle/drift.js";
import type { DriftScene } from "../../kinds/cycle/driftScene.js";
import { type Device, device, reckon } from "../cards/picture.js";
import { type Box, boxAround, type Point } from "../frame.js";
import { type Drawn, rect, words } from "../line/shapes.js";
import {
  BUTTON,
  buttonBoxes,
  EDGE,
  faceFigures,
  type LaidClock,
  type PanelPart,
  TARGET,
} from "./layout.js";
import { driftButtonLabel, driftName, driftSaid, hourButtonFace, type Language } from "./text.js";

/** The sizes of the panel on a phone and on an iPad, in CSS px. */
interface Sizes {
  readonly top: number;
  /** A clock's rim across, at the most; its name's size and the height the name takes. */
  readonly across: number;
  readonly name: number;
  readonly named: number;
  /** The room between the two clocks, and between them and the table. */
  readonly between: number;
  readonly aside: number;
  /** The table's width at the most, its heading's height, and a line's at the least and the most. */
  readonly table: number;
  readonly heading: number;
  readonly line: readonly [least: number, most: number];
  /** The size a time is written at, at the most, and the buttons' width. */
  readonly text: number;
  readonly button: number;
}

export const DRIFT_SIZES: Readonly<Record<Device, Sizes>> = {
  phone: {
    top: 6,
    across: 88,
    name: 12,
    named: 17,
    between: 4,
    aside: 10,
    table: 230,
    heading: 17,
    line: [14, 20],
    text: 14,
    button: 68,
  },
  ipad: {
    top: 12,
    across: 180,
    name: 16,
    named: 24,
    between: 16,
    aside: 20,
    table: 240,
    heading: 24,
    line: [18, 26],
    text: 16,
    button: 72,
  },
};

/** The size the table's heading is written at, the least of a word on a sheet. */
const HEAD = 12;

/** The room under the buttons, and the share of the table its column of hours takes. */
const UNDER = 6;
const HOURS = 0.13;

/** A line of the table: its hours and its box. */
export interface LaidLine {
  readonly hours: number;
  readonly box: Box;
}

/** A clock's name under its face: its middle and the width it may take. */
export interface LaidName {
  readonly clock: DriftClock;
  readonly at: Point;
  readonly room: number;
}

export interface DriftLayout {
  readonly device: Device;
  readonly width: number;
  readonly height: number;
  readonly drift: DriftScene["drift"];
  /** The two clocks in the scene's order. */
  readonly clocks: readonly LaidClock[];
  readonly names: readonly LaidName[];
  /** The size a clock's name is written at, at the most. */
  readonly named: number;
  /** The columns of the table, from the left. */
  readonly columns: readonly Column[];
  /** Whether the true time is the goal's to find: its column shows a "?" in each line. */
  readonly asksRight: boolean;
  /** The table: its box with its heading, the heading's box and its lines, the start's first. */
  readonly table: Box;
  readonly heading: Box;
  readonly lines: readonly LaidLine[];
  /** The size a time of the table is written at. */
  readonly text: number;
  readonly buttons: Readonly<Record<Button, Box>> | null;
  /** What no state and no language changes: the faces, the table's frame and its lines, the buttons. */
  readonly figures: readonly Drawn[];
}

/** A column of the table: the hours gone, a clock's time or the true one, or the minutes apart. */
export type Column = "hours" | DriftClock | "apart";

/** The box of a column in a line of the table, a line of the columns given. */
export function cellOf(line: Box, column: Column, columns: readonly Column[]): Box {
  const hours = line.width * HOURS;
  const each = (line.width - hours) / (columns.length - 1);
  const at = columns.indexOf(column);
  return at <= 0
    ? { ...line, width: hours }
    : { ...line, x: line.x + hours + (at - 1) * each, width: each };
}

/** The laid clock of the two that an ID names. */
export function laidClock(l: Pick<DriftLayout, "clocks">, id: DriftClock): LaidClock {
  const found = l.clocks.find((c) => c.clock.id === id);
  if (found === undefined) throw new Error(`no clock ${id} of the two`);
  return found;
}

/** A text in the middle of a box, smaller where the box is too narrow for it. */
export function wordsIn(look: string, b: Box, size: number, text: string): Drawn {
  const fits = Math.min(size, (b.width - 4) / reckon(text));
  return words(look, b.x + b.width / 2, b.y + b.height / 2, fits, text);
}

/**
 * The most a character of the panel's own words takes on the average, in their size: reckoned each
 * by the widest of its class «Неверные» would be written too small to read on a phone.
 */
const ADVANCE = 0.68;

/** The size the panel's own words are written at in a room across: theirs where they fit it. */
const ownSize = (size: number, room: number, text: string): number =>
  Math.min(size, room / (ADVANCE * text.length));

/** A clock of the two: whole, with no hour, gap or button a part of its own. */
function clockAt(id: DriftClock, drift: DriftScene["drift"], centre: Point, size: number) {
  const clock: Clock = { id, face: null, time: drift.start, label: null, swapped: false };
  const laid: LaidClock = {
    clock,
    name: id,
    face: drift.face,
    centre,
    size,
    box: boxAround([centre], size / 2),
    chooses: false,
    turns: false,
    hop: hourMinutes,
    parted: true,
    hours: [],
    gaps: [],
    label: null,
    tag: null,
    buttons: null,
    hourButtons: null,
    counts: null,
  };
  return laid;
}

/** The panel laid for a scene of two clocks that part at a width. */
export function driftLayout(scene: DriftScene, width: number, hosted = false): DriftLayout {
  const on = device(width);
  const s = DRIFT_SIZES[on];
  const { drift } = scene;
  const beside = on === "ipad" ? 2 : 1;
  const room = Math.max(1, width - 2 * EDGE);
  // The table takes its most, and the clocks what is left, up to their own; on a phone the clocks
  // keep their size and the table takes what is left.
  const clocksWide = beside * s.across + (beside - 1) * s.between;
  const share = Math.min(1, room / (clocksWide + s.aside + 0.8 * s.table));
  const across = s.across * share;
  const left = beside * across + (beside - 1) * s.between;
  const tableWide = Math.max(1, Math.min(s.table, room - left - s.aside));
  const x0 = (width - left - s.aside - tableWide) / 2;
  const placed = (i: number): Point => ({
    x: x0 + across / 2 + (beside === 2 ? i * (across + s.between) : 0),
    y: s.top + across / 2 + (beside === 2 ? 0 : i * (across + s.named + s.between)),
  });
  const names = drift.clocks.map(({ id }, i): LaidName => {
    const at = placed(i);
    return {
      clock: id,
      at: { x: at.x, y: at.y + across / 2 + s.named / 2 },
      room: across + (beside === 2 ? s.between : 2 * EDGE),
    };
  });
  const clocksEnd = placed(1).y + across / 2 + s.named;
  const tableX = x0 + left + s.aside;
  const keeps = !hosted && (scene.hops || scene.goal !== null);
  const buttonsY = s.top;
  const tableY = keeps ? buttonsY + BUTTON.height + UNDER : s.top;
  const count = drift.within + 1;
  // The lines fill the height of the clocks, within their least and their most.
  const [least, most] = s.line;
  const filled = (clocksEnd - tableY - s.heading) / count;
  const line = Math.min(most, Math.max(least, filled));
  const table = { x: tableX, y: tableY, width: tableWide, height: s.heading + count * line };
  const heading = { ...table, height: s.heading };
  const lines = Array.from({ length: count }, (_, hours) => ({
    hours,
    box: { ...table, y: tableY + s.heading + hours * line, height: line },
  }));
  const button = Math.max(TARGET, Math.min(s.button, (tableWide - BUTTON.gap) / 2));
  const at = (side: number): Box => ({
    x: tableX + tableWide / 2 + (side < 0 ? -BUTTON.gap / 2 - button : BUTTON.gap / 2),
    y: buttonsY,
    width: button,
    height: BUTTON.height,
  });
  const buttons = !hosted && scene.hops ? { back: at(-1), on: at(1) } : null;
  const clocks = drift.clocks.map(({ id }, i) => clockAt(id, drift, placed(i), across));
  const asksRight = isPair(drift) && scene.goal?.asks === "right-at";
  const told: readonly Column[] = asksRight || drift.told ? ["right"] : [];
  const columns: readonly Column[] = [
    "hours",
    ...told,
    ...drift.clocks.map(({ id }) => id),
    ...(isPair(drift) ? (["apart"] as const) : []),
  ];
  // Every time of the table is written at one size, the widest as "12:59" within its column.
  const cell = cellOf(heading, columns.at(-1) ?? "hours", columns);
  const text = Math.min(s.text, line - 2, ownSize(s.text, cell.width - 4, "12:59"));
  const figures: Drawn[] = [
    ...clocks.flatMap(faceFigures),
    rect("table", table.x, table.y, table.width, table.height, 6),
    ...lines.map(({ box }) => rect("table-rule", box.x, box.y, box.width, 1)),
    ...(buttons === null ? [] : buttonBoxes(buttons)),
  ];
  return {
    device: on,
    width,
    height: Math.max(clocksEnd, table.y + table.height) + s.top,
    drift,
    clocks,
    names,
    named: s.name,
    columns,
    asksRight,
    table,
    heading,
    lines,
    text,
    buttons,
    figures,
  };
}

/** Whether a panel's layout is of two clocks that part. */
export const laysDrift = (l: object): l is DriftLayout => "drift" in l;

/** What the panel writes in its own language, whatever the state: the names, the heading, the buttons. */
export function driftWords(l: DriftLayout, lang: Language): Drawn[] {
  const { buttons, names } = l;
  const w = driftSaid(lang);
  return [
    ...names.map(({ clock, at, room }) =>
      words("label", at.x, at.y, ownSize(l.named, room, w[clock]), w[clock]),
    ),
    ...l.columns.map((column) => {
      const b = cellOf(l.heading, column, l.columns);
      const head = w.heads[column === "right" && isPair(l.drift) ? "told" : column];
      const size = ownSize(HEAD, b.width - 4, head);
      return words("table-head", b.x + b.width / 2, b.y + b.height / 2, size, head);
    }),
    ...(buttons === null
      ? []
      : (["back", "on"] as const).map((button) =>
          wordsIn("button-face", buttons[button], 16, hourButtonFace(button, lang)),
        )),
  ];
}

/** The parts no state moves but the hands: a clock whole, a line of the table, a button. */
export function driftClockPart(l: DriftLayout, clock: DriftClock, lang: Language): PanelPart {
  return { id: clock, label: driftName(clock, lang), box: laidClock(l, clock).box };
}

export const driftLinePart = (line: LaidLine, label: string): PanelPart => ({
  id: linePart(line.hours),
  label,
  box: line.box,
});

export const driftButtonParts = (l: DriftLayout, lang: Language): PanelPart[] =>
  l.buttons === null
    ? []
    : (["back", "on"] as const).map((button) => ({
        id: button,
        label: driftButtonLabel(button, lang),
        box: (l.buttons as Readonly<Record<Button, Box>>)[button],
      }));
