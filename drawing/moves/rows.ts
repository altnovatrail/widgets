// The lines of the log, worked out with no DOM from the scene and the state, and on jugs from the
// way the learner came, which the shell gives as a view's trail. On jugs the first line is the state
// the trail starts from, then one for each move with what every jug holds after it; past them, while
// the learner keeps to the moves the goal tells, those still to make, their numbers blank. On a road
// a line for each minute from 0, with the metres each has gone and what is left between them; of a
// train one for each second, with the metres its front has gone and those of it not off yet, or
// beside another train with those each has gone and how much of the two is past the other. A way
// the scene tells has a log of its own, filled once the way is laid. A line whose numbers stand in
// the log already is found here, since the move that led to it stands and the panel only says so.
import { type Line, sameLine, type Water } from "../../kinds/moves/jugs.js";
import {
  laidOf,
  lineOf,
  type Move,
  minuteOf,
  type State,
  secondOf,
} from "../../kinds/moves/kind.js";
import type { Told } from "../../kinds/moves/reading.js";
import { gapAt, gone } from "../../kinds/moves/road.js";
import type { JugScene, RoadScene, Scene, TrainScene } from "../../kinds/moves/scene.js";
import { frontAt, passedAt, restAt } from "../../kinds/moves/train.js";
import type { Trail, View } from "../../shell/widget.js";

/** A scene whose log has a line for each minute of a road, or for each second of a train. */
export type Timed = RoadScene | TrainScene;

export const isTimed = (scene: Scene): scene is Timed =>
  scene.mode === "road" || scene.mode === "train";

/** The minutes or the seconds run at a state. */
export const timeOf = (scene: Timed, state: State): number =>
  scene.mode === "road" ? minuteOf(scene, state) : secondOf(scene, state);

/** What a line is: made already, told and still to make, or laid by the showing of the answer. */
export type Made = "made" | "told" | "answer";

export interface Row {
  /** Its number: 0 for the first, else the move's, the minute's or the second's. */
  readonly n: number;
  /** The move of water that led to it; none for the first line, on a road and of a train. */
  readonly move: Water | null;
  /** Its numbers in the order of the log's columns; null while a told move is still to make. */
  readonly cells: Line | null;
  readonly made: Made;
}

export type Seen = Pick<View<Scene, State, Move>, "scene" | "state"> & {
  readonly trail?: Trail<State, Move> | undefined;
};

const isWater = (move: Move): move is Water => "fill" in move || "empty" in move || "pour" in move;

const sameWater = (a: Water, b: Water): boolean => JSON.stringify(a) === JSON.stringify(b);

/** The moves of water of a trail; those of a view with none, as a state alone, are none. */
export const waterOf = (trail: Trail<State, Move> | undefined): readonly Water[] =>
  (trail?.moves ?? []).map(({ move }) => move).filter(isWater);

/**
 * The lines of the moves made, the state the trail starts from first: its number 0, or, for one
 * resumed among the moves the goal tells, that of its line there.
 */
function madeRows(scene: JugScene, { state, trail }: Seen): Row[] {
  const from = trail?.from ?? state;
  const first = placeOf(scene, from) ?? 0;
  const rows: Row[] = [{ n: first, move: null, cells: lineOf(scene, from), made: "made" }];
  for (const { move, state: left } of trail?.moves ?? []) {
    if (!isWater(move)) continue;
    rows.push({ n: first + rows.length, move, cells: lineOf(scene, left), made: "made" });
  }
  return rows;
}

/**
 * How many of the moves the goal tells the learner has made, one after another from the line the
 * trail starts at; undefined once a move is another than the one told, and where the goal tells none.
 */
export function followed({ scene, state, trail }: Seen): number | undefined {
  if (scene.mode !== "jugs" || scene.goal?.asks !== "after") return undefined;
  const { moves } = scene.goal;
  const first = placeOf(scene, trail?.from ?? state);
  if (first === undefined) return undefined;
  const made = waterOf(trail);
  const still = moves.slice(first);
  const keeps =
    made.length <= still.length && made.every((m, i) => sameWater(m, still[i] as Water));
  return keeps ? first + made.length : undefined;
}

/** The first line of the told moves a state stands at, by its number; undefined at none of them. */
function placeOf(scene: Scene, state: State): number | undefined {
  if (scene.mode !== "jugs" || scene.goal?.asks !== "after") return undefined;
  const line = lineOf(scene, state);
  const at = scene.goal.lines.findIndex((l) => sameLine(l, line));
  return at < 0 ? undefined : at;
}

/** The lines of the told moves from the one numbered `from`, blank or with the answer's numbers. */
export function toldRows(scene: JugScene, from: number, made: Exclude<Made, "made">): Row[] {
  if (scene.goal?.asks !== "after") return [];
  const { moves, lines } = scene.goal;
  return moves.slice(from - 1).map((move, i) => ({
    n: from + i,
    move,
    cells: made === "told" ? null : (lines[from + i] as Line),
    made,
  }));
}

function timedCells(scene: Timed, n: number): Line {
  if (scene.mode === "road") {
    return [...scene.road.movers.map((mover) => gone(mover, n)), gapAt(scene.road, n)];
  }
  const { train } = scene;
  const front = frontAt(train, n);
  return train.other === null
    ? [front, restAt(train, n)]
    : [front, train.other.speed * n, passedAt(train, n)];
}

/** The lines of the minutes or of the seconds from one to another, both among them. */
export const timedRows = (scene: Timed, from: number, to: number, made: Made): Row[] =>
  Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => ({
    n: from + i,
    move: null,
    cells: timedCells(scene, from + i),
    made,
  }));

/** The lines of a scene's one log at a view, those made first, then those the goal still tells. */
export function rowsOf(seen: Seen & { readonly scene: JugScene | Timed }): readonly Row[] {
  const { scene, state } = seen;
  if (isTimed(scene)) return timedRows(scene, 0, timeOf(scene, state), "made");
  const made = madeRows(scene, seen);
  const kept = followed(seen);
  return kept === undefined ? made : [...made, ...toldRows(scene, kept + 1, "told")];
}

/** How many lines the moves made have written in a scene's one log, the first among them. */
export const written = (seen: Seen & { readonly scene: JugScene | Timed }): number =>
  rowsOf(seen).filter((row) => row.made === "made").length;

/** The lines of a way told: every one once it is laid, else the first alone. */
export function wayRows(scene: JugScene, state: State, way: Told<Water, Line>): readonly Row[] {
  const rows = way.lines.map(
    (cells, n): Row => ({ n, move: way.moves[n - 1] ?? null, cells, made: "made" }),
  );
  return laidOf(scene, state).includes(way.id) ? rows : rows.slice(0, 1);
}

/**
 * The line the log held already with the numbers of the last line made, by its number, the last of
 * them, which the log keeps in sight longest; undefined where the last line is new, on a road and
 * where the last move followed the moves told, whose list may bring a line back itself.
 */
export function repeated(seen: Seen): number | undefined {
  const { scene } = seen;
  if (scene.mode !== "jugs" || followed(seen) !== undefined) return undefined;
  const made = madeRows(scene, seen);
  const last = made.at(-1) as Row;
  const before = made.slice(0, -1).filter((row) => sameLine(row.cells as Line, last.cells as Line));
  return before.at(-1)?.n;
}

/** The lines a log with room for `most` shows: the last of them, once they are more. */
export const inSight = <R>(rows: readonly R[], most: number): readonly R[] =>
  rows.slice(Math.max(0, rows.length - most));
