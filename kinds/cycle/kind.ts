// The kind cycle, in its mode the dial: clocks to read and to choose among. A learner taps a clock
// of those the scene names, choose, the guess of a riddle or the answer of a task; another tap
// moves the choice, and a tap on the clock chosen lets it go. A goal asks a time — the one a clock
// shows, or the one the scene names — and its answer is read off the scene, whatever a tap
// reaches: the time itself, its hour and its minutes, or, on a scene with clocks to choose, the
// one of them that shows it. A state meets the goal where the clock chosen shows that time.
import { isObject } from "../../cores/json.js";
import type { Ask, Json, Kind, Played, Read } from "../../cores/kind.js";
import { type Clock, clockOf, clockPart, hands, sameTime, shown, type Time } from "./dial.js";
import { readScene, type Scene as SceneRead } from "./scene.js";

/**
 * A scene of cycle as the kind reads it, with the time its goal asks and, where a tap chooses, the
 * clock that shows it; null each with no goal, and the clock with no choice.
 */
export type Scene = SceneRead & {
  readonly time: Time | null;
  readonly answer: string | null;
};

/** The clock chosen, by its ID, or null, where the scene plays the choice. */
export type State = { readonly chosen?: string | null };

/** A tap on a clock, by its ID. */
export type Move = { readonly choose: string };

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

/** The clock a state holds chosen; one the scene does not choose among counts as none. */
export function chosenOf(scene: Scene, state: State): string | null {
  const value: unknown = isObject(state) ? state.chosen : undefined;
  return typeof value === "string" && scene.among?.includes(value) === true ? value : null;
}

/** A state of the scene: a member for the operation it plays, so that one position is one JSON. */
const stateOf = (scene: Scene, chosen: string | null): State =>
  scene.among === null ? {} : { chosen };

function play(scene: Scene, state: State, move: Move): Played<State> {
  const m: unknown = move;
  if (!isObject(m) || Object.keys(m).length !== 1 || !Object.hasOwn(m, "choose")) {
    return refuse("not-a-move");
  }
  if (scene.among === null) return refuse("op-not-in-scene");
  if (typeof m.choose !== "string") return refuse("not-a-move");
  if (clockOf(scene.dial, m.choose) === undefined) return refuse("no-clock");
  if (!scene.among.includes(m.choose)) return refuse("not-choosable");
  return {
    ok: true,
    state: stateOf(scene, chosenOf(scene, state) === m.choose ? null : m.choose),
  };
}

/** Whether a clock shows a time. */
const shows = (clock: Clock, time: Time): boolean => {
  const its = shown(clock);
  return its !== null && sameTime(its, time);
};

/**
 * The witness of a time asked: the time, where its hands point, the clock a goal read it off, and
 * each clock to choose with the time it shows, null for a "?" and for hands swapped.
 */
function witnessOf(scene: Scene, time: Time): { readonly [member: string]: Json } {
  const { dial, among, goal } = scene;
  return {
    ...(goal?.asks === "read" ? { clock: goal.clock } : {}),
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

function asks(scene: Scene): Ask<State> {
  const { time, answer } = scene;
  if (time === null) return { key: "fewest" };
  const witness = witnessOf(scene, time);
  return answer === null
    ? { key: "values", values: time, witness }
    : { key: "parts", parts: [clockPart(answer)], witness };
}

/**
 * The kind cycle with its limits of states and of work. It refuses what is no move, not-a-move; a
 * choice on a scene that plays none, op-not-in-scene; a choice of no clock of the dial, no-clock;
 * and of a clock the scene does not choose among, not-choosable. As it reads, it refuses a scene
 * with a goal whose clocks to choose hold none that shows the time asked, or more than one.
 */
export function cycleKind(limit: number, workLimit: number): Kind<Scene, State, Move> {
  return {
    limit,
    workLimit,

    read(input: unknown): Read<Scene> {
      const read = readScene(input);
      if (!read.ok) return read;
      const { dial, among, goal } = read.scene;
      if (goal === null) return { ok: true, scene: { ...read.scene, time: null, answer: null } };
      // A clock a goal reads shows a time: the reading holds it.
      const time =
        goal.asks === "which" ? goal.time : (shown(clockOf(dial, goal.clock) as Clock) as Time);
      if (among === null) return { ok: true, scene: { ...read.scene, time, answer: null } };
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
      return { ok: true, scene: { ...read.scene, time, answer: showing[0] as string } };
    },

    start: (scene: Scene): State => stateOf(scene, null),

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play,

    // Each clock to choose, in the scene's order.
    moves: (scene: Scene): readonly Move[] =>
      (scene.among ?? []).map((id): Move => ({ choose: id })),

    hasGoal: (scene: Scene) => scene.goal !== null,

    meets: (scene: Scene, state: State) =>
      scene.answer !== null && chosenOf(scene, state) === scene.answer,

    asks,
  };
}
