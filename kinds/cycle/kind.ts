// The kind cycle, in its mode the dial: clocks to read, to turn and to choose among. A learner
// hops a clock that turns: by whole hours, its short hand a number for each hour, past 12 to 1 and
// back past 1 to 12; or by five minutes, its long hand a number for each hop, the short hand going
// with it, so that past 12 the hour goes on. A learner taps a clock of those the scene names,
// choose, the guess of a riddle or the answer of a task: another tap moves the choice, and a tap on
// the clock chosen lets it go. A fork's option may suppose a clock turned by minutes with its hour
// kept, suppose: hands that show no time of the clock, which meet no goal and which the next move
// takes away. A goal asks a time — the one a clock shows, the one some hours or minutes on from it
// or back, the one the scene names, or the one on the "?" that closes a row of clocks — and its
// answer is read off the scene, whatever a move reaches: the time itself, its hour and its minutes,
// or, on a scene with clocks to choose, the one of them that shows it. Or it asks how long it is on
// from a clock's time to another's: a number of whole hours, or the hours and the minutes. A state
// meets the goal where the goal's clock stands turned by the hops it counts, or, that clock at its
// start, where the clock chosen shows the time; a wrong clock chosen meets none.
//
// A scene that gives the member wheel is of the kind's other mode, the seven days of the week with
// a peg that hops round them: kinds/cycle/wheelScene.ts reads it, and kinds/cycle/wheelPlay.ts has
// its moves and its goal. A scene that gives page or strip is of the mode of dates, a month's page
// or a strip of them with a peg that hops from date to date: kinds/cycle/pageScene.ts reads it,
// and kinds/cycle/pagePlay.ts has its moves and its goals. Each function of the kind passes a
// scene of either on to its own.
import { divideWithRemainder } from "../../cores/arith.js";
import { isObject } from "../../cores/json.js";
import type { Ask, Json, Kind, Played, Read } from "../../cores/kind.js";
import {
  type Clock,
  clockOf,
  clockPart,
  five,
  type HopMinutes,
  hands,
  hourMinutes,
  landings,
  sameTime,
  shown,
  type Time,
  timeShown,
  timesOf,
  turned,
  turnMinutes,
} from "./dial.js";
import {
  type PageMove,
  type PageState,
  pageAsks,
  pageMeets,
  pageMoves,
  pagePlay,
  pageStart,
} from "./pagePlay.js";
import { type PageScene, readPageScene } from "./pageScene.js";
import {
  countedMinutes,
  type Goal,
  keptHour,
  readScene,
  type Scene as SceneRead,
} from "./scene.js";
import {
  type WheelMove,
  type WheelState,
  wheelAsks,
  wheelMeets,
  wheelMoves,
  wheelPlay,
  wheelStart,
} from "./wheelPlay.js";
import { readWheelScene, type WheelScene } from "./wheelScene.js";

/**
 * A dial's scene as the kind reads it, with the time its goal asks; the hops a goal counts from its
 * clock, on above 0 and back below — those of later or earlier, those how-long asks, the step of a
 * row —, with the minutes of each, as the goal's clock hops where it turns, else whole hours where
 * the count is of them and five minutes where it is not; and, where a tap chooses, the clock that
 * shows the time. Each is null with no goal, the time with the goal how-long, which asks a count,
 * the hops with a goal that counts none, and the clock with no choice.
 */
export type DialScene = SceneRead & {
  readonly time: Time | null;
  readonly by: number | null;
  readonly each: HopMinutes;
  readonly answer: string | null;
};

/** A scene of cycle as the kind reads it: a dial's, a wheel's, or a page's or a strip's. */
export type Scene = DialScene | WheelScene | PageScene;

/** Whether a scene is a wheel's. */
export const onWheel = (scene: Scene): scene is WheelScene => "wheel" in scene;

/** Whether a scene is a month's page's or a strip's. */
export const onPage = (scene: Scene): scene is PageScene => "page" in scene;

/** What the kind does on a scene of each mode. */
function byMode<T>(
  scene: Scene,
  dial: (scene: DialScene) => T,
  wheel: (scene: WheelScene) => T,
  page: (scene: PageScene) => T,
): T {
  if (onWheel(scene)) return wheel(scene);
  return onPage(scene) ? page(scene) : dial(scene);
}

/** A clock supposed turned by so many hops from its start, its hour kept as it was. */
export type Supposed = {
  readonly clock: string;
  readonly by: number;
  readonly hour: typeof keptHour;
};

/**
 * A member for each operation the scene plays: the hops each clock that turns stands turned from
 * its start, on above 0 and back below; the clock chosen, by its ID, or null; and the clock
 * supposed turned, or null.
 */
export type DialState = {
  readonly hops?: { readonly [clock: string]: number };
  readonly chosen?: string | null;
  readonly supposed?: Supposed | null;
};

/** A state of cycle: a dial's, or a wheel's or a page's, whose hops are the days of its one peg. */
export type State = DialState | WheelState | PageState;

/**
 * A hop of a clock that turns, by so many of its hops on or back; a tap on a clock, by its ID; or a
 * clock supposed turned with its hour kept.
 */
export type DialMove =
  | { readonly hop: { readonly clock: string; readonly by: number } }
  | { readonly choose: string }
  | { readonly suppose: Supposed };

/** A move of cycle: a dial's, a wheel's or a page's. */
export type Move = DialMove | WheelMove | PageMove;

const refuse = (reason: string): Played<DialState> => ({ ok: false, reason });

/** Whether a value is hops a move may name: whole, not none, and a whole turn at most either way. */
const isHops = (scene: DialScene, value: unknown): value is number =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value !== 0 &&
  Math.abs(value) * scene.hop <= turnMinutes;

/** Whether a value is whole hops within the reach of a scene's clocks, either way. */
const isTurn = (scene: DialScene, value: unknown): value is number =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value >= -scene.reach &&
  value <= scene.reach;

/**
 * The hops a state holds a clock turned from its start; what is no whole hops within the clocks'
 * reach, and any on a clock that does not turn, counts as none.
 */
export function hopsOf(scene: DialScene, state: State, clock: string): number {
  const hops: unknown = isObject(state) ? state.hops : undefined;
  const value: unknown = isObject(hops) && Object.hasOwn(hops, clock) ? hops[clock] : undefined;
  return isTurn(scene, value) && scene.turning?.includes(clock) === true ? value : 0;
}

/** Whether a turn by five minutes takes a clock's long hand past 12, into another hour. */
const passesHour = (scene: DialScene, clock: string, by: number): boolean => {
  const start = timeShown(scene.dial, clock);
  const whole = Math.abs(by) * five >= hourMinutes;
  return whole || turned(start, by, five)[0] !== start[0];
};

/** Whether a value is a clock of the scene supposed turned past the hour with its hour kept. */
const isSupposed = (scene: DialScene, value: unknown): value is Supposed =>
  scene.suppose &&
  isObject(value) &&
  Object.keys(value).length === 3 &&
  value.hour === keptHour &&
  typeof value.clock === "string" &&
  scene.turning?.includes(value.clock) === true &&
  isTurn(scene, value.by) &&
  passesHour(scene, value.clock, value.by);

/**
 * The clock a state holds supposed turned; what the scene supposes no such, and any beside hops of
 * that clock, or beside a clock chosen, counts as none.
 */
export function supposedOf(scene: DialScene, state: unknown): Supposed | null {
  const value: unknown = isObject(state) ? state.supposed : undefined;
  if (!isSupposed(scene, value) || chosenOf(scene, state) !== null) return null;
  if (hopsOf(scene, state as State, value.clock) !== 0) return null;
  return { clock: value.clock, by: value.by, hour: keptHour };
}

/** The clock a state holds chosen; one the scene does not choose among counts as none. */
export function chosenOf(scene: DialScene, state: unknown): string | null {
  const value: unknown = isObject(state) ? state.chosen : undefined;
  return typeof value === "string" && scene.among?.includes(value) === true ? value : null;
}

/**
 * A state of the scene: a member for each operation it plays, each clock that turns with its
 * hops, so that one position is one JSON.
 */
function stateOf(
  scene: DialScene,
  hops: (clock: string) => number,
  chosen: string | null,
  supposed: Supposed | null = null,
): DialState {
  const turns =
    scene.turning === null
      ? {}
      : { hops: Object.fromEntries(scene.turning.map((clock) => [clock, hops(clock)])) };
  return {
    ...turns,
    ...(scene.among === null ? {} : { chosen }),
    ...(scene.suppose ? { supposed } : {}),
  };
}

function hop(scene: DialScene, state: State, value: unknown): Played<State> {
  if (scene.turning === null) return refuse("op-not-in-scene");
  if (
    !isObject(value) ||
    Object.keys(value).length !== 2 ||
    typeof value.clock !== "string" ||
    !isHops(scene, value.by)
  ) {
    return refuse("not-a-move");
  }
  if (clockOf(scene.dial, value.clock) === undefined) return refuse("no-clock");
  if (!scene.turning.includes(value.clock)) return refuse("not-turning");
  const { clock } = value;
  const to = hopsOf(scene, state, clock) + value.by;
  if (!isTurn(scene, to)) return refuse("too-far");
  const hops = (other: string): number => (other === clock ? to : hopsOf(scene, state, other));
  return { ok: true, state: stateOf(scene, hops, chosenOf(scene, state)) };
}

function choose(scene: DialScene, state: State, value: unknown): Played<State> {
  if (scene.among === null) return refuse("op-not-in-scene");
  if (typeof value !== "string") return refuse("not-a-move");
  if (clockOf(scene.dial, value) === undefined) return refuse("no-clock");
  if (!scene.among.includes(value)) return refuse("not-choosable");
  const chosen = chosenOf(scene, state) === value ? null : value;
  return { ok: true, state: stateOf(scene, (clock) => hopsOf(scene, state, clock), chosen) };
}

/**
 * A clock supposed turned from its start, its hour kept: the hops it stood turned are let go, and
 * so is a clock chosen, since the supposition is the whole of what a fork's option says.
 */
function suppose(scene: DialScene, state: State, value: unknown): Played<State> {
  if (!scene.suppose) return refuse("op-not-in-scene");
  if (
    !isObject(value) ||
    Object.keys(value).length !== 3 ||
    value.hour !== keptHour ||
    typeof value.clock !== "string" ||
    !isHops(scene, value.by)
  ) {
    return refuse("not-a-move");
  }
  const { clock, by } = value;
  if (clockOf(scene.dial, clock) === undefined) return refuse("no-clock");
  if (scene.turning?.includes(clock) !== true) return refuse("not-turning");
  if (!isTurn(scene, by)) return refuse("too-far");
  if (!passesHour(scene, clock, by)) return refuse("same-hour");
  const hops = (other: string): number => (other === clock ? 0 : hopsOf(scene, state, other));
  const supposed: Supposed = { clock, by, hour: keptHour };
  return { ok: true, state: stateOf(scene, hops, null, supposed) };
}

/** The state the scene's graph holds in place of one with a supposition: the same with none. */
function graphState(scene: DialScene, state: State): State {
  if (supposedOf(scene, state) === null) return state;
  return stateOf(scene, (clock) => hopsOf(scene, state, clock), null);
}

function play(scene: DialScene, state: State, move: Move): Played<State> {
  const m: unknown = move;
  if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
  if (Object.hasOwn(m, "hop")) return hop(scene, state, m.hop);
  if (Object.hasOwn(m, "choose")) return choose(scene, state, m.choose);
  if (Object.hasOwn(m, "suppose")) return suppose(scene, state, m.suppose);
  return refuse("not-a-move");
}

/** Whether a clock shows a time. */
const shows = (clock: Clock, time: Time): boolean => {
  const its = shown(clock);
  return its !== null && sameTime(its, time);
};

/**
 * The clock a goal reads or counts from, whose hops meet the goal or hold a choice to
 * the clock's start; null for a goal that names a time and for one that closes a row, whose
 * clocks do not turn.
 */
function goalClock(goal: Goal | null): string | null {
  if (goal === null || goal.asks === "which" || goal.asks === "next") return null;
  return goal.asks === "read" ? goal.clock : goal.from;
}

/**
 * Whether a state meets the goal. A clock supposed turned, or a wrong clock chosen, meets none.
 * Else the goal's clock, where it turns, stands turned by the very hops the goal counts — on for later and for how-long, back for
 * earlier, never the other way round to the same picture —, or that clock stands at its start and
 * the clock chosen shows the time: a clock a goal reads, turned away from the time it was read at,
 * is met by no choice. The goal how-long has no clock to choose, so only its hops meet it.
 */
function meets(scene: DialScene, state: State): boolean {
  const { goal, by, answer } = scene;
  if (goal === null || supposedOf(scene, state) !== null) return false;
  const chosen = chosenOf(scene, state);
  if (chosen !== null && chosen !== answer) return false;
  const clock = goalClock(goal);
  const hops = clock === null ? 0 : hopsOf(scene, state, clock);
  return hops === 0 ? chosen !== null : hops === by;
}

/**
 * What a goal that counts counted: its clock — for a row, the last that shows a time —, that
 * clock's time, and the count — by whole hours the hours, on above 0 and back below, with the hour
 * each hop lands on; by five minutes the minutes, signed so too, with the time after each hop.
 */
function countedOf(scene: DialScene): { readonly [member: string]: Json } {
  const { goal, by, each, dial } = scene;
  if (goal === null || by === null || goal.asks === "read" || goal.asks === "which") return {};
  const start = timeShown(dial, goal.from);
  return each === hourMinutes
    ? { from: goal.from, start, by, lands: landings(start, by) }
    : { from: goal.from, start, minutes: by * five, lands: timesOf(start, by, five) };
}

/**
 * The witness of a time asked: the time, where its hands point, the clock a goal read it off or
 * counted from, with what it counted, the clock with a "?" where the goal closes a row, and each
 * clock to choose with the time it shows, null for a "?" and for hands swapped.
 */
function witnessOf(scene: DialScene, time: Time): { readonly [member: string]: Json } {
  const { dial, among, goal } = scene;
  return {
    ...(goal?.asks === "read" ? { clock: goal.clock } : {}),
    ...(goal?.asks === "next" ? { asked: goal.asked } : {}),
    ...countedOf(scene),
    time,
    ...hands(time),
    ...(among === null
      ? {}
      : {
          clocks: among.map((id) => ({
            id,
            shows: shown(clockOf(dial, id) as Clock),
          })),
        }),
  };
}

/**
 * What the scene's goal asks: a time, its key the time or the clock to choose that shows it; or
 * how long, its key the hours, a number, where the clocks stand whole hours apart, else the hours
 * and the minutes, its witness the two clocks with their times and the count between them.
 */
function asks(scene: DialScene): Ask<State> {
  const { dial, goal, time, answer } = scene;
  if (goal?.asks === "how-long") {
    const witness = { ...countedOf(scene), to: goal.to, end: timeShown(dial, goal.to) };
    const count = divideWithRemainder(countedMinutes(dial, goal) ?? 0, hourMinutes);
    const { quotient: hours, remainder: minutes } = count;
    return minutes === 0
      ? { key: "value", value: hours, witness }
      : { key: "values", values: [hours, minutes], witness };
  }
  if (time === null) return { key: "fewest" };
  const witness = witnessOf(scene, time);
  return answer === null
    ? { key: "values", values: time, witness }
    : { key: "parts", parts: [clockPart(answer)], witness };
}

/**
 * The time a goal asks, null where it asks how long, and the hops it counts, on above 0 and back
 * below, null where it counts none, with the minutes of each: the hop of its clock where it turns,
 * else an hour's where the count is of whole hours, and five.
 */
function askedOf(scene: SceneRead): Pick<DialScene, "time" | "by" | "each"> {
  const { dial, goal, turning } = scene;
  if (goal === null) return { time: null, by: null, each: hourMinutes };
  if (goal.asks === "which") return { time: goal.time, by: null, each: hourMinutes };
  if (goal.asks === "read") {
    return { time: timeShown(dial, goal.clock), by: null, each: hourMinutes };
  }
  const start = timeShown(dial, goal.from);
  const minutes = countedMinutes(dial, goal) ?? 0;
  const whole = divideWithRemainder(minutes, hourMinutes).remainder === 0;
  const each = turning?.includes(goal.from) === true ? scene.hop : whole ? hourMinutes : five;
  const count = divideWithRemainder(minutes, each).quotient;
  const by = goal.asks === "earlier" ? -count : count;
  return { time: goal.asks === "how-long" ? null : turned(start, by, each), by, each };
}

/**
 * The kind cycle with its limits of states and of work. It refuses what is no move, not-a-move; a
 * move of an operation the scene does not play, op-not-in-scene; a move on no clock of the dial,
 * no-clock; a hop of a clock that does not turn, not-turning, and one past the clock's reach from
 * its start either way — a whole turn by whole hours, two hours by five minutes or as many as its
 * scene says —, too-far; a clock supposed turned with its hour kept that passes no hour,
 * same-hour; and a choice of a clock the scene does not choose among, not-choosable. As it reads,
 * it refuses a scene with a goal whose clocks to choose hold none that shows the time asked, or
 * more than one. On a wheel the peg's hop past its reach from its start, 20 days or 31, is too-far
 * as well, and a tap on no day of the wheel no-day. On a page or a strip the peg's hop off the
 * dates laid is off-page.
 */
export function cycleKind(limit: number, workLimit: number): Kind<Scene, State, Move> {
  return {
    limit,
    workLimit,

    read(input: unknown): Read<Scene> {
      // A scene is of the mode whose member it gives; one that gives none is read as a dial.
      if (isObject(input) && Object.hasOwn(input, "wheel")) return readWheelScene(input);
      if (isObject(input) && (Object.hasOwn(input, "page") || Object.hasOwn(input, "strip"))) {
        return readPageScene(input);
      }
      const read = readScene(input);
      if (!read.ok) return read;
      const { dial, among } = read.scene;
      const goal = askedOf(read.scene);
      const { time } = goal;
      // With no time asked, or no clock to choose, no clock is the answer.
      if (among === null || time === null) {
        return { ok: true, scene: { ...read.scene, ...goal, answer: null } };
      }
      const showing = among.filter((id) => shows(clockOf(dial, id) as Clock, time));
      if (showing.length !== 1) {
        return {
          ok: false,
          errors: [
            {
              path: "/operations/choose/among",
              message: "one clock, and no more, that shows the time the goal asks",
            },
          ],
        };
      }
      return { ok: true, scene: { ...read.scene, ...goal, answer: showing[0] as string } };
    },

    start: (scene: Scene): State =>
      byMode<State>(scene, (dial) => stateOf(dial, () => 0, null), wheelStart, pageStart),

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play: (scene: Scene, state: State, move: Move): Played<State> =>
      byMode<Played<State>>(
        scene,
        (dial) => play(dial, state, move),
        (wheel) => wheelPlay(wheel, state, move),
        (page) => pagePlay(page, state, move),
      ),

    // Each clock that turns a hop on and a hop back, as its buttons hop it, then each clock to
    // choose, in the scene's order: a path of the solver goes hop by hop. A supposition is no way to
    // a goal, so the solver tries none.
    moves: (scene: Scene): readonly Move[] =>
      byMode<readonly Move[]>(
        scene,
        (dial) => [
          ...(dial.turning ?? []).flatMap((clock): Move[] => [
            { hop: { clock, by: 1 } },
            { hop: { clock, by: -1 } },
          ]),
          ...(dial.among ?? []).map((id): Move => ({ choose: id })),
        ],
        wheelMoves,
        pageMoves,
      ),

    graphState: (scene: Scene, state: State): State =>
      onWheel(scene) || onPage(scene) ? state : graphState(scene, state),

    hasGoal: (scene: Scene) => scene.goal !== null,

    meets: (scene: Scene, state: State): boolean =>
      byMode(
        scene,
        (dial) => meets(dial, state),
        (wheel) => wheelMeets(wheel, state),
        (page) => pageMeets(page, state),
      ),

    asks: (scene: Scene): Ask<State> => byMode<Ask<State>>(scene, asks, wheelAsks, pageAsks),
  };
}
