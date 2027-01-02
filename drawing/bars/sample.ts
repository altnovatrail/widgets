// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector: a few vectors that between them still draw each thing any vector draws, so
// that an engine's own way with SVG or with a touch shows on each thing at least once, at a
// fraction of the time. The sample is played again with its motion in every engine. What a vector
// draws is read from its scene and the taps it plays, so a new member of the scene counts here
// with no change.
import { isObject } from "../../cores/json.js";
import { countsOf } from "../../kinds/bars/counts.js";
import type { DoublingScene } from "../../kinds/bars/doubling.js";
import { bars } from "../../kinds/bars/index.js";
import type { JobScene } from "../../kinds/bars/job.js";
import type { Scene } from "../../kinds/bars/kind.js";
import type { LeastScene } from "../../kinds/bars/least.js";
import {
  type AnyScene,
  isDoubling,
  isJob,
  isLeast,
  isPercent,
  isPlans,
  isPoints,
  isRatio,
  isStore,
  isStrips,
  isTenfold,
  isThings,
} from "../../kinds/bars/modes.js";
import type { PercentScene } from "../../kinds/bars/percent.js";
import { asksUnder } from "../../kinds/bars/percentParts.js";
import type { PlansScene } from "../../kinds/bars/plans.js";
import type { PointsScene } from "../../kinds/bars/points.js";
import type { RatioScene } from "../../kinds/bars/ratio.js";
import { maxHeads, packOf, showsCards } from "../../kinds/bars/scene.js";
import type { StoreScene } from "../../kinds/bars/store.js";
import { SHARE } from "../../kinds/bars/strips.js";
import type { StripsScene } from "../../kinds/bars/stripsKind.js";
import type { TenfoldScene } from "../../kinds/bars/tenfold.js";
import { stripLines } from "./layout.js";
import { filledCount } from "./motion.js";

/** A scene vector as far as the sample reads it. */
export interface Sampled {
  readonly scene: unknown;
  readonly start?: unknown;
  readonly sequences: readonly (readonly { readonly move: unknown; readonly state?: unknown }[])[];
}

/** The vectors of the sample, by their files in `kinds/bars/vectors/`. */
export const SAMPLE: readonly string[] = [
  "bars-ages-ago.json",
  "bars-ages-gap.json",
  "bars-ages-gran.json",
  "bars-ages-one.json",
  "bars-ages-sum.json",
  "bars-cases.json",
  "bars-compare-fork.json",
  "bars-compare-key-paired.json",
  "bars-compare-notebook.json",
  "bars-compare-riddle.json",
  "bars-copies-plates.json",
  "bars-deal-pears.json",
  "bars-even-out-ponds.json",
  "bars-ladybirds-hide.json",
  "bars-lesson-key.json",
  "bars-pack-eggs.json",
  "bars-rows-kinds.json",
  "bars-to-reach-shells.json",
  "clever-counting-6-key-helper.json",
  "clever-counting-6-key-piece.json",
  "compare-groups-2-fork.json",
  "compare-groups-3-more.json",
  "compare-groups-fewest-toys.json",
  "compare-groups-lollipop-jars.json",
  "decimals-6-key-ten.json",
  "doubling-parts.json",
  "equal-groups-3-trays.json",
  "excess-deficit-5-key-each.json",
  "fractions-3-three-cuts.json",
  "fractions-5-key-eighth.json",
  "fractions-boats-more-blue.json",
  "job-both.json",
  "job-drain.json",
  "job-hours.json",
  "job-late.json",
  "job-three.json",
  "least-cases.json",
  "least-left.json",
  "legs-and-ears-2-notebook.json",
  "legs-and-ears-4-riddle.json",
  "legs-and-ears-bikes-at-gate.json",
  "legs-and-ears-farm-four-friends.json",
  "legs-and-ears-rabbit-ears.json",
  "legs-and-ears-short-and-long-trains.json",
  "percents-5-fork.json",
  "percents-5-key-next.json",
  "percents-5-key-part.json",
  "plans-cases.json",
  "points-apart-hens.json",
  "points-quiz-left-out.json",
  "ratio-cases.json",
  "ratio-fewer.json",
  "ratio-gap.json",
  "ratio-sharing-5-key-part.json",
  "store-growth-asked.json",
  "store-minutes.json",
  "store-plain.json",
  "strips-same-part.json",
  "strips-told.json",
  "tenfold-cases.json",
  "tenfold-two-places.json",
  "whole-only-6-fork.json",
  "whole-only-6-own-stamps.json",
  "work-rate-6-key-store.json",
  "work-rate-knitted-fair-blanket.json",
];

/** The width of the test host's iframe in CSS pixels, at which the engines play the vectors. */
export const PLAYED_AT = 640;

/**
 * The moves the panel plays by a tap with no handle of the kind's own yet: until the kind's handles
 * file names one, a tutor makes it by no call. The list is empty once every move has its handle.
 */
export const UNHANDLED: readonly string[] = [];

/** What a tap plays to a state, read off the move and the state before it. */
function played(move: Record<string, unknown>, before: Record<string, unknown>, state: unknown) {
  const now = isObject(state) ? state : {};
  for (const [name, one, several] of [
    ["add", "a thing added", "things added at once"],
    ["grow", "a head grown", "heads grown at once"],
    ["move", "a thing moved", "things moved at once"],
    ["take", "a thing taken back", "things taken back at once"],
    ["deal", "a round dealt", "rounds dealt at once"],
    ["pack", "a box packed", "boxes packed at once"],
    ["year", "a year passed", "years passed at once"],
  ] as const) {
    const made = move[name];
    if (isObject(made) && typeof made.count === "number") {
      // Heads and years go back too, below 0.
      if (made.count < 0 && name === "grow") {
        return made.count === -1 ? "a head gone back" : "heads gone back at once";
      }
      if (made.count < 0) return made.count === -1 ? "a year back" : "years back at once";
      return made.count === 1 ? one : several;
    }
  }
  if (isObject(move.pair)) {
    const [x, y] = Array.isArray(move.pair.things) ? move.pair.things : [];
    const pairs = isObject(now.pairs) ? Object.entries(now.pairs) : [];
    const joined = pairs.some(
      ([lower, upper]) => [lower, upper].includes(x) && [lower, upper].includes(y),
    );
    return joined ? "a pair joined" : "a pair parted";
  }
  if (now.chosen === null) return "a choice let go";
  return (before.chosen ?? null) === null ? "choose" : "choose in place of another";
}

/**
 * What a scene lays, each thing a few words: its rows, aligned, spread or in bands, by kind, their
 * things a tap chooses to move or to pair; its holders, the fence's way, the parts, the bar.
 */
function laid(scene: Scene, found: Set<string>): void {
  if (scene.rows !== null) found.add(`rows ${scene.rows}`);
  if (scene.by === "kind") found.add("rows by kind");
  if (scene.ways.length > 0) found.add("things a tap chooses to move");
  if (scene.pair) found.add("things a tap pairs");
  for (const group of scene.groups) {
    found.add(`holder ${group.holder ?? "none"}`);
    if (group.label !== null) found.add("a label");
    if (showsCards(group)) found.add("heads told by cards");
    if (group.holder === "fence") {
      const open = scene.adds.some((add) => add.to === group.id);
      found.add(group.heads !== null ? "heads" : open ? "a fence things join" : "a fence closed");
    }
  }
  for (const thing of scene.things.values()) {
    if (thing.picture === null) found.add("a card of a number of parts");
    else found.add(thing.part === null ? "a thing with no parts" : `part ${thing.part}`);
    if (thing.packs) found.add(scene.rows === "bands" ? "packs of ten in bands" : "packs of ten");
    if (stripLines(thing.parts ?? 0) > 1) found.add("a strip in two lines");
  }
  if (scene.groups.some((group) => group.copies > 1)) found.add("copies");
  if (scene.whole !== null) found.add(scene.fill ? "a bar that fills" : "a plain bar");
  if (scene.adds.length > 0) found.add("a button «+»");
  if (scene.grow) found.add("a button «+2»");
  if (scene.deal !== null) found.add("a button «÷»");
  if (scene.pack !== null) found.add("a button that packs, and its boxes");
  if (scene.year !== null) found.add("the buttons of a year, and the time");
  if (scene.options !== null) found.add("options");
  if (scene.goal !== null) found.add(`goal ${scene.goal.asks}`);
}

/** What a scene of strips lays: its strips and braces by their forms, its buttons and numbers. */
function laidStrips(scene: StripsScene, found: Set<string>): void {
  for (const strip of scene.strips) {
    found.add(`a strip ${strip.form}`);
    if (strip.form === "units" && strip.more > 0) found.add("a strip with a part more");
    if (strip.form === "units" && strip.color !== null) found.add("units of a colour");
    if (strip.form === "units" && strip.same) found.add("a strip with the part that is the same");
  }
  for (const { over, number } of scene.braces) {
    found.add(`a brace over ${over.of}`);
    if (number === null) found.add("a brace that asks");
    if (number === SHARE) found.add("a share on a brace");
  }
  if (scene.cut) found.add("a button that cuts");
  if (scene.numbers !== null) found.add("numbers to write");
}

/** What a scene of points lays: what its kinds bring, its rows, its numbers and its operation. */
function laidPoints(scene: PointsScene, found: Set<string>): void {
  for (const { worth } of [...scene.kinds, ...(scene.kept === null ? [] : [scene.kept])]) {
    found.add(
      worth === 0
        ? "heads that bring nothing"
        : worth > 0
          ? "heads that bring points"
          : "heads that take away",
    );
  }
  if (scene.kept !== null) found.add("heads of a third kind");
  if (Math.max(scene.free, scene.kept?.count ?? 0) > maxHeads) found.add("heads in two lines");
  if (scene.covered) found.add("covered heads");
  if (scene.sum) found.add("the points now");
  if (scene.total !== null) found.add("the total told");
  if (scene.apart !== null) found.add("points of one kind past the other's");
  if (scene.options !== null) found.add("options on points");
}

/** What a scene of a ratio lays: what stays, how the rest changes, its cards and its options. */
function laidRatio(scene: RatioScene, found: Set<string>): void {
  const { stays, moved } = scene;
  found.add(`a ratio where ${typeof stays === "string" ? stays : "one"} stays`);
  if (typeof stays === "number") found.add(moved > 0 ? "parts that come" : "parts that go");
  if (scene.cuts) found.add("cards that cut every part");
  if (scene.goal?.of === "part") found.add("one part asked");
  if (scene.options !== null) found.add("options on a ratio");
}

/** What a scene of percents lays: its changes, what it tells and asks, its cards and its options. */
function laidPercent(scene: PercentScene, found: Set<string>): void {
  for (const { up } of scene.changes) found.add(up ? "a change up" : "a change down");
  if (scene.told > 1) found.add("the last number told");
  if (asksUnder(scene)) found.add("a number asked under a strip");
  if (scene.divides) found.add("cards that cut a strip");
  if (scene.options !== null) found.add("options on percents");
}

/** What a scene of two plans lays: how its plans end, what it asks, its count and its options. */
function laidPlans(scene: PlansScene, found: Set<string>): void {
  for (const { over } of scene.shares) {
    if (over !== 0) found.add(over > 0 ? "things left over" : "things missing");
  }
  found.add(scene.groups ? "a count of those who get" : "a strip with its middle left out");
  if (scene.goal !== null) {
    found.add(scene.goal === "who" ? "those who get asked" : "a number asked under two plans");
  }
  if (scene.options !== null) found.add("options on two plans");
}

/** What a scene of a job lays: who does it, its cut, its hours, what it asks and its options. */
function laidJob(scene: JobScene, found: Set<string>): void {
  if (scene.workers.length > 2) found.add("three who do a job");
  if (scene.workers.some(({ drains }) => drains)) found.add("one who undoes");
  if (scene.workers.some(({ late }) => late > 0)) found.add("one who starts late");
  if (scene.workers.some(({ color }) => color !== null)) found.add("a job in colours told");
  if (scene.cuts !== null) found.add("cards that cut a job");
  if (scene.hours) found.add("a count of hours");
  if (scene.goal?.of === "rate") found.add("parts of an hour asked");
  if (scene.options !== null) found.add("options on a job");
}

/** What a scene of pieces that double lays: its numbers, its helpers, what it asks and its options. */
function laidDoubling(scene: DoublingScene, found: Set<string>): void {
  found.add(scene.parts ? "parts of one whole that double" : "pieces that double");
  if (scene.label !== null) found.add("pieces that double with a name");
  if (scene.helpers !== null) found.add("helpers to put in front");
  if (scene.closes) found.add("buttons that close two");
  if (scene.goal !== null) found.add(`${scene.goal} of pieces that double asked`);
  if (scene.options !== null) found.add("options on pieces that double");
}

/** What a scene of a point moved lays: how far it moved, what is told and asked, its numbers. */
function laidTenfold(scene: TenfoldScene, found: Set<string>): void {
  found.add(scene.times === 10 ? "a point moved one place" : "a point moved two places");
  found.add(scene.places === 1 ? "tenths" : "hundredths");
  found.add(scene.tells === "gap" ? "the gap of two strips told" : "two strips told together");
  if (scene.marks) found.add("shares a tap paints");
  if (scene.numbers !== null) found.add("numbers to write in a share");
  if (scene.goal !== null) found.add(`${scene.goal} of a point moved asked`);
  if (scene.options !== null) found.add("options on a point moved");
}

/** What a scene of the least there can be lays: its strips, their buttons, its goal, its options. */
function laidLeast(scene: LeastScene, found: Set<string>): void {
  found.add(`${scene.lines.length} strips that are at least so long`);
  found.add(scene.lengthens ? "strips a tap makes longer" : "strips whose ends are open");
  if (scene.goal !== null) found.add(`${scene.goal.of} of the least asked`);
  if (scene.options !== null) found.add("options on the least");
}

/** What a scene of a store lays: what is told of it, its last story, its counts and its goal. */
function laidStore(scene: StoreScene, found: Set<string>): void {
  found.add(`a store of ${scene.stories.length} stories`);
  if (scene.who !== null) found.add("the last takers of a store");
  if (scene.grows) found.add("a count of what comes in");
  if (scene.sets) found.add("takers set apart");
  if (scene.goal !== null) found.add(`${scene.goal} of a store asked`);
  if (scene.options !== null) found.add("options on a store");
}

/** What a move on pieces that double plays to a state. */
function playedDoubling(move: Record<string, unknown>, state: Record<string, unknown>): string {
  if (move.suppose !== undefined) return "a sum supposed";
  if (move.close !== undefined) return "two pieces closed";
  if (move.help === undefined) return "a choice on pieces that double";
  return state.helper === null ? "a helper taken back" : "a helper put in front";
}

/** What a move on a point moved plays to a state. */
function playedTenfold(move: Record<string, unknown>, state: Record<string, unknown>): string {
  if (move.suppose !== undefined) return "a strip's number supposed";
  if (move.write !== undefined) {
    return state.written === null ? "a share's number let go" : "a share's number written";
  }
  return move.mark === undefined ? "a choice on a point moved" : "shares painted";
}

/** What a move on the least there can be plays to a state. */
function playedLeast(move: Record<string, unknown>): string {
  if (move.lay !== undefined) return "every strip laid at once";
  if (!isObject(move.lengthen)) return "a choice on the least";
  return Number(move.lengthen.count) > 0 ? "a strip made longer" : "a strip made shorter";
}

/** What a move on a store plays to a state. */
function playedStore(move: Record<string, unknown>): string {
  if (move.suppose !== undefined) return "a time of a store supposed";
  if (move.growth !== undefined) return "what comes in set";
  return move.takers === undefined ? "a choice on a store" : "a taker set apart";
}

/** What a move on two plans plays to a state. */
function playedPlans(move: Record<string, unknown>): string {
  if (move.suppose !== undefined) return "a number supposed on two plans";
  if (move.group === undefined) return "a choice on two plans";
  return Number(move.group) > 0 ? "one more who gets" : "one fewer who gets";
}

/** What a move on a job plays to a state. */
function playedJob(move: Record<string, unknown>): string {
  if (move.suppose !== undefined) return "hours supposed";
  if (move.slice !== undefined) return "a job cut";
  if (move.hour === undefined) return "a choice on a job";
  return Number(move.hour) > 0 ? "an hour on" : "an hour back";
}

/** What a move on a ratio plays to a state. */
const playedRatio = (move: Record<string, unknown>): string =>
  isObject(move.split) ? "every part cut" : "a choice on a ratio";

/** What a move on percents plays to a state. */
function playedPercent(move: Record<string, unknown>): string {
  if (move.suppose !== undefined) return "a number supposed on percents";
  if (move.divide !== undefined) return "a strip divided";
  if (move.shift === undefined) return "a choice on percents";
  return move.shift === 1 ? "a part moved" : "parts moved at once";
}

/** What a move on points plays to a state. */
function playedPoints(move: Record<string, unknown>, state: Record<string, unknown>): string {
  if (!isObject(move.swap)) {
    return state.chosen === null ? "a choice on points let go" : "a choice on points";
  }
  if (Number(move.swap.count) < 0) return "a head given back";
  return move.swap.count === 1 ? "a head swapped" : "heads swapped at once";
}

/** What a move on strips plays to a state. */
function playedStrips(move: Record<string, unknown>, state: Record<string, unknown>): string {
  if (move.suppose !== undefined) return "a number supposed";
  if (move.write !== undefined) {
    return state.written === null ? "a number let go" : "a number written";
  }
  if (isObject(move.take))
    return Number(move.take.count) < 0 ? "a part given back" : "a part taken";
  if (isObject(move.cut)) return "a strip cut";
  return state.chosen === null ? "a choice on strips let go" : "a choice on strips";
}

/** What a scene of a mode of its own lays, and what tells its moves. */
function laidMode(
  scene: AnyScene,
  found: Set<string>,
): (move: Record<string, unknown>, state: Record<string, unknown>) => string {
  if (isStrips(scene)) {
    laidStrips(scene, found);
    return playedStrips;
  }
  if (isPoints(scene)) {
    laidPoints(scene, found);
    return playedPoints;
  }
  if (isRatio(scene)) {
    laidRatio(scene, found);
    return playedRatio;
  }
  if (isPlans(scene)) {
    laidPlans(scene, found);
    return playedPlans;
  }
  if (isJob(scene)) {
    laidJob(scene, found);
    return playedJob;
  }
  if (isDoubling(scene)) {
    laidDoubling(scene, found);
    return playedDoubling;
  }
  if (isTenfold(scene)) {
    laidTenfold(scene, found);
    return playedTenfold;
  }
  if (isLeast(scene)) {
    laidLeast(scene, found);
    return playedLeast;
  }
  if (isStore(scene)) {
    laidStore(scene, found);
    return playedStore;
  }
  if (isPercent(scene)) laidPercent(scene, found);
  return playedPercent;
}

/**
 * What a vector draws and plays, each thing a few words: each holder, a label, a fence closed,
 * open or over heads, each part and a thing with none, packs of ten, copies, the bar plain or
 * filling, the buttons, the options and the goal by what it asks; and each tap it plays to a state
 * — a thing added, taken back or moved, a pack of ten moved, a head grown or gone back, a round
 * dealt, a box packed or a year passed or gone back, one or several at once, a pair joined or
 * parted, a choice, one in place of another and one let go — and a thing past the bar's end; and of
 * strips, their forms, their braces and each tap on them; of points, what the heads bring, the
 * numbers under them and each tap on them; of a ratio, what stays and what comes or goes; of
 * percents, the changes and what is told and asked; of two plans, how each ends and the count; of
 * a job, who does it, its cut and its hours; of pieces that double, its helpers and its buttons; of a
 * point moved, how far it moved and what is told; of the least there can be, its strips and their
 * ends; and of a store that is refilled, its stories and its counts, with each tap on any. A vector the kind does
 * not take, or with no start, draws nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined) return found;
  const read = bars.read(vector.scene);
  if (!read.ok) return found;
  const scene = read.scene;
  if (!isThings(scene)) {
    const played = laidMode(scene, found);
    for (const { move, state } of vector.sequences.flat()) {
      if (isObject(move) && isObject(state)) found.add(played(move, state));
    }
    return found;
  }
  laid(scene, found);
  const start = isObject(vector.start) ? vector.start.state : undefined;
  for (const sequence of vector.sequences) {
    let before: Record<string, unknown> = isObject(start) ? start : {};
    for (const step of sequence) {
      if (step.state === undefined || !isObject(step.move)) continue;
      found.add(played(step.move, before, step.state));
      const { move } = step.move;
      if (isObject(move) && move.count === packOf && scene.things.get(String(move.thing))?.packs) {
        found.add("a pack of ten moved");
      }
      if (scene.whole !== null && filledCount(scene, countsOf(scene, step.state)) > scene.whole) {
        found.add("past the bar's end");
      }
      before = isObject(step.state) ? step.state : {};
    }
  }
  return found;
}
