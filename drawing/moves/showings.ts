// The tutor's showings on the panel of moves, worked out with no DOM from the scene, the state and
// what the solver finds from it. The next move: the two it goes between ringed, or the button of a
// minute. The answer: the lines the log still lacks to the goal, and the number asked ringed. What a
// minute does to the gap: the paces added where they bring the two together or apart both at once,
// taken from each other where one follows the other. What a showing lays is laid by shown.ts.
import type { Water } from "../../kinds/moves/jugs.js";
import { type Move, minuteOf, type State } from "../../kinds/moves/kind.js";
import { GAP, jugPart, MINUTE, SINK, TAP } from "../../kinds/moves/parts.js";
import { placeAt, type Road, run } from "../../kinds/moves/road.js";
import type { RoadScene, Scene } from "../../kinds/moves/scene.js";
import type { Lesson, Solved, Stage } from "../../shell/widget.js";
import { followed, type Seen } from "./rows.js";
import type { Minute } from "./text.js";

/** The lines of the answer still to make: the solver's moves, the moves told, or minutes. */
export type Answer = { readonly path: readonly Stage<State, Move>[] };

export interface Showing {
  /** The parts of the next move, ringed. */
  readonly next: readonly string[];
  readonly answer: Answer | null;
  /** Whether the words of what a minute does are laid. */
  readonly minute: boolean;
}

export const NOTHING: Showing = { next: [], answer: null, minute: false };

type Solver = () => Solved<State, Move>;

/** The parts a move of water goes between, as a tap makes it: the first tapped, then the second. */
export function waterParts(move: Water): readonly [string, string] {
  if ("fill" in move) return [TAP, jugPart(move.fill)];
  if ("empty" in move) return [jugPart(move.empty), SINK];
  return [jugPart(move.pour.from), jugPart(move.pour.to)];
}

/**
 * The parts of a move toward a goal; a minute's its button and, where none is laid, the gap it
 * changes. No goal stands beside two ways or a riddle's row, so a move there has none.
 */
function partsOfMove(move: Move): readonly string[] {
  if ("minute" in move) return [MINUTE, GAP];
  return "lay" in move || "choose" in move ? [] : waterParts(move);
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
 * The lesson of a view, its best path on the goal of moves told the moves told: the solver's
 * shortest way to what the jugs hold at the end may be another.
 */
export function toldLesson(
  view: Seen & { readonly lesson?: Lesson<State, Move> },
): Lesson<State, Move> | undefined {
  const { lesson, scene } = view;
  if (lesson?.solver === undefined || scene.goal?.asks !== "after") return lesson;
  return { ...lesson, solver: { ...lesson.solver, best: toldPath(view)?.path ?? [] } };
}

/**
 * The moves from a state to the goal: the solver's on an amount and a meeting, the moves told from
 * where the state stands among them, the minutes left to the one asked. Refused with no goal,
 * `no-goal`; where nothing reaches it, `no-answer`; at a state off the moves told, `other-way`; past
 * the minute asked, `past`.
 */
function pathTo(seen: Seen, solver: Solver): Answer | string {
  const { scene, state } = seen;
  if (scene.goal === null) return "no-goal";
  if (scene.goal.asks === "after") return toldPath(seen) ?? "other-way";
  if (scene.goal.asks === "apart") {
    const [from, to] = [minuteOf(scene as RoadScene, state), scene.goal.at];
    if (from > to) return "past";
    const path = Array.from({ length: to - from }, (_, i) => ({
      move: { minute: 1 },
      state: { minute: from + i + 1 },
    }));
    return { path };
  }
  const solved = solver();
  if (!solved.ok) return solved.reason;
  return solved.answers.distance === null ? "no-answer" : { path: solved.answers.best };
}

/** The next move to the goal from a state, by its parts; refused as `pathTo`, and at the goal. */
export function nextShown(seen: Seen, solver: Solver): Showing | string {
  const found = pathTo(seen, solver);
  if (typeof found === "string") return found;
  const [first] = found.path;
  return first === undefined ? "no-answer" : { ...NOTHING, next: partsOfMove(first.move) };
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
    // Two that go against each other keep their order on the road's lanes, for a child reads it there.
    paces: against ? [Math.abs(pace(0)), Math.abs(pace(1))] : paces,
    joined: against ? "+" : "−",
  };
}

/** Whether the two pass each other within the minute after one, standing together at neither end. */
const passing = ({ movers: [a, b] }: Road, minute: number): boolean =>
  (placeAt(a, minute) - placeAt(b, minute)) * (placeAt(a, minute + 1) - placeAt(b, minute + 1)) < 0;

/**
 * What the next minute does to the gap; refused on jugs, `no-road`; where the road runs no further,
 * by the rules' reason; and in a minute the two pass each other in, `passing`, which brings them
 * together and apart again, so that no sum of the paces is what it does.
 */
export function minuteShown(scene: Scene, state: State): Showing | string {
  if (scene.mode === "jugs") return "no-road";
  const minute = minuteOf(scene, state);
  const next = run(scene.road, minute, 1);
  if (typeof next === "string") return next;
  return passing(scene.road, minute) ? "passing" : { ...NOTHING, minute: true };
}

/** Two showings of one version together. */
export const joined = (before: Showing, showing: Showing): Showing => ({
  next: showing.next.length > 0 ? showing.next : before.next,
  answer: showing.answer ?? before.answer,
  minute: before.minute || showing.minute,
});
