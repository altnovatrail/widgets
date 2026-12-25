// The arcs over a row whose cards are joined in pairs, worked out with no DOM: a bracket from the
// one card up and over to the other, its corners rounded, the pair's sum in the middle of its top;
// one within the other, a level for each distance between two cards, so that a pair keeps its height
// whatever is joined before or after it, and the row keeps the room of them all from the start. A
// count of pairs supposed is laid the same way, dashed, each card it leaves ringed; a middle card
// joined with itself has a small arc of its own, ringed too, and one added alone its number on a
// stem. And what a tap on a card means: the first chooses it, the second joins the two, and a tap on
// a card joined parts its pair.

import type { Line } from "../../kinds/line/line.js";
import { cardAt, type Pair, sumOf } from "../../kinds/line/pairs.js";
import type { Box, Point } from "../frame.js";
import { placeRingAt, type Ring } from "./clear.js";
import type { Tapped } from "./gesture.js";
import type { Layout } from "./layout.js";
import type { Picture } from "./picture.js";
import { BREAK_OUT } from "./suppose.js";

/**
 * The arcs: how far over the cards the lowest one's top lies, how far apart two levels are, the room
 * over the highest, the rounding of a corner, how far over the card an arc starts, and the height of
 * its sum.
 */
export const ARC = { first: 17, level: 18, top: 9, corner: 7, foot: 2, sum: 13 } as const;

/** How many levels the arcs over a row take: one for each two cards, the middle one's own the lowest. */
const levelsOf = (line: Pick<Line, "places">): number => Math.ceil(line.places / 2);

/** The room the arcs take over the row, from the tops of its cards. */
export const arcsRoom = (line: Pick<Line, "places">): number =>
  ARC.first + (levelsOf(line) - 1) * ARC.level + ARC.top;

/** The part of a pair joined, by its places. */
export const pairPart = ([a, b]: Pair): string => `pair-${a}-${b}`;

/**
 * The level of each pair, 0 the lowest: the one its two cards' distance gives, or, where a pair laid
 * lower down the list has it over the same cards, the nearest one free: over the pairs laid within
 * it while there is such a one, and the lower of two as near, so that two short pairs that cross
 * leave the longer ones over them where they lay. The pairs from the ends inward each have their own.
 */
function levelled(line: Line, pairs: readonly Pair[]): readonly (readonly [Pair, number])[] {
  const laid: [Pair, number][] = [];
  const levels = Array.from({ length: levelsOf(line) }, (_, i) => i);
  for (const pair of [...pairs].sort(([a, b], [c, d]) => b - a - (d - c) || a - c)) {
    const [a, b] = pair;
    const own = Math.floor((b - a) / 2);
    const taken = laid.flatMap(([[c, d], level]) => (a < d && c < b ? [level] : []));
    const within = laid.flatMap(([[c, d], level]) => (a < c && d < b ? [level] : []));
    const open = levels.filter((level) => !taken.includes(level));
    const over = open.filter((level) => within.every((under) => under < level));
    const free = (over.length > 0 ? over : open).sort(
      (one, other) => Math.abs(one - own) - Math.abs(other - own) || one - other,
    );
    // Every pair has two cards of its own, so there are never more pairs than levels.
    laid.push([pair, free[0] ?? own]);
  }
  return laid;
}

/** An arc where it lies: its line, its words and their middle, and the box round its top. */
export interface ArcLaid {
  readonly id: string;
  readonly path: string;
  readonly text: { readonly at: Point; readonly text: string };
  readonly box: Box;
}

const pt = (x: number, y: number) => `${Math.round(x * 100) / 100} ${Math.round(y * 100) / 100}`;

/** A bracket up from one point, over at a height and down to another as low. */
function bracket(from: number, to: number, foot: number, top: number): string {
  const r = Math.min(ARC.corner, (to - from) / 2, foot - top);
  return [
    `M ${pt(from, foot)} L ${pt(from, top + r)} Q ${pt(from, top)} ${pt(from + r, top)}`,
    `L ${pt(to - r, top)} Q ${pt(to, top)} ${pt(to, top + r)} L ${pt(to, foot)}`,
  ].join(" ");
}

/** What the pairs lay on the stage. */
export interface PairsLaid {
  readonly arcs: readonly ArcLaid[];
  /** Whether the pairs are supposed, so that their arcs are dashed. */
  readonly supposed: boolean;
  /** The rings round the cards a supposition leaves, or joins with themselves. */
  readonly rings: readonly Ring[];
}

/** Where the pairs of a picture lie; none on a line that joins no pairs. */
export function pairsLaid(shown: Picture, l: Layout): PairsLaid {
  const line = shown.line;
  const laid = shown.paired;
  if (laid === null) return { arcs: [], supposed: false, rings: [] };
  const at = (place: number): Point => l.spots[place - line.first]?.at ?? l.centre;
  const tops = l.centre.y - l.thing / 2;
  const foot = tops - ARC.foot;
  const height = (level: number) => tops - ARC.first - level * ARC.level;
  const arc = (id: string, from: number, to: number, level: number, sum: number): ArcLaid => {
    const y = height(level);
    return {
      id,
      path: bracket(from, to, foot, y),
      text: { at: { x: (from + to) / 2, y }, text: String(sum) },
      box: { x: from, y: y - ARC.level / 2, width: to - from, height: ARC.level },
    };
  };
  const arcs = levelled(line, laid.joined).map(([pair, level]) =>
    arc(pairPart(pair), at(pair[0]).x, at(pair[1]).x, level, sumOf(line, pair)),
  );
  const { doubled, alone } = laid;
  if (doubled !== null) {
    const { x } = at(doubled);
    const half = l.thing / 2 - 1;
    const twice = sumOf(line, [doubled, doubled]);
    arcs.push(arc(pairPart([doubled, doubled]), x - half, x + half, 0, twice));
  }
  if (alone !== null) {
    const { x } = at(alone);
    const y = height(0);
    arcs.push({
      id: pairPart([alone, alone]),
      path: `M ${pt(x, foot)} L ${pt(x, y)}`,
      text: { at: { x, y }, text: String(cardAt(line, alone)) },
      box: { x: x - l.thing / 2, y: y - ARC.level / 2, width: l.thing, height: ARC.level },
    });
  }
  return {
    arcs,
    supposed: laid.supposed,
    rings: [...laid.left, ...(doubled === null ? [] : [doubled])].map((place) =>
      placeRingAt(l, at(place), l.thing / 2 + BREAK_OUT),
    ),
  };
}

/** What a tap on a card of a row joined in pairs does, with the card chosen, if any. */
export function pairOnPlace(shown: Picture, place: number, picked: number | undefined): Tapped {
  const joined = shown.joined.find((pair) => pair.includes(place));
  if (joined !== undefined) return { move: { pair: [...joined] }, picked: null };
  // A card chosen that has a pair since, as the tutor's handle gave it one, is none to join.
  const free = picked !== undefined && !shown.joined.some((pair) => pair.includes(picked));
  if (!free) return { picked: place };
  if (picked === place) return { picked: null };
  return { move: { pair: [Math.min(picked, place), Math.max(picked, place)] }, picked: null };
}
