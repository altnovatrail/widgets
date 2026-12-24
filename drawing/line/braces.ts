// The braces of a line over runs of its gaps, each with what they come to beside it, in CSS pixels:
// over a row on levels, the shorter runs lower, so that a brace never passes through another's
// words; inside a round ring along its arc, where the numbers leave the middle free, a run that
// overlaps another nearer the middle, past the other's words. Each brace ends at its run's two
// places, so a child sees which gaps it takes. Nothing here names the DOM.
import { type Brace, bracePart, gapsOf } from "../../kinds/line/braces.js";
import type { Line } from "../../kinds/line/line.js";
import { ASKED } from "../../kinds/line/things.js";
import type { Box, Point } from "../frame.js";

/** A brace where it lies: its line, its words and their middle, and the box round what it lays. */
export interface BraceLaid {
  readonly id: string;
  readonly path: string;
  /** From an upper level's ends down to the lowest, where no lower brace stands between. */
  readonly leaders: readonly (readonly [Point, Point])[];
  readonly text: { readonly at: Point; readonly text: string };
  /** Whether its words are the "?" of the question. */
  readonly asked: boolean;
  readonly box: Box;
}

/**
 * A brace over a row: the height of a level, of its bent ends, of the tip in its middle, and from
 * its line to its words' middle; the rounding of its bends, how far its ends keep in from its
 * places, so that two in a row stay apart, and the room over the top level.
 */
export const BRACE = {
  level: 32,
  depth: 8,
  tip: 4,
  words: 13,
  bend: 5,
  inset: 1.5,
  top: 3,
} as const;
/** The size of a brace's words, the room a character of them takes, and their height. */
export const WORTH = 14;
const CHARACTER = 8.4;
const HIGH = 16;

/** What a brace says: its worth with the unit, or the "?". */
export const worthText = (brace: Brace, unit: string | null): string =>
  brace.worth === null ? ASKED : unit === null ? String(brace.worth) : `${brace.worth} ${unit}`;

const wide = (words: string): number => words.length * CHARACTER;

const pt = (p: Point) => `${Math.round(p.x * 100) / 100} ${Math.round(p.y * 100) / 100}`;

/** The order braces take their levels in: a run of fewer gaps first, else as the scene has them. */
const byGaps = (line: Line): readonly Brace[] =>
  [...(line.braces?.runs ?? [])].sort((a, b) => gapsOf(line, a) - gapsOf(line, b));

interface Span {
  readonly brace: Brace;
  readonly level: number;
  readonly from: number;
  readonly to: number;
  readonly words: { readonly from: number; readonly to: number; readonly text: string };
}

/**
 * The level of each brace over a row, 0 the lowest: the first past every brace already laid whose
 * run or words it would touch. Words wider than their run stand past it, kept on the stage.
 */
function spansOf(line: Line, xOf: (place: number) => number, width: number): Span[] {
  const spans: Span[] = [];
  for (const brace of byGaps(line)) {
    const [from, to] = [xOf(brace.from) + BRACE.inset, xOf(brace.to) - BRACE.inset];
    const text = worthText(brace, line.braces?.unit ?? null);
    const half = wide(text) / 2;
    const middle = Math.min(width - half - 1, Math.max(half + 1, (from + to) / 2));
    const words = { from: middle - half, to: middle + half, text };
    const [left, right] = [Math.min(from, words.from), Math.max(to, words.to)];
    const over = spans.filter(
      (s) => left < Math.max(s.to, s.words.to) && right > Math.min(s.from, s.words.from),
    );
    const level = Math.max(-1, ...over.map((s) => s.level)) + 1;
    spans.push({ brace, level, from, to, words });
  }
  return spans;
}

/** The room the braces take over a row, from the top of what stands on its places. */
export function rowRoom(line: Line, xOf: (place: number) => number, width: number): number {
  const levels = spansOf(line, xOf, width).map((s) => s.level + 1);
  return levels.length === 0 ? 0 : Math.max(...levels) * BRACE.level + BRACE.top;
}

/** The braces over a row whose things, posts and marks' rings reach up to a height, `foot`. */
export function rowBraces(
  line: Line,
  xOf: (place: number) => number,
  width: number,
  foot: number,
): BraceLaid[] {
  const spans = spansOf(line, xOf, width);
  return spans.map(({ brace, level, from, to, words }) => {
    const ends = foot - level * BRACE.level;
    const y = ends - BRACE.depth;
    const middle = (from + to) / 2;
    const bend = Math.min(BRACE.bend, (to - from) / 4);
    const path = [
      `M ${pt({ x: from, y: ends })} Q ${pt({ x: from, y })} ${pt({ x: from + bend, y })}`,
      `L ${pt({ x: middle - bend, y })} Q ${pt({ x: middle, y })} ${pt({ x: middle, y: y - BRACE.tip })}`,
      `Q ${pt({ x: middle, y })} ${pt({ x: middle + bend, y })}`,
      `L ${pt({ x: to - bend, y })} Q ${pt({ x: to, y })} ${pt({ x: to, y: ends })}`,
    ].join(" ");
    const stands = (x: number) =>
      spans.some((s) => s.level < level && x > s.from - 4 && x < s.to + 4);
    const leaders = [from, to].flatMap((x): (readonly [Point, Point])[] =>
      level === 0 || stands(x)
        ? []
        : [
            [
              { x, y: ends },
              { x, y: foot },
            ],
          ],
    );
    const at = { x: (words.from + words.to) / 2, y: y - BRACE.words };
    const left = Math.min(from, words.from);
    return {
      id: bracePart(brace),
      path,
      leaders,
      text: { at, text: words.text },
      asked: brace.worth === null,
      box: {
        x: left,
        y: at.y - HIGH / 2,
        width: Math.max(to, words.to) - left,
        height: ends - at.y + HIGH / 2,
      },
    };
  });
}

/** A round ring as its braces need it: its middle, its radius and how far in its numbers lie. */
export interface Round {
  readonly centre: Point;
  readonly radius: number;
  /** How far in from the ring's line its numbers or things reach. */
  readonly inner: number;
}

/**
 * How far in from a brace of a ring one that overlaps it lies at the least, the least radius of an
 * arc, how clear its words keep of an arc and of other words, and in how many steps along a run a
 * free spot for them is sought.
 */
const RING = { level: 34, least: 10, clear: 3, steps: 24 } as const;

/** The words of a brace where they may stand: their box, and how far they lie from their run's middle. */
interface Spot {
  readonly at: Point;
  readonly box: Box;
  readonly off: number;
}

/** A run of a ring by its angles, clockwise from the top, and its words' size. */
interface Arc {
  readonly from: number;
  readonly to: number;
  readonly half: Point;
}

/**
 * The spots of an arc's words inside it, the middle of its run first, then out from it: upright, as
 * near the arc as their corners keep clear of it.
 */
function spotsOf(arc: Arc, centre: Point, radius: number): Spot[] {
  const room = radius - RING.clear;
  const middle = (arc.from + arc.to) / 2;
  const { half } = arc;
  return Array.from({ length: RING.steps + 1 }, (_, i) => {
    const off = ((i % 2 === 0 ? -1 : 1) * Math.ceil(i / 2) * (arc.to - arc.from)) / RING.steps;
    const u = { x: Math.cos(middle + off), y: Math.sin(middle + off) };
    // How far out along the way a corner meets the room's edge; the first corner to meet it decides.
    const far = [-1, 1].flatMap((sx) =>
      [-1, 1].map((sy) => {
        const corner = { x: sx * half.x, y: sy * half.y };
        const along = u.x * corner.x + u.y * corner.y;
        const left = along * along - corner.x * corner.x - corner.y * corner.y + room * room;
        return left < 0 ? 0 : Math.sqrt(left) - along;
      }),
    );
    const out = Math.max(0, Math.min(...far));
    const at = { x: centre.x + u.x * out, y: centre.y + u.y * out };
    const box = { x: at.x - half.x, y: at.y - half.y, width: 2 * half.x, height: 2 * half.y };
    return { at, box, off: Math.abs(off) };
  });
}

/** How far a box keeps from a point, 0 where it holds it. */
const clearOf = (box: Box, p: Point): number =>
  Math.hypot(
    Math.max(box.x - p.x, 0, p.x - box.x - box.width),
    Math.max(box.y - p.y, 0, p.y - box.y - box.height),
  );

/** How far two boxes keep apart along the axis they keep farther on; below 0 where they overlap. */
const between = (a: Box, b: Box): number =>
  Math.max(a.x - b.x - b.width, b.x - a.x - a.width, a.y - b.y - b.height, b.y - a.y - a.height);

/**
 * The braces inside a round ring: each an arc under its run with its ends bent out to its places,
 * its words within it near its run's middle; a brace of the whole way round leaves a little open
 * where it starts. Two whose runs share a gap lie one within the other, the inner past the outer's
 * words; the words of two go along their runs from the middles only as far as keeps them apart.
 */
export function ringBraces(line: Line, ring: Round): BraceLaid[] {
  const n = line.places;
  const outer = Math.max(RING.least + BRACE.depth, ring.radius - ring.inner);
  const arcs = byGaps(line).map((brace) => {
    const count = gapsOf(line, brace);
    const first = brace.from - line.first;
    const angle = (i: number) => -Math.PI / 2 + (2 * Math.PI * i) / n;
    const keep = Math.min(BRACE.inset / outer, Math.PI / n / 4) * (count === n ? 4 : 1);
    const words = worthText(brace, line.braces?.unit ?? null);
    return {
      brace,
      words,
      gaps: Array.from({ length: count }, (_, i) => (first + i) % n),
      from: angle(first) + keep,
      to: angle(first + count) - keep,
      half: { x: wide(words) / 2, y: HIGH / 2 },
    };
  });
  const [one, two] = arcs;
  if (one === undefined) return [];
  const spots = spotsOf(one, ring.centre, outer - BRACE.depth);
  let best = { first: spots[0] as Spot, second: undefined as Spot | undefined, inner: outer };
  if (two !== undefined) {
    const shares = two.gaps.some((gap) => one.gaps.includes(gap));
    const inside = spotsOf(two, ring.centre, outer - BRACE.depth);
    const words = Math.hypot(two.half.x, two.half.y) + RING.clear;
    let least = Number.POSITIVE_INFINITY;
    for (const first of spots) {
      const room = clearOf(first.box, ring.centre) - RING.clear;
      const inner = shares
        ? Math.max(RING.least + BRACE.depth, Math.min(outer - RING.level, room))
        : outer;
      // An arc that has not the room for its own words within it costs as much as it lacks.
      const lacks = shares ? Math.max(0, inner - room, words + BRACE.depth - inner) : 0;
      for (const second of shares ? spotsOf(two, ring.centre, inner - BRACE.depth) : inside) {
        const near = Math.max(0, RING.clear - between(first.box, second.box));
        const cost = first.off + second.off + 100 * (near + lacks);
        if (cost >= least) continue;
        least = cost;
        best = { first, second, inner };
      }
    }
  }
  return arcs.slice(0, 2).map((arc, i) => {
    const { brace, words, from, to } = arc;
    const ends = i === 0 ? outer : best.inner;
    const spot = (i === 0 ? best.first : best.second) as Spot;
    const r = ends - BRACE.depth;
    const bend = Math.min(BRACE.bend / r, (to - from) / 4);
    const at = (a: number, radius: number): Point => ({
      x: ring.centre.x + radius * Math.cos(a),
      y: ring.centre.y + radius * Math.sin(a),
    });
    const large = to - from - 2 * bend > Math.PI ? 1 : 0;
    const radius = Math.round(r * 100) / 100;
    const path = [
      `M ${pt(at(from, ends))} Q ${pt(at(from, r))} ${pt(at(from + bend, r))}`,
      `A ${radius} ${radius} 0 ${large} 1 ${pt(at(to - bend, r))}`,
      `Q ${pt(at(to, r))} ${pt(at(to, ends))}`,
    ].join(" ");
    return {
      id: bracePart(brace),
      path,
      leaders: [],
      text: { at: spot.at, text: words },
      asked: brace.worth === null,
      box: spot.box,
    };
  });
}
