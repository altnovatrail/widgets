// The kind moves: a state of a few whole numbers, a move that changes them by one named rule, and a
// log with a line for every move. In the mode jugs a learner fills a jug at the tap, empties one
// into the sink or pours one into another; or lays a way the scene tells, whole, into a log of its
// own beside another's. In the mode road a learner runs a minute, and both movers go; or, on a road
// that only asks a riddle, chooses a number of its row, a guess nothing judges. A state holds the
// numbers alone, never the log: a move that comes back to a line of before is taken, and the
// drawing says the line is there already. Undo is the shell's.
import { isObject } from "../../cores/json.js";
import type { Ask, Kind, Played, Read } from "../../cores/kind.js";
import { flow, type Line, sameLine, startLine, type Water } from "./jugs.js";
import { gapAt, metAt, run } from "./road.js";
import { type JugScene, type RoadScene, readScene, readWater, type Scene } from "./scene.js";

export type { JugScene, RoadScene, Scene } from "./scene.js";

/**
 * On jugs, what each holds by its ID, and on two ways those laid, in the order laid; on a road, how
 * many minutes have run; on a road with a riddle's row, the number chosen alone, null for none.
 */
export type State = {
  readonly holds?: { readonly [jug: string]: number };
  readonly laid?: readonly string[];
  readonly minute?: number;
  readonly chosen?: number | null;
};

/**
 * A move of water; a way of the scene laid whole, by its ID; so many minutes run; or a number of the
 * riddle's row chosen, the one chosen let go.
 */
export type Move =
  Water | { readonly lay: string } | { readonly minute: number } | { readonly choose: number };

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

/** What each jug holds at a state, in the scene's order; from outside, what is no line is the start. */
export function lineOf(scene: JugScene, state: State): Line {
  const holds: unknown = isObject(state) ? state.holds : undefined;
  if (!isObject(holds)) return startLine(scene.jugs);
  const line = scene.jugs.map(({ id, capacity }) => {
    const n = holds[id];
    return typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= capacity ? n : -1;
  });
  return line.includes(-1) ? startLine(scene.jugs) : line;
}

/** The ways laid at a state, in the order laid: each a way of the scene, once. */
export function laidOf(scene: JugScene, state: State): readonly string[] {
  const laid: unknown = isObject(state) ? state.laid : undefined;
  if (!Array.isArray(laid)) return [];
  const known = (scene.ways ?? []).filter(({ id }) => laid.includes(id)).length;
  return known === laid.length ? (laid as readonly string[]) : [];
}

/** The minutes run at a state; from outside, what no road runs to is the start. */
export function minuteOf(scene: RoadScene, state: State): number {
  const minute: unknown = isObject(state) ? state.minute : undefined;
  if (typeof minute !== "number" || !Number.isInteger(minute) || minute < 0) return 0;
  return typeof run(scene.road, 0, minute) === "string" ? 0 : minute;
}

/** The number a state holds chosen; one no number of the row counts as none. */
export function chosenOf(scene: RoadScene, state: State): number | null {
  const chosen: unknown = isObject(state) ? state.chosen : undefined;
  return typeof chosen === "number" && scene.box?.includes(chosen) === true ? chosen : null;
}

/** A state of jugs from what each holds: a member for the ways laid where the scene tells ways. */
const stateOf = (scene: JugScene, line: Line, laid: readonly string[]): State => ({
  holds: Object.fromEntries(scene.jugs.map(({ id }, i) => [id, line[i] as number])),
  ...(scene.ways === null ? {} : { laid }),
});

function lay(scene: JugScene, state: State, id: unknown): Played<State> {
  if (scene.ways === null) return refuse("op-not-in-scene");
  const way = scene.ways.find((told) => told.id === id);
  if (way === undefined) return refuse("no-way");
  const laid = laidOf(scene, state);
  if (laid.includes(way.id)) return refuse("laid");
  return { ok: true, state: stateOf(scene, way.lines.at(-1) as Line, [...laid, way.id]) };
}

function pourWater(scene: JugScene, state: State, move: Record<string, unknown>): Played<State> {
  if (Object.hasOwn(move, "lay")) return lay(scene, state, move.lay);
  const water = readWater(move);
  if (water === undefined) return refuse("not-a-move");
  if (!scene.moves.some((name) => name in water)) return refuse("op-not-in-scene");
  const line = flow(scene.jugs, lineOf(scene, state), water);
  return typeof line === "string"
    ? refuse(line)
    : { ok: true, state: stateOf(scene, line, laidOf(scene, state)) };
}

function choose(scene: RoadScene, state: State, n: unknown): Played<State> {
  if (typeof n !== "number") return refuse("not-a-move");
  if (scene.box === null) return refuse("op-not-in-scene");
  if (!scene.box.includes(n)) return refuse("no-number");
  return { ok: true, state: { chosen: chosenOf(scene, state) === n ? null : n } };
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

function play(scene: Scene, state: State, played: Move): Played<State> {
  const move: unknown = played;
  if (!isObject(move) || Object.keys(move).length !== 1) return refuse("not-a-move");
  return scene.mode === "jugs" ? pourWater(scene, state, move) : runRoad(scene, state, move);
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
  if (scene.mode === "road") {
    if (scene.box !== null) return scene.box.map((n) => ({ choose: n }));
    const runs = typeof run(scene.road, minuteOf(scene, state), 1) === "number";
    return scene.minute && runs ? [{ minute: 1 }] : [];
  }
  const laid = laidOf(scene, state);
  const ways = (scene.ways ?? []).filter(({ id }) => !laid.includes(id));
  return [...waterFrom(scene, state), ...ways.map(({ id }) => ({ lay: id }))];
}

function meets(scene: Scene, state: State): boolean {
  if (scene.goal === null) return false;
  if (scene.mode === "road") {
    const minute = minuteOf(scene, state);
    return scene.goal.asks === "meet" ? metAt(scene.road, minute) : minute === scene.goal.at;
  }
  const line = lineOf(scene, state);
  const { goal } = scene;
  if (goal.asks === "after") return sameLine(line, goal.lines.at(-1) as Line);
  return scene.jugs.some(
    ({ id }, i) => line[i] === goal.litres && (goal.in === null || goal.in === id),
  );
}

// The fewest moves are the search core's. What a jug holds after the moves told, and how far apart
// the two are at a minute, follow from the scene with no search, and the witness is the line read.
function asks(scene: Scene): Ask<State> {
  if (scene.mode === "road") {
    if (scene.goal?.asks !== "apart") return { key: "fewest" };
    const { at } = scene.goal;
    return { key: "value", value: gapAt(scene.road, at), witness: { minute: at } };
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
 * past the road's end, road-ends; past the last minute it counts, too-long; a number the riddle's
 * row has not, no-number.
 */
export function movesKind(limit: number, workLimit: number): Kind<Scene, State, Move> {
  return {
    limit,
    workLimit,
    read: (input: unknown): Read<Scene> => readScene(input),
    start: (scene: Scene): State => {
      if (scene.mode === "jugs") return stateOf(scene, startLine(scene.jugs), []);
      return scene.box === null ? { minute: 0 } : { chosen: null };
    },
    // Nothing here is random, so the kind reads nothing of the version or the seed.
    play,
    moves,
    hasGoal: (scene: Scene) => scene.goal !== null,
    meets,
    asks,
  };
}
