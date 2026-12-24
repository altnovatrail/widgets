// Where the panel of cycle lays a wheel of days, in CSS pixels, from the scene and the width alone:
// the seven days round a hairline ring, the first at the top and on clockwise, each a pill with its
// short name; the gap from each day to the next with its frame turned with the ring; a torn-off
// sheet outside the day it stands beside, and the sheet asked in the corner across the wheel from
// it; the three rings out from the days where a hop's number is written, a lap of seven each; and,
// under the wheel, the buttons — on a phone in the corners at its foot, so that they stand in sight
// with it — and the strip of the days counted. A wheel whose peg goes past twenty
// days folds the whole weeks of the count: each is one cell of the strip, or, past a month, all of
// them one, and the days left alone
// are numbered, on one ring. A mark of a date reached is a tag outside the day it stands beside,
// past the numbers; one a lesson's step hides keeps its room. A wheel of the months lays its twelve as the days, on narrower pills,
// a gap's frame out from the pills, as they stand too close for one between them, and two rings of
// numbers, a lap of twelve each. All of it is centred as a whole, so a sheet at a day's side takes
// the room the other side leaves. A scene that plays the hop, or asks a day, keeps the room of the
// buttons and the strip whatever it plays, so that a wheel with no hop, as the riddle's, lays every
// day where the same wheel with the hop does. The peg's way round, which a hop runs along, keeps
// inside every pill. The state changes nothing here: where the peg stands, what is chosen, the
// hops' numbers and the strip's cells are wheelShowing.ts's. Nothing here names the DOM.

import { shownMarks } from "../../kinds/cycle/parts.js";
import {
  buttonParts as buttonPart,
  type Day,
  dayAfter,
  dayOf,
  dayPart,
  gapPart,
  maxHops,
  monthHops,
  nearHops,
  reachedPart,
  sheetPart,
  type Unit,
  weekDays,
} from "../../kinds/cycle/wheel.js";
import type { WheelScene } from "../../kinds/cycle/wheelScene.js";
import { advance, type Device, device, reckon } from "../cards/picture.js";
import { type Box, boxAround, type Point } from "../frame.js";
import { GAP_LEAST, turnedFrame } from "../line/layout.js";
import { circle, type Drawn, rect, words } from "../line/shapes.js";
import { atAngle, BUTTON, BUTTON_CLEAR, EDGE, type PanelPart, TARGET } from "./layout.js";
import {
  type Language,
  markLabel,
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
 * The wheel of the lesson's brief, in CSS px at a scale of 1: its days' pills 56 by 28 on a ring
 * of radius 85, so the wheel is 220 across; a sheet 40 by 44, 4 out from its day's pill, its tag 9
 * high along its top over its date, or, on a sheet with no date, in its middle at 9 and never
 * under 10, the sheet as wide as that tag needs with 3 times the scale to spare at each side; the
 * peg 16 across, 4 in from it — 22 where it writes a date —; a gap's frame 20 along the ring,
 * across it from the pills' inner edge to 16 past their outer edge; the rings of the hops' numbers
 * from 13 past the pills' outer edge, the numbers 11 high, the rings 19 apart, so that two numbers
 * of one gap on neighbouring rings stand clear of each other whichever way the gap points; the tag
 * of a date reached 9.5 high and never under 12, in a box 7 higher and 10 wider than its words. On an
 * iPad the wheel is 300 across and all of it as much larger; on a phone it is smaller,
 * `WHEEL_PHONE`.
 */
export const WHEEL = {
  ring: 85,
  pill: { width: 56, height: 28 },
  name: 13,
  sheet: { width: 40, height: 44, out: 4, tag: 9, least: 10, spare: 3, date: 16 },
  peg: { across: 16, dated: 22, in: 4, date: 11 },
  frame: { along: 20, past: 16 },
  hops: { first: 13, apart: 19, size: 11, least: 10, rings: 3 },
  mark: { tag: 9.5, least: 12, high: 7, wide: 10, clear: 2 },
} as const;

/**
 * A wheel of the months, where it differs: twelve pills 40 by 28 on a ring of radius 90, so that
 * neighbours stand apart and each is a finger's target on a phone; a gap's frame past the pills,
 * from 3 out of the last of them near it; and the numbers in that frame, 24 out from the pills,
 * a second ring for the counts past a year.
 */
export const MONTHS = {
  ring: 90,
  pill: { width: 40, height: 28 },
  frame: { from: 3, past: 27 },
  hops: { first: 15, rings: 2 },
} as const;

/** The sizes of a wheel's places: the days', or the months'. */
const placesOf = ({ wheel }: WheelScene) =>
  wheel.unit === "month"
    ? { ring: MONTHS.ring, pill: MONTHS.pill, first: MONTHS.hops.first, rings: MONTHS.hops.rings }
    : { ring: WHEEL.ring, pill: WHEEL.pill, first: WHEEL.hops.first, rings: WHEEL.hops.rings };

/** The wheel on a phone, its pills 24 high: the least a finger's target is, kept on a smaller wheel. */
const WHEEL_PHONE = 0.86;

/**
 * How far down its panel a phone shows a wheel whole under a statement, some 230 CSS px of the
 * sheet: the buttons stand no lower than this where the wheel's corners hold them so high.
 */
const IN_SIGHT = 230;

/** The room between a button in the wheel's corner and a sheet or another button. */
const CORNER_GAP = 8;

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
  phone: { scale: WHEEL_PHONE, top: 8, under: 8, cell: { width: 28, height: 32 }, perLine: 10 },
  ipad: { scale: 300 / 220, top: 12, under: 12, cell: { width: 28, height: 32 }, perLine: 20 },
};

/** The most cells of the strip: the most days a near count goes from today. */
export const STRIP_CELLS = nearHops;

/**
 * The room of the strip where it folds the weeks: a line of ten, one more than the most it lays,
 * three whole weeks and six days left.
 */
export const FOLDED_CELLS = 10;

/**
 * The strip where the peg goes past a month: one cell for all the whole weeks, wide enough for how
 * many sevens they are, and the six days a count may leave, each at its own place whatever the count.
 */
export const FAR_CELLS = { weeks: 60, days: 6 } as const;

/**
 * Whether the panel folds the whole weeks of a count: where the peg goes further than twenty days,
 * a cell a day would take a page of cells and the numbers a fourth lap round the wheel, while a
 * week at once brings the peg back to the same day.
 */
export const folds = (scene: WheelScene): boolean => scene.reach > nearHops;

/** Whether the peg goes past a month, up to a year: its whole weeks are then one cell, not up to 52. */
export const far = (scene: WheelScene): boolean => scene.reach > monthHops;

/** The whole weeks in so many days. */
export const weeksIn = (days: number): number => Math.floor(days / weekDays);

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

/** A mark of a date reached: its tag beside the day it stands by. */
export interface LaidMark {
  readonly at: string;
  readonly tag: string;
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
  /** The marks of dates reached the step shows. */
  readonly marks: readonly LaidMark[];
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

/**
 * The angle of a day of a wheel of so many, and of a share of the way to the next, from the top,
 * clockwise.
 */
const dayAngle = (place: number, count: number): number => (place * 2 * Math.PI) / count;
const unitAt = (angle: number): Point => ({ x: Math.sin(angle), y: -Math.cos(angle) });

/** The room left between two neighbours' pills where they are kept a finger high. */
const PILL_GAP = 2;

/**
 * How high a place's pill is at a scale: its share of the brief's, and on a wheel laid small still
 * a finger's target, as far as neighbours that stand one over the other keep apart.
 */
function pillHeight({ ring, pill }: ReturnType<typeof placesOf>, count: number, s: number): number {
  const drops = Array.from({ length: count }, (_, place) => {
    const [a, b] = [unitAt(dayAngle(place, count)), unitAt(dayAngle(place + 1, count))];
    const beside = Math.abs(a.x - b.x) * ring >= pill.width;
    return beside ? Number.POSITIVE_INFINITY : Math.abs(a.y - b.y) * ring * s;
  });
  return Math.max(pill.height * s, Math.min(TARGET, Math.min(...drops) - PILL_GAP));
}

/** Whether two boxes meet. */
const meet = (a: Box, b: Box): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** The widest number a hop writes: one past the most the peg goes, from a peg that starts tomorrow. */
const widest = (scene: WheelScene): string => {
  const most = far(scene) ? maxHops : folds(scene) ? monthHops : nearHops;
  return String(most + 1);
};

/** Whether the panel keeps the room of the buttons and the strip: the scene hops, or asks a day. */
export const keepsRoom = (scene: WheelScene): boolean => scene.hop !== null || scene.goal !== null;

/**
 * The Russian small letters none of which is wider than 0.65 of its size at the tag's weight, in
 * the faces the engines draw it in. Reckoned as the widest of the alphabet, "сегодня" would take a
 * sheet half as wide again as the word, and by a day's side a phone's wheel would pay for it.
 */
const PLAIN = { letters: "абвгдеёзийклнопрстухцчьэя", advance: 0.65 } as const;

/** How wide a sheet's tag is reckoned, in its type's size. */
const tagWide = (tag: string): number =>
  Array.from(tag).reduce(
    (sum, letter) => sum + (PLAIN.letters.includes(letter) ? PLAIN.advance : advance(letter)),
    0,
  );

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
    return {
      width,
      height,
      tagSize: Math.min(WHEEL.sheet.tag * s, (width - 4 * s) / tagWide(tag)),
    };
  }
  const tagSize = Math.max(WHEEL.sheet.least, WHEEL.sheet.tag * s);
  const width = Math.max(WHEEL.sheet.width * s, tagWide(tag) * tagSize + 2 * WHEEL.sheet.spare * s);
  return { width, height, tagSize };
}

/**
 * How far down a day's direction points for the day to stand at the wheel's foot, as the fourth and
 * the fifth of a week do. A mark, and a sheet where a count folds its weeks, stand right under it,
 * beside the lowest gap: farther out along the radius, a date's wide sheet would push itself and the
 * buttons on a phone below what a statement leaves in sight.
 */
const FOOT = 0.7;

/** A box right under a day at the wheel's foot, moved away from the wheel's middle until it is clear. */
function underFoot(
  { box: day, angle }: LaidDay,
  width: number,
  height: number,
  out: number,
  clear: (box: Box) => boolean,
): Box {
  const away = Math.sign(unitAt(angle).x);
  let box = {
    x: day.x + (day.width - width) / 2,
    y: day.y + day.height + out,
    width,
    height,
  };
  while (!clear(box)) box = { ...box, x: box.x + away };
  return box;
}

/** A box grown by a margin on every side. */
const grown = ({ x, y, width, height }: Box, by: number): Box => ({
  x: x - by,
  y: y - by,
  width: width + 2 * by,
  height: height + 2 * by,
});

/** How far a box and a turned frame overlap: along the axis that parts them most, under 0 where one does. */
export function overFrame(box: Box, corners: readonly Point[]): number {
  const [a, b, c] = corners as readonly [Point, Point, Point];
  const own = [
    { x: box.x, y: box.y },
    { x: box.x + box.width, y: box.y },
    { x: box.x, y: box.y + box.height },
    { x: box.x + box.width, y: box.y + box.height },
  ];
  const along = ({ x, y }: Point, points: readonly Point[]) => {
    const on = points.map((p) => (p.x * x + p.y * y) / Math.hypot(x, y));
    return { from: Math.min(...on), to: Math.max(...on) };
  };
  const axes = [
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: b.x - a.x, y: b.y - a.y },
    { x: c.x - b.x, y: c.y - b.y },
  ];
  return Math.min(
    ...axes.map((axis) => {
      const [one, other] = [along(axis, own), along(axis, corners)];
      return Math.min(one.to, other.to) - Math.max(one.from, other.from);
    }),
  );
}

/**
 * The marks of dates reached at a scale, each under its day at the wheel's foot, and elsewhere
 * outside it as a sheet is, moved out until it is clear of the numbers, the gaps a lesson has
 * tapped and whatever else is laid, and then back over or under its day as far as it stays clear:
 * beside a day at the wheel's side its words would else take the panel's width.
 */
function marksAt(
  scene: WheelScene,
  days: readonly LaidDay[],
  gaps: readonly LaidGap[],
  laid: readonly Box[],
  centre: Point,
  s: number,
): LaidMark[] {
  const { mark } = WHEEL;
  const taken = laid.map((box) => grown(box, mark.clear));
  return scene.wheel.marks.map(({ at, tag }) => {
    const day = days.find((each) => each.day.id === at) as LaidDay;
    const u = unitAt(day.angle);
    const tagSize = Math.max(mark.least, mark.tag * s);
    const width = tagWide(tag) * tagSize + mark.wide;
    const height = tagSize + mark.high;
    const middle = { x: day.box.x + day.box.width / 2, y: day.box.y + day.box.height / 2 };
    const clear = (box: Box) =>
      !taken.some((other) => meet(other, box)) &&
      !gaps.some((gap) => overFrame(box, gap.corners) > 0);
    if (u.y > FOOT) {
      const box = underFoot(day, width, height, WHEEL.sheet.out * s, clear);
      taken.push(grown(box, mark.clear));
      return { at, tag, box, tagSize };
    }
    let out =
      Math.hypot(middle.x - centre.x, middle.y - centre.y) +
      reach(u, day.box.width, day.box.height);
    let box = boxAt(atAngle(centre, day.angle, out), width, height);
    while (!clear(box)) {
      out += 1;
      box = boxAt(atAngle(centre, day.angle, out), width, height);
    }
    for (;;) {
      const off = middle.x - (box.x + width / 2);
      const next = { ...box, x: box.x + Math.sign(off) * Math.min(1, Math.abs(off)) };
      if (Math.abs(off) < 0.01 || !clear(next)) break;
      box = next;
    }
    taken.push(grown(box, mark.clear));
    return { at, tag, box, tagSize };
  });
}

/**
 * The wheel at a scale about a centre: the days, the gaps, the sheets and the rings, each where
 * the brief lays it times the scale.
 */
function wheelAt(scene: WheelScene, centre: Point, s: number) {
  const { wheel } = scene;
  const places = placesOf(scene);
  const count = wheel.days.length;
  const pill = { width: places.pill.width * s, height: pillHeight(places, count, s) };
  const r = places.ring * s;
  const dated = wheel.dates;
  const pegR = ((dated ? WHEEL.peg.dated : WHEEL.peg.across) * s) / 2;
  const days: LaidDay[] = wheel.days.map((day, place) => {
    const angle = dayAngle(place, count);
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
  const months = wheel.unit === "month";
  const inner = months ? r + pill.height / 2 + MONTHS.frame.from * s : r - pill.height / 2;
  const outer = r + pill.height / 2 + (months ? MONTHS.frame : WHEEL.frame).past * s;
  const gaps: LaidGap[] = wheel.days.map((day, place) => {
    const angle = dayAngle(place + 0.5, count);
    const u = unitAt(angle);
    const frame = turnedFrame(
      atAngle(centre, angle, (inner + outer) / 2),
      { x: -u.y, y: u.x },
      // Past a month a count is told by hops from gap to gap, each then a finger's target, though
      // the lowest reaches a little over the days beside it on a phone.
      Math.max(far(scene) ? TARGET : GAP_LEAST, WHEEL.frame.along * s),
      outer - inner,
    );
    return { from: day.id, angle, box: frame.box, corners: frame.corners };
  });
  const hopSize = Math.max(WHEEL.hops.least, WHEEL.hops.size * s);
  // The rings stand apart by the numbers' size, not the scale's share: a number kept at its least
  // size on a wheel laid small would otherwise meet its neighbour on the next ring.
  const apart = (WHEEL.hops.apart * hopSize) / WHEEL.hops.size;
  const rings = Array.from(
    { length: folds(scene) ? 1 : places.rings },
    (_, k) => r + pill.height / 2 + places.first * s + k * apart,
  );
  const numbers = rings.flatMap((ring) =>
    gaps.map((g) => hopBox(centre, ring, g.angle, widest(scene), hopSize)),
  );
  const boxes = gaps.map((g) => g.box);
  const lowest = boxes.reduce((a, b) => (b.y > a.y ? b : a), boxes[0] as (typeof boxes)[number]);
  const sheets: LaidSheet[] = [];
  for (const each of wheel.sheets) {
    if (each.at === null) continue;
    const place = wheel.days.findIndex((day) => day.id === each.at);
    const angle = dayAngle(place, count);
    const u = unitAt(angle);
    const { width, height, tagSize } = sheetSize(each.tag, each.day, s);
    if (folds(scene) && wheel.unit === "day" && u.y > FOOT) {
      const clear = (box: Box) => ![lowest, ...numbers].some((other) => meet(other, box));
      const box = underFoot(days[place] as LaidDay, width, height, WHEEL.sheet.out * s, clear);
      sheets.push({ at: each.at, tag: each.tag, date: each.day, box, tagSize });
      continue;
    }
    let out = r + reach(u, pill.width, pill.height) + WHEEL.sheet.out * s + reach(u, width, height);
    let box = boxAt(atAngle(centre, angle, out), width, height);
    // The numbers beside a month stand so near its angle that on a phone's wheel, where they keep
    // their least size, a wide sheet would lie under one: it moves out until it does not.
    while (numbers.some((number) => meet(number, box))) {
      out += 1;
      box = boxAt(atAngle(centre, angle, out), width, height);
    }
    sheets.push({ at: each.at, tag: each.tag, date: each.day, box, tagSize });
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
  const marks = marksAt(
    scene,
    days,
    gaps,
    [days, sheets].flatMap((each) => each.map((laid) => laid.box)).concat(numbers),
    centre,
    s,
  );
  return { days, gaps, sheets, marks, rings, numbers, hopSize, pegR };
}

/** The ring a number is written on, from the first: its lap's, the last one's past it. */
export const ringOf = (l: Pick<WheelLayout, "rings" | "days">, count: number): number =>
  Math.min(Math.ceil(count / l.days.length), l.rings.length) - 1;

/** The box of a hop's number, written on a ring at an angle. */
export function hopBox(centre: Point, ring: number, angle: number, text: string, size: number) {
  return boxAt(atAngle(centre, angle, ring), reckon(text) * size, size);
}

/** The box round everything a wheel lays about its centre, the numbers' room among it. */
function extent(laid: ReturnType<typeof wheelAt>): Box {
  const boxes = [
    ...laid.days.map((d) => d.box),
    ...laid.gaps.map((g) => g.box),
    ...laid.sheets.map((s) => s.box),
    ...laid.marks.map((m) => m.box),
    ...laid.numbers,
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

/** The buttons the scene plays, from the left. */
function buttonsOf({ hop }: Hops): WheelButton[] {
  if (hop === null) return [];
  return hop.week ? ["back", "on", "week"] : ["back", "on"];
}

/** The buttons the scene plays, centred in a line at a height; none where it plays no hop. */
export function buttonsAt(scene: Hops, width: number, y: number) {
  const which = buttonsOf(scene);
  if (which.length === 0) return [];
  const room = (width - 2 * EDGE - (which.length - 1) * BUTTON.gap) / which.length;
  // A button is a finger's target however narrow the panel.
  const side = Math.max(TARGET, Math.min(BUTTON.width, room));
  const left = (width - which.length * side - (which.length - 1) * BUTTON.gap) / 2;
  return which.map((button, i) => ({
    button,
    box: { x: left + i * (side + BUTTON.gap), y, width: side, height: BUTTON.height },
  }));
}

/**
 * The buttons on a phone in the corners the wheel leaves at its foot, about its centre: a day back
 * at the left, a day on at the right, and a week on past it or, where the panel is too narrow for
 * both in a row, over it. They stand as low as the wheel's foot, but in sight where they can, and
 * lower only as far as they must to stand clear of the days, the numbers and the sheets; null where
 * they would stand under the wheel anyway. The room is every button's the wheel may play, whatever
 * the scene's does, so that a lesson's steps lay their days alike.
 */
function cornerButtons(
  laid: ReturnType<typeof wheelAt>,
  whole: Box,
  sight: number,
  room: number,
): Partial<Record<WheelButton, Box>> | null {
  const { width: w, height: h } = BUTTON;
  const boxes = (gap: number, of: readonly Box[]) => of.map((box) => ({ box, gap }));
  const obstacles = [
    ...boxes(
      CORNER_GAP,
      [...laid.sheets, ...laid.marks].map((sheet) => sheet.box),
    ),
    ...boxes(BUTTON_CLEAR, [
      ...laid.days.map((d) => d.box),
      ...laid.gaps.map((g) => g.box),
      ...laid.numbers,
    ]),
  ];
  /** How far from the centre a button at a height stands, to the right or to the left. */
  const clear = (y: number, side: 1 | -1): number => {
    const beside = obstacles
      .filter(({ box: b, gap }) => b.y < y + h + gap && b.y + b.height > y - gap)
      .map(({ box: b, gap }) => (side === 1 ? b.x + b.width : -b.x) + gap);
    return Math.max(BUTTON.gap / 2, ...beside);
  };
  const boxAtY = (x: number, y: number): Box => ({ x, y, width: w, height: h });
  const week = laid.days.length === weekDays;
  const foot = whole.y + whole.height;
  const holds = (way: Partial<Record<WheelButton, Box>>) => {
    const all = Object.values(way);
    const left = Math.min(whole.x, ...all.map((b) => b.x));
    const right = Math.max(whole.x + whole.width, ...all.map((b) => b.x + b.width));
    return right - left <= room;
  };
  for (let y = Math.min(foot, whole.y + sight) - h; y < foot; y++) {
    const back = boxAtY(-clear(y, -1) - w, y);
    const on = boxAtY(clear(y, 1), y);
    const over = y - h - CORNER_GAP;
    const ways = week
      ? [
          { back, on, week: boxAtY(on.x + w + CORNER_GAP, y) },
          { back, on, week: boxAtY(clear(over, 1), over) },
        ]
      : [{ back, on }];
    const fits = ways.find(holds);
    if (fits !== undefined) return fits;
  }
  return null;
}

/** What no state changes: the ring, the days' pills and names, the sheets, the buttons. */
function wheelFigures(scene: WheelScene, l: Omit<WheelLayout, "figures">): Drawn[] {
  const pill = l.days[0]?.box.height ?? 0;
  const look = scene.choose ? "day choosable" : "day";
  const date = WHEEL.sheet.date * l.scale;
  return [
    circle("wheel-ring", l.centre.x, l.centre.y, placesOf(scene).ring * l.scale),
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
    ...l.marks.flatMap(({ tag, box, tagSize }) => [
      rect("reached", box.x, box.y, box.width, box.height, box.height / 2),
      words("reached-tag", box.x + box.width / 2, box.y + box.height / 2, tagSize, tag),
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

/** How wide each cell of the strip is, by the scene, in turn from the left, in lines of so many. */
function stripOf(scene: WheelScene, sizes: (typeof WHEEL_SIZES)[Device], width: number) {
  const room = width - 2 * EDGE;
  const day = sizes.cell.width;
  if (far(scene)) {
    const shared = Math.min(1, room / (FAR_CELLS.weeks + FAR_CELLS.days * day));
    const days = Array.from({ length: FAR_CELLS.days }, () => day * shared);
    return { widths: [FAR_CELLS.weeks * shared, ...days], perLine: FAR_CELLS.days + 1 };
  }
  const perLine = folds(scene) ? FOLDED_CELLS : sizes.perLine;
  const count = folds(scene) ? FOLDED_CELLS : STRIP_CELLS;
  return { widths: Array.from({ length: count }, () => Math.min(day, room / perLine)), perLine };
}

/** The strip's cells, line by line from the left, centred under the wheel. */
function cellsAt({ widths, perLine }: ReturnType<typeof stripOf>, y: number, height: number) {
  return (width: number): Box[] => {
    const line = widths.slice(0, perLine);
    const left = (width - line.reduce((sum, each) => sum + each, 0)) / 2;
    return widths.map((each, i) => {
      const [row, place] = [Math.floor(i / perLine), i % perLine];
      const before = widths.slice(row * perLine, row * perLine + place);
      const x = left + before.reduce((sum, other) => sum + other, 0);
      return { x, y: y + row * height, width: each, height };
    });
  };
}

/**
 * The panel laid for a wheel's scene at a width: the wheel at the brief's size where the panel
 * holds it with its sheets and the room of its rings, smaller where it does not. What it lays is
 * centred as a whole, so a sheet at one side takes the room the other side leaves, and the ring's
 * middle stands off the panel's by half the difference. `hosted`, on a child's task whose touches
 * the host takes, neither the buttons nor the strip of the days they count is laid, nor their room.
 * A mark of a date reached that the step hides is not laid, its room kept.
 */
export function wheelLayout(
  scene: WheelScene,
  width: number,
  hosted = false,
  hidden: readonly string[] = [],
): WheelLayout {
  const on = device(width);
  const sizes = WHEEL_SIZES[on];
  const origin = { x: 0, y: 0 };
  const around = (s: number) => extent(wheelAt(scene, origin, s));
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
  const kept = !hosted && keepsRoom(scene);
  const alone = around(scale);
  const corners =
    kept && on === "phone"
      ? cornerButtons(wheelAt(scene, origin, scale), alone, IN_SIGHT - sizes.top, room)
      : null;
  const whole =
    corners === null
      ? alone
      : boxAround(
          [alone, ...Object.values(corners)].flatMap((b) => [
            { x: b.x, y: b.y },
            { x: b.x + b.width, y: b.y + b.height },
          ]),
          0,
        );
  const centre = { x: width / 2 - (whole.x + whole.width / 2), y: sizes.top - whole.y };
  const laid = wheelAt(scene, centre, scale);
  let bottom = centre.y + whole.y + whole.height;
  const buttonsY = bottom + sizes.under;
  const buttons = hosted
    ? []
    : corners === null
      ? buttonsAt(scene, width, buttonsY)
      : buttonsOf(scene).map((button) => {
          const box = corners[button] as Box;
          return { button, box: { ...box, x: box.x + centre.x, y: box.y + centre.y } };
        });
  const strip = stripOf(scene, sizes, width);
  const high = sizes.cell.height;
  const stripY = (corners === null ? buttonsY + BUTTON.height : bottom) + sizes.under;
  const cells = kept ? cellsAt(strip, stripY, high)(width) : [];
  if (kept) bottom = stripY + Math.ceil(strip.widths.length / strip.perLine) * high;
  const shown = new Set(shownMarks(scene, hidden).map((mark) => mark.at));
  const l = {
    device: on,
    width,
    height: bottom + sizes.top,
    centre,
    scale,
    days: laid.days,
    gaps: laid.gaps,
    sheets: laid.sheets,
    marks: laid.marks.filter((mark) => shown.has(mark.at)),
    peg: {
      across: 2 * laid.pegR,
      date: WHEEL.peg.date * scale,
    },
    rings: laid.rings,
    hopSize: laid.hopSize,
    buttons,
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
  const count = l.days.length;
  const place = (angle * count) / (2 * Math.PI);
  const before = Math.floor(place);
  const share = place - before;
  const out = (at: number): number => {
    const peg = (l.days[((at % count) + count) % count] as LaidDay).peg;
    return Math.hypot(peg.x - l.centre.x, peg.y - l.centre.y);
  };
  return atAngle(l.centre, angle, out(before) * (1 - share) + out(before + 1) * share - lift);
}

/**
 * The parts of the wheel no state moves, in the order the keys walk them: the days, the gaps,
 * the sheets and the marks of dates reached, each day labelled with its name and what stands
 * beside it.
 */
export function wheelParts(scene: WheelScene, l: WheelLayout, lang: Language): PanelPart[] {
  const { wheel } = scene;
  const nameOf = (id: string) => (dayOf(wheel, id) as Day).label;
  return [
    ...l.days.map(({ day, box }) => {
      const sheet = l.sheets.find((s) => s.at === day.id);
      const mark = l.marks.find((m) => m.at === day.id);
      const label = wheelDayLabel(day.label, sheet);
      return { id: dayPart(day.id), label: mark ? `${label}, ${mark.tag}` : label, box };
    }),
    ...l.gaps.map((g) => ({
      id: gapPart(wheel, g.from),
      label: wheelGapLabel(nameOf(g.from), nameOf(dayAfter(wheel, g.from, 1))),
      box: g.box,
      outline: [g.corners],
    })),
    ...l.sheets.map((s) => ({ id: sheetPart(s.at), label: sheetLabel(s, lang), box: s.box })),
    ...l.marks.map((m) => ({ id: reachedPart(m.at), label: markLabel(m.tag, lang), box: m.box })),
  ];
}

/** The buttons, where the scene plays the hop: a wheel's, a page's or a strip's. */
export const wheelButtonParts = (
  l: Pick<WheelLayout, "buttons">,
  lang: Language,
  unit: Unit = "day",
): PanelPart[] =>
  l.buttons.map(({ button, box }) => ({
    id: buttonPart[button],
    label: wheelButtonLabel(button, lang, unit),
    box,
  }));
