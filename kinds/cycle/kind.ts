// The kind cycle, in its mode the dial: clocks to read, to turn and to choose among. A learner
// hops a clock that turns: by whole hours, its short hand a number for each hour, past 12 to 1 and
// back past 1 to 12; or by five minutes, its long hand a number for each hop, the short hand going
// with it, so that past 12 the hour goes on; or by both, the hours and the fives counted apart, so
// that hours and minutes are taken in turn and a stop on the way, at a whole hour, is a state of
// its own. A learner taps a clock of those the scene names,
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
// and kinds/cycle/pagePlay.ts has its moves and its goals. A scene that gives drift is of two
// clocks that part, kinds/cycle/driftScene.ts and kinds/cycle/driftPlay.ts; one that gives ring is
// of a ring of places a token jumps round, kinds/cycle/ringScene.ts and kinds/cycle/ringPlay.ts.
// Each function of the kind passes a scene of either on to its own.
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
  type DriftMove,
  type DriftState,
  driftAsks,
  driftGraphState,
  driftMeets,
  driftMoves,
  driftPlay,
  driftStart,
} from "./driftPlay.js";
import { type DriftScene, readDriftScene } from "./driftScene.js";
import {
  type PageMove,
  type PageState,
  pageAsks,
  pageGraphState,
  pageMeets,
  pageMoves,
  pagePlay,
  pageStart,
} from "./pagePlay.js";
import { type PageScene, readPageScene } from "./pageScene.js";
import {
  type RingMove,
  type RingState,
  ringAsks,
  ringGraphState,
  ringMeets,
  ringMoves,
  ringPlay,
  ringStart,
} from "./ringPlay.js";
import { type RingScene, readRingScene } from "./ringScene.js";
import {
  bothHops,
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
 * the count is of them and five minutes where it is not; the whole hours it counts apart from
 * those hops, signed as they are, where its clock turns by both, else 0; and, where a tap chooses, the clock that
 * shows the time. Each is null with no goal, the time with the goal how-long, which asks a count,
 * the hops with a goal that counts none, and the clock with no choice.
 */
export type DialScene = SceneRead & {
  readonly time: Time | null;
  readonly by: number | null;
  readonly each: HopMinutes;
  readonly byHours: number;
  readonly answer: string | null;
};

/** A scene of cycle as the kind reads it: a dial's, a wheel's, a page's or a strip's, two clocks' or a ring's. */
export type Scene = DialScene | WheelScene | PageScene | DriftScene | RingScene;

/** Whether a scene is a wheel's. */
export const onWheel = (scene: Scene): scene is WheelScene => "wheel" in scene;

/** Whether a scene is a month's page's or a strip's. */
export const onPage = (scene: Scene): scene is PageScene => "page" in scene;

/** Whether a scene is of two clocks that part. */
export const onDrift = (scene: Scene): scene is DriftScene => "drift" in scene;

/** Whether a scene is a ring's. */
export const onRing = (scene: Scene): scene is RingScene => "ring" in scene;

/** Whether a scene is a dial's. */
export const onDial = (scene: Scene): scene is DialScene => "dial" in scene;

/** What the kind does on a scene of each mode. */
function byMode<T>(
  scene: Scene,
  dial: (scene: DialScene) => T,
  wheel: (scene: WheelScene) => T,
  page: (scene: PageScene) => T,
  drift: (scene: DriftScene) => T,
  ring: (scene: RingScene) => T,
): T {
  if (onRing(scene)) return ring(scene);
  if (onWheel(scene)) return wheel(scene);
  if (onDrift(scene)) return drift(scene);
  return onPage(scene) ? page(scene) : dial(scene);
}

/** A clock supposed turned by so many hops from its start, its hour kept as it was. */
export type Supposed = {
  readonly clock: string;
  readonly by: number;
  readonly hour: typeof keptHour;
};

/** The hops of a clock that turns by both, each count by the minutes of its hop. */
export type BothHops = { readonly "60": number; readonly "5": number };

/**
 * A member for each operation the scene plays: the hops each clock that turns stands turned from
 * its start, on above 0 and back below, one count or, of a clock that turns by both hops, two; the
 * clock chosen, by its ID, or null; and the clock supposed turned, or null.
 */
export type DialState = {
  readonly hops?: { readonly [clock: string]: number | BothHops };
  readonly chosen?: string | null;
  readonly supposed?: Supposed | null;
};

/**
 * A state of cycle: a dial's; a wheel's or a page's, whose hops are the days of its one peg; of two
 * clocks that part, whose hops are the hours both have gone; or a ring's, its jumps or its count.
 */
export type State = DialState | WheelState | PageState | DriftState | RingState;

/**
 * A hop of a clock that turns, by so many of its hops on or back, on a clock that turns by both with
 * the minutes of the hop; a tap on a clock, by its ID; or a clock supposed turned with its hour kept.
 */
export type DialMove =
  | {
      readonly hop: {
        readonly clock: string;
        readonly by: number;
        readonly minutes?: HopMinutes;
      };
    }
  | { readonly choose: string }
  | { readonly suppose: Supposed };

/** A move of cycle: a dial's, a wheel's, a page's, of two clocks that part or a ring's. */
export type Move = DialMove | WheelMove | PageMove | DriftMove | RingMove;

const refuse = (reason: string): Played<DialState> => ({ ok: false, reason });

/**
 * Whether a value is hops a move may name, each of so many minutes: whole, not none, and a whole
 * turn at most either way.
 */
const isHops = (minutes: HopMinutes, value: unknown): value is number =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value !== 0 &&
  Math.abs(value) * minutes <= turnMinutes;

/** Whether a value is whole hops within a reach, either way. */
const isWithin = (reach: number, value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= -reach && value <= reach;

/** Whether a value is whole hops within the reach of a scene's clocks, either way. */
const isTurn = (scene: DialScene, value: unknown): value is number => isWithin(scene.reach, value);

/** What a state holds of a clock that turns, whatever it is; undefined of one that does not. */
function heldHops(scene: DialScene, state: unknown, clock: string): unknown {
  const hops: unknown = isObject(state) ? state.hops : undefined;
  if (!isObject(hops) || !Object.hasOwn(hops, clock)) return undefined;
  return scene.turning?.includes(clock) === true ? hops[clock] : undefined;
}

/**
 * The hops a state holds a clock turned from its start, those of five minutes on a clock that turns
 * by both; what is no whole hops within the clocks' reach, and any on a clock that does not turn,
 * counts as none.
 */
export function hopsOf(scene: DialScene, state: State, clock: string): number {
  const held = heldHops(scene, state, clock);
  const value: unknown = scene.hours === null ? held : isObject(held) ? held[five] : undefined;
  return isTurn(scene, value) ? value : 0;
}

/**
 * The whole hours a state holds a clock that turns by both hops turned from its start, beside its
 * hops of five minutes; none of any other clock, and none for what is no whole hours in reach.
 */
export function hoursOf(scene: DialScene, state: State, clock: string): number {
  if (scene.hours === null) return 0;
  const held = heldHops(scene, state, clock);
  const value: unknown = isObject(held) ? held[hourMinutes] : undefined;
  return isWithin(scene.hours, value) ? value : 0;
}

/**
 * Whether a turn by five minutes takes a clock's long hand past 12, into another hour: the whole
 * hours it has hopped beside them move no minute, so they change nothing of it.
 */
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

/** The hops of a clock: those of the scene's one hop, or of five minutes, and the whole hours beside. */
interface Turn {
  readonly hops: number;
  readonly hours: number;
}

const turnOf =
  (scene: DialScene, state: State) =>
  (clock: string): Turn => ({
    hops: hopsOf(scene, state, clock),
    hours: hoursOf(scene, state, clock),
  });

/**
 * A state of the scene: a member for each operation it plays, each clock that turns with its
 * hops, so that one position is one JSON.
 */
function stateOf(
  scene: DialScene,
  turn: (clock: string) => Turn,
  chosen: string | null,
  supposed: Supposed | null = null,
): DialState {
  const counted = (clock: string): number | BothHops => {
    const { hops, hours } = turn(clock);
    return scene.hours === null ? hops : { [hourMinutes]: hours, [five]: hops };
  };
  const turns =
    scene.turning === null
      ? {}
      : { hops: Object.fromEntries(scene.turning.map((clock) => [clock, counted(clock)])) };
  return {
    ...turns,
    ...(scene.among === null ? {} : { chosen }),
    ...(scene.suppose ? { supposed } : {}),
  };
}

/**
 * The minutes of the hop a move names: the scene's one hop, which a move does not say, or on a
 * clock that turns by both the one it says; undefined where it says it otherwise.
 */
function hopMinutes(scene: DialScene, value: object): HopMinutes | undefined {
  const minutes: unknown = "minutes" in value ? value.minutes : undefined;
  if (scene.hours === null) return "minutes" in value ? undefined : scene.hop;
  return minutes === hourMinutes || minutes === five ? minutes : undefined;
}

function hop(scene: DialScene, state: State, value: unknown): Played<State> {
  if (scene.turning === null) return refuse("op-not-in-scene");
  if (!isObject(value) || typeof value.clock !== "string") return refuse("not-a-move");
  const minutes = hopMinutes(scene, value);
  const members = scene.hours === null ? 2 : 3;
  if (
    minutes === undefined ||
    Object.keys(value).length !== members ||
    !isHops(minutes, value.by)
  ) {
    return refuse("not-a-move");
  }
  if (clockOf(scene.dial, value.clock) === undefined) return refuse("no-clock");
  if (!scene.turning.includes(value.clock)) return refuse("not-turning");
  const { clock, by } = value;
  const held = turnOf(scene, state);
  const { hops, hours } = held(clock);
  const byHour = scene.hours !== null && minutes === hourMinutes;
  const to: Turn = byHour ? { hops, hours: hours + by } : { hops: hops + by, hours };
  if (!isTurn(scene, to.hops) || !isWithin(scene.hours ?? 0, to.hours)) return refuse("too-far");
  const turn = (other: string): Turn => (other === clock ? to : held(other));
  return { ok: true, state: stateOf(scene, turn, chosenOf(scene, state)) };
}

function choose(scene: DialScene, state: State, value: unknown): Played<State> {
  if (scene.among === null) return refuse("op-not-in-scene");
  if (typeof value !== "string") return refuse("not-a-move");
  if (clockOf(scene.dial, value) === undefined) return refuse("no-clock");
  if (!scene.among.includes(value)) return refuse("not-choosable");
  const chosen = chosenOf(scene, state) === value ? null : value;
  return { ok: true, state: stateOf(scene, turnOf(scene, state), chosen) };
}

/**
 * A clock supposed turned from its start, its hour kept: the hops it stood turned are let go, and
 * so is a clock chosen, since the supposition is the whole of what a fork's option says. The whole
 * hours a clock that turns by both has hopped stay: the hour kept is the one they brought it to.
 */
function suppose(scene: DialScene, state: State, value: unknown): Played<State> {
  if (!scene.suppose) return refuse("op-not-in-scene");
  if (
    !isObject(value) ||
    Object.keys(value).length !== 3 ||
    value.hour !== keptHour ||
    typeof value.clock !== "string" ||
    !isHops(scene.hop, value.by)
  ) {
    return refuse("not-a-move");
  }
  const { clock, by } = value;
  if (clockOf(scene.dial, clock) === undefined) return refuse("no-clock");
  if (scene.turning?.includes(clock) !== true) return refuse("not-turning");
  if (!isTurn(scene, by)) return refuse("too-far");
  if (!passesHour(scene, clock, by)) return refuse("same-hour");
  const held = turnOf(scene, state);
  const turn = (other: string): Turn =>
    other === clock ? { hops: 0, hours: held(other).hours } : held(other);
  const supposed: Supposed = { clock, by, hour: keptHour };
  return { ok: true, state: stateOf(scene, turn, null, supposed) };
}

/** The state the scene's graph holds in place of one with a supposition: the same with none. */
function graphState(scene: DialScene, state: State): State {
  if (supposedOf(scene, state) === null) return state;
  return stateOf(scene, turnOf(scene, state), null);
}

function play(scene: DialScene, state: State, move: Move): Played<State> {
  const m: unknown = move;
  if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
  if (Object.hasOwn(m, "hop")) return hop(scene, state, m.hop);
  if (Object.hasOwn(m, "choose")) return choose(scene, state, m.choose);
  if (Object.hasOwn(m, "suppose")) return suppose(scene, state, m.suppose);
  return refuse("not-a-move");
}

/** Whether a move is of an operation that rings alone play. */
const ofRing = (move: Move): boolean =>
  isObject(move) && Object.keys(move).length === 1 && ("jump" in move || "times" in move);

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
 * is met by no choice. The goal how-long has no clock to choose, so only its hops meet it. A clock
 * that turns by both meets it by the whole hours of the count and the fives past them, as a child
 * takes the duration told, so that the solver's way goes so too: three hours back and 25 minutes on
 * for 2 hours 35 back is fewer hops, and the detour no lesson shows.
 */
function meets(scene: DialScene, state: State): boolean {
  const { goal, by, byHours, answer } = scene;
  if (goal === null || supposedOf(scene, state) !== null) return false;
  const chosen = chosenOf(scene, state);
  if (chosen !== null && chosen !== answer) return false;
  const clock = goalClock(goal);
  const { hops, hours } = clock === null ? { hops: 0, hours: 0 } : turnOf(scene, state)(clock);
  if (hops === 0 && hours === 0) return chosen !== null;
  return hops === by && hours === byHours;
}

/**
 * What a goal that counts counted: its clock — for a row, the last that shows a time —, that
 * clock's time, and the count — by whole hours the hours, on above 0 and back below, with the hour
 * each hop lands on; by five minutes the minutes, signed so too, with the time after each hop; by
 * both the minutes, the hops of each and the time after each, the hours first.
 */
function countedOf(scene: DialScene): { readonly [member: string]: Json } {
  const { goal, by, byHours, each, dial } = scene;
  if (goal === null || by === null || goal.asks === "read" || goal.asks === "which") return {};
  const start = timeShown(dial, goal.from);
  if (scene.hours !== null && scene.turning?.includes(goal.from) === true) {
    const lands = [
      ...timesOf(start, byHours, hourMinutes),
      ...timesOf(turned(start, byHours), by, five),
    ];
    const minutes = byHours * hourMinutes + by * five;
    return { from: goal.from, start, minutes, hops: { [hourMinutes]: byHours, [five]: by }, lands };
  }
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
 * else an hour's where the count is of whole hours, and five. On a clock that turns by both, the
 * whole hours are counted apart from the hops of five minutes past them.
 */
function askedOf(scene: SceneRead): Pick<DialScene, "time" | "by" | "byHours" | "each"> {
  const { dial, goal, turning } = scene;
  if (goal === null) return { time: null, by: null, byHours: 0, each: hourMinutes };
  if (goal.asks === "which") return { time: goal.time, by: null, byHours: 0, each: hourMinutes };
  if (goal.asks === "read") {
    return { time: timeShown(dial, goal.clock), by: null, byHours: 0, each: hourMinutes };
  }
  const start = timeShown(dial, goal.from);
  const minutes = countedMinutes(dial, goal) ?? 0;
  const { quotient: hours, remainder } = divideWithRemainder(minutes, hourMinutes);
  const turns = turning?.includes(goal.from) === true;
  const each = turns ? scene.hop : remainder === 0 ? hourMinutes : five;
  const apart = turns && scene.hours !== null;
  const count = divideWithRemainder(apart ? remainder : minutes, each).quotient;
  // Never −0, which a state's JSON writes 0 and no hops of a state equal by Object.is.
  const signed = (n: number): number => (goal.asks === "earlier" && n !== 0 ? -n : n);
  const by = signed(count);
  const byHours = apart ? signed(hours) : 0;
  const time = goal.asks === "how-long" ? null : turned(turned(start, byHours), by, each);
  return { time, by, byHours, each };
}

/**
 * The kind cycle with its limits of states and of work. It refuses what is no move, not-a-move; a
 * move of an operation the scene does not play, op-not-in-scene; a move on no clock of the dial,
 * no-clock; a hop of a clock that does not turn, not-turning, and one past the clock's reach from
 * its start either way — a whole turn by whole hours, two hours by five minutes or as many as its
 * scene says, by both five whole hours or as many and an hour of fives —, too-far; a clock supposed
 * turned with its hour kept that passes no hour, same-hour; and a choice of a clock the scene does
 * not choose among, not-choosable. As it reads, it refuses a scene with a goal whose clocks to
 * choose hold none that shows the time asked, or more than one. On a wheel the peg's hop past its
 * reach from its start, 20 days, 31 or 365, is too-far as well, and a tap on no day of the wheel
 * no-day. On a page or a strip the peg's hop off the dates laid is off-page, and the 1st laid under
 * no day of the page no-day. Two clocks that part go no further back than their start,
 * before-start, nor on than their table, too-far. On a ring a jump of a size not offered is
 * no-jump, one past its most jumps or its times taken too-far, one round digits not yet closed
 * not-closed, and a digit past the last closed.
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
      if (isObject(input) && Object.hasOwn(input, "drift")) return readDriftScene(input);
      if (isObject(input) && Object.hasOwn(input, "ring")) return readRingScene(input);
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
      byMode<State>(
        scene,
        (dial) => stateOf(dial, () => ({ hops: 0, hours: 0 }), null),
        wheelStart,
        pageStart,
        driftStart,
        ringStart,
      ),

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play: (scene: Scene, state: State, move: Move): Played<State> =>
      ofRing(move) && !onRing(scene)
        ? refuse("op-not-in-scene")
        : byMode<Played<State>>(
            scene,
            (dial) => play(dial, state, move),
            (wheel) => wheelPlay(wheel, state, move),
            (page) => pagePlay(page, state, move),
            (drift) => driftPlay(drift, state, move),
            (ring) => ringPlay(ring, state, move),
          ),

    // Each clock that turns a hop on and a hop back, as its buttons hop it, a whole hour before
    // five minutes, then each clock to choose, in the scene's order: a path of the solver goes hop
    // by hop, the hours first. A supposition is no way to a goal, so the solver tries none.
    moves: (scene: Scene): readonly Move[] =>
      byMode<readonly Move[]>(
        scene,
        (dial) => [
          ...(dial.turning ?? []).flatMap((clock): Move[] =>
            dial.hours === null
              ? [{ hop: { clock, by: 1 } }, { hop: { clock, by: -1 } }]
              : bothHops.flatMap((minutes): Move[] => [
                  { hop: { clock, by: 1, minutes } },
                  { hop: { clock, by: -1, minutes } },
                ]),
          ),
          ...(dial.among ?? []).map((id): Move => ({ choose: id })),
        ],
        wheelMoves,
        pageMoves,
        driftMoves,
        ringMoves,
      ),

    graphState: (scene: Scene, state: State): State =>
      byMode<State>(
        scene,
        (dial) => graphState(dial, state),
        () => state,
        (page) => pageGraphState(page, state as PageState),
        (drift) => driftGraphState(drift, state),
        (ring) => ringGraphState(ring, state),
      ),

    hasGoal: (scene: Scene) => scene.goal !== null,

    meets: (scene: Scene, state: State): boolean =>
      byMode(
        scene,
        (dial) => meets(dial, state),
        (wheel) => wheelMeets(wheel, state),
        (page) => pageMeets(page, state),
        (drift) => driftMeets(drift, state),
        (ring) => ringMeets(ring, state),
      ),

    asks: (scene: Scene): Ask<State> =>
      byMode<Ask<State>>(scene, asks, wheelAsks, pageAsks, driftAsks, ringAsks),
  };
}
