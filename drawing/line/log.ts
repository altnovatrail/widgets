// A line drawn as a log or a pole, worked out with no DOM: its size on a stage of a width, and what
// the stage lays of it — each piece between two cuts a length of bark, its sawn face at its right,
// a slit between it and the next, so that the pieces are counted apart and a cut moves nothing; on
// a log the dashed lines at the inner places still whole; and the cuts a fork supposes, faded, with
// a ring round the first line they leave whole or round the end a cut falls on. The part a place
// takes is a strip across the log at it.
import type { Body } from "../../kinds/line/look.js";
import type { Box, Point } from "../frame.js";
import type { Layout } from "./layout.js";
import type { Picture } from "./picture.js";

/** A log's size on a stage. */
export interface LogSize {
  /** How far its ends lie from the stage's sides, its height, and the room over it and under it. */
  readonly edge: number;
  readonly high: number;
  readonly above: number;
  readonly below: number;
  /** The width of the slit a cut opens. */
  readonly slit: number;
}

/**
 * The sizes on a phone's sheet, a widget 298 wide, and on an iPad's, 630: a line of its width
 * between the two and held beyond, so that nothing steps. The room over it is for the marks round a
 * line and a cut supposed, the room under it for a path's numbers past the marks.
 */
const PHONE = { width: 298, edge: 14, log: 46, pole: 22, above: 17, below: 24, slit: 7 } as const;
const IPAD = { width: 630, edge: 26, log: 66, pole: 30, above: 20, below: 26, slit: 9 } as const;

/** A log's or a pole's size on a stage of a width. */
export function logSize(width: number, body: Body): LogSize {
  const share = Math.min(1, Math.max(0, (width - PHONE.width) / (IPAD.width - PHONE.width)));
  const of = (name: Exclude<keyof typeof PHONE, "width">) =>
    PHONE[name] + (IPAD[name] - PHONE[name]) * share;
  return {
    edge: of("edge"),
    high: of(body),
    above: of("above"),
    below: of("below"),
    slit: of("slit"),
  };
}

/** How far a line reaches past the bark either side, and a cut supposed. */
const LINE_OUT = 6;
const SUPPOSED_OUT = 10;
/** A log's sawn face: half its width, a share of the log's height. */
const FACE = 0.13;
/** Half the width of the ring round a line of a log, by its pitch: the least and the greatest. */
const RING = { share: 0.3, least: 11, most: 17, out: 13 } as const;
/**
 * The frame of a mark round a line, by the size of its kind's ring from the smallest's: half its
 * width and how far it stands out over the log, each grown by a share, so that several all show.
 */
const FRAME = { from: 8, half: 5, across: 0.75, out: 4, along: 0.5 } as const;
/** The stroke of a mark on the bark with its casing, half its width. */
const CASED = 3;
/** How far under a log a path's numbers lie, clear of the widest mark. */
export const PATH_OFF = 18;
/** Half the width of the strip an end takes a touch in. */
const END = 12;

/** A piece of a log: its bark, the grain on it, and its sawn face, as SVG paths' data. */
export interface PieceLaid {
  readonly bark: string;
  readonly grain: string | null;
  readonly face: string;
  readonly heart: string;
}

export interface LogLaid {
  readonly pieces: readonly PieceLaid[];
  /** The lines to saw at still whole, each from its top to its bottom; none on a pole. */
  readonly lines: readonly (readonly [Point, Point])[];
  /** The cuts supposed, each from its top to its bottom, the one that falls on the end last. */
  readonly supposed: readonly (readonly [Point, Point])[];
  /** The ring round the first line the cuts supposed leave whole, or round the end one falls on. */
  readonly ring: Box | null;
}

const r = (v: number): number => Math.round(v * 10) / 10;

/** An ellipse round a point as an SVG path's data. */
const ellipse = (x: number, y: number, rx: number, ry: number): string =>
  `M ${r(x - rx)} ${r(y)} a ${r(rx)} ${r(ry)} 0 1 0 ${r(2 * rx)} 0 a ${r(rx)} ${r(ry)} 0 1 0 ${r(-2 * rx)} 0 Z`;

/** A piece from one side to the other, its left side rounded as the log is, its face at the right. */
function piece(from: number, to: number, y: number, size: LogSize, grained: boolean): PieceLaid {
  const h = size.high;
  const f = h * FACE;
  const [a, b] = [from + f, to - f];
  // A piece too short for the grain between its ends lies without it.
  const room = b - f - 3 - (a + 7) > 0;
  const top = y - h / 2;
  return {
    bark: `M ${r(a)} ${r(top)} H ${r(b)} V ${r(top + h)} H ${r(a)} A ${r(f)} ${r(h / 2)} 0 0 1 ${r(a)} ${r(top)} Z`,
    grain:
      grained && room
        ? `M ${r(a + 4)} ${r(top + h * 0.3)} H ${r(b - f - 3)} M ${r(a + 7)} ${r(top + h * 0.7)} H ${r(b - f - 1)}`
        : null,
    face: ellipse(b, y, f, h / 2),
    heart: ellipse(b, y, f * 0.45, h * 0.22),
  };
}

/** The strip across a log a place takes a touch in: a line's as wide as a finger, an end's narrower. */
export function logStrip(l: Layout, index: number): Box {
  const at = l.spots[index]?.at as Point;
  const size = l.log as LogSize;
  const end = index === 0 || index === l.spots.length - 1;
  const half = end ? END : Math.min(l.pitch, 48) / 2;
  const high = size.high + 2 * LINE_OUT;
  return { x: at.x - half, y: at.y - high / 2, width: 2 * half, height: high };
}

/** The box of a mark round a line of a log: out from it by a mark's own size, so several show. */
export function logMark(l: Layout, index: number, size: number): Box {
  const at = l.spots[index]?.at as Point;
  const log = l.log as LogSize;
  const half = Math.min(
    log.edge - CASED,
    FRAME.half + Math.max(0, size - FRAME.from) * FRAME.across,
  );
  const high = log.high / 2 + FRAME.out + Math.max(0, size - FRAME.from) * FRAME.along;
  return { x: at.x - half, y: at.y - high, width: 2 * half, height: 2 * high };
}

/** What the stage lays of a log or a pole; nothing of another line. */
export function logLaid(shown: Picture, l: Layout): LogLaid | undefined {
  const size = l.log;
  const [first, last] = [l.spots[0], l.spots.at(-1)];
  if (size === undefined || first === undefined || last === undefined) return undefined;
  const y = first.at.y;
  const x = (place: number) => l.spots[place - shown.line.first]?.at.x as number;
  const log = shown.line.body === "log";
  const across = (at: number, out: number): readonly [Point, Point] => [
    { x: at, y: y - size.high / 2 - out },
    { x: at, y: y + size.high / 2 + out },
  ];
  const sides = shown.cuts.map((place) => [x(place) - size.slit / 2, x(place) + size.slit / 2]);
  const starts = [first.at.x, ...sides.map(([, right]) => right as number)];
  const ends = [...sides.map(([left]) => left as number), last.at.x];
  const guess = shown.sawn;
  const tried = guess === null ? [] : [...guess.laid, ...(guess.past === null ? [] : [guess.past])];
  const inner = l.spots.slice(1, -1).map((spot) => spot.number);
  const whole = inner.filter((place) => !shown.cuts.includes(place) && !tried.includes(place));
  const ringed = guess?.whole ?? guess?.past ?? null;
  const wide = Math.min(RING.most, Math.max(RING.least, l.pitch * RING.share));
  const half = Math.min(size.edge - CASED, wide);
  const high = size.high / 2 + RING.out;
  return {
    pieces: starts.map((from, i) => piece(from, ends[i] as number, y, size, log)),
    lines: log ? whole.map((place) => across(x(place), LINE_OUT)) : [],
    supposed: tried.map((place) => across(x(place), SUPPOSED_OUT)),
    ring:
      ringed === null
        ? null
        : { x: x(ringed) - half, y: y - high, width: 2 * half, height: 2 * high },
  };
}
