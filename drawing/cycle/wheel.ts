// Where the panel of cycle lays a wheel of days, in CSS pixels, from the scene and the width alone:
// the seven days round a hairline ring, the first at the top and on clockwise, each a pill with its
// short name; the gap from each day to the next with its frame turned with the ring; a torn-off
// sheet outside the day it stands beside, and the sheet asked in the corner across the wheel from
// it; the three rings out from the days where a hop's number is written, a lap of seven each; and,
// under the wheel, the buttons and the strip of the days counted. All of it is centred as a whole,
// so a sheet at a day's side takes the room the other side leaves. A scene that plays the hop, or
// asks a day, keeps the room of the buttons and the strip whatever it plays, so that a wheel with
// no hop, as the riddle's, lays every day where the same wheel with the hop does. The peg's way
// round, which a hop runs along, keeps inside every pill. The state changes nothing here: where
// the peg stands, what is chosen, the hops' numbers and the strip's cells are wheelShowing.ts's.
// Nothing here names the DOM.

import {
  buttonParts as buttonPart,
  type Day,
  dayAfter,
  dayOf,
  dayPart,
  gapPart,
  maxHops,
  sheetPart,
  weekDays,
} from "../../kinds/cycle/wheel.js";
import type { WheelScene } from "../../kinds/cycle/wheelScene.js";
import { type Device, device, reckon } from "../cards/picture.js";
import { type Box, boxAround, type Point } from "../frame.js";
import { GAP_LEAST, turnedFrame } from "../line/layout.js";
import { circle, type Drawn, rect, words } from "../line/shapes.js";
import { atAngle, BUTTON, EDGE, type PanelPart, TARGET } from "./layout.js";
import {
  type Language,
  sheetLabel,
  wheelButtonLabel,
  wheelDayLabel,
  wheelGapLabel,
} from "./text.js";

/** The buttons under a wheel: a day back, a day on and a week on. */
export type WheelButton = keyof typeof buttonPart;

/** What the buttons write: the brief's. */
const BUTTON_FACE: Readonly<Record<WheelButton, string>> = { back: "−1", on: "+1", week: "+7" };

/**
 * The wheel of the lesson's brief on a phone, in CSS px: its days' pills 56 by 28 on a ring of
 * radius 85, so the wheel is 220 across; a sheet 40 by 44, 4 out from its day's pill, its tag 9
 * high along its top over its date, or, on a sheet with no date, in its middle at 9 and never under
 * 10, the sheet as wide as that tag needs with 3 times the scale to spare at each side; Pip's peg
 * 16 across, 4 in from it — 22 where it writes a date —; a gap's frame 20 along the ring, across it
 * from the pills' inner edge to 16 past their outer edge; the rings of the hops' numbers from 13 past
 * the pills' outer edge, the numbers 11 high, the rings 19 apart, so that two numbers of one gap
 * on neighbouring rings stand clear of each other whichever way the gap points. On an iPad the
 * wheel is 300 across and all of it as much larger.
 */
export const WHEEL = {
  ring: 85,
  pill: { width: 56, height: 28 },
  name: 13,
  sheet: { width: 40, height: 44, out: 4, tag: 9, least: 10, spare: 3, date: 16 },
  peg: { across: 16, dated: 22, in: 4, date: 11 },
  frame: { along: 20, past: 16 },
  hops: { first: 13, apart: 19, size: 11, least: 10, rings: 3 },
} as const;

/** The panel's sizes on a phone and on an iPad: the wheel's scale, rooms, and the strip's cells. */
export const WHEEL_SIZES: Readonly<
  Record<
    Device,
    {
      readonly scale: number;
      readonly top: number;
      readonly under: number;
      readonly cell: { readonly width: number; readonly height: number };
      readonly perLine: number;
    }
  >
> = {
  phone: { scale: 1, top: 8, under: 8, cell: { width: 28, height: 32 }, perLine: 10 },
  ipad: { scale: 300 / 220, top: 12, under: 12, cell: { width: 28, height: 32 }, perLine: 20 },
};

/** The most cells of the strip: the most days a goal counts from today. */
export const STRIP_CELLS = maxHops;

/** A day of the wheel: its pill and where the peg stands beside it. */
export interface LaidDay {
  readonly day: Day;
  readonly angle: number;
  readonly box: Box;
  /** The size its short name is written at, within its pill. */
  readonly name: number;
  readonly peg: Point;
}

export interface LaidGap {
  /** The day the gap runs from, to the next. */
  readonly from: string;
  readonly angle: number;
  readonly box: Box;
  readonly corners: readonly Point[];
}

export interface LaidSheet {
  /** The day it stands beside; null for the sheet asked. */
  readonly at: string | null;
  readonly tag: string;
  readonly date: number | null;
  readonly box: Box;
  readonly tagSize: number;
}

export interface WheelLayout {
  readonly device: Device;
  readonly width: number;
  readonly height: number;
  readonly centre: Point;
  /** The share of the brief's sizes the wheel is laid at. */
  readonly scale: number;
  readonly days: readonly LaidDay[];
  readonly gaps: readonly LaidGap[];
  readonly sheets: readonly LaidSheet[];
  /** The peg's size across, and the size of the date it writes. */
  readonly peg: { readonly across: number; readonly date: number };
  /** The radii of the rings of the hops' numbers, the first lap's first, and the numbers' size. */
  readonly rings: readonly number[];
  readonly hopSize: number;
  /** The buttons drawn, where the scene plays the hop. */
  readonly buttons: readonly { readonly button: WheelButton; readonly box: Box }[];
  /** The strip's cells, from the first, where the room is kept: none where it is not. */
  readonly cells: readonly Box[];
  /** What no state changes, in the order it is laid: the ring, the pills, the sheets, the buttons. */
  readonly figures: readonly Drawn[];
}

/** Whether the panel is laid for a wheel. */
export const laysWheel = (l: object): l is WheelLayout => "days" in l;

/** How far a box reaches from its middle along a direction: its half-width across that line. */
const reach = (u: Point, width: number, height: number): number =>
  (Math.abs(u.x) * width) / 2 + (Math.abs(u.y) * height) / 2;

const boxAt = (at: Point, width: number, height: number): Box => ({
  x: at.x - width / 2,
  y: at.y - height / 2,
  width,
  height,
});

/** The angle of a day of the wheel, and of a share of the way to the next, from the top, clockwise. */
const dayAngle = (place: number): number => (place * 2 * Math.PI) / weekDays;
const unitAt = (angle: number): Point => ({ x: Math.sin(angle), y: -Math.cos(angle) });

/** The widest number a hop writes: one past the most a goal counts, from a peg that starts tomorrow. */
const widest = String(maxHops + 1);

/** Whether the panel keeps the room of the buttons and the strip: the scene hops, or asks a day. */
export const keepsRoom = (scene: WheelScene): boolean => scene.hop !== null || scene.goal !== null;

/**
 * A sheet's size and its tag's at a scale. A dated sheet shrinks its tag to its width, as the date
 * under it is what the child reads; a sheet with no date shows its tag alone, which the kind's 9
 * times a phone's scale would write at about 6 for "yesterday", so it keeps the tag readable and
 * grows wider for it instead.
 */
export function sheetSize(tag: string, date: number | null, s: number) {
  const height = WHEEL.sheet.height * s;
  if (date !== null) {
    const width = WHEEL.sheet.width * s;
    return { width, height, tagSize: Math.min(WHEEL.sheet.tag * s, (width - 4 * s) / reckon(tag)) };
  }
  const tagSize = Math.max(WHEEL.sheet.least, WHEEL.sheet.tag * s);
  const width = Math.max(WHEEL.sheet.width * s, reckon(tag) * tagSize + 2 * WHEEL.sheet.spare * s);
  return { width, height, tagSize };
}

/**
 * The wheel at a scale about a centre: the days, the gaps, the sheets and the rings, each where
 * the brief lays it times the scale.
 */
function wheelAt(scene: WheelScene, centre: Point, s: number) {
  const { wheel } = scene;
  const pill = { width: WHEEL.pill.width * s, height: WHEEL.pill.height * s };
  const r = WHEEL.ring * s;
  const dated = wheel.dates;
  const pegR = ((dated ? WHEEL.peg.dated : WHEEL.peg.across) * s) / 2;
  const days: LaidDay[] = wheel.days.map((day, place) => {
    const angle = dayAngle(place);
    const u = unitAt(angle);
    const within = reach(u, pill.width, pill.height);
    return {
      day,
      angle,
      box: boxAt(atAngle(centre, angle, r), pill.width, pill.height),
      name: Math.min(WHEEL.name * s, (pill.width - 8 * s) / reckon(day.short)),
      peg: atAngle(centre, angle, r - within - WHEEL.peg.in * s - pegR),
    };
  });
  const inner = r - pill.height / 2;
  const outer = r + pill.height / 2 + WHEEL.frame.past * s;
  const gaps: LaidGap[] = wheel.days.map((day, place) => {
    const angle = dayAngle(place + 0.5);
    const u = unitAt(angle);
    const frame = turnedFrame(
      atAngle(centre, angle, (inner + outer) / 2),
      { x: -u.y, y: u.x },
      Math.max(GAP_LEAST, WHEEL.frame.along * s),
      outer - inner,
    );
    return { from: day.id, angle, box: frame.box, corners: frame.corners };
  });
  const hopSize = Math.max(WHEEL.hops.least, WHEEL.hops.size * s);
  // The rings stand apart by the numbers' size, not the scale's share: a number kept at its least
  // size on a wheel laid small would otherwise meet its neighbour on the next ring.
  const apart = (WHEEL.hops.apart * hopSize) / WHEEL.hops.size;
  const rings = Array.from(
    { length: WHEEL.hops.rings },
    (_, k) => r + pill.height / 2 + WHEEL.hops.first * s + k * apart,
  );
  const sheets: LaidSheet[] = [];
  for (const each of wheel.sheets) {
    if (each.at === null) continue;
    const place = wheel.days.findIndex((day) => day.id === each.at);
    const angle = dayAngle(place);
    const u = unitAt(angle);
    const { width, height, tagSize } = sheetSize(each.tag, each.day, s);
    const out = r + reach(u, pill.width, pill.height) + WHEEL.sheet.out * s;
    const middle = atAngle(centre, angle, out + reach(u, width, height));
    sheets.push({
      at: each.at,
      tag: each.tag,
      date: each.day,
      box: boxAt(middle, width, height),
      tagSize,
    });
  }
  const asked = wheel.sheets.find((each) => each.at === null);
  if (asked !== undefined) {
    // Across the wheel from the sheet beside a day, past the last ring's numbers.
    const beside = sheets[0]?.box;
    const bx = beside === undefined ? 0 : beside.x + beside.width / 2 - centre.x;
    const by = beside === undefined ? 0 : beside.y + beside.height / 2 - centre.y;
    const clear = (rings.at(-1) as number) + hopSize;
    const { width, height, tagSize } = sheetSize(asked.tag, asked.day, s);
    const k = Math.max(width, height) / 2 + clear / Math.SQRT2;
    const middle = { x: centre.x + (bx > 0 ? -k : k), y: centre.y + (by > 0 ? -k : k) };
    sheets.push({
      at: null,
      tag: asked.tag,
      date: asked.day,
      box: boxAt(middle, width, height),
      tagSize,
    });
  }
  return { days, gaps, sheets, rings, hopSize, pegR };
}

/** The box of a hop's number, written on a ring at an angle. */
export function hopBox(centre: Point, ring: number, angle: number, text: string, size: number) {
  return boxAt(atAngle(centre, angle, ring), reckon(text) * size, size);
}

/** The box round everything a wheel lays about its centre, the last ring's numbers' room among it. */
function extent(laid: ReturnType<typeof wheelAt>, centre: Point): Box {
  const last = laid.rings.at(-1) as number;
  const boxes = [
    ...laid.days.map((d) => d.box),
    ...laid.gaps.map((g) => g.box),
    ...laid.sheets.map((s) => s.box),
    ...laid.gaps.map((g) => hopBox(centre, last, g.angle, widest, laid.hopSize)),
  ];
  return boxAround(
    boxes.flatMap((b) => [
      { x: b.x, y: b.y },
      { x: b.x + b.width, y: b.y + b.height },
    ]),
    0,
  );
}

/** What the panel reads of a scene's hop to lay its buttons: whether it plays one, and a week at once. */
export interface Hops {
  readonly hop: { readonly week: boolean } | null;
}

/** The buttons the scene plays, centred in a line at a height; none where it plays no hop. */
export function buttonsAt(scene: Hops, width: number, y: number) {
  if (scene.hop === null) return [];
  const which: WheelButton[] = scene.hop.week ? ["back", "on", "week"] : ["back", "on"];
  const room = (width - 2 * EDGE - (which.length - 1) * BUTTON.gap) / which.length;
  // A button is a finger's target however narrow the panel.
  const side = Math.max(TARGET, Math.min(BUTTON.width, room));
  const left = (width - which.length * side - (which.length - 1) * BUTTON.gap) / 2;
  return which.map((button, i) => ({
    button,
    box: { x: left + i * (side + BUTTON.gap), y, width: side, height: BUTTON.height },
  }));
}

/** What no state changes: the ring, the days' pills and names, the sheets, the buttons. */
function wheelFigures(scene: WheelScene, l: Omit<WheelLayout, "figures">): Drawn[] {
  const pill = l.days[0]?.box.height ?? 0;
  const look = scene.choose ? "day choosable" : "day";
  const date = WHEEL.sheet.date * l.scale;
  return [
    circle("wheel-ring", l.centre.x, l.centre.y, WHEEL.ring * l.scale),
    ...l.days.flatMap(({ day, box, name }) => [
      rect(look, box.x, box.y, box.width, box.height, pill / 2),
      words("day-name", box.x + box.width / 2, box.y + box.height / 2, name, day.short),
    ]),
    ...l.sheets.flatMap(({ tag, date: day, box, tagSize }) => [
      rect("sheet", box.x, box.y, box.width, box.height, 3 * l.scale),
      words(
        "sheet-tag",
        box.x + box.width / 2,
        day === null ? box.y + box.height / 2 : box.y + 0.75 * tagSize + 2,
        tagSize,
        tag,
      ),
      ...(day === null
        ? []
        : [words("sheet-date", box.x + box.width / 2, box.y + box.height * 0.62, date, `${day}`)]),
    ]),
    ...buttonFigures(l.buttons),
  ];
}

/** The buttons' figures, each a box with what it writes. */
export const buttonFigures = (buttons: WheelLayout["buttons"]): Drawn[] =>
  buttons.flatMap(({ button, box }) => [
    rect("button", box.x, box.y, box.width, box.height, 8),
    words("button-face", box.x + box.width / 2, box.y + box.height / 2, 16, BUTTON_FACE[button]),
  ]);

/**
 * The panel laid for a wheel's scene at a width: the wheel at the brief's size where the panel
 * holds it with its sheets and the room of its rings, smaller where it does not. What it lays is
 * centred as a whole, so a sheet at one side takes the room the other side leaves, and the ring's
 * middle stands off the panel's by half the difference.
 */
export function wheelLayout(scene: WheelScene, width: number): WheelLayout {
  const on = device(width);
  const sizes = WHEEL_SIZES[on];
  const origin = { x: 0, y: 0 };
  const around = (s: number) => extent(wheelAt(scene, origin, s), origin);
  const across = (s: number) => around(s).width;
  const room = width - 2 * EDGE;
  let scale = Math.min(sizes.scale, room / across(1));
  // A hop's number and the tag of a sheet with no date keep their least sizes on a wheel laid
  // small, so the room they take is no share of the scale: a second fit holds most wheels within
  // the panel, and where a wide sheet still passes it, halving finds the largest scale that holds.
  scale = Math.max(0.01, Math.min(scale, (scale * room) / across(scale)));
  if (across(scale) > room) {
    let [low, high] = [0.01, scale];
    for (let k = 0; k < 30; k++) {
      const mid = (low + high) / 2;
      if (across(mid) > room) high = mid;
      else low = mid;
    }
    scale = low;
  }
  const whole = around(scale);
  const centre = { x: width / 2 - (whole.x + whole.width / 2), y: sizes.top - whole.y };
  const laid = wheelAt(scene, centre, scale);
  let bottom = centre.y + whole.y + whole.height;
  const kept = keepsRoom(scene);
  const buttonsY = bottom + sizes.under;
  const cell = {
    width: Math.min(sizes.cell.width, (width - 2 * EDGE) / sizes.perLine),
    height: sizes.cell.height,
  };
  const stripY = buttonsY + BUTTON.height + sizes.under;
  const stripLeft = (width - sizes.perLine * cell.width) / 2;
  const cells = kept
    ? Array.from({ length: STRIP_CELLS }, (_, i) => ({
        x: stripLeft + (i % sizes.perLine) * cell.width,
        y: stripY + Math.floor(i / sizes.perLine) * cell.height,
        ...cell,
      }))
    : [];
  if (kept) bottom = stripY + Math.ceil(STRIP_CELLS / sizes.perLine) * cell.height;
  const l = {
    device: on,
    width,
    height: bottom + sizes.top,
    centre,
    scale,
    days: laid.days,
    gaps: laid.gaps,
    sheets: laid.sheets,
    peg: {
      across: 2 * laid.pegR,
      date: WHEEL.peg.date * scale,
    },
    rings: laid.rings,
    hopSize: laid.hopSize,
    buttons: buttonsAt(scene, width, buttonsY),
    cells,
  };
  return { ...l, figures: wheelFigures(scene, l) };
}

/** A day of a layout by its ID. */
export const laidDay = (l: WheelLayout, id: string): LaidDay =>
  l.days.find((d) => d.day.id === id) as LaidDay;

/** The gap a hop crossed to land on a day: on, the gap into it; back, the gap out of it. */
export function gapCrossed(scene: WheelScene, l: WheelLayout, landing: string, on: boolean) {
  const from = on ? dayAfter(scene.wheel, landing, -1) : landing;
  return l.gaps.find((g) => g.from === from) as LaidGap;
}

/** The peg's box where it stands beside a day. */
export const pegBox = (l: WheelLayout, day: string): Box =>
  boxAt(laidDay(l, day).peg, l.peg.across, l.peg.across);

/**
 * Where the peg stands at an angle of its way round the wheel, from the top, clockwise: beside a
 * day where it stands by it, and between two days as far from the middle as their pegs' share of
 * the way gives, so its way passes inside the corners of the wide pills at the top and the bottom,
 * which a way kept off the pill at its own angle would cut; and a lift further in, towards the
 * wheel's middle, as it hops.
 */
export function pegAround(l: WheelLayout, angle: number, lift = 0): Point {
  const place = (angle * weekDays) / (2 * Math.PI);
  const before = Math.floor(place);
  const share = place - before;
  const out = (at: number): number => {
    const peg = (l.days[((at % weekDays) + weekDays) % weekDays] as LaidDay).peg;
    return Math.hypot(peg.x - l.centre.x, peg.y - l.centre.y);
  };
  return atAngle(l.centre, angle, out(before) * (1 - share) + out(before + 1) * share - lift);
}

/**
 * The parts of the wheel no state moves, in the order the keys walk them: the days, the gaps and
 * the sheets, each day labelled with its name and the sheet beside it.
 */
export function wheelParts(scene: WheelScene, l: WheelLayout, lang: Language): PanelPart[] {
  const { wheel } = scene;
  const nameOf = (id: string) => (dayOf(wheel, id) as Day).label;
  return [
    ...l.days.map(({ day, box }) => {
      const sheet = l.sheets.find((s) => s.at === day.id);
      return { id: dayPart(day.id), label: wheelDayLabel(day.label, sheet), box };
    }),
    ...l.gaps.map((g) => ({
      id: gapPart(wheel, g.from),
      label: wheelGapLabel(nameOf(g.from), nameOf(dayAfter(wheel, g.from, 1))),
      box: g.box,
      outline: [g.corners],
    })),
    ...l.sheets.map((s) => ({ id: sheetPart(s.at), label: sheetLabel(s, lang), box: s.box })),
  ];
}

/** The buttons, where the scene plays the hop: a wheel's, a page's or a strip's. */
export const wheelButtonParts = (l: Pick<WheelLayout, "buttons">, lang: Language): PanelPart[] =>
  l.buttons.map(({ button, box }) => ({
    id: buttonPart[button],
    label: wheelButtonLabel(button, lang),
    box,
  }));
