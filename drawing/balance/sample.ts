// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector: a few vectors that between them still draw each thing any vector draws, so
// that an engine's own way with SVG or with a touch shows on each thing at least once, at a
// fraction of the time. The panel has no motion, so the sample is played once. What a vector draws
// is read from its scene, its layout and the taps it plays, so a new member of the scene counts
// here with no change.
import { isObject } from "../../cores/json.js";
import { breaksOf } from "../../kinds/balance/chain.js";
import { balance } from "../../kinds/balance/index.js";
import { isLever, type LeverScene } from "../../kinds/balance/leverKind.js";
import { isRows } from "../../kinds/balance/parts.js";
import { type Goal, letterOf, type Scene } from "../../kinds/balance/scene.js";
import { isTrial, type TrialScene } from "../../kinds/balance/trial.js";
import { layout } from "./layout.js";
import { leverTapped } from "./leverGesture.js";
import type { LaidRows } from "./rows.js";
import { layTrial } from "./trialLayout.js";

/** A scene vector as far as the sample reads it. */
export interface Sampled {
  readonly scene: unknown;
  readonly start?: unknown;
  readonly sequences: readonly (readonly { readonly move: unknown; readonly state?: unknown }[])[];
}

/** The vectors of the sample, by their files in `kinds/balance/vectors/`. */
export const SAMPLE: readonly string[] = [
  "averages-6-fork.json",
  "averages-6-key.json",
  "balance-2-fork.json",
  "balance-2-key.json",
  "balance-2-riddle.json",
  "balance-cases.json",
  "balance-four-red-balls.json",
  "balance-lesson-key.json",
  "balance-lever-mean.json",
  "balance-potato-onions.json",
  "cases.json",
  "shape-sums-3-key-one-of-each.json",
  "shape-sums-4-key.json",
  "shape-sums-5-fork.json",
  "shape-sums-5-key-one-letter.json",
  "shape-sums-5-letters-written.json",
  "shape-sums-lesson-fork.json",
  "shape-sums-lesson-key.json",
  "shape-sums-lesson-riddle.json",
  "shape-sums-suppose-number.json",
  "weighings-4-key.json",
  "weighings-5-key.json",
  "weighings-5-key-tilted.json",
];

/** The width of the test host's iframe in CSS pixels, at which the engines play the vectors. */
export const PLAYED_AT = 640;

/**
 * Whether the panel plays the vector's scene: every one but a scene of moves on rows of shapes and
 * numbers, which no tap of the panel makes and whose state the rows do not draw; the engines and the
 * sample leave such a vector out, and `just look` and the author's page lay its rows for the pen.
 */
export function isDrawn(vector: { readonly scene: unknown }): boolean {
  const read = balance.read(vector.scene);
  return !(read.ok && read.scene.moves.length > 0 && isRows(read.scene));
}

/** What a goal asks, by the member that names it, whatever order the scene writes its members in. */
const goalName = (goal: Goal): string =>
  ["which", "order", "odd", "count", "together", "weight", "values", "joined"].find(
    (k) => k in goal,
  ) ?? "";

/**
 * What a vector draws and plays, each thing a few words: the balances side by side or one under
 * another, tipped or level, each look of a thing on a pan and its copies; the options, a thing's
 * with its name or without and a word's by the scene's words or the interface's; the row of the
 * chain, the numbers beside the balances, a fork's supposition and the goal; and each tap it plays
 * to a state — a choice and a choice let go, a thing put on a place and another in its place, a
 * thing supposed and one that a balance breaks. A vector the kind does not take, with no start, or
 * that the panel does not play draws nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined || !isDrawn(vector)) return found;
  const read = balance.read(vector.scene);
  if (!read.ok) return found;
  const scene = read.scene;
  if (isTrial(scene)) return trialThings(vector, scene, found);
  if (isLever(scene)) return leverThings(vector, scene, found);
  const l = layout(scene, PLAYED_AT, "en");
  if (l.rows !== null) return rowThings(vector, l.rows, scene, found);
  found.add(l.beside ? "balances side by side" : "balances one under another");
  for (const b of l.balances) {
    if (b.asked)
      found.add(b.pans[1].things.length > 0 ? 'the balance of the "?"' : 'the pan of the "?"');
  }
  if (l.numbers.length > 0) found.add("numbers beside the balances");
  if (scene.fixed) found.add("balances that stay as laid");
  if (l.balances.some((b) => b.share !== null)) found.add("a share's pill");
  for (const b of scene.balances) {
    found.add(b.tilt === "level" ? "level balance" : "tipped balance");
    if ([...b.left, ...b.right].some((item) => item.count > 1)) found.add("copies on a pan");
    if ([...b.left, ...b.right].some((item) => item.count > 4)) found.add("a pan of many");
    for (const item of [...b.left, ...b.right]) {
      const look = scene.things.get(item.thing) ?? {};
      found.add(`a thing: ${Object.keys(look).find((k) => k !== "name" && k !== "color") ?? ""}`);
    }
  }
  for (const option of scene.options) {
    const look = scene.things.get(option);
    if (look === undefined) {
      found.add(option in scene.words ? "a word's option, the scene's words" : "a word's option");
    } else {
      found.add("name" in look ? "a thing's option with its name" : "a thing's option");
    }
  }
  if (scene.places > 0) found.add("row of the chain");
  if (scene.suppose) found.add("supposition");
  if (scene.goal !== null) found.add(`goal ${goalName(scene.goal)}`);
  for (const sequence of vector.sequences) {
    let chosen: unknown = null;
    let row: Readonly<Record<string, unknown>> = {};
    for (const step of sequence) {
      if (!isObject(step.state) || !isObject(step.move)) continue;
      const move = step.move;
      if (typeof move.choose === "number") found.add("choose a number beside the balances");
      if ("choose" in move) found.add(step.state.chosen === null ? "tap that lets go" : "choose");
      if ("choose" in move && chosen !== null && step.state.chosen !== null) {
        found.add("choose in place of another");
      }
      if (isObject(move.order)) {
        found.add(row[String(move.order.at)] === undefined ? "order" : "order in place of another");
      }
      if (isObject(move.suppose) && "balance" in move.suppose) {
        found.add("put" in move.suppose ? "suppose put on a pan" : "suppose off a pan");
      } else if (isObject(move.suppose)) {
        const thing = String(move.suppose.thing);
        found.add(breaksOf(scene, thing).length > 0 ? "supposition broken" : "suppose");
      }
      if ("off" in move) found.add("count" in move ? "several off both pans" : "off both pans");
      if ("swap" in move) found.add(move.balance === "?" ? 'swap on the "?"' : "swap");
      if ("share" in move) found.add("share");
      chosen = step.state.chosen;
      row = isObject(step.state.order) ? step.state.order : {};
    }
  }
  return found;
}

/**
 * What a vector of the learner's own weighing plays, its panel drawn alike whatever the goal asks: a
 * thing put on a pan or taken off it, and the pans weighed, level or tipped, by the button or laid and
 * weighed at once; the weighings the scene gives, and each word of what a thing can still be.
 */
function trialThings(vector: Sampled, scene: TrialScene, found: Set<string>): ReadonlySet<string> {
  found.add("things alike to weigh");
  if (scene.alike.made.length > 0) found.add("a weighing given");
  const marks = (state: unknown) => {
    const l = layTrial(scene, PLAYED_AT, "ipad", "en", [], state, false);
    for (const mark of l.marks) found.add(`a thing marked: ${mark}`);
  };
  marks(undefined);
  for (const sequence of vector.sequences) {
    for (const step of sequence) {
      if (!isObject(step.state) || !isObject(step.move)) continue;
      const { move, state } = step;
      marks(state);
      if ("put" in move) found.add(move.on === "beside" ? "a thing taken off" : "a thing put");
      const last = Array.isArray(state.log) ? (state.log.at(-1) as unknown) : undefined;
      if ("weigh" in move && isObject(last)) {
        found.add(last.tilt === "level" ? "weighed, level" : "weighed, tipped");
        if (isObject(move.weigh)) found.add("laid and weighed at once");
      }
    }
  }
  return found;
}

/**
 * What a vector of a beam at the mean draws and plays, its panel alike whatever the goal asks: how
 * many are in a group told or not, the distances told or written, the beam level or leaning to
 * either side, and each move it plays, by a tap or by its handle.
 */
function leverThings(vector: Sampled, scene: LeverScene, found: Set<string>): ReadonlySet<string> {
  const see = (state: unknown) => {
    const laid = layout(scene, PLAYED_AT, "en", [], state).lever;
    found.add(`a beam, lower: ${laid?.beam.tilt}`);
  };
  found.add("two groups on a beam");
  if (scene.lever.tells) found.add("distances told");
  if (scene.lever.total !== null) found.add("how many in all");
  if (scene.lever.plays.has("shift") || scene.lever.plays.has("place")) see(vector.start);
  for (const sequence of vector.sequences) {
    for (const step of sequence) {
      if (!isObject(step.state) || !isObject(step.move)) continue;
      const [move] = Object.keys(step.move);
      const taps = move === "place" || leverTapped(scene, step.move).length > 0;
      found.add(`on a beam: ${move}${taps ? "" : " by its handle"}`);
      see(step.state);
    }
  }
  return found;
}

/**
 * How many rows a state's new row holds, how many times it was halved, how many are off it, and into
 * how many parts it is shared, 0 where rows are added.
 */
type Tally = {
  readonly rows: number;
  readonly halves: number;
  readonly off: number;
  readonly shared: number;
};
const NO_ROWS: Tally = { rows: 0, halves: 0, off: 0, shared: 0 };
function tally(state: Readonly<Record<string, unknown>>): Tally {
  if (!isObject(state.joined)) return NO_ROWS;
  const { rows, halves = 0, off, shared = 0 } = state.joined;
  const count = (list: unknown) => (Array.isArray(list) ? list.length : 0);
  return { rows: count(rows), halves: Number(halves), off: count(off), shared: Number(shared) };
}

/**
 * What a vector of rows draws and plays: the rows and the row of options, copies of a shape on a row, a
 * number on a row and beside the things asked, the "?" row and the goal; and each tap it plays to
 * a state — a number chosen, another in its place and one let go, a number written in a shape,
 * another written in its place and one taken back, a shape taken off both sides of a row, a
 * shape or a number supposed off one side, and on the new row a row added or taken out, a half taken
 * or given back, and a row off the half or put back, or a row off the new row and a share, or a sum
 * shared and a row off that, and what one of each is supposed to come to; and letters for shapes.
 */
function rowThings(
  vector: Sampled,
  laid: LaidRows,
  scene: Pick<Scene, "goal" | "joinShare" | "things">,
  found: Set<string>,
): ReadonlySet<string> {
  const { goal, joinShare } = scene;
  if ([...scene.things.values()].some((look) => letterOf(look) !== undefined)) {
    found.add("a letter on a row");
  }
  found.add("rows of shapes and numbers");
  found.add("Options");
  for (const row of laid.rows) {
    const things = row.items.flatMap((it) => ("thing" in it.token ? [it.token.thing] : []));
    if (new Set(things).size < things.length) found.add("copies on a row");
    if (row.items.some((it) => "number" in it.token)) {
      found.add(row.asked ? "a number beside the things asked" : "a number on a row");
    }
    if (row.asked) found.add("the row of the ?");
    if (row.items.some((it) => "minus" in it.token)) found.add("a term taken away");
  }
  if (laid.sum !== null) found.add("the place of the new row");
  if (goal !== null) found.add(`goal ${goalName(goal)}`);
  for (const sequence of vector.sequences) {
    let chosen: unknown = null;
    let joined: Tally = NO_ROWS;
    let values: Readonly<Record<string, unknown>> = {};
    for (const step of sequence) {
      if (!isObject(step.state) || !isObject(step.move)) continue;
      const move = step.move;
      if ("choose" in move) {
        if (step.state.chosen === null) found.add("a number let go");
        else found.add(chosen === null ? "choose a number" : "a number in place of another");
      }
      if (isObject(move.swap)) {
        const shape = String(move.swap.shape);
        const now = isObject(step.state.values) ? step.state.values : undefined;
        if (now !== undefined && now[shape] === undefined) found.add("a number taken back");
        else
          found.add(values[shape] === undefined ? "write a number" : "write in place of another");
        if (letterOf(scene.things.get(shape)) !== undefined) found.add("a number for a letter");
      }
      const now = tally(step.state);
      if ("join" in move && joinShare && now.shared > 1) {
        found.add(now.off > joined.off ? "a row off a sum shared" : "a row back on a sum shared");
      } else if ("join" in move && now.shared > 0 && !joinShare) {
        const taken = now.off > joined.off ? "a row off the new row" : "a row back on the new row";
        if (now.rows !== joined.rows) {
          found.add(now.rows > 0 ? "a row the new row begins as" : "the new row left empty");
        } else found.add(taken);
      } else if ("join" in move && now.halves > 0) {
        found.add(now.off > joined.off ? "a row off the half" : "a row back on the half");
      } else if ("join" in move) {
        found.add(now.rows > joined.rows ? "a row added" : "a row taken out");
      }
      if ("halve" in move) found.add(now.halves > 0 ? "half taken" : "half given back");
      if ("share" in move) {
        const taken = joinShare ? "a sum shared" : "shared";
        found.add(now.shared > 1 ? taken : "a share given back");
      }
      joined = now;
      if (isObject(move.take)) found.add("take off both sides");
      if (isObject(move.suppose)) {
        found.add(
          "together" in move.suppose
            ? "suppose one of each together"
            : "shape" in move.suppose
              ? "suppose a shape's number"
              : typeof move.suppose.take === "number"
                ? "suppose a number off"
                : "suppose a shape off",
        );
      }
      chosen = step.state.chosen;
      values = isObject(step.state.values) ? step.state.values : {};
    }
  }
  return found;
}
