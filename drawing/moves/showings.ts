// The tutor's showings on the panel of moves, worked out with no DOM from the scene, the state and
// what the solver finds from it. The next move: the two it goes between ringed, or the button of a
// minute. The answer: the lines the log still lacks to the goal, and the number asked ringed. What
// a minute does to the gap: the paces added where they bring the two together or apart both at
// once, taken from each other where one follows the other. The way of a train: the bridge and its
// own length. On a river and of things turned over the next move is shown on those who go, which
// hang on where each one stands, as on a board of numbers. What a showing lays is laid by shown.ts.
import { type Left, lastOnes, wipe } from "../../kinds/moves/board.js";
import { allOver, over, quickestTo } from "../../kinds/moves/boat.js";
import { flow, type Line, litresFrom, startLine, type Water } from "../../kinds/moves/jugs.js";
import {
  crossedOf,
  leftOf,
  type Move,
  minuteOf,
  type State,
  secondOf,
  standingOf,
  upOf,
} from "../../kinds/moves/kind.js";
import { GAP, jugPart, MINUTE, SECOND, SINK, TAP } from "../../kinds/moves/parts.js";
import { placeAt, type Road, run } from "../../kinds/moves/road.js";
import type {
  BoardScene,
  BoatScene,
  JugScene,
  RoadScene,
  Scene,
  ThingsScene,
  TrainScene,
} from "../../kinds/moves/scene.js";
import { reached } from "../../kinds/moves/things.js";
import { lasts } from "../../kinds/moves/train.js";
import type { Lesson, Solved, Stage } from "../../shell/widget.js";
import { isOwn } from "./ownPanel.js";
import { followed, type Seen } from "./rows.js";
import { sideMoves } from "./sides.js";
import type { Minute } from "./text.js";

/** The lines of the answer still to make: the solver's moves, the moves told, or minutes. */
export type Answer = { readonly path: readonly Stage<State, Move>[] };

export interface Showing {
  /** The next move, whose parts are ringed. */
  readonly next: Move | null;
  readonly answer: Answer | null;
  /** Whether the words of what a minute does are laid. */
  readonly minute: boolean;
  /** Whether the whole way of a train is laid. */
  readonly way: boolean;
}

export const NOTHING: Showing = { next: null, answer: null, minute: false, way: false };

/** The goals of the modes of their own files whose answer no move need lead to. */
const VALUES: ReadonlySet<string> = new Set(["which", "clock", "foot", "won", "finds"]);

type Solver = () => Solved<State, Move>;

/** The parts a move of water goes between, as a tap makes it: the first tapped, then the second. */
export function waterParts(move: Water): readonly [string, string] {
  if ("fill" in move) return [TAP, jugPart(move.fill)];
  if ("empty" in move) return [jugPart(move.empty), SINK];
  return [jugPart(move.pour.from), jugPart(move.pour.to)];
}

/**
 * The parts a showing rings of a move of water or a minute toward a goal: a minute's its button
 * and, where none is laid, the gap it changes. No goal stands beside two ways or a riddle's row.
 */
export function nextParts(move: Move): readonly string[] {
  if ("minute" in move) return [MINUTE, GAP];
  if ("second" in move) return [SECOND];
  return "fill" in move || "empty" in move || "pour" in move ? waterParts(move) : [];
}

/** The moves told still to make, where the learner keeps to them; undefined off them. */
function toldPath(seen: Seen): Answer | undefined {
  const { scene } = seen;
  const at = followed(seen);
  if (at === undefined || scene.mode !== "jugs" || scene.goal?.asks !== "after") return undefined;
  const { moves, lines } = scene.goal;
  const holds = (line: number) =>
    Object.fromEntries(scene.jugs.map(({ id }, i) => [id, lines[line]?.[i] as number]));
  return {
    path: moves.slice(at).map((move, i) => ({ move, state: { holds: holds(at + i + 1) } })),
  };
}

/**
 * The moves that bring the number asked among those told, from where the things stood at first; once
 * a move is made another number may stand up, and the way told is left.
 */
function comingPath(scene: ThingsScene, seen: Seen): Answer | undefined {
  const { goal, things } = scene;
  if (goal?.asks !== "comes" || sideMoves(seen).length > 0) return undefined;
  let up = upOf(scene, seen.state);
  if (up !== things.up.length) return undefined;
  const path = (reached(things, goal.after).get(goal.number) ?? []).map((turn) => {
    up += turn.down - turn.up;
    return { move: { turn }, state: { up } };
  });
  return { path };
}

/** The moves that bring the number asked from the numbers left; none where it can come no more. */
function lastPath(scene: BoardScene, state: State, number: number): Answer | undefined {
  let left = leftOf(scene, state);
  const moves = lastOnes(left, scene.sum).get(number);
  if (moves === undefined) return undefined;
  const path = moves.map((two) => {
    left = wipe(left, two, scene.sum) as Left;
    return { move: { wipe: two }, state: { board: left } };
  });
  return { path };
}

/**
 * The crossings left of the quickest plan; undefined where those made have cost a minute more than
 * it, for no way from there comes to the fewest.
 */
function quickestPath(scene: BoatScene, state: State): Answer | undefined {
  if (scene.goal?.asks !== "quickest") return undefined;
  let at = standingOf(scene, state);
  const plan = quickestTo(scene.boat, (there) => allOver(scene.boat, there), { from: at });
  if (plan === undefined || (at.minutes ?? 0) + plan.minutes > scene.goal.minutes) return undefined;
  const path = plan.path.map((aboard) => {
    at = over(scene.boat, at, aboard);
    return { move: { cross: aboard }, state: crossedOf(scene, at, []) };
  });
  return { path };
}

/** The moves that bring so many litres into a jug, where the scene only asks and none is played. */
function litresPath({ jugs, tap, moves }: JugScene, litres: number): Answer {
  let line: Line = startLine(jugs);
  const path = (litresFrom(jugs, { tap, moves }).get(litres) ?? []).map((move) => {
    line = flow(jugs, line, move) as Line;
    const holds = Object.fromEntries(jugs.map(({ id }, i) => [id, line[i] as number]));
    return { move, state: { holds } };
  });
  return { path };
}

/** The seconds a train still goes until it is off, from which its length and the bridge's follow. */
function secondsLeft(scene: TrainScene, state: State): Answer["path"] {
  const from = secondOf(scene, state);
  return Array.from({ length: lasts(scene.train) - from }, (_, i) => ({
    move: { second: 1 },
    state: { second: from + i + 1 },
  }));
}

/**
 * The lesson of a view, its best path on the goal of moves told the moves told: the solver's
 * shortest way to what the jugs hold at the end may be another.
 */
export function toldLesson(
  view: Seen & { readonly lesson?: Lesson<State, Move> },
): Lesson<State, Move> | undefined {
  const { lesson, scene } = view;
  if (lesson?.solver === undefined) return lesson;
  const { solver } = lesson;
  const led = (path: Answer | undefined) => ({
    ...lesson,
    solver: { ...solver, best: path?.path ?? [] },
  });
  if (scene.goal?.asks === "after") return led(toldPath(view));
  if (scene.goal?.asks === "quickest") {
    return led(quickestPath(scene as BoatScene, view.state));
  }
  if (scene.mode !== "things" || scene.goal?.asks !== "comes") return lesson;
  return scene.goal.after === null ? lesson : led(comingPath(scene, view));
}

/**
 * The moves from a state to the goal: the solver's on an amount and a meeting, the moves told from
 * where the state stands among them, the minutes left to the one asked, the seconds left till a
 * train whose length or whose bridge's is asked is off, and on a number that can come the moves
 * that bring it, and on a river whose riders are told by their minutes what is left of the quickest
 * plan; none where the goal asks which crossing told breaks a rule. Refused with no goal,
 * `no-goal`; where nothing reaches it, `no-answer`, as a number that never comes or, on a board,
 * comes no more; at a state off the moves told or past the quickest plan, `other-way`; past the
 * minute asked, `past`.
 */
function pathTo(seen: Seen, solver: Solver): Answer | string {
  const { scene, state } = seen;
  if (scene.goal === null) return "no-goal";
  if (scene.goal.asks === "after") return toldPath(seen) ?? "other-way";
  if (scene.goal.asks === "breaks") return { path: [] };
  if (scene.goal.asks === "never") return "no-answer";
  if (scene.mode === "board" && scene.goal.asks === "comes") {
    return lastPath(scene, state, scene.goal.number) ?? "no-answer";
  }
  if (scene.goal.asks === "quickest") {
    return quickestPath(scene as BoatScene, state) ?? "other-way";
  }
  if (scene.mode === "jugs" && scene.goal.asks === "comes" && scene.moves.length === 0) {
    return litresPath(scene, scene.goal.number);
  }
  if (scene.mode === "things" && scene.goal.asks === "comes") {
    return comingPath(scene, seen) ?? "other-way";
  }
  if (scene.goal.asks === "apart") {
    const [from, to] = [minuteOf(scene as RoadScene, state), scene.goal.at];
    if (from > to) return "past";
    const path = Array.from({ length: to - from }, (_, i) => ({
      move: { minute: 1 },
      state: { minute: from + i + 1 },
    }));
    return { path };
  }
  if (scene.goal.asks === "length") return { path: secondsLeft(scene as TrainScene, state) };
  const solved = solver();
  if (solved.ok && solved.answers.distance !== null) return { path: solved.answers.best };
  const reason = solved.ok ? "no-answer" : solved.reason;
  // A number that follows from what is told is shown where no move leads to it, or none the taps make.
  const follows = isOwn(scene) && VALUES.has(scene.goal.asks) && reason !== "call-over";
  return follows ? { path: [] } : reason;
}

/** The next move to the goal from a state; refused as `pathTo`, and at the goal. */
export function nextShown(seen: Seen, solver: Solver): Showing | string {
  const found = pathTo(seen, solver);
  if (typeof found === "string") return found;
  const [first] = found.path;
  return first === undefined ? "no-answer" : { ...NOTHING, next: first.move };
}

/** The answer from a state: the lines still to make to the goal, and the number asked. */
export function answerShown(seen: Seen, solver: Solver): Showing | string {
  const found = pathTo(seen, solver);
  return typeof found === "string" ? found : { ...NOTHING, answer: found };
}

/** What the minute after a state does to the gap between the two on a road. */
export function minuteOn(road: Road, minute: number): Minute {
  const [a, b] = road.movers;
  const pace = (i: 0 | 1): number =>
    placeAt(road.movers[i], minute + 1) - placeAt(road.movers[i], minute);
  const [x, y] = [placeAt(a, minute), placeAt(b, minute)];
  // The one on the left first; of two at one place the one that goes further left.
  const first = x < y || (x === y && pace(0) <= pace(1));
  const [left, right] = first ? [pace(0), pace(1)] : [pace(1), pace(0)];
  const by = right - left;
  const paces = [Math.abs(left), Math.abs(right)].filter((n) => n > 0).sort((m, n) => n - m);
  const against = left * right < 0;
  return {
    by: Math.abs(by),
    how: by < 0 ? "closer" : by > 0 ? "farther" : "same",
    // Two that go against each other keep their order on the road's lanes, for a child reads it
    // there.
    paces: against ? [Math.abs(pace(0)), Math.abs(pace(1))] : paces,
    joined: against ? "+" : "−",
  };
}

/** Whether the two pass each other within the minute after one, standing together at neither end. */
const passing = ({ movers: [a, b] }: Road, minute: number): boolean =>
  (placeAt(a, minute) - placeAt(b, minute)) * (placeAt(a, minute + 1) - placeAt(b, minute + 1)) < 0;

/**
 * What the next minute does to the gap; refused off a road, `no-road`; where the road runs no
 * further, by the rules' reason; and in a minute the two pass each other in, `passing`, which
 * brings them together and apart again, so that no sum of the paces is what it does.
 */
export function minuteShown(scene: Scene, state: State): Showing | string {
  if (scene.mode !== "road") return "no-road";
  const minute = minuteOf(scene, state);
  const next = run(scene.road, minute, 1);
  if (typeof next === "string") return next;
  return passing(scene.road, minute) ? "passing" : { ...NOTHING, minute: true };
}

/** The whole way of a train's front; refused with no train, `no-train`. */
export const wayShown = (scene: Scene): Showing | string =>
  scene.mode === "train" ? { ...NOTHING, way: true } : "no-train";

/** Two showings of one version together. */
export const joined = (before: Showing, showing: Showing): Showing => ({
  next: showing.next ?? before.next,
  answer: showing.answer ?? before.answer,
  minute: before.minute || showing.minute,
  way: before.way || showing.way,
});
