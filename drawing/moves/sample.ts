// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector: a few vectors that between them still draw each thing any vector draws, so
// that an engine's own way with SVG or with a touch shows on each thing at least once, at a
// fraction of the time. What a vector draws is read from its scene and the moves it plays, so a new
// member of the scene counts here with no change.
import { isObject } from "../../cores/json.js";
import { moves } from "../../kinds/moves/index.js";
import type {
  BoardScene,
  BoatScene,
  JugScene,
  RoadScene,
  Scene,
  ThingsScene,
  TrainScene,
} from "../../kinds/moves/scene.js";
import type { OwnScene } from "./ownPanel.js";
import { turnedOver } from "./pictures.js";

/** A scene vector as far as the sample reads it. */
export interface Sampled {
  readonly scene: unknown;
  readonly start?: unknown;
  readonly sequences: readonly (readonly { readonly move: unknown; readonly state?: unknown }[])[];
}

/** The vectors of the sample, by their files in `kinds/moves/vectors/`. */
export const SAMPLE: readonly string[] = [
  "alternation-5-machine.json",
  "chases-6-fork.json",
  "chases-6-key-water.json",
  "chases-6-own-towards.json",
  "invariants-6-fork.json",
  "invariants-6-key-rests.json",
  "invariants-6-key-step.json",
  "invariants-6-own-alone.json",
  "motion-5-old-bus.json",
  "motion-6-fork-won.json",
  "motion-6-key-clock.json",
  "motion-6-own.json",
  "moves-apart-raft.json",
  "moves-board-fork.json",
  "moves-board-key.json",
  "moves-board-left.json",
  "moves-boat-breaks.json",
  "moves-boat-fork.json",
  "moves-boat-one-back.json",
  "moves-motion-before.json",
  "moves-motion-clock.json",
  "moves-motion-riddle.json",
  "moves-pouring-followed.json",
  "moves-pouring-fork.json",
  "moves-pouring-named.json",
  "moves-train-bridge-asked.json",
  "moves-train-length-asked.json",
  "moves-train-other-asked.json",
  "moves-train-overtakes-train.json",
  "moves-train-past-tree.json",
  "moves-train-tunnel.json",
  "moves-turned-comes.json",
  "moves-turned-key.json",
  "moves-turned-never.json",
  "moves-turned-some-up.json",
  "pouring-6-fork.json",
];

/** The width of the test host's iframe in CSS pixels, at which the engines play the vectors. */
export const PLAYED_AT = 640;

/**
 * The moves the panel plays by a tap with no handle of the kind's own yet: until the kind's handles
 * file names one, a tutor makes it by no call. The list is empty once every move has its handle.
 */
export const UNHANDLED: readonly string[] = [];

/** What a move plays, in a few words. */
function played(move: Record<string, unknown>): string {
  if ("minute" in move) return move.minute === 1 ? "a minute" : "minutes at once";
  if ("second" in move) return move.second === 1 ? "a second" : "seconds at once";
  return `the move ${Object.keys(move)[0] ?? ""}`;
}

function jugsLaid(scene: JugScene, found: Set<string>): void {
  found.add(`${scene.jugs.length} jugs`);
  if (scene.tap) found.add("a tap and a sink");
  if (scene.jugs.some(({ label }) => label !== null)) found.add("a jug's name");
  if (scene.jugs.some(({ holds }) => holds > 0)) found.add("water at first");
  if (scene.ways !== null) found.add("two ways");
}

function roadLaid(scene: RoadScene, found: Set<string>): void {
  found.add("a road");
  if (scene.unit === "km") found.add("kilometres and hours");
  if (scene.box !== null) found.add("a riddle's row");
  if (scene.clock !== null) found.add("times of day");
  if (scene.gap) found.add("the gap drawn in the log");
  if (scene.letters.length > 0) found.add("letters of the road's ends");
  for (const { name, picture, goes, waits } of scene.road.movers) {
    if (name !== null) found.add("a mover's name");
    if (waits > 0) found.add("a late start");
    found.add(turnedOver(picture, goes) ? "a picture turned over" : "a picture as it is drawn");
  }
}

function riverLaid(scene: BoatScene, found: Set<string>): void {
  const { riders, carries, apart, look } = scene.boat;
  found.add("a river");
  if (look !== "boat") found.add(`a ${look}`);
  if (apart.length > 0) found.add("two who may not be left together");
  if (carries !== null) found.add("a load");
  if (riders.some(({ takes }) => takes > 1)) found.add("a rider on two seats");
  if (riders.some(({ rows }) => !rows)) found.add("an oar");
  if (riders.some(({ minutes }) => minutes !== null)) found.add("riders by their minutes");
  if (scene.ways?.some(({ moves }) => moves.some((aboard) => Object.keys(aboard).length === 0))) {
    found.add("a boat that comes back alone");
  }
}

function rowLaid({ things: { look, count, up } }: ThingsScene, found: Set<string>): void {
  found.add(`a row of ${look}s`);
  if (up.length > 0) found.add("some up at first");
  if (count > 8) found.add("a long row");
}

function trainLaid({ train, box, goal }: TrainScene, found: Set<string>): void {
  found.add(
    train.other === null
      ? `a train and a ${train.look}`
      : `a train going ${train.other.goes} beside the train`,
  );
  if (train.letters.length > 0) found.add("letters of the place");
  if (box !== null) found.add("a riddle's row");
  if (train.places.length > 0) found.add("places on the way");
  if (goal?.asks === "length") found.add(`the ${goal.of}'s length asked`);
}

function boardLaid({ numbers, sum }: BoardScene, found: Set<string>): void {
  found.add("a board of numbers");
  if (sum !== null) found.add("a board of sums");
  if (numbers.length > 6) found.add("a full board");
}

function ownLaid(scene: OwnScene, found: Set<string>): void {
  if (scene.mode === "counters") {
    found.add("beads of three colours");
    if (scene.gaps) found.add("the gaps of beads");
    if (scene.rests) found.add("what is left of the gaps");
    return;
  }
  found.add(scene.mode === "days" ? "two days on a road" : "a river with its stream");
  if (scene.box !== null) found.add("a riddle's row");
  if (scene.mode === "days") {
    if (scene.days.late > 0) found.add("a car that is late");
    if (scene.ends.length > 0) found.add("the names of a road's ends");
    return;
  }
  found.add(
    scene.floats === null ? "two boats alone" : `${scene.stream.boats.length} with what floats`,
  );
}

function sceneLaid(scene: Scene, found: Set<string>): void {
  if (scene.mode === "jugs") jugsLaid(scene, found);
  else if (scene.mode === "road") roadLaid(scene, found);
  else if (scene.mode === "train") trainLaid(scene, found);
  else {
    if (scene.mode === "boat") riverLaid(scene, found);
    else if (scene.mode === "things") rowLaid(scene, found);
    else if (scene.mode === "board") boardLaid(scene, found);
    else ownLaid(scene, found);
    if ("ways" in scene && scene.ways !== null) found.add("two ways but of jugs");
  }
}

/**
 * What a vector draws and plays, each thing a few words: the jugs, by their count, with the tap,
 * names and water at first, or two ways; the road, its pictures turned over or not, its names and a
 * late start, kilometres and hours, times of day, the gap drawn in the log, letters at its ends, a
 * riddle's row; the river, its load, a rider on two seats, an oar, a raft, a boat that comes back
 * alone, riders by their minutes and two who may not be left together; the row by its look, some up
 * at first, or a long one; the train, what it passes with its letters, places on its way and a
 * length asked, or the way the other train goes; the board, with all its places or fewer, or of
 * sums; the beads with their gaps and what is left of them; the two days, a car that is late and the
 * names of the ends; the stream by its boats, with what floats or alone; the goal by its name; a
 * scene with nothing to tap; and each move it plays to a state. A vector the kind does not take, or
 * with no start, draws nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined) return found;
  const read = moves.read(vector.scene);
  if (!read.ok) return found;
  const { scene } = read;
  sceneLaid(scene, found);
  if (scene.goal !== null) found.add(`goal ${scene.goal.asks}`);
  if (moves.moves(scene, moves.start(scene)).length === 0) found.add("nothing to tap");
  for (const { move, state } of vector.sequences.flat()) {
    if (state !== undefined && isObject(move)) found.add(played(move));
  }
  return found;
}
