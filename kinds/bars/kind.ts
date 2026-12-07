// The kind bars, in its mode of parts: things with the strips of their parts in groups. A learner
// taps an option of those the scene lays, choose, the guess of a riddle or the answer of a task;
// another tap moves the choice, and a tap on the option chosen lets it go. A goal's answer is read
// off the scene, whatever a tap reaches: how many parts the things a selection takes have, or the
// group whose things have the most. A state meets the goal where the option chosen is the answer:
// its ID the number in figures, or the group's ID.
import { isObject } from "../../cores/json.js";
import type { Ask, Json, Kind, Played, Read, SceneError } from "../../cores/kind.js";
import {
  type Group,
  readScene,
  type Scene as SceneRead,
  type Selection,
  thingPart,
} from "./scene.js";

/** Each thing a selection takes, by its part, with how many parts it has. */
interface Taken {
  readonly things: readonly string[];
  readonly each: readonly number[];
}

/**
 * A scene of bars as the kind reads it, with the answer its goal asks — a whole number, or a
 * group's ID — and the witness that shows it, and, where the scene lays options, the one whose ID
 * is the answer; null each with no goal, and the option with none.
 */
export type Scene = SceneRead & {
  readonly answer: number | string | null;
  readonly witness: { readonly [member: string]: Json } | null;
  readonly answering: string | null;
};

/** The option chosen, by its ID, or null, where the scene lays options. */
export type State = { readonly chosen?: string | null };

/** A tap on an option, by its ID. */
export type Move = { readonly choose: string };

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

/** The option a state holds chosen; one the scene does not lay counts as none. */
export function chosenOf(scene: SceneRead, state: State): string | null {
  const value: unknown = isObject(state) ? state.chosen : undefined;
  return typeof value === "string" && scene.options?.some((option) => option.id === value) === true
    ? value
    : null;
}

/** A state of the scene: a member for what it plays, so that one position is one JSON. */
const stateOf = (scene: SceneRead, chosen: string | null): State =>
  scene.options === null ? {} : { chosen };

function play(scene: SceneRead, state: State, move: Move): Played<State> {
  const m: unknown = move;
  if (!isObject(m) || Object.keys(m).length !== 1 || !Object.hasOwn(m, "choose")) {
    return refuse("not-a-move");
  }
  if (scene.options === null) return refuse("op-not-in-scene");
  if (typeof m.choose !== "string") return refuse("not-a-move");
  if (!scene.options.some((option) => option.id === m.choose)) return refuse("no-option");
  return {
    ok: true,
    state: stateOf(scene, chosenOf(scene, state) === m.choose ? null : m.choose),
  };
}

/**
 * The things a selection takes, in the order they stand: group by group, a group's kinds in the
 * order of their IDs, each thing by its part.
 */
function taken(scene: SceneRead, selection: Selection): Taken & { readonly bare: boolean } {
  const things: string[] = [];
  const each: number[] = [];
  let bare = false;
  for (const group of scene.groups) {
    let n = 0;
    for (const [id, count] of group.items) {
      const parts = scene.things.get(id)?.parts ?? null;
      const takes =
        (selection.of === null || selection.of === id) &&
        (selection.in === null || selection.in === group.id);
      for (let i = 0; i < count; i++) {
        n += 1;
        if (!takes) continue;
        things.push(thingPart(group.id, n));
        each.push(parts ?? 0);
        if (parts === null) bare = true;
      }
    }
  }
  return { things, each, bare };
}

/** How many parts a group's things have, or null where one of them has no strip. */
function partsOf(scene: SceneRead, group: Group): number | null {
  let sum = 0;
  for (const [id, count] of group.items) {
    const parts = scene.things.get(id)?.parts ?? null;
    if (parts === null) return null;
    sum += parts * count;
  }
  return sum;
}

const sum = (numbers: readonly number[]): number => numbers.reduce((a, b) => a + b, 0);

type Answered =
  | {
      readonly ok: true;
      readonly answer: number | string;
      readonly witness: { readonly [member: string]: Json };
    }
  | { readonly ok: false; readonly error: SceneError };

/** The answer a goal asks, with its witness, or the reason the scene gives none. */
function answerOf(scene: SceneRead): Answered | null {
  const { goal } = scene;
  if (goal === null) return null;
  if (goal.asks === "parts") {
    const path = "/goal/parts";
    const { things, each, bare } = taken(scene, goal.selection);
    if (things.length === 0) {
      return { ok: false, error: { path, message: "a selection that takes a thing" } };
    }
    if (bare) {
      return { ok: false, error: { path, message: "things that each have parts" } };
    }
    return { ok: true, answer: sum(each), witness: { things, each } };
  }
  const path = "/goal/most-parts";
  if (scene.groups.length < 2) {
    return { ok: false, error: { path, message: "two groups or more" } };
  }
  const counts = scene.groups.map((group) => partsOf(scene, group));
  if (counts.some((count) => count === null)) {
    return { ok: false, error: { path, message: "things that each have parts" } };
  }
  const parts = counts as number[];
  const most = Math.max(...parts);
  if (parts.filter((count) => count === most).length !== 1) {
    return { ok: false, error: { path, message: "one group with the most parts, and no tie" } };
  }
  const groups = scene.groups.map((group) => group.id);
  return { ok: true, answer: groups[parts.indexOf(most)] as string, witness: { groups, parts } };
}

function asks(scene: Scene): Ask<State> {
  const { answer, witness } = scene;
  if (answer === null || witness === null) return { key: "fewest" };
  return typeof answer === "number"
    ? { key: "value", value: answer, witness }
    : { key: "parts", parts: [answer], witness };
}

/**
 * The kind bars with its limits of states and of work. It refuses what is no move, not-a-move; a
 * tap on a scene that lays no options, op-not-in-scene; and on an option it does not lay,
 * no-option. As it reads, it refuses a goal whose selection takes no thing or a thing with no
 * parts; most-parts over fewer than two groups, over a thing with no parts, or with a tie; and,
 * with a goal, options none of which is the answer.
 */
export function barsKind(limit: number, workLimit: number): Kind<Scene, State, Move> {
  return {
    limit,
    workLimit,

    read(input: unknown): Read<Scene> {
      const read = readScene(input);
      if (!read.ok) return read;
      const answered = answerOf(read.scene);
      if (answered === null) {
        return { ok: true, scene: { ...read.scene, answer: null, witness: null, answering: null } };
      }
      if (!answered.ok) return { ok: false, errors: [answered.error] };
      const { answer, witness } = answered;
      const { options } = read.scene;
      if (options === null) {
        return { ok: true, scene: { ...read.scene, answer, witness, answering: null } };
      }
      const answering = options.find((option) => option.id === String(answer));
      if (answering === undefined) {
        return {
          ok: false,
          errors: [
            {
              path: "/bars/options",
              message: "an option whose ID is the answer: the number in figures, or the group",
            },
          ],
        };
      }
      return { ok: true, scene: { ...read.scene, answer, witness, answering: answering.id } };
    },

    start: (scene: Scene): State => stateOf(scene, null),

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play,

    // Each option, in the scene's order.
    moves: (scene: Scene): readonly Move[] =>
      (scene.options ?? []).map((option): Move => ({ choose: option.id })),

    hasGoal: (scene: Scene) => scene.goal !== null,

    meets: (scene: Scene, state: State) =>
      scene.answering !== null && chosenOf(scene, state) === scene.answering,

    asks,
  };
}
