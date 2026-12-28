// What the handles of line and a lesson's step show on the stage, worked out with no DOM: the parts
// a move acts on, by which the solver's best path is numbered and each move's outcome marked; where
// each mark lies on the stage, a ring on a place, a band along a gap or an outline round a group of
// places, a gap between places or the row of options; and the posts or the gaps counted one by one
// along the line. The drawing lays them; the shell decides who may ask.

import { queueIn } from "../../kinds/line/change.js";
import { type Way, wayPart, ways } from "../../kinds/line/gears.js";
import { hopped } from "../../kinds/line/hops.js";
import type { Move } from "../../kinds/line/kind.js";
import { isPlace, type State } from "../../kinds/line/line.js";
import { LETTERS } from "../../kinds/line/parts.js";
import type { PatternOptions } from "../../kinds/line/pattern.js";
import type { RoundOptions } from "../../kinds/line/round.js";
import { type Run, runOf } from "../../kinds/line/story.js";
import { UNTOLD } from "../../kinds/line/things.js";
import type { GearsOptions } from "../../kinds/line/turn.js";
import type { Lesson, Stage } from "../../shell/widget.js";
import type { SolverShowing } from "../handles.js";
import { allMarks, type Mark, type Tutor } from "../solver.js";
import { cellCentre } from "./box.js";
import { aboveName, placeRingAt, type Ring, runOutline } from "./clear.js";
import { WAY, WAYS } from "./gears.js";
import {
  type Box,
  beside,
  between,
  DIGIT,
  gapOutline,
  isOmitted,
  LABEL,
  type Layout,
  letterRoom,
  midway,
  nameOf,
  type Point,
  roundedBox,
  type Spot,
} from "./layout.js";
import { listNamed, placeLaid } from "./lists.js";
import { logMark, PATH_OFF } from "./log.js";
import { pairsLaid } from "./pairs.js";
import {
  boxCentre,
  boxPart,
  bracesOf,
  gapId,
  indexOf,
  lettersBox,
  type Picture,
  squaresLaid,
} from "./picture.js";
import { afterIndex } from "./round.js";
import type { Copy } from "./rule.js";
import { stepLaid } from "./steps.js";

/** What the tutor may have counted one by one along the line. */
export type Counting = "posts" | "gaps";

/** What the drawing of line shows for its kind's handles, beside the shell's highlights. */
export interface Showings extends SolverShowing<State, Move> {
  /**
   * Numbers the posts, or the gaps between neighbouring posts, one by one along the line, as the
   * state has them each time it is laid, until clear.
   */
  count(what: Counting): void;
  /**
   * Outlines each copy of the part the row repeats, as the scene gives the row, until clear, the
   * next reply or another scene.
   */
  period(copies: readonly Copy[]): void;
  /**
   * Lays the answer of the scene's goal of patterns at the state of a version: it goes once the
   * drawing lays another version, and at clear.
   */
  answer(goal: PatternOptions, version: number): void;
  /**
   * Lays a showing of a queue's answer or of a step of its derivation at the state of a version:
   * it goes once the drawing lays another version, and at clear.
   */
  told(told: Told, version: number): void;
  /**
   * Lays the answer of the scene's goal of gears at the state of a version: it goes once the
   * drawing lays another version, and at clear.
   */
  chain(goal: GearsOptions, version: number): void;
  /**
   * Lays the answer of the scene's goal of a ring at the state of a version: it goes once the
   * drawing lays another version, and at clear.
   */
  round(goal: RoundOptions, version: number): void;
}

/** Why a step of a queue's derivation takes places from a name: a clue by its place among the
 * statement's, from 1, the name given on its place, or one name to a place. */
export type Reason = number | "given" | "one-each";

/**
 * What a showing of a queue lays, read off the scene: names faded on places, each crossed where a
 * step takes the place from it, or nothing on a place where the queue shown leaves it empty; the
 * things of the row of options framed; the places ringed; and, of a step, what the bar says of it —
 * its number and why, or of a try the name it leaves with no place.
 */
export interface Told {
  readonly laid: readonly {
    readonly place: number;
    readonly name: string | null;
    readonly crossed: boolean;
  }[];
  readonly box: readonly string[];
  readonly rings: readonly number[];
  readonly step?:
    | { readonly n: number; readonly by: readonly Reason[] }
    | { readonly n: number; readonly stuck: string };
}

/**
 * The parts a move acts on: the place a post goes on, a cut is made at or a cross put on; for a
 * jump the place it lands on and the button that makes it; for a fill the place and the thing of
 * the box, and for a choice the thing; for a change, from the queue it is played from — the state
 * laid, or the one given —, the name's place and the place just in front of it for a pass, the two
 * names' places for a swap, the name's place for a leaving, and the first empty place behind the
 * queue and the name's thing of the box for a joining; for a mark of a gear's way the gear and the
 * way of the panel; for a pair its two cards, for a list's next number the place it goes on, and for a
 * row's next step the gap it is written over — so a
 * move's mark goes where a tap or a key plays it.
 */
export function moveParts(
  shown: Picture,
  stage: Stage<State, Move>,
  from?: State,
): readonly string[] {
  const { move } = stage;
  if (Object.hasOwn(move, "change")) return changeParts(shown, move.change, from);
  const jump = move.jump;
  if (jump === "forward" || jump === "back") {
    const lands = stage.state.at;
    return isPlace(shown.line, lands) ? [String(lands), jump] : [jump];
  }
  const inBox = (thing: unknown) =>
    typeof thing === "string" && shown.box.includes(thing) ? [boxPart(thing)] : [];
  if (Object.hasOwn(move, "choose")) return inBox(move.choose);
  if (Object.hasOwn(move, "turn")) return turnParts(shown, move.turn);
  if (Array.isArray(move.pair)) return move.pair.map(String);
  if (Object.hasOwn(move, "next")) {
    const laid = placeLaid(shown.line, move.next, stage.state);
    return laid === undefined ? [] : [String(laid)];
  }
  if (Object.hasOwn(move, "step")) {
    const place = stepLaid(shown.line, stage.state);
    return place === undefined ? [] : [gapId([place, place + 1])];
  }
  const inner = (move.post ?? move.cut ?? move.cross_out ?? move.fill) as
    | { readonly at?: unknown; readonly thing?: unknown }
    | undefined;
  const place = isPlace(shown.line, inner?.at) ? [String(inner.at)] : [];
  return Object.hasOwn(move, "fill") ? [...place, ...inBox(inner?.thing)] : place;
}

/** The parts of a mark of a gear's way: the gear, where the line has it, and the way's cell. */
function turnParts(shown: Picture, turn: unknown): readonly string[] {
  const { at, way } = (turn ?? {}) as { readonly at?: unknown; readonly way?: unknown };
  return [
    ...(isPlace(shown.line, at) ? [String(at)] : []),
    ...(ways.includes(way as Way) ? [wayPart(way as Way)] : []),
  ];
}

/** The parts of a change of the queue, played from the queue laid or a state given. */
function changeParts(shown: Picture, change: unknown, from: State | undefined): readonly string[] {
  const queue = shown.queue;
  if (queue === null || typeof change !== "object" || change === null) return [];
  // A queue that changes lays a run, which a state with no queue of its own falls back to.
  const names =
    from === undefined ? queue.names : queueIn(shown.line, runOf(shown.line) as Run, from);
  const { passes, leaves, joins, swaps } = change as { [form: string]: unknown };
  if (Array.isArray(swaps)) {
    const two = swaps.map((name) => names.indexOf(String(name)));
    return two.every((i) => i >= 0) ? two.map((i) => String(queue.front + i)) : [];
  }
  const at = names.indexOf(String(passes ?? leaves));
  if (typeof passes === "string" && at > 0) {
    return [String(queue.front + at), String(queue.front + at - 1)];
  }
  if (typeof leaves === "string" && at >= 0) return [String(queue.front + at)];
  if (typeof joins === "string" && names.length < queue.room) {
    return [String(queue.front + names.length), boxPart(joins)];
  }
  return [];
}

/**
 * Every mark the line shows, in the order it lays them, the last over the others: the lesson's
 * parts, its next move where the step shows the best path, the solver's showings, the tutor's
 * highlights, and the keys' place.
 */
export function lineMarks(
  shown: Picture,
  lesson: Lesson<State, Move> | undefined,
  tutor: Tutor<State, Move> | undefined,
  highlights: readonly string[],
  cursor: string | undefined,
): readonly Mark[] {
  return allMarks(
    (stage, from) => moveParts(shown, stage, from),
    lesson,
    tutor,
    highlights,
    cursor,
  );
}

/**
 * A mark as the stage lays it: a ring on a place, and its label; a band along a gap between posts;
 * or an outline round a group of places, a gap between places or the row of options; a frame round
 * the option in words, or round a line of a log, with a path's label.
 */
export type Laid =
  | {
      readonly kind: string;
      readonly ring: Ring;
      readonly label?: { readonly at: Point; readonly text: string };
    }
  | { readonly kind: string; readonly band: string }
  | { readonly kind: string; readonly outline: string }
  | {
      readonly kind: string;
      readonly frame: string;
      readonly label?: { readonly at: Point; readonly text: string };
    };

/** The kinds of mark that a group of neighbouring places takes as one outline round them all. */
const GROUPED: readonly string[] = ["highlight", "lesson"];

/**
 * The runs of neighbouring places among some, by their indices, each from its first to its last,
 * forward: on a ring round past its last place. A place alone is no run.
 */
export function runsOf(indices: readonly number[], n: number, closed: boolean): [number, number][] {
  const has = new Set(indices);
  if (closed && has.size === n) return [[0, n - 1]];
  const runs: [number, number][] = [];
  for (const i of [...has].sort((a, b) => a - b)) {
    const before = closed ? (i + n - 1) % n : i - 1;
    if (has.has(before)) continue;
    let last = i;
    for (let next = closed ? (last + 1) % n : last + 1; has.has(next) && next !== i; ) {
      last = next;
      next = closed ? (last + 1) % n : last + 1;
    }
    if (last !== i) runs.push([i, last]);
  }
  return runs;
}

/** The room a box's outline keeps round it, and the rounding of its corners. */
const BOX_OUT = 3;

// The rings of a place's marks, by their kinds, each its own size so that several on one place all
// show: the keys' outermost, then the highlight, the lesson's, the best path's and the outcome's,
// the lesson's hint a dot in the middle.
const RING: Readonly<Record<string, number>> = {
  cursor: 20,
  highlight: 17,
  lesson: 14,
  path: 11,
  outcome: 8,
  hint: 5,
};

/**
 * How far a path's number lies from its place, beyond the place's own number; on lists of numbers
 * at the foot of the place, which holds no card yet where a next number goes, under the tile's dots.
 */
export const pathOff = (l: Layout): number =>
  l.lists !== undefined
    ? l.thing / 2 - 8
    : l.numberOff + (l.log === undefined ? 15 : PATH_OFF) + letterRoom(l.letters);

/**
 * Whether a number at a point stands clear of every number kept so far, by its width and theirs
 * and a little room, so that a dense line's numbers never overlap.
 */
export function standsClear(
  kept: readonly { readonly at: Point; readonly text: string }[],
  at: Point,
  words: string,
): boolean {
  return kept.every(
    (other) =>
      Math.hypot(at.x - other.at.x, at.y - other.at.y) >=
      (DIGIT * (words.length + other.text.length)) / 2 + 4,
  );
}

/**
 * A mark's ring round a thing of a side: its kind's own size, grown by as much as half the thing
 * passes 8 px, so that each ring keeps its place among the others round a large thing.
 */
export const ringOf = (kind: string, side: number): number =>
  (RING[kind.split(" ")[0] as string] ?? (RING.highlight as number)) + Math.max(0, side / 2 - 8);

/**
 * A mark's ring round a place: round a gear each kind 2 px out from the next smaller kind's, from
 * 2 px past its tips to the cursor's 10, so the end gears' rings stay on the stage, the hint's dot
 * on its hub; round any other place, round its thing.
 */
export function placeRing(l: Layout, kind: string): number {
  if (l.gear === undefined) return ringOf(kind, l.thing);
  const hint = RING.hint as number;
  const own = RING[kind.split(" ")[0] as string] ?? (RING.highlight as number);
  return own === hint ? hint : l.gear.outer + ((own - hint) * 2) / 3;
}

/**
 * The runs of neighbouring gears split where a gear does not touch the next, by its index, so that
 * no outline joins two gears across a gap: a piece of one gear is no run.
 */
export function splitRuns(
  runs: readonly [number, number][],
  apart: ReadonlySet<number>,
): [number, number][] {
  // Gears lie on an open line, so a run to split never goes round past the last place.
  if (apart.size === 0) return [...runs];
  const out: [number, number][] = [];
  for (const [from, to] of runs) {
    let start = from;
    for (let i = from; i < to; i++) {
      if (!apart.has(i)) continue;
      if (i > start) out.push([start, i]);
      start = i + 1;
    }
    if (to > start) out.push([start, to]);
  }
  return out;
}

/**
 * The marks on the stage: those on a place, of the ring after its turn too, or a thing among the
 * options as rings, a path's numbers beyond the place's own — where one would overlap another, left
 * out —, and those on a gap between posts as bands along it; a highlight's or a lesson's run of
 * neighbouring places as one outline round them, a gap between places, a brace and a square of a
 * figure as its frame and the row of options round its cells; a mark on another part — the jumper,
 * a counter, a jump's button — the drawing lays on that part.
 */
export function stageMarks(shown: Picture, l: Layout, marks: readonly Mark[]): readonly Laid[] {
  const line = shown.line;
  const laid: Laid[] = [];
  const labels: { at: Point; text: string }[] = [];
  // Only a line of things or of gears groups its places: a fence's neighbouring places keep their
  // rings, which its posts stand clear of. Gears apart are never one group.
  const bare = shown.held === null && shown.gears === null && shown.lists === null;
  const groups = bare ? [] : GROUPED;
  const apart = new Set((shown.gears?.gears.apart ?? []).map((place) => indexOf(line, place)));
  // A pole's inner places are not drawn, but a solver's showing on one says where a cut goes.
  const placeOf = (id: string) =>
    /^[0-9]+$/.test(id) &&
    l.spots[indexOf(line, Number(id))] !== undefined &&
    (l.log !== undefined || !isOmitted(l, indexOf(line, Number(id))))
      ? indexOf(line, Number(id))
      : undefined;
  // Each run of neighbouring places a kind groups, by the places in it, outlined once.
  const grouped = new Map<string, { readonly outline: string; drawn: boolean }>();
  for (const kind of groups) {
    const indices = marks.flatMap((mark) => {
      const i = mark.kind === kind ? placeOf(mark.id) : undefined;
      return i === undefined ? [] : [i];
    });
    for (const [from, to] of splitRuns(runsOf(indices, l.spots.length, line.closed), apart)) {
      const across = placeRing(l, kind);
      const whole = line.closed && from === 0 && to === l.spots.length - 1;
      const beyond = whole ? Math.PI * l.radius : across;
      const outline = runOutline(l, from, to, across, beyond, across);
      if (outline === undefined) continue;
      const run = { outline, drawn: false };
      for (let i = from; ; i = (i + 1) % l.spots.length) {
        grouped.set(`${kind} ${i}`, run);
        if (i === to) break;
      }
    }
  }
  for (const mark of marks) {
    const index = placeOf(mark.id);
    const run = index === undefined ? undefined : grouped.get(`${mark.kind} ${index}`);
    if (run !== undefined) {
      if (!run.drawn) laid.push({ kind: mark.kind, outline: run.outline });
      run.drawn = true;
      continue;
    }
    const spot = index === undefined ? undefined : l.spots[index];
    if (spot !== undefined) {
      const r = placeRing(l, mark.kind);
      const label =
        mark.label === undefined ? undefined : { at: beside(spot, -pathOff(l)), text: mark.label };
      const shows = label !== undefined && standsClear(labels, label.at, label.text);
      if (shows) labels.push(label);
      // Round a line across a log the ring is drawn out as the line is; the hint stays a dot.
      if (l.log !== undefined && index !== undefined && mark.kind !== "hint") {
        const frame = roundedBox(logMark(l, index, r), 9);
        laid.push({ kind: mark.kind, frame, ...(shows ? { label } : {}) });
        continue;
      }
      const ring = placeRingAt(l, spot.at, r);
      laid.push({ kind: mark.kind, ring, ...(shows ? { label } : {}) });
      continue;
    }
    const turned = l.after?.spots[afterIndex(l, mark.id)];
    if (turned !== undefined) {
      const ring = placeRingAt(l, turned.at, placeRing(l, mark.kind));
      laid.push({ kind: mark.kind, ring });
      continue;
    }
    const ways = waysMark(l, mark.kind, mark.id);
    if (ways !== undefined) {
      laid.push(ways);
      continue;
    }
    const inBox = shown.box.findIndex((thing) => boxPart(thing) === mark.id);
    const cell = l.box?.cells[inBox];
    if (shown.box[inBox] === UNTOLD && cell !== undefined) {
      // The option's words are no thing to ring: its cell is framed, as far out as the kind's ring
      // stands out from a thing of the box, so the kinds still keep their order.
      const size = l.box?.size ?? 0;
      const out = ringOf(mark.kind, size) - size / 2 - 4;
      const frame = { x: cell.x - out, y: cell.y - out };
      laid.push({
        kind: mark.kind,
        frame: roundedBox(
          { ...frame, width: cell.width + 2 * out, height: cell.height + 2 * out },
          8,
        ),
      });
      continue;
    }
    const at = inBox < 0 ? undefined : boxCentre(l, inBox);
    if (at !== undefined) {
      const size = l.box?.size ?? 0;
      const r = ringOf(mark.kind, size);
      const named = nameOf(line.things.get(shown.box[inBox] ?? "")) !== undefined;
      laid.push({ kind: mark.kind, ring: named ? aboveName(at, size, r) : { at, r } });
      continue;
    }
    const gap = shown.gaps.find((g) => gapId(g) === mark.id);
    if (gap !== undefined && !hopped(line, gap)) {
      laid.push({
        kind: mark.kind,
        band: between(l, indexOf(line, gap[0]), indexOf(line, gap[1])),
      });
      continue;
    }
    const first = shown.gapped ? gapBetween(shown, l, mark.id) : -1;
    if (first >= 0) {
      laid.push({ kind: mark.kind, outline: gapOutline(l, first) });
      continue;
    }
    const row = lineRow(shown, l, mark.id);
    if (row !== undefined) {
      const across = placeRing(l, mark.kind);
      const outline = runOutline(l, row[0], row[1], across, across, across);
      if (outline !== undefined) laid.push({ kind: mark.kind, outline });
      continue;
    }
    const framed =
      bracesOf(shown, l).find((brace) => brace.id === mark.id)?.box ??
      squaresLaid(shown, l).find((square) => square.id === mark.id)?.box ??
      pairsLaid(shown, l).arcs.find((arc) => arc.id === mark.id)?.box ??
      l.lists?.boxes[listNamed(mark.id, l.lists.boxes)];
    if (framed !== undefined) {
      laid.push({ kind: mark.kind, outline: roundedBox(framed, 4) });
      continue;
    }
    const letters = mark.id === LETTERS ? lettersBox(shown, l) : undefined;
    if (letters !== undefined) {
      laid.push({ kind: mark.kind, outline: roundedBox(grown(letters, BOX_OUT), 6) });
      continue;
    }
    if (mark.id === "box" && l.box !== undefined) {
      const b = l.box.box;
      laid.push({
        kind: mark.kind,
        outline: roundedBox(
          {
            x: b.x - BOX_OUT,
            y: b.y - BOX_OUT,
            width: b.width + 2 * BOX_OUT,
            height: b.height + 2 * BOX_OUT,
          },
          6,
        ),
      });
    }
  }
  return laid;
}

/** A line of a row laid in lines by its part's ID, the indices of its places shown; none for another part. */
function lineRow(shown: Picture, l: Layout, id: string): readonly [number, number] | undefined {
  const named = /^line-([0-9]+)-([0-9]+)$/.exec(id);
  if (named === null || l.lines === undefined) return undefined;
  const first = Number(named[1]) - shown.line.first;
  return l.lines.rows.find(([from]) => from === first);
}

/**
 * A mark on the panel of ways: a way's sign ringed as a thing among the options is, the panel
 * outlined round its cells; none where the mark is on neither.
 */
function waysMark(l: Layout, kind: string, id: string): Laid | undefined {
  const ways = l.ways;
  if (ways === undefined) return undefined;
  if (id === WAYS) return { kind, outline: roundedBox(grown(ways.box, BOX_OUT), 6) };
  const cell = ways.cells[ways.ways.findIndex((way) => wayPart(way) === id)];
  return cell === undefined
    ? undefined
    : { kind, ring: { at: cellCentre(cell), r: ringOf(kind, WAY.sign) } };
}

/** A box grown by a room on each side. */
const grown = (b: Box, by: number): Box => ({
  x: b.x - by,
  y: b.y - by,
  width: b.width + 2 * by,
  height: b.height + 2 * by,
});

/**
 * The index of the first of two neighbouring places whose gap an ID names, `"3-4"`, round a ring
 * the last's to the first; -1 where it names none.
 */
function gapBetween(shown: Picture, l: Layout, id: string): number {
  const n = l.spots.length;
  const pairs = shown.line.closed ? n : n - 1;
  for (let i = 0; i < pairs; i++) {
    const a = (l.spots[i] as Spot).number;
    const b = (l.spots[(i + 1) % n] as Spot).number;
    if (gapId([a, b]) === id) return i;
  }
  return -1;
}

/** The classes a part other than the stage's takes for its marks: a counter's or a button's. */
export function partClasses(id: string, marks: readonly Mark[]): string {
  const kinds = new Set(marks.filter((mark) => mark.id === id).map((mark) => mark.kind));
  const classes = [
    ...(kinds.has("highlight") || kinds.has("lesson") ? ["marked"] : []),
    ...[...kinds].filter((kind) => kind !== "highlight" && kind !== "lesson" && kind !== "cursor"),
  ];
  return classes.join(" ");
}

/** A number the tutor's count writes on the stage, and where. */
export interface Counted {
  readonly what: Counting;
  readonly text: string;
  readonly at: Point;
}

/** How far a post's count lies out beyond its top or its picture's, and a gap's from its rail. */
export const POST_COUNT = 10;
export const GAP_COUNT = 13;

/**
 * The numbers of the posts, and of the gaps between neighbouring posts, one by one along the line
 * from 1 — on a ring the gap past the last post last —, each where it is counted: a post's beyond
 * its top, a gap's out from the middle of its rail, under a row of things; where a number would
 * overlap one written before it, as on a dense line, it is left out, so the numbers written still
 * read in order. Where two hops may meet on a post's top, its number stands under the line, past the
 * places' own.
 */
export function counts(shown: Picture, l: Layout, what: ReadonlySet<Counting>): readonly Counted[] {
  const line = shown.line;
  const out: Counted[] = [];
  const add = (counting: Counting, at: Point, i: number) => {
    const text = String(i + 1);
    const before = out.filter((counted) => counted.what === counting);
    if (standsClear(before, at, text)) out.push({ what: counting, text, at });
  };
  if (what.has("posts")) {
    const under = l.numberOff + (l.labelled.includes(true) ? LABEL : 0);
    const off = line.hops ? -under : l.post + POST_COUNT + l.out;
    shown.posts.forEach((place, i) => {
      const spot = l.spots[indexOf(line, place)];
      if (spot !== undefined) add("posts", beside(spot, off), i);
    });
  }
  if (what.has("gaps")) {
    shown.gaps.forEach((gap, i) => {
      const middle = midway(l, indexOf(line, gap[0]), indexOf(line, gap[1]));
      // On a row of things the rail runs under the things, so its number stands under the places'
      // own.
      const off = l.under > 0 ? -(l.numberOff - l.under + GAP_COUNT) : GAP_COUNT;
      add("gaps", beside(middle, off), i);
    });
  }
  return out;
}
