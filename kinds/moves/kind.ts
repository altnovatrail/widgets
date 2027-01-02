// The kind moves: a state of a few whole numbers, a move that changes them by one named rule, and a
// log with a line for every move. In the mode jugs a learner fills a jug at the tap, empties one
// into the sink or pours one into another; or lays a way the scene tells, whole, into a log of its
// own beside another's. In the mode road a learner runs a minute, and both movers go; or, on a road
// that only asks a riddle, chooses a number of its row, a guess nothing judges. In the mode boat a
// learner takes riders over a river, and in the mode things turns over so many things of a row;
// either may tell two ways too. In the mode train a second is run, and the train goes, or a number
// of a riddle's row is chosen as on a road. In the mode board two numbers are wiped and their
// difference written, until one is left. In the mode counters two beads of two colours go and those of
// the third come, in the mode days the place two meet today is moved along the road of a usual day,
// and in the mode stream minutes run on a river that is seen from the bank or from the water; the
// rules of these three are in files of their own. A state
// holds the numbers alone, never the log: a move that comes back to a line of before is taken, and
// the drawing says the line is there already. Undo is the shell's.
import { isObject } from "../../cores/json.js";
import type { Ask, Json, Kind, Played, Read } from "../../cores/kind.js";
import { inOrder, type Left, lastOnes, pairs, wipe } from "./board.js";
import { maxWritten, readWiped } from "./boardScene.js";
import {
  type Aboard,
  allOver,
  atStart,
  banks,
  cross,
  crossings,
  maxGone,
  type Standing,
} from "./boat.js";
import { readAboard, standsAt } from "./boatScene.js";
import { beadsState, countersRules } from "./countersKind.js";
import { daysRules } from "./daysKind.js";
import { flow, type Line, litresFrom, sameLine, startLine, type Water } from "./jugs.js";
import { gapAt, metAt, run } from "./road.js";
import {
  type BoardScene,
  type BoatScene,
  type JugScene,
  type RoadScene,
  readScene,
  readWater,
  type Scene,
  type ThingsScene,
  type TrainScene,
} from "./scene.js";
import { choose, laidOf, type Move, type Rules, refuse, type State, type Told } from "./state.js";
import { streamRules } from "./streamKind.js";
import { reached, turnOver, turns } from "./things.js";
import { readTurned } from "./thingsScene.js";
import { goOn, lasts } from "./train.js";

export type {
  BoardScene,
  BoatScene,
  CountersScene,
  DaysScene,
  JugScene,
  RoadScene,
  Scene,
  StreamScene,
  ThingsScene,
  TrainScene,
} from "./scene.js";
export { chosenOf, laidOf, type Move, type State } from "./state.js";

/** The modes whose rules have files of their own. */
const own = { counters: countersRules, days: daysRules, stream: streamRules } as const;
type OwnScene = Extract<Scene, { mode: keyof typeof own }>;

const isOwn = (scene: Scene): scene is OwnScene => Object.hasOwn(own, scene.mode);

/** The rules of a mode of its own file, which take the scenes of that mode alone. */
const ownOf = ({ mode }: OwnScene): Rules<OwnScene> => own[mode] as Rules<never>;

/** Whether a scene is of a mode that may tell two ways. */
const mayTell = (scene: Scene): scene is Told => "ways" in scene;

/**
 * What each jug holds at a state, in the scene's order; from outside, what is no line is the start.
 */
export function lineOf(scene: JugScene, state: State): Line {
  const holds: unknown = isObject(state) ? state.holds : undefined;
  if (!isObject(holds)) return startLine(scene.jugs);
  const line = scene.jugs.map(({ id, capacity }) => {
    const n = holds[id];
    return typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= capacity ? n : -1;
  });
  return line.includes(-1) ? startLine(scene.jugs) : line;
}

/** Where all stand on a river at a state; from outside, what is no standing is the start. */
export function standingOf({ boat }: BoatScene, state: State): Standing {
  const given: { far?: unknown; boat?: unknown; minutes?: unknown } = isObject(state) ? state : {};
  const { far, boat: at, minutes } = given;
  const start = atStart(boat);
  const bank = banks.find((name) => name === at);
  if (!isObject(far) || bank === undefined) return start;
  const line = boat.riders.map(({ id, count }) => {
    const n = far[id];
    return typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= count ? n : -1;
  });
  if (line.includes(-1)) return start;
  if (start.minutes === undefined) return { far: line, boat: bank };
  const gone = typeof minutes === "number" && Number.isInteger(minutes) ? minutes : -1;
  return gone < 0 || gone > maxGone ? start : { far: line, boat: bank, minutes: gone };
}

/** How many things stand up at a state; from outside, what is no such number is the start. */
export function upOf({ things }: ThingsScene, state: State): number {
  const up: unknown = isObject(state) ? state.up : undefined;
  const reads = typeof up === "number" && Number.isInteger(up) && up >= 0 && up <= things.count;
  return reads ? up : things.up.length;
}

/** The numbers left at a state, from the least; from outside, what no board leaves is the start. */
export function leftOf({ numbers }: BoardScene, state: State): Left {
  const board: unknown = isObject(state) ? state.board : undefined;
  const reads =
    Array.isArray(board) &&
    board.length > 0 &&
    board.length <= numbers.length &&
    board.every((n) => typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= maxWritten);
  return inOrder(reads ? (board as Left) : numbers);
}

/** The minutes run at a state; from outside, what no road runs to is the start. */
export function minuteOf(scene: RoadScene, state: State): number {
  const minute: unknown = isObject(state) ? state.minute : undefined;
  if (typeof minute !== "number" || !Number.isInteger(minute) || minute < 0) return 0;
  return typeof run(scene.road, 0, minute) === "string" ? 0 : minute;
}

/** The seconds a train has gone at a state; from outside, what it never goes is the start. */
export function secondOf({ train }: TrainScene, state: State): number {
  const second: unknown = isObject(state) ? state.second : undefined;
  const reads = typeof second === "number" && Number.isInteger(second) && second >= 0;
  return reads && second <= lasts(train) ? second : 0;
}

/** A state of jugs from what each holds: a member for the ways laid where the scene tells ways. */
const stateOf = (scene: JugScene, line: Line, laid: readonly string[]): State => ({
  holds: Object.fromEntries(scene.jugs.map(({ id }, i) => [id, line[i] as number])),
  ...(scene.ways === null ? {} : { laid }),
});

/**
 * A state of a river from where all stand, of things from how many stand up, of a board from the
 * numbers left.
 */
export const crossedOf = (scene: BoatScene, at: Standing, laid: readonly string[]): State => ({
  far: Object.fromEntries(scene.boat.riders.map(({ id }, i) => [id, at.far[i] as number])),
  boat: at.boat,
  ...(at.minutes === undefined ? {} : { minutes: at.minutes }),
  ...(scene.ways === null ? {} : { laid }),
});
const turnedOf = (scene: ThingsScene, up: number, laid: readonly string[]): State => ({
  up,
  ...(scene.ways === null ? {} : { laid }),
});

const wipedOf = (scene: BoardScene, left: Left, laid: readonly string[]): State => ({
  board: left,
  ...(scene.ways === null ? {} : { laid }),
});

/**
 * The state the way of an ID leaves, laid after others; undefined where the scene tells none such.
 */
function endOf(scene: Told, id: unknown, laid: readonly string[]): State | undefined {
  const lines = <At>(ways: readonly { readonly id: string; readonly lines: readonly At[] }[]) =>
    ways.find((way) => way.id === id)?.lines.at(-1);
  if (scene.mode === "jugs") {
    const end = lines(scene.ways ?? []);
    return end === undefined ? undefined : stateOf(scene, end, laid);
  }
  if (scene.mode === "boat") {
    const end = lines(scene.ways ?? []);
    return end === undefined ? undefined : crossedOf(scene, end, laid);
  }
  if (scene.mode === "board") {
    const end = lines(scene.ways ?? []);
    return end === undefined ? undefined : wipedOf(scene, end, laid);
  }
  if (scene.mode === "counters") {
    const end = lines(scene.ways ?? []);
    return end === undefined ? undefined : beadsState(scene, end, [], laid);
  }
  const end = lines(scene.ways ?? []);
  return end === undefined ? undefined : turnedOf(scene, end, laid);
}

function lay(scene: Told, state: State, id: unknown): Played<State> {
  if (scene.ways === null) return refuse("op-not-in-scene");
  const laid = laidOf(scene, state);
  const end = endOf(scene, id, [...laid, id as string]);
  if (end === undefined) return refuse("no-way");
  return laid.includes(id as string) ? refuse("laid") : { ok: true, state: end };
}

function pourWater(scene: JugScene, state: State, move: Record<string, unknown>): Played<State> {
  const water = readWater(move);
  if (water === undefined) return refuse("not-a-move");
  if (!scene.moves.some((name) => name in water)) return refuse("op-not-in-scene");
  const line = flow(scene.jugs, lineOf(scene, state), water);
  return typeof line === "string"
    ? refuse(line)
    : { ok: true, state: stateOf(scene, line, laidOf(scene, state)) };
}

function takeOver(scene: BoatScene, state: State, move: Record<string, unknown>): Played<State> {
  const aboard = readAboard(move);
  if (aboard === undefined) return refuse("not-a-move");
  if (!scene.cross) return refuse("op-not-in-scene");
  const at = cross(scene.boat, standingOf(scene, state), aboard);
  return typeof at === "string"
    ? refuse(at)
    : { ok: true, state: crossedOf(scene, at, laidOf(scene, state)) };
}

function turnThings(
  scene: ThingsScene,
  state: State,
  move: Record<string, unknown>,
): Played<State> {
  const turned = readTurned(move);
  if (turned === undefined) return refuse("not-a-move");
  if (!scene.turn) return refuse("op-not-in-scene");
  const up = turnOver(scene.things, upOf(scene, state), turned);
  return typeof up === "string"
    ? refuse(up)
    : { ok: true, state: turnedOf(scene, up, laidOf(scene, state)) };
}

function wipeTwo(scene: BoardScene, state: State, move: Record<string, unknown>): Played<State> {
  const two = readWiped(move);
  if (two === undefined) return refuse("not-a-move");
  if (!scene.wipe) return refuse("op-not-in-scene");
  const left = wipe(leftOf(scene, state), two, scene.sum);
  return typeof left === "string"
    ? refuse(left)
    : { ok: true, state: wipedOf(scene, left, laidOf(scene, state)) };
}

function runRoad(scene: RoadScene, state: State, move: Record<string, unknown>): Played<State> {
  if (Object.hasOwn(move, "choose")) return choose(scene, state, move.choose);
  const { minute } = move;
  if (typeof minute !== "number" || !Number.isInteger(minute) || minute < 1) {
    return refuse("not-a-move");
  }
  if (!scene.minute) return refuse("op-not-in-scene");
  const at = run(scene.road, minuteOf(scene, state), minute);
  return typeof at === "string" ? refuse(at) : { ok: true, state: { minute: at } };
}

function runTrain(scene: TrainScene, state: State, move: Record<string, unknown>): Played<State> {
  if (Object.hasOwn(move, "choose")) return choose(scene, state, move.choose);
  const { second } = move;
  if (typeof second !== "number" || !Number.isInteger(second) || second < 1) {
    return refuse("not-a-move");
  }
  if (!scene.second) return refuse("op-not-in-scene");
  const at = goOn(scene.train, secondOf(scene, state), second);
  return typeof at === "string" ? refuse(at) : { ok: true, state: { second: at } };
}

function play(scene: Scene, state: State, played: Move): Played<State> {
  const move: unknown = played;
  if (!isObject(move) || Object.keys(move).length !== 1) return refuse("not-a-move");
  if (Object.hasOwn(move, "lay") && mayTell(scene)) return lay(scene, state, move.lay);
  if (isOwn(scene)) return ownOf(scene).play(scene, state, move);
  if (scene.mode === "road") return runRoad(scene, state, move);
  if (scene.mode === "train") return runTrain(scene, state, move);
  if (scene.mode === "boat") return takeOver(scene, state, move);
  if (scene.mode === "board") return wipeTwo(scene, state, move);
  return scene.mode === "jugs" ? pourWater(scene, state, move) : turnThings(scene, state, move);
}

/**
 * The moves of water a scene plays that move some at a state, in a fixed order: each jug filled,
 * each jug emptied, then each poured into each other, the jugs in the scene's order.
 */
export function waterFrom(scene: JugScene, state: State): readonly Water[] {
  const line = lineOf(scene, state);
  const all: Record<(typeof scene.moves)[number], readonly Water[]> = {
    fill: scene.jugs.map(({ id }) => ({ fill: id })),
    empty: scene.jugs.map(({ id }) => ({ empty: id })),
    pour: scene.jugs.flatMap(({ id: from }) =>
      scene.jugs.filter(({ id }) => id !== from).map(({ id: to }) => ({ pour: { from, to } })),
    ),
  };
  return scene.moves
    .flatMap((name) => all[name])
    .filter((move) => typeof flow(scene.jugs, line, move) !== "string");
}

function moves(scene: Scene, state: State): readonly Move[] {
  if (!mayTell(scene) && scene.box !== null) return scene.box.map((n) => ({ choose: n }));
  if (scene.mode === "days" || scene.mode === "stream") {
    return ownOf(scene).moves(scene, state);
  }
  if (scene.mode === "road") {
    const runs = typeof run(scene.road, minuteOf(scene, state), 1) === "number";
    return scene.minute && runs ? [{ minute: 1 }] : [];
  }
  if (scene.mode === "train") {
    const runs = secondOf(scene, state) < lasts(scene.train);
    return scene.second && runs ? [{ second: 1 }] : [];
  }
  const laid = laidOf(scene, state);
  const ways = (scene.ways ?? []).filter(({ id }) => !laid.includes(id));
  return [...ownMoves(scene, state), ...ways.map(({ id }) => ({ lay: id }))];
}

/** The moves of the learner's own from a state, but for a way laid. */
function ownMoves(scene: Told, state: State): readonly Move[] {
  if (isOwn(scene)) return ownOf(scene).moves(scene, state);
  if (scene.mode === "jugs") return waterFrom(scene, state);
  if (scene.mode === "boat") {
    if (!scene.cross) return [];
    return crossings(scene.boat, standingOf(scene, state)).map((aboard) => ({ cross: aboard }));
  }
  if (scene.mode === "board") {
    return scene.wipe ? pairs(leftOf(scene, state)).map((two) => ({ wipe: two })) : [];
  }
  return scene.turn ? turns(scene.things, upOf(scene, state)).map((move) => ({ turn: move })) : [];
}

/** Whether where all stand on a river is what the goal asks. */
function stoodOver({ boat, goal }: BoatScene, at: Standing): boolean {
  if (goal?.asks === "stands") return standsAt(at, goal.at);
  if (goal === null || goal.asks === "breaks" || !allOver(boat, at)) return false;
  return goal.minutes === null || at.minutes === goal.minutes;
}

/** Whether the numbers left are what the goal asks: so many of them, or the one alone. */
function leftOver({ goal }: BoardScene, left: Left): boolean {
  if (goal === null || goal.asks === "never") return false;
  if (goal.asks === "left") return left.length === goal.count;
  return left.length === 1 && left[0] === goal.number;
}

function meets(scene: Scene, state: State): boolean {
  if (scene.goal === null) return false;
  if (isOwn(scene)) return ownOf(scene).meets(scene, state);
  if (scene.mode === "road") {
    const minute = minuteOf(scene, state);
    return scene.goal.asks === "meet" ? metAt(scene.road, minute) : minute === scene.goal.at;
  }
  if (scene.mode === "train") {
    return scene.goal.asks === "off" && secondOf(scene, state) === lasts(scene.train);
  }
  if (scene.mode === "boat") return stoodOver(scene, standingOf(scene, state));
  if (scene.mode === "board") return leftOver(scene, leftOf(scene, state));
  if (scene.mode === "things") {
    const { goal } = scene;
    return (
      goal.asks !== "never" &&
      upOf(scene, state) === (goal.asks === "up" ? goal.count : goal.number)
    );
  }
  const line = lineOf(scene, state);
  const { goal } = scene;
  if (goal.asks === "after") return sameLine(line, goal.lines.at(-1) as Line);
  if (goal.asks !== "amount") return goal.asks === "comes" && line.includes(goal.number);
  return scene.jugs.some(
    ({ id }, i) => line[i] === goal.litres && (goal.in === null || goal.in === id),
  );
}

// The fewest moves are the search core's. What a jug holds after the moves told, how far apart the
// two are at a minute, which crossing breaks a rule, which number can or never can stand up or be
// the last one and how long a bridge or a train is follow from the scene with no search, and the
// witness is what was read.
function asks(scene: Scene): Ask<State> {
  if (isOwn(scene)) return ownOf(scene).asks(scene);
  if (scene.mode === "train") {
    if (scene.goal?.asks !== "length") return { key: "fewest" };
    const { train } = scene;
    const lengths = { train: train.length, bridge: train.bridge, other: train.other?.length };
    const value = lengths[scene.goal.of] as number;
    return { key: "value", value, witness: { second: lasts(train) } };
  }
  if (scene.mode === "boat") {
    if (scene.goal?.asks === "quickest") {
      const { minutes, path } = scene.goal;
      return { key: "value", value: minutes, witness: { path: path.map((cross) => ({ cross })) } };
    }
    if (scene.goal?.asks !== "breaks") return { key: "fewest" };
    const { moves, first } = scene.goal;
    return { key: "value", value: first, witness: { cross: moves[first - 1] as Aboard } };
  }
  if (scene.mode === "board") {
    const { goal, numbers, sum } = scene;
    if (goal?.asks !== "comes" && goal?.asks !== "never") return { key: "fewest" };
    const can = lastOnes(inOrder(numbers), sum);
    const witness: { readonly [member: string]: Json } =
      goal.asks === "comes"
        ? { path: (can.get(goal.number) ?? []).map((two) => ({ wipe: two })) }
        : { last: inOrder([...can.keys()]) };
    return { key: "value", value: goal.number, witness };
  }
  if (scene.mode === "things") {
    const { goal, things } = scene;
    if (goal === null || goal.asks === "up") return { key: "fewest" };
    const can = reached(things, goal.after);
    const witness: { readonly [member: string]: Json } =
      goal.asks === "comes"
        ? { path: (can.get(goal.number) ?? []).map((move) => ({ turn: move })) }
        : { up: [...can.keys()].sort((a, b) => a - b) };
    return { key: "value", value: goal.number, witness };
  }
  if (scene.mode === "road") {
    if (scene.goal?.asks !== "apart") return { key: "fewest" };
    const { at } = scene.goal;
    return { key: "value", value: gapAt(scene.road, at), witness: { minute: at } };
  }
  if (scene.goal?.asks === "comes" || scene.goal?.asks === "never") {
    const { asks: how, number } = scene.goal;
    const can = litresFrom(scene.jugs, scene);
    const witness: { readonly [member: string]: Json } =
      how === "comes"
        ? { path: can.get(number) as readonly Json[] }
        : { litres: [...can.keys()].sort((a, b) => a - b) };
    return { key: "value", value: number, witness };
  }
  if (scene.goal?.asks !== "after") return { key: "fewest" };
  const { of, lines } = scene.goal;
  const end = lines.at(-1) as Line;
  const value = end[scene.jugs.findIndex(({ id }) => id === of)] as number;
  const holds = scene.jugs.map(({ id }, i) => [id, end[i] as number] as const);
  return { key: "value", value, witness: { holds: Object.fromEntries(holds) } };
}

/**
 * The kind moves with its limits of states and of work. It refuses what is no move, not-a-move; a
 * move the scene does not play, op-not-in-scene. On jugs: a jug the scene has not, no-jug; a jug
 * poured into itself, same-jug; out of a jug that holds nothing, empty; into one with no room, full;
 * a way the scene does not tell, no-way, or laid already, laid. On a road: past the meeting, met;
 * past the road's end, road-ends; past the last minute it counts, too-long; there or of a train a
 * number the riddle's row has not, no-number. On a river: a sort the scene has not, no-rider;
 * riders who stand on the other bank, not-there; an empty boat, nobody; with nobody who rows,
 * no-rower; more than the seats, too-many; more than it carries, too-heavy; two left together who
 * may not be, left-together. Of things: more or fewer than a move turns, not-so-many; more than
 * stand so, not-there. Of a train whose last carriage is off, off. Of a board a number that does
 * not stand there, not-there. Of riders told by their minutes, crossings past the last minute
 * counted, too-long. Of beads a colour the scene has not, no-color, one twice, same-color, and one
 * with no bead, none-left. Of two days a meeting at the home's door or past it, road-ends, and one
 * before the walk began, not-out. On a stream past the meeting, met. There, of two days and of a rest
 * written a move that changes nothing, same.
 */
export function movesKind(limit: number, workLimit: number): Kind<Scene, State, Move> {
  return {
    limit,
    workLimit,
    read: (input: unknown): Read<Scene> => readScene(input),
    start: (scene: Scene): State => {
      if (isOwn(scene)) return ownOf(scene).start(scene);
      if (scene.mode === "jugs") return stateOf(scene, startLine(scene.jugs), []);
      if (scene.mode === "boat") return crossedOf(scene, atStart(scene.boat), []);
      if (scene.mode === "things") return turnedOf(scene, scene.things.up.length, []);
      if (scene.mode === "board") return wipedOf(scene, inOrder(scene.numbers), []);
      if (scene.box !== null) return { chosen: null };
      return scene.mode === "train" ? { second: 0 } : { minute: 0 };
    },
    // Nothing here is random, so the kind reads nothing of the version or the seed.
    play,
    moves,
    hasGoal: (scene: Scene) => scene.goal !== null,
    meets,
    asks,
  };
}
