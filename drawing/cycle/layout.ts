// Where the panel of cycle lays a dial, in CSS pixels, from the scene and the width alone: the
// scene's rows top down, each clock a round face of a size by how many stand in its line — a row
// too long for a phone's panel goes on in a second line —, its twelve hours round it as numbers or
// marks, its label under it and, under a clock that turns — on a phone, where it is alone in its
// line, in the corners at its foot —, its two buttons, or, where it turns by both hops, its four:
// a clock alone in its line has them in the corners its round leaves, the hour's at the top and the
// five minutes' at the foot. A clock that turns, and
// the clock a goal counts hours from, keep the buttons' room whatever the scene plays, so that the
// key's first steps, drawn with no buttons, lay every hour where its step of taps lays it. Each
// hour is laid with its box, each gap from an hour to the next with its frame turned with the ring,
// and the gaps' room past the rim, where a hop is drawn and its number written. A clock to choose
// that a lesson's step hides is not laid, its room kept among the clocks shown, and a line of
// clocks it leaves empty at the panel's bottom takes none, so no part shown moves and the panel
// grows at its bottom alone once the step shows them. The state changes nothing here: where the
// hands point, what is chosen and the hops made are showing.ts's. Nothing here names the DOM.

import {
  type Button,
  buttonPart,
  type Clock,
  clockOf,
  clockPart,
  type Face,
  faceOf,
  gapPart,
  type HopMinutes,
  handPart,
  hourAfter,
  hourButtonPart,
  hourMinutes,
  hourPart,
  type Time,
} from "../../kinds/cycle/dial.js";
import { type DialScene, onPage, onWheel, type Scene } from "../../kinds/cycle/kind.js";
import { hiddenClocks } from "../../kinds/cycle/parts.js";
import { type Device, device, reckon } from "../cards/picture.js";
import { band } from "../dots/geometry.js";
import { type Box, boxAround, type Point } from "../frame.js";
import { GAP_LEAST, turnedFrame } from "../line/layout.js";
import { bar, circle, type Drawn, rect, words } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import {
  buttonLabel,
  clockLabel,
  gapLabel,
  handLabel,
  hourButtonFace,
  hourLabel,
  hoursCount,
  type Language,
} from "./text.js";

/** The sizes of the panel on a phone and on an iPad, in CSS px. */
export interface Sizes {
  /** The room above the first row and under the last. */
  readonly top: number;
  /** The room between two clocks of a line, and between two lines. */
  readonly between: number;
  readonly lines: number;
  /** The most clocks of a line: a longer row goes on in a line under it. */
  readonly perLine: number;
  /** A clock's size, its rim across, by how many clocks stand in its line. */
  readonly across: readonly number[];
  /** A label's size, and the room between a label and the buttons under it. */
  readonly label: number;
  readonly under: number;
  /**
   * How far the buttons of a clock alone in its line rise beside it: from 0, right under it, to 1,
   * in the corners its round leaves at its foot, where they take no height of their own.
   */
  readonly rise: number;
  /** The width of the four buttons in the corners of a clock that turns by both hops, and its count's size. */
  readonly corner: number;
  readonly count: number;
}

/**
 * The sizes of the panel: on a phone of 390 CSS px, whose panel is 298 wide, a clock alone 185
 * across, its buttons in the corners at its foot, so that it and they stand in the some 230 px of
 * the sheet a statement leaves in sight, and its hours a finger's targets still; two in a line 140
 * and three 92, a row of four two lines of two and a row of five a line of three over one of two.
 * On an iPad, whose panel is 630 wide, a clock alone 220 across, its buttons under it, two in a
 * line 200 and three 150, every row in one line. A line the panel cannot hold at those sizes, with
 * the room its gaps take past the rims, lays its clocks smaller.
 */
export const SIZES: Readonly<Record<Device, Sizes>> = {
  phone: {
    top: 8,
    between: 8,
    lines: 12,
    perLine: 3,
    across: [185, 140, 92],
    label: 14,
    under: 6,
    rise: 1,
    corner: 56,
    count: 13,
  },
  ipad: {
    top: 12,
    between: 16,
    lines: 16,
    perLine: 5,
    across: [220, 200, 150, 130, 110],
    label: 16,
    under: 8,
    rise: 0,
    corner: 68,
    count: 15,
  },
};

/** The widths the sizes are the briefs' at: a phone's panel and an iPad's. */
export const SIZED = { narrow: 298, wide: 630 } as const;

/**
 * The sizes at a width: each the phone's at a phone's panel and the iPad's at an iPad's, along
 * a line between them and held beyond, so that no clock, room or label steps as the width changes;
 * four and five in a line, which only an iPad lays, at the iPad's. How many clocks a line holds
 * is the device's, as `cards` picks it: a row of four or five goes on in a second line on a
 * phone alone, the one step a row of four or five takes as the width changes.
 */
export function sizesAt(width: number): Sizes {
  const { phone, ipad } = SIZES;
  const share = Math.min(1, Math.max(0, (width - SIZED.narrow) / (SIZED.wide - SIZED.narrow)));
  const at = (narrow: number, wide: number): number => narrow + (wide - narrow) * share;
  return {
    top: at(phone.top, ipad.top),
    between: at(phone.between, ipad.between),
    lines: at(phone.lines, ipad.lines),
    perLine: SIZES[device(width)].perLine,
    across: ipad.across.map((wide, i) => at(phone.across[i] ?? wide, wide)),
    label: at(phone.label, ipad.label),
    under: at(phone.under, ipad.under),
    rise: at(phone.rise, ipad.rise),
    corner: at(phone.corner, ipad.corner),
    count: at(phone.count, ipad.count),
  };
}

/** A button under a clock, and the room between its two: the brief's on either device. */
export const BUTTON = { width: 44, height: 36, gap: 16 } as const;

/** The least room between a button in a corner and the round, or the words, it stands beside. */
export const BUTTON_CLEAR = 3;

/**
 * Where a clock turns by both hops: the most room between its round and a button in its corner, the
 * room between a row of buttons and the next, and between the two lines of its counts of hours.
 */
const BOTH = { off: 12, rows: 8, lines: 2 } as const;

/**
 * The shares of a clock's size, its rim across, that its face is laid by — the brief's on a clock
 * of 200: its numbers 14 px high on a ring of radius 78, each hour's box 26 on a side, the gaps'
 * frames 16 past the rim —; the marks of its hours, inside the rim and clear of a "10", the number
 * that reaches the furthest out toward its own; the box of an hour with no number, from inside its
 * mark to the middle of it, so that a ring round it leaves the solver's number past the rim clear;
 * and its hands from the hub.
 */
export const SHARES = {
  ring: 0.39,
  number: 0.07,
  hour: 0.13,
  past: 0.08,
  mark: { from: 0.455, to: 0.485, width: 0.012 },
  unwritten: 0.405,
  long: { length: 0.33, width: 0.015 },
  short: { length: 0.22, width: 0.04 },
  hub: 0.025,
  asked: 0.24,
  hop: 0.06,
} as const;

/**
 * The least sizes a number of the face and a hop's number are written at, and a hand drawn at. The
 * face's is the least of a word on a sheet: a clock too small for twelve numbers of it writes four.
 */
const LEAST = { number: 12, hop: 10, long: 1.5, short: 3, mark: 1 } as const;

/** The least room past a rim: a hop's number at its least size, and a pixel either side of it. */
const LEAST_PAST = LEAST.hop + 2;

/** How far the panel keeps a clock from its sides. */
export const EDGE = 4;
/** The least side of a target a finger taps. */
export const TARGET = 24;
/** The width of the band along a hand that a mark is read against. */
export const HAND_BAND = 12;

/** An hour of a clock: its number or mark, and the box round it. */
export interface LaidHour {
  readonly hour: number;
  readonly at: Point;
  readonly box: Box;
  /** Whether its number is written, as the face and the clock's size have it; a mark alone if not. */
  readonly written: boolean;
}

/** The gap from an hour to the next, with its frame turned with the ring. */
export interface LaidGap {
  readonly from: number;
  readonly box: Box;
  readonly corners: readonly Point[];
  /** Where a hop across it writes its number, out from the rim. */
  readonly hop: Point;
}

/** A clock's label, the words under it, and the room it is written in. */
export interface LaidLabel {
  readonly at: Point;
  readonly size: number;
  readonly room: number;
  readonly text: string;
}

export interface LaidClock {
  readonly clock: Clock;
  /** Its name in the labels of parts: its label where the scene gives one, else its ID. */
  readonly name: string;
  readonly face: Face;
  readonly centre: Point;
  /** Its rim across. */
  readonly size: number;
  /** The square round its rim: the clock's part, a whole face that a tap chooses. */
  readonly box: Box;
  readonly chooses: boolean;
  readonly turns: boolean;
  /**
   * The minutes a hop of it takes where it turns: an hour, or five, from a number to the next; five
   * on a clock that turns by both, whose hours are `hourButtons`'.
   */
  readonly hop: HopMinutes;
  /**
   * Whether its hours, gaps and hands are parts: every clock's but a clock to choose, which is
   * answered whole and whose numbers are too small for a mark to tell one from the next.
   */
  readonly parted: boolean;
  readonly hours: readonly LaidHour[];
  readonly gaps: readonly LaidGap[];
  readonly label: LaidLabel | null;
  /**
   * The room over its line of the tag that its hands show no time, where it may be supposed turned
   * beside another clock; null where it stands alone, the tag then at its own top left.
   */
  readonly tag: Box | null;
  /** The room of its buttons, where it keeps one; drawn where the clock turns. */
  readonly buttons: Readonly<Record<Button, Box>> | null;
  /** The buttons of the hour on a clock that turns by both hops; null on any other. */
  readonly hourButtons: Readonly<Record<Button, Box>> | null;
  /**
   * Where such a clock writes how many whole hours it has gone, the way of the button it stands by,
   * and how many the solver's way goes; null on any other.
   */
  readonly counts: Readonly<Record<"gone" | "way", Readonly<Record<Button, Box>>>> | null;
}

export interface Layout {
  readonly device: Device;
  readonly width: number;
  readonly height: number;
  /** The clocks in the order of the rows, top down, each row from the left. */
  readonly clocks: readonly LaidClock[];
  /** What no state changes, in the order it is laid: faces, marks, numbers, "?", labels, buttons. */
  readonly figures: readonly Drawn[];
}

/** A point at a distance from a centre, at an angle from 12 o'clock, clockwise. */
export const atAngle = (centre: Point, angle: number, distance: number): Point => ({
  x: centre.x + distance * Math.sin(angle),
  y: centre.y - distance * Math.cos(angle),
});

/**
 * How far from a round's middle, to either side, a button lies clear of it, its top so far under
 * that middle: 0 under the round.
 */
export const clearOf = (radius: number, under: number): number =>
  Math.sqrt(Math.max(0, radius ** 2 - Math.max(0, under) ** 2));

/** The angle of an hour of the face, and of a share of the way round it, from 12, clockwise. */
const hourAngle = (hour: number): number => (hour * Math.PI) / 6;

/** Whether a scene's face has an hour's number: every one, only 12, 3, 6 and 9, or none. */
const numbers = (face: Face, hour: number): boolean =>
  face === "numbers" || (face === "quarters" && hour % 3 === 0);

/**
 * Whether an hour's number is written: as the face has it, but on a clock whose share for a number
 * is under the least only 12, 3, 6 and 9, at that least, among the marks of every hour.
 */
const writes = (size: number, face: Face, hour: number): boolean =>
  numbers(face, hour) && (hour % 3 === 0 || SHARES.number * size >= LEAST.number);

/** A face's numbers' size and the radius of their inner edge, which the gaps' frames start at. */
const numberSize = (size: number): number => Math.max(LEAST.number, SHARES.number * size);
const innerEdge = (size: number): number => SHARES.ring * size - numberSize(size) / 2;
/** How far a clock's gaps reach past its rim, and the room a hop's number is written in there. */
const pastRim = (size: number): number => Math.max(LEAST_PAST, SHARES.past * size);

/**
 * The most size a line of clocks holds in a room across, so many of them with their gaps' room past
 * their rims: that room a share of the size, or, on a clock too small for it, its least.
 */
function lineSize(room: number, clocks: number, parted: number): number {
  const shared = room / (clocks + 2 * parted * SHARES.past);
  return parted === 0 || SHARES.past * shared >= LEAST_PAST
    ? shared
    : (room - 2 * parted * LEAST_PAST) / clocks;
}

/** A row's clocks in lines of a device's most, the lines as even as they go, the longer first. */
export function linesOf(row: readonly string[], perLine: number): string[][] {
  const per = Math.ceil(row.length / Math.ceil(row.length / perLine));
  const lines: string[][] = [];
  for (let i = 0; i < row.length; i += per) lines.push(row.slice(i, i + per));
  return lines;
}

/** Whether the panel keeps a clock's buttons' room: it turns, or a goal counts hours from it. */
function keepsButtons(scene: DialScene, id: string): boolean {
  if (scene.turning?.includes(id) === true) return true;
  const goal = scene.goal;
  const counts = goal !== null && "from" in goal && goal.asks !== "next" && goal.from === id;
  return counts && scene.among?.includes(id) !== true;
}

/**
 * An hour of a clock: its number on the ring, or, where the face has none, the place inside its
 * mark. A number left out for the clock's size keeps its place, so no hour moves as a clock grows.
 */
function hourOf(centre: Point, size: number, face: Face, hour: number): LaidHour {
  const distance = (numbers(face, hour) ? SHARES.ring : SHARES.unwritten) * size;
  const at = atAngle(centre, hourAngle(hour), distance);
  return {
    hour,
    at,
    box: boxAround([at], (SHARES.hour * size) / 2),
    written: writes(size, face, hour),
  };
}

/**
 * The gap from an hour to the next: across the ring from its numbers' inner edge to past the rim,
 * so that a hop drawn outside the numbers lies in it; along it as wide as the ring is between the
 * two hours at that inner edge, so that the frames of neighbouring gaps meet there and overlap
 * nowhere.
 */
function gapOf(centre: Point, size: number, from: number): LaidGap {
  const angle = hourAngle(from + 0.5);
  // On a clock too small for it, the frame starts out where the ring holds the least frame between
  // two hours, a little past the numbers' inner edge.
  const inner = Math.max(innerEdge(size), GAP_LEAST / (2 * Math.sin(Math.PI / 12)));
  const outer = size / 2 + pastRim(size);
  const frame = turnedFrame(
    atAngle(centre, angle, (inner + outer) / 2),
    { x: Math.cos(angle), y: Math.sin(angle) },
    2 * inner * Math.sin(Math.PI / 12),
    outer - inner,
  );
  return {
    from,
    box: frame.box,
    corners: frame.corners,
    hop: atAngle(centre, angle, size / 2 + pastRim(size) / 2),
  };
}

/** What a clock's face lays that no state changes: the face, its marks, its numbers, a "?". */
function faceFigures(c: LaidClock): Drawn[] {
  const { centre, size } = c;
  const figures: Drawn[] = [
    circle(c.chooses ? "face choosable" : "face", centre.x, centre.y, size / 2),
  ];
  const markWidth = Math.max(LEAST.mark, SHARES.mark.width * size);
  for (let hour = 1; hour <= 12; hour++) {
    const from = atAngle(centre, hourAngle(hour), SHARES.mark.from * size);
    const to = atAngle(centre, hourAngle(hour), SHARES.mark.to * size);
    figures.push(bar("tick", from.x, from.y, to.x, to.y, markWidth));
  }
  for (let hour = 1; hour <= 12; hour++) {
    if (!writes(size, c.face, hour)) continue;
    const at = atAngle(centre, hourAngle(hour), SHARES.ring * size);
    figures.push(words("number", at.x, at.y, numberSize(size), String(hour)));
  }
  if (c.clock.time === null) {
    figures.push(words("asked", centre.x, centre.y, SHARES.asked * size, "?"));
  }
  return figures;
}

/** The boxes of a pair of buttons. */
const buttonBoxes = (boxes: Readonly<Record<Button, Box>>): Drawn[] =>
  [boxes.back, boxes.on].map((b) => rect("button", b.x, b.y, b.width, b.height, 8));

/** A clock's buttons, each a box with its arrow and its digit: the hour, or the five minutes. */
function buttonFigures(boxes: Readonly<Record<Button, Box>>, hop: HopMinutes): Drawn[] {
  const digit = hop === hourMinutes ? 1 : hop;
  return (["back", "on"] as const).flatMap((button) => {
    const b = boxes[button];
    const text = button === "back" ? `◀ ${digit}` : `${digit} ▶`;
    return [
      rect("button", b.x, b.y, b.width, b.height, 8),
      words("button-face", b.x + b.width / 2, b.y + b.height / 2, 16, text),
    ];
  });
}

/** The words on the hour's buttons of the clocks that have them, in the panel's language. */
export const hourFaces = (l: Layout, lang: Language): Drawn[] =>
  l.clocks.flatMap(({ hourButtons }) =>
    hourButtons === null
      ? []
      : (["back", "on"] as const).map((button) => {
          const b = hourButtons[button];
          const text = hourButtonFace(button, lang);
          const size = Math.min(16, (b.width - 6) / reckon(text));
          return words("button-face", b.x + b.width / 2, b.y + b.height / 2, size, text);
        }),
  );

/**
 * The whole hours a clock that turns by both hops has gone from its start, or the solver's way
 * goes, on above 0 and back below: a count in the room by the button of its way; none for none.
 */
export function hoursFigure(
  c: LaidClock,
  of: "gone" | "way",
  hours: number,
  lang: Language,
): Drawn[] {
  if (c.counts === null || hours === 0) return [];
  const room = c.counts[of][hours < 0 ? "back" : "on"];
  const text = hoursCount(Math.abs(hours), lang);
  const size = Math.min(room.height, room.width / reckon(text));
  const [x, y] = [room.x + room.width / 2, room.y + room.height / 2];
  return [words(of === "gone" ? "hours" : "way-hop", x, y, size, text)];
}

/** Whether a scene is a dial's: neither a wheel's nor a page's or a strip's. */
export const onDial = (scene: Scene): scene is DialScene => !onWheel(scene) && !onPage(scene);

/**
 * The tag over a clock whose hands no time gives: its words' size, its height, margins and room
 * under, and the most a character of its words takes on the average, in their size. Those words
 * have no wide letter, and reckoned each by the widest of its class the Russian would be written
 * too small to read on a phone.
 */
const TAG = { size: 11, height: 20, margin: 9, over: 4, advance: 0.65 } as const;

/**
 * The panel of a scene neither the dial nor the wheel lays, a page's or a strip's, until its own
 * panel: bare, at a width and the room above and under a row, with no part.
 */
export function unlaid(width: number): Layout {
  const on = device(width);
  return { device: on, width, height: 2 * sizesAt(width).top, clocks: [], figures: [] };
}

/** A box for either button, by the side of its clock's middle it lies on. */
const sides = (box: (side: -1 | 1) => Box): Record<Button, Box> => ({ back: box(-1), on: box(1) });

/** A box from a distance off a middle outwards, to its left or to its right. */
const offMiddle = (
  x: number,
  side: -1 | 1,
  from: number,
  width: number,
  y: number,
  height: number,
) => ({
  x: side === 1 ? x + from : x - from - width,
  y,
  width,
  height,
});

/**
 * The four buttons of a clock that turns by both hops, alone in its line, about its middle: the
 * hour's in the corners its round leaves at the top, the five minutes' at the foot, each as far out
 * as the panel lets it up to a little off the round, and no nearer than clear of it: past the round's
 * top and foot by `over`, where the panel is too narrow for the corners. The counts of hours stand
 * under the hour's buttons, clear of the round, a line of the clock's own and a line of the way.
 */
function fourCorners(half: number, width: number, s: Sizes) {
  const around = half + BUTTON_CLEAR;
  const button = Math.max(TARGET, Math.min(s.corner, (width - 2 * EDGE - BUTTON.gap) / 2));
  const outer = Math.min(width / 2 - EDGE, half + BOTH.off + button);
  const inner = outer - button;
  const lift = Math.max(half - BUTTON.height, clearOf(around, inner));
  const row = ({ x, y }: Point, top: number) =>
    sides((side) => offMiddle(x, side, inner, button, y + top, BUTTON.height));
  const line = ({ x, y }: Point, which: number) => {
    const top = -lift + BUTTON_CLEAR + which * (s.count + BOTH.lines);
    const near = Math.max(inner, clearOf(around, -top - s.count));
    return sides((side) => offMiddle(x, side, near, outer - near, y + top, s.count));
  };
  return {
    over: lift + BUTTON.height - half,
    hourButtons: (centre: Point) => row(centre, -lift - BUTTON.height),
    buttons: (centre: Point) => row(centre, lift),
    counts: (centre: Point) => ({ gone: line(centre, 0), way: line(centre, 1) }),
  };
}

/**
 * The counts of hours of a clock that turns by both hops beside another clock, in the corners of
 * its cell: its own at the top, the way's at the foot.
 */
function cornerCounts({ x, y }: Point, half: number, s: Sizes) {
  // A corner of a small clock's cell holds a count of the least size, clear of the hops' numbers,
  // though not of the ring they stand on.
  const least = 1.7 * LEAST.hop;
  const near = Math.min(half - least, clearOf(half + BUTTON_CLEAR, half - s.count));
  const line = (top: number) =>
    sides((side) => offMiddle(x, side, near, half - near, y + top, s.count));
  return { gone: line(-half), way: line(half - s.count) };
}

/**
 * The panel laid for a dial's scene at a width, with the clocks to choose a lesson's step hides
 * left out: every clock is sized and placed as with nothing hidden.
 */
export function layout(
  scene: DialScene,
  width: number,
  hidden: readonly string[] = [],
  hosted = false,
): Layout {
  const on = device(width);
  const s = sizesAt(width);
  const gone = hiddenClocks(scene, hidden).members;
  const clocks: LaidClock[] = [];
  let top = s.top;
  // Where the last line with a clock shown ends: the panel ends under it.
  let end: number | null = null;
  for (const row of scene.dial.rows) {
    const lines = linesOf(row, s.perLine);
    const asked = s.across[Math.min(s.across.length, lines[0]?.length ?? 1) - 1] as number;
    const parted = (id: string) => scene.among?.includes(id) !== true;
    // Every line of a row lays its clocks at one size: the most the widest of them holds.
    const size = Math.max(
      1,
      Math.min(
        asked,
        ...lines.map((line) =>
          lineSize(
            width - 2 * EDGE - (line.length - 1) * s.between,
            line.length,
            line.filter(parted).length,
          ),
        ),
      ),
    );
    for (const line of lines) {
      const out = line.some(parted) ? pastRim(size) : 0;
      const labelled = line.some((id) => (clockOf(scene.dial, id) as Clock).label !== null);
      const kept = !hosted && line.some((id) => keepsButtons(scene, id));
      const turning = (id: string) => scene.turning?.includes(id) === true;
      const both = scene.hours !== null && line.some(turning);
      // Beside another clock no side is wide enough for the tag, and a clock that turns by both hops
      // has its buttons there, so the line keeps a room over it.
      const tagged = scene.suppose && (line.length > 1 || both) && line.some(turning);
      const tagY = top;
      if (tagged) top += TAG.height + TAG.over;
      const four = both && line.length === 1 ? fourCorners(size / 2 + out, width, s) : null;
      const over = four === null || hosted ? 0 : four.over;
      top += over;
      const cells = line.map((id) => size + (parted(id) ? 2 * pastRim(size) : 0));
      let x = (width - cells.reduce((sum, w) => sum + w, 0) - (line.length - 1) * s.between) / 2;
      const cy = top + out + size / 2;
      const foot = top + 2 * out + size + over;
      const labelY = foot + 0.75 * s.label;
      const written = foot + (labelled ? 1.5 * s.label : 0);
      const low = written + s.under;
      // Beside another clock no corner is wide enough for a button.
      const rise = line.length === 1 ? s.rise : 0;
      const around = size / 2 + out + BUTTON_CLEAR;
      // Never so high that the round leaves a button no room within the panel.
      const widest = width / 2 - EDGE - BUTTON.width;
      const highest = cy + clearOf(around, widest);
      const buttonsY = Math.min(low, Math.max(low - rise * (low - foot + BUTTON.height), highest));
      for (const [i, id] of line.entries()) {
        const clock = clockOf(scene.dial, id) as Clock;
        const cell = cells[i] as number;
        const centre = { x: x + cell / 2, y: cy };
        x += cell + s.between;
        if (gone.has(clockPart(id))) continue;
        const face = faceOf(scene.dial, clock);
        const isParted = parted(id);
        const hours = Array.from({ length: 12 }, (_, h) => hourOf(centre, size, face, h + 1));
        // A button is a finger's target however narrow its clock's cell.
        const twice = both && turning(id);
        const most = twice ? s.corner : BUTTON.width;
        const button = Math.max(TARGET, Math.min(most, (cell - BUTTON.gap) / 2));
        // Beside its label the buttons stand clear of the words, and close in as they pass under.
        const said =
          clock.label === null
            ? 0
            : Math.min(cell, reckon(clock.label) * s.label) / 2 + BUTTON_CLEAR;
        const beside = Math.min(1, (low - buttonsY) / s.under);
        const apart = Math.max(
          BUTTON.gap / 2,
          rise === 0 ? 0 : clearOf(around, buttonsY - cy),
          rise === 0 || buttonsY + BUTTON.height <= foot
            ? 0
            : Math.min(width / 2 - EDGE - button, said * beside),
        );
        const row = (y: number) =>
          sides((side) => offMiddle(centre.x, side, apart, button, y, BUTTON.height));
        const under = buttonsY + (twice ? BUTTON.height + BOTH.rows : 0);
        const laysButtons = !hosted && keepsButtons(scene, id);
        clocks.push({
          clock,
          name: clock.label ?? id,
          face,
          centre,
          size,
          box: boxAround([centre], size / 2),
          chooses: !isParted,
          turns: turning(id),
          hop: scene.hop,
          parted: isParted,
          hours: isParted ? hours : [],
          gaps: isParted ? hours.map(({ hour }) => gapOf(centre, size, hour)) : [],
          label:
            clock.label === null
              ? null
              : {
                  at: { x: centre.x, y: labelY },
                  // A long label is written smaller, so that it keeps within its cell.
                  size: Math.min(s.label, cell / reckon(clock.label)),
                  room: cell,
                  text: clock.label,
                },
          tag:
            tagged && turning(id)
              ? { x: EDGE, y: tagY, width: width - 2 * EDGE, height: TAG.height }
              : null,
          buttons: laysButtons ? (four?.buttons(centre) ?? row(under)) : null,
          hourButtons: twice && laysButtons ? (four?.hourButtons(centre) ?? row(buttonsY)) : null,
          counts: twice ? (four?.counts(centre) ?? cornerCounts(centre, cell / 2, s)) : null,
        });
      }
      const rows = both ? 2 * BUTTON.height + BOTH.rows : BUTTON.height;
      top = Math.max(written, kept && four === null ? buttonsY + rows : 0);
      if (line.some((id) => !gone.has(clockPart(id)))) end = top;
      top += s.lines;
    }
  }
  const figures: Drawn[] = clocks.flatMap((c) => [
    ...faceFigures(c),
    ...(c.label === null
      ? []
      : [words("label", c.label.at.x, c.label.at.y, c.label.size, c.label.text)]),
    ...(c.turns && c.hourButtons !== null ? buttonBoxes(c.hourButtons) : []),
    ...(c.turns && c.buttons !== null ? buttonFigures(c.buttons, c.hop) : []),
  ]);
  return { device: on, width, height: (end ?? s.top) + s.top, clocks, figures };
}

/**
 * Where a clock's hands point at a time, and hours on past it — a share of an hour while a hop
 * runs or by five minutes, back below 0 —: each from the hub, the two swapped where the scene says.
 * The long hand runs a whole turn for each hour, and the short one the same hours, or, on a clock
 * supposed to keep its hour, those given: none.
 */
export function handsAt(
  c: LaidClock,
  [hour, minutes]: Time,
  turn = 0,
  shortTurn = turn,
): Record<"short" | "long", Point> {
  const hourTurn = hourAngle((hour % 12) + minutes / 60 + shortTurn);
  const minuteTurn = (minutes * Math.PI) / 30 + 2 * Math.PI * turn;
  const [short, long] = c.clock.swapped ? [minuteTurn, hourTurn] : [hourTurn, minuteTurn];
  return {
    short: atAngle(c.centre, short, SHARES.short.length * c.size),
    long: atAngle(c.centre, long, SHARES.long.length * c.size),
  };
}

/**
 * A clock's hands at a time, and hours on past it, and its hub over them; hands faded — the
 * start's, or the answer the solver shows — each look marked so, with no hub. The short hand's
 * hours are the long one's but on a clock supposed to keep its hour.
 */
export function handFigures(
  c: LaidClock,
  time: Time,
  faded: "start" | "answer-hand" | null,
  turn = 0,
  shortTurn = turn,
): Drawn[] {
  const tips = handsAt(c, time, turn, shortTurn);
  const { centre, size } = c;
  const look = faded === null ? "" : ` ${faded}`;
  const width = (hand: "short" | "long") => Math.max(LEAST[hand], SHARES[hand].width * size);
  return [
    bar(`hand-short${look}`, centre.x, centre.y, tips.short.x, tips.short.y, width("short")),
    bar(`hand-long${look}`, centre.x, centre.y, tips.long.x, tips.long.y, width("long")),
    ...(faded === null ? [circle("hub", centre.x, centre.y, SHARES.hub * size)] : []),
  ];
}

/**
 * What the hops of a clock count so far: the hours, 1, 2, 3, or the minutes, 5, 10, 15, as a child
 * counts them along the long hand.
 */
export const counted = (each: HopMinutes, hop: number): number =>
  each === hourMinutes ? hop : hop * each;

/** A hop's number as it is written, out from the rim beside the gap it crossed. */
export const hopFigure = (c: LaidClock, gap: LaidGap, hop: number): Drawn =>
  words(
    "hop",
    gap.hop.x,
    gap.hop.y,
    Math.max(LEAST.hop, SHARES.hop * c.size),
    String(counted(c.hop, hop)),
  );

/**
 * What a clock supposed turned with its hour kept draws: its rim in the paint of a supposition
 * that fails, and the tag that says so, its words smaller where its room is narrower. The tag lies
 * in the room its line keeps, over the clock; or, by a clock alone in its line, at the top left,
 * its right end on the ring of the hops' numbers at the tag's foot and so clear of every number.
 */
export function offFigures(c: LaidClock, text: string): Drawn[] {
  const { centre, size } = c;
  const out = size / 2 + pastRim(size);
  const rise = out - TAG.height;
  const right = centre.x - Math.sqrt(Math.max(0, out * out - rise * rise));
  const room = c.tag ?? { x: EDGE, y: centre.y - out, width: right - EDGE };
  const wide = Math.min(reckon(text), TAG.advance * text.length);
  const width = Math.min(wide * TAG.size + 2 * TAG.margin, room.width);
  const end = room.x + room.width - width;
  const x = c.tag === null ? end : Math.min(end, Math.max(room.x, centre.x - width / 2));
  const { y } = room;
  return [
    circle("off-rim", centre.x, centre.y, size / 2),
    rect("off-tag", x, y, width, TAG.height, TAG.height / 2),
    words(
      "off-text",
      x + width / 2,
      y + TAG.height / 2,
      Math.min(TAG.size, (width * 0.86) / wide),
      text,
    ),
  ];
}

/**
 * A number of the solver's way, out from the rim beside the number the hand lands on: as far out
 * as a hop's number, but at the hour's angle, half way between two gaps' numbers, so the two never
 * meet.
 */
export function wayFigure(c: LaidClock, hour: number, hop: number): Drawn {
  const at = atAngle(c.centre, hourAngle(hour), c.size / 2 + pastRim(c.size) / 2);
  return words("way-hop", at.x, at.y, Math.max(LEAST.hop, SHARES.hop * c.size), String(hop));
}

/** A part as the panel reports it before a state: its ID, its label, its box and its outline. */
export type PanelPart = Omit<StagePart, "look">;

/** A clock's own parts no state moves: the clock whole, then its hours and its gaps. */
export function clockParts(c: LaidClock, lang: Language): PanelPart[] {
  const id = c.clock.id;
  return [
    {
      id: clockPart(id),
      label: clockLabel(c.name, c.clock.time, c.clock.swapped, lang),
      box: c.box,
    },
    ...c.hours.map((h) => ({
      id: hourPart(id, h.hour),
      label: hourLabel(c.name, h.hour, lang),
      box: h.box,
    })),
    ...c.gaps.map((g) => ({
      id: gapPart(id, g.from),
      label: gapLabel(c.name, g.from, hourAfter(g.from), lang),
      box: g.box,
      outline: [g.corners],
    })),
  ];
}

/**
 * A clock's hands at a time, each with the band along it, where its hours are parts; the short one
 * at another time where the clock is supposed to keep its hour.
 */
export function handParts(
  c: LaidClock,
  time: Time | null,
  lang: Language,
  shortAt: Time | null = time,
): PanelPart[] {
  if (time === null || shortAt === null || !c.parted) return [];
  const tips = { ...handsAt(c, time), short: handsAt(c, shortAt).short };
  return (["short", "long"] as const).map((hand) => {
    const outline = [band(c.centre, tips[hand], HAND_BAND)];
    return {
      id: handPart(c.clock.id, hand),
      label: handLabel(c.name, hand, lang),
      box: boxAround(outline[0] as Point[], 0),
      outline,
    };
  });
}

/** A clock's buttons, where it turns; where it turns by both hops, the hour's first. */
export function buttonParts(c: LaidClock, lang: Language): PanelPart[] {
  if (!c.turns || c.buttons === null) return [];
  const { buttons, hourButtons } = c;
  const ways = ["back", "on"] as const;
  return [
    ...(hourButtons === null
      ? []
      : ways.map((button) => ({
          id: hourButtonPart(c.clock.id, button),
          label: buttonLabel(c.name, button, hourMinutes, lang),
          box: hourButtons[button],
        }))),
    ...ways.map((button) => ({
      id: buttonPart(c.clock.id, button),
      label: buttonLabel(c.name, button, c.hop, lang),
      box: buttons[button],
    })),
  ];
}
