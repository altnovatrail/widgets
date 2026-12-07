// The kind bars, in its mode of parts: things with the strips of their parts in groups. A learner
// taps an option of those the scene lays, choose, the guess of a riddle or the answer of a task;
// another tap moves the choice, and a tap on the option chosen lets it go. Where the scene lets a
// kind of thing join a group, add puts more of them there. A goal's answer is read off the scene,
// whatever a move reaches: how many parts the things a selection takes have, the group whose
// things have the most, or how many of a thing a group takes to make the whole of the bar. A state
// meets the goal where the option chosen is the answer — its ID the number in figures, or the
// group's ID —, or, for the whole, where no other option is chosen and the things added make it.
import { isObject } from "../../cores/json.js";
import type { Ask, Json, Kind, Played, Read, SceneError } from "../../cores/kind.js";
import {
  added,
  type Counts,
  countsJson,
  countsOf,
  sameCounts,
  standing,
  thingsIn,
} from "./counts.js";
import {
  type Group,
  maxInGroup,
  maxItems,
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
 * is the answer; null each with no goal, and the option with none. Under reach, on a scene that
 * plays add, the counts that make the whole, the thing added to its group as many times as the
 * answer; null elsewhere.
 */
export type Scene = SceneRead & {
  readonly answer: number | string | null;
  readonly witness: { readonly [member: string]: Json } | null;
  readonly answering: string | null;
  readonly made: Counts | null;
};

/**
 * Each group's count of each kind it holds or the scene lets join it, where the scene plays add;
 * the option chosen, by its ID, or null, where the scene lays options.
 */
export type State = {
  readonly counts?: { readonly [group: string]: Json };
  readonly chosen?: string | null;
};

/** A tap on an option, by its ID; things of a kind put into a group. */
export type Move =
  | { readonly choose: string }
  | { readonly add: { readonly to: string; readonly thing: string; readonly count: number } };

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

/** The option a state holds chosen; one the scene does not lay counts as none. */
export function chosenOf(scene: SceneRead, state: State): string | null {
  const value: unknown = isObject(state) ? state.chosen : undefined;
  return typeof value === "string" && scene.options?.some((option) => option.id === value) === true
    ? value
    : null;
}

/** A state of the scene: a member for what it plays, so that one position is one JSON. */
const stateOf = (scene: SceneRead, counts: Counts, chosen: string | null): State => ({
  ...(scene.adds.length > 0 ? { counts: countsJson(counts) } : {}),
  ...(scene.options === null ? {} : { chosen }),
});

function add(scene: SceneRead, state: State, value: unknown): Played<State> {
  if (scene.adds.length === 0) return refuse("op-not-in-scene");
  if (!isObject(value) || Object.keys(value).length !== 3) return refuse("not-a-move");
  const { to, thing, count } = value;
  if (
    typeof to !== "string" ||
    typeof thing !== "string" ||
    typeof count !== "number" ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > maxItems
  ) {
    return refuse("not-a-move");
  }
  if (!scene.adds.some((one) => one.to === to && one.thing === thing)) {
    return refuse("not-in-scene");
  }
  const counts = countsOf(scene, state);
  if (thingsIn(counts) + count > maxItems) return refuse("too-many");
  return {
    ok: true,
    state: stateOf(scene, added(counts, to, thing, count), chosenOf(scene, state)),
  };
}

function play(scene: SceneRead, state: State, move: Move): Played<State> {
  const m: unknown = move;
  if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
  if (Object.hasOwn(m, "add")) return add(scene, state, m.add);
  if (!Object.hasOwn(m, "choose")) return refuse("not-a-move");
  if (scene.options === null) return refuse("op-not-in-scene");
  if (typeof m.choose !== "string") return refuse("not-a-move");
  if (!scene.options.some((option) => option.id === m.choose)) return refuse("no-option");
  const chosen = chosenOf(scene, state) === m.choose ? null : m.choose;
  return { ok: true, state: stateOf(scene, countsOf(scene, state), chosen) };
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

const refused = (path: string, message: string): Answered => ({
  ok: false,
  error: { path, message },
});

/**
 * How many of a thing a group takes so that the parts of every thing make the whole: the parts
 * left once the things given have theirs, by the thing's parts. The witness gives each thing
 * given, in the order they stand, with its parts, then the parts left and the count in steps of
 * the things added, one by one.
 */
function reachOf(scene: SceneRead, thing: string, to: string): Answered {
  const path = "/goal/reach";
  const each = scene.things.get(thing)?.parts ?? null;
  if (each === null) return refused(path, "a thing with parts to add");
  if (scene.whole === null) return refused(path, "a bar of the whole to reach");
  if (scene.adds.length > 0 && !scene.adds.some((add) => add.to === to && add.thing === thing)) {
    return refused(path, "a thing and a group the scene lets join, where it plays add");
  }
  const given = standing(scene, countsOf(scene, {}));
  const parts = given.map((one) => scene.things.get(one.thing)?.parts ?? 0);
  const left = scene.whole - sum(parts);
  if (left <= 0 || left % each !== 0) {
    return refused(path, "a whole that things of the kind added make, one or more");
  }
  const count = left / each;
  if (given.length + count > maxItems) {
    return refused(path, `a whole made within ${maxItems} things in all`);
  }
  const group = scene.groups.find((one) => one.id === to);
  const kinds = new Set([...(group?.items ?? []).map(([id]) => id), thing]);
  if (kinds.size > maxInGroup) {
    return refused(path, `a group of at most ${maxInGroup} kinds of things, the thing among them`);
  }
  const steps = Array.from({ length: count }, (_, i) => (i + 1) * each);
  const witness = { things: given.map((one) => one.part), each: parts, left, steps };
  return { ok: true, answer: count, witness };
}

/** The answer a goal asks, with its witness, or the reason the scene gives none. */
function answerOf(scene: SceneRead): Answered | null {
  const { goal } = scene;
  if (goal === null) return null;
  if (goal.asks === "reach") return reachOf(scene, goal.thing, goal.to);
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
 * move of an operation the scene does not play, op-not-in-scene; a tap on an option it does not
 * lay, no-option; things put into a group or of a kind the scene does not let join, not-in-scene,
 * or past maxItems things in all, too-many. As it reads, it refuses a goal whose selection takes
 * no thing or a thing with no parts; most-parts over fewer than two groups, over a thing with no
 * parts, or with a tie; reach of a thing with no parts, with no bar, of a whole that no count of
 * the thing makes, one or more, within maxItems things in all, or into a group that would hold a
 * kind too many; and, with a goal, options none of which is the answer.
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
        const none = { answer: null, witness: null, answering: null, made: null };
        return { ok: true, scene: { ...read.scene, ...none } };
      }
      if (!answered.ok) return { ok: false, errors: [answered.error] };
      const { answer, witness } = answered;
      const { goal, options } = read.scene;
      const made =
        goal?.asks === "reach" && read.scene.adds.length > 0 && typeof answer === "number"
          ? added(countsOf(read.scene, {}), goal.to, goal.thing, answer)
          : null;
      if (options === null) {
        return { ok: true, scene: { ...read.scene, answer, witness, answering: null, made } };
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
      return {
        ok: true,
        scene: { ...read.scene, answer, witness, answering: answering.id, made },
      };
    },

    start: (scene: Scene): State => stateOf(scene, countsOf(scene, {}), null),

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play,

    // One thing of each pair the scene lets join, in its order; then each option, in its order.
    moves: (scene: Scene): readonly Move[] => [
      ...scene.adds.map((one): Move => ({ add: { to: one.to, thing: one.thing, count: 1 } })),
      ...(scene.options ?? []).map((option): Move => ({ choose: option.id })),
    ],

    hasGoal: (scene: Scene) => scene.goal !== null,

    // A wrong option chosen meets none.
    meets(scene: Scene, state: State): boolean {
      const chosen = chosenOf(scene, state);
      if (scene.answering !== null && chosen !== null) return chosen === scene.answering;
      return scene.made !== null && sameCounts(countsOf(scene, state), scene.made);
    },

    asks,
  };
}
