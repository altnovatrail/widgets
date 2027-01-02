// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector: a few vectors that between them still draw each thing any vector draws, so
// that an engine's own way with SVG or with a touch shows on each thing at least once, at a
// fraction of the time. The panel has no motion, so the sample is played once. What a vector draws
// is read from its scene and the moves it plays, so a new member of the scene counts here with no
// change.
import { isObject } from "../../cores/json.js";
import { isLetter, STAR } from "../../kinds/sums/column.js";
import { columnGoalNames } from "../../kinds/sums/columnGoals.js";
import { sums } from "../../kinds/sums/index.js";
import type { Scene } from "../../kinds/sums/kind.js";
import { numberGoalNames } from "../../kinds/sums/number.js";
import { pictureNames } from "../../kinds/sums/pictures.js";

/** A scene vector as far as the sample reads it. */
export interface Sampled {
  readonly scene: unknown;
  readonly start?: unknown;
  readonly sequences: readonly (readonly { readonly move: unknown; readonly state?: unknown }[])[];
}

/** The vectors of the sample, by their files in `kinds/sums/vectors/`. */
export const SAMPLE: readonly string[] = [
  "cases.json",
  "digits-3-key.json",
  "digits-6-fork.json",
  "digits-6-key-worth-one.json",
  "digits-6-riddle.json",
  "divisibility-4-key.json",
  "impossible-6-fork.json",
  "impossible-6-key-can.json",
  "missing-digits-4-factor.json",
  "number-puzzles-6-fork.json",
  "number-puzzles-6-key.json",
  "number-puzzles-6-own-ring.json",
  "number-puzzles-kai-two-darts.json",
  "number-puzzles-most-points.json",
  "number-puzzles-nadia-two-darts.json",
  "rows-and-columns-4-key-sum.json",
  "sums-column-number.json",
  "sums-column-stars.json",
  "sums-cross-two.json",
  "sums-divisibility-5-key.json",
  "sums-magic-square.json",
  "sums-missing-digits-5-fork.json",
  "sums-missing-digits-5-key.json",
  "sums-number-puzzles-5-key.json",
  "sums-pool-cases.json",
  "sums-riddle.json",
  "sums-star-five.json",
  "sums-star-six.json",
  "sums-tally-tray-refusals.json",
  "sums-targets-look.json",
  "sums-triangle-four.json",
  "sums-wall-four.json",
];

/** The width of the test host's iframe in CSS pixels, at which the engines play the vectors. */
export const PLAYED_AT = 640;

/**
 * The members of the scene the panel does not draw yet: until it does, the engines and the sample
 * leave out every vector whose scene names one. The list is empty: the panel draws every member.
 */
export const UNDRAWN_SCENE: readonly string[] = [];

/**
 * The moves the panel plays by a tap with no handle of the kind's own yet: until the kind's handles
 * file names one, a tutor makes it by no call, and the handles' tests leave out every vector that
 * plays one. The list is empty: every move has its handle.
 */
export const UNHANDLED: readonly string[] = [];

/** Whether every move a vector plays has its handle, none of them named in `UNHANDLED`. */
export const isHandled = (vector: {
  readonly sequences: readonly (readonly { readonly move: unknown }[])[];
}): boolean =>
  vector.sequences.every((sequence) =>
    sequence.every(
      ({ move }) => !isObject(move) || Object.keys(move).every((op) => !UNHANDLED.includes(op)),
    ),
  );

/** Whether the panel draws every member the vector's scene names. */
export const isDrawn = (vector: { readonly scene: unknown }): boolean =>
  Object.keys(isObject(vector.scene) ? vector.scene : {}).every(
    (name) => !UNDRAWN_SCENE.includes(name),
  );

/**
 * What a target lays, each thing a few words: one board, a line of two or two lines, a label, the
 * darts given, the darts to throw, the options, and the goal by what it asks — the most and the
 * fewest, which lay alike, as the goal of a board.
 */
function laidTarget(scene: Scene, found: Set<string>): void {
  const boards = scene.targets ?? [];
  const lines = ["one board", "a line of boards", "two lines of boards", "two lines of boards"];
  found.add(lines[boards.length - 1] as string);
  if (boards.some((b) => b.label !== null)) found.add("a board's label");
  if (boards.some((b) => b.hits.length > 0)) found.add("darts given");
  if (scene.throws > 0) found.add("darts to throw");
  if (scene.options !== null) found.add("options");
  const asks = scene.goal?.asks;
  if (asks === "most" || asks === "fewest") found.add("the goal of a board");
  else if (asks !== undefined) found.add(`goal ${asks}`);
}

/**
 * What a scene lays, each thing a few words: its figure — a wall by its rows, a triangle by its
 * side, a cross by its arm, a star by its points, a grid, of equal lines or not, and its diagonals, a column by its sign or a product, with a star and a letter where it holds one, or a number of digit cards or with digits given, its sums and its tests —, a place asked and an empty one, the tags of lines' own sums, the row of options, a pool and a
 * number twice in it, and the goal by what it asks, a column's own alike; or a target, as `laidTarget` reads it.
 */
function laid(scene: Scene, found: Set<string>): void {
  if (scene.alone !== null) {
    const { name, options } = scene.alone;
    const ring = (name === "window" && options.ring) || (name === "tally" && options.by === "ring");
    found.add(`a picture of ${name}${ring ? " in a ring" : ""}`);
    return;
  }
  if (scene.targets !== null) {
    laidTarget(scene, found);
    return;
  }
  const magic = scene.magic;
  const column = scene.column;
  if (column !== null || scene.product !== null) {
    found.add(column === null ? "a product" : `a column ${column.sign}`);
    if (scene.product?.smaller != null) found.add("the smaller factor told");
    if (scene.product?.apart === true) found.add("a result to take apart");
    if (scene.places.some((p) => p.holds === STAR)) found.add("a star");
    if (scene.places.some((p) => isLetter(p.holds))) found.add("a letter");
  } else if (scene.number !== null) {
    found.add(scene.number.given ? "a number with digits given" : "a number of digit cards");
    if (scene.number.digitSum) found.add("a sum of digits");
    if (scene.number.alternating) found.add("digits taken by turns");
    if (scene.number.by.length > 0) found.add("a test of a number");
  } else if (magic === null) {
    const rows = Math.max(0, ...scene.places.map((p) => Number(p.id.split("-")[1])));
    found.add(`a wall of ${rows} rows`);
  } else if (magic.shape === "grid") {
    found.add(magic.equal ? "a grid of equal lines" : "a grid");
    if (magic.lines.length > magic.size + magic.columns) found.add("a grid's diagonals");
  } else {
    found.add(`a magic ${magic.shape} of ${magic.size}`);
    if (magic.equal) found.add("equal lines off a grid");
  }
  if (scene.asked !== null) found.add("a place asked");
  if (scene.places.some((p) => p.holds === null)) found.add("an empty place");
  if (magic?.lines.some((line) => line.tag !== null)) found.add("a sum's tag");
  if (scene.box !== null) found.add(scene.once ? "a pool" : "Options");
  if (scene.box !== null && !scene.chooses) found.add("no choice of a card");
  if (scene.box !== null && new Set(scene.box).size < scene.box.length) found.add("a number twice");
  const asks = scene.goal?.asks;
  // A column's own goals lay nothing on the panel, each alike, and so do a number's.
  if (asks !== undefined && (columnGoalNames as readonly string[]).includes(asks)) {
    found.add("a goal of a column");
  } else if (asks !== undefined && (numberGoalNames as readonly string[]).includes(asks)) {
    found.add("a goal of a number");
  } else if (asks !== undefined && asks !== "apart") found.add(`goal ${asks}`);
}

/**
 * What a move plays to a state, read off the move and the states before and after it: a tap, or a
 * fork's supposition, which the engines play by its handle.
 */
function played(
  move: Record<string, unknown>,
  before: Record<string, unknown>,
  now: Record<string, unknown>,
): string {
  for (const name of pictureNames) {
    const held = move[name];
    if (isObject(held)) return `${name}: ${Object.keys(held)[0]}`;
  }
  if (isObject(move.fill)) {
    const was = isObject(before.filled) ? before.filled : {};
    const at = String(move.fill.at);
    const number = move.fill.number;
    if (was[at] !== undefined) return "a fill in place of another";
    // A card of a pool moved: the number leaves a place that held it.
    const left = Object.entries(was).some(
      ([place, n]) => n === number && isObject(now.filled) && now.filled[place] === undefined,
    );
    return left ? "a fill that moves a card" : "a fill";
  }
  if (isObject(move.take)) return "a place emptied";
  if (isObject(move.suppose)) return "a supposition";
  if (isObject(move.throw)) return "a throw";
  if (move["take-apart"] === true) return "a result taken apart";
  if (now.chosen === null) return "a choice let go";
  // A target's state holds no places: its choice is of an option, which a tap on its pill makes.
  if (!("filled" in now)) return "an option chosen";
  return (before.chosen ?? null) === null ? "choose" : "choose in place of another";
}

/**
 * What a vector draws and plays, each thing a few words, as `laid` reads its scene; and each move it
 * plays to a state — a fill, one in place of another, one that moves a card of a pool, a place emptied, a choice,
 * one in place of another and one let go, a supposition, a result taken apart, a throw, an option chosen. A vector the kind does not take, with no
 * start, or whose scene the panel does not draw draws nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined || !isDrawn(vector)) return found;
  const read = sums.read(vector.scene);
  if (!read.ok) return found;
  laid(read.scene, found);
  const start = isObject(vector.start) ? vector.start.state : undefined;
  for (const sequence of vector.sequences) {
    let before: Record<string, unknown> = isObject(start) ? start : {};
    for (const step of sequence) {
      if (!isObject(step.state) || !isObject(step.move)) continue;
      const plays = played(step.move, before, step.state);
      found.add(plays);
      // A supposition writes out two equal lines' sums, and answers a number's tests.
      if (plays === "a supposition" && read.scene.magic?.equal === true) {
        found.add("two equal lines written out");
      }
      if (plays === "a supposition" && read.scene.product?.whole != null) {
        found.add("a result shared by a factor");
      }
      if (plays === "a supposition" && (read.scene.number?.by.length ?? 0) > 0) {
        found.add("a test answered");
      }
      before = step.state;
    }
  }
  return found;
}
