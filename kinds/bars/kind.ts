// The kind bars: things in groups, with the strips of their parts in its mode of parts, or in rows
// that pair them one to one in its mode of rows. A learner taps an option of those the scene lays,
// choose, the guess of a riddle or the answer of a task; another tap moves the choice, and a tap
// on the option chosen lets it go. Where the scene lets a kind of thing join a group, add puts
// more of them there; where it shows heads over a fence and lets them grow, grow gives plain heads
// the grown kind's parts. A goal's answer is read off the scene, whatever a move reaches: how many
// parts the things a selection takes have, the group whose things have the most parts, how many
// of a thing a group takes to make the whole of the bar, how many heads are of a kind once the
// parts make it, by how many one selection's things outnumber another's, or the group that holds
// the most or the fewest things. A state meets the goal where the option chosen is the answer —
// its ID the number in figures, or the group's ID —, or, for the whole, where no other option is
// chosen and the things added or the heads grown make it.
import { isObject } from "../../cores/json.js";
import type { Ask, Json, Kind, Played, Read, SceneError } from "../../cores/kind.js";
import {
  added,
  type Counts,
  countIs,
  countsJson,
  countsOf,
  grownBy,
  sameCounts,
  standing,
  thingsIn,
} from "./counts.js";
import {
  type Group,
  headsGroup,
  maxHeads,
  maxInGroup,
  maxItems,
  readScene,
  type Scene as SceneRead,
  type Selection,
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
 * answer; under heads, on a scene that plays grow, the counts with the heads grown that the
 * answer asks; null elsewhere.
 */
export type Scene = SceneRead & {
  readonly answer: number | string | null;
  readonly witness: { readonly [member: string]: Json } | null;
  readonly answering: string | null;
  readonly made: Counts | null;
};

/**
 * Each group's count of each kind it holds, shows heads of or the scene lets join it, where the
 * scene plays add or grow; the option chosen, by its ID, or null, where the scene lays options.
 */
export type State = {
  readonly counts?: { readonly [group: string]: Json };
  readonly chosen?: string | null;
};

/** A tap on an option, by its ID; things of a kind put into a group; heads of a group grown. */
export type Move =
  | { readonly choose: string }
  | { readonly add: { readonly to: string; readonly thing: string; readonly count: number } }
  | { readonly grow: { readonly in: string; readonly count: number } };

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
  ...(scene.adds.length > 0 || scene.grow ? { counts: countsJson(counts) } : {}),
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

/** Plain heads of the group given the grown kind's parts, as many as the count. */
function grow(scene: SceneRead, state: State, value: unknown): Played<State> {
  if (!scene.grow) return refuse("op-not-in-scene");
  if (!isObject(value) || Object.keys(value).length !== 2) return refuse("not-a-move");
  const { in: group, count } = value;
  if (
    typeof group !== "string" ||
    typeof count !== "number" ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > maxHeads
  ) {
    return refuse("not-a-move");
  }
  const heads = headsGroup(scene.groups);
  if (heads?.heads == null || heads.id !== group) return refuse("not-in-scene");
  const counts = countsOf(scene, state);
  if (countIs(counts, group, heads.heads.plain) < count) return refuse("no-heads");
  return {
    ok: true,
    state: stateOf(scene, grownBy(counts, heads, count), chosenOf(scene, state)),
  };
}

function play(scene: SceneRead, state: State, move: Move): Played<State> {
  const m: unknown = move;
  if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
  if (Object.hasOwn(m, "add")) return add(scene, state, m.add);
  if (Object.hasOwn(m, "grow")) return grow(scene, state, m.grow);
  if (!Object.hasOwn(m, "choose")) return refuse("not-a-move");
  if (scene.options === null) return refuse("op-not-in-scene");
  if (typeof m.choose !== "string") return refuse("not-a-move");
  if (!scene.options.some((option) => option.id === m.choose)) return refuse("no-option");
  const chosen = chosenOf(scene, state) === m.choose ? null : m.choose;
  return { ok: true, state: stateOf(scene, countsOf(scene, state), chosen) };
}

/**
 * The things a selection takes as the scene gives them, in the order they stand: group by group,
 * a group's kinds in the order of their IDs, each thing by its part; heads all of the plain kind,
 * which only the goal of heads reads so, the kind of a head being what it asks.
 */
function taken(
  scene: SceneRead,
  selection: Selection,
): Taken & { readonly bare: boolean; readonly heads: boolean } {
  const things: string[] = [];
  const each: number[] = [];
  let bare = false;
  let heads = false;
  for (const one of standing(scene, countsOf(scene, {}))) {
    const takes =
      (selection.of === null || selection.of === one.thing) &&
      (selection.in === null || selection.in === one.group);
    if (!takes) continue;
    const parts = scene.things.get(one.thing)?.parts ?? null;
    things.push(one.part);
    each.push(parts ?? 0);
    if (parts === null) bare = true;
    if (one.head) heads = true;
  }
  return { things, each, bare, heads };
}

/** How many parts a group's things have as the scene gives them, or null where one has no strip. */
function partsOf(scene: SceneRead, group: Group): number | null {
  const { each, bare } = taken(scene, { of: null, in: group.id });
  return bare ? null : sum(each);
}

const sum = (numbers: readonly number[]): number => numbers.reduce((a, b) => a + b, 0);

type Answered =
  | {
      readonly ok: true;
      readonly answer: number | string;
      readonly witness: { readonly [member: string]: Json };
      /** The counts the moves reach that make the answer, where the scene plays them. */
      readonly made?: Counts;
    }
  | { readonly ok: false; readonly error: SceneError };

const refused = (path: string, message: string): Answered => ({
  ok: false,
  error: { path, message },
});

/** The things as the scene gives them, by their parts, with the parts each has. */
function given(scene: SceneRead): Taken {
  const { things, each } = taken(scene, { of: null, in: null });
  return { things, each };
}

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
  if (headsGroup(scene.groups) !== undefined) {
    return refused(path, "a scene that shows no heads, whose parts it tells");
  }
  const { things, each: parts } = given(scene);
  const left = scene.whole - sum(parts);
  if (left <= 0 || left % each !== 0) {
    return refused(path, "a whole that things of the kind added make, one or more");
  }
  const count = left / each;
  if (things.length + count > maxItems) {
    return refused(path, `a whole made within ${maxItems} things in all`);
  }
  const group = scene.groups.find((one) => one.id === to);
  const kinds = new Set([...(group?.items ?? []).map(([id]) => id), thing]);
  if (kinds.size > maxInGroup) {
    return refused(path, `a group of at most ${maxInGroup} kinds of things, the thing among them`);
  }
  const steps = Array.from({ length: count }, (_, i) => (i + 1) * each);
  const witness = { things, each: parts, left, steps };
  const made = scene.adds.length > 0 ? added(countsOf(scene, {}), to, thing, count) : undefined;
  return { ok: true, answer: count, witness, ...(made === undefined ? {} : { made }) };
}

/**
 * How many heads of a group are of a kind once the parts of every thing make the whole: every head
 * plain at first, the parts left are given out to heads by what the grown kind has more, so many
 * heads grown; the plain kind's are the rest. The witness gives each thing as the scene gives it,
 * the heads plain, with its parts, then the parts left and the count in steps of the heads grown.
 */
function headsOf(scene: SceneRead, inGroup: string, of: string | null): Answered {
  const path = "/goal/heads";
  const group = scene.groups.find((one) => one.id === inGroup);
  const heads = group?.heads ?? null;
  if (group === undefined || heads === null) {
    return refused(`${path}/in`, "a group that shows heads");
  }
  if (of !== null && of !== heads.plain && of !== heads.grown) {
    return refused(`${path}/of`, "a kind of the group's heads");
  }
  if (scene.whole === null) return refused(path, "a bar of the whole the heads make");
  const { things, each } = given(scene);
  const left = scene.whole - sum(each);
  const more =
    (scene.things.get(heads.grown)?.parts ?? 0) - (scene.things.get(heads.plain)?.parts ?? 0);
  const grown = left / more;
  if (left <= 0 || left % more !== 0 || grown >= heads.count) {
    return refused(path, "a whole that heads of both kinds make");
  }
  const steps = Array.from({ length: grown }, (_, i) => (i + 1) * more);
  const answer = of === heads.plain ? heads.count - grown : grown;
  const made = scene.grow ? grownBy(countsOf(scene, {}), group, grown) : undefined;
  return {
    ok: true,
    answer,
    witness: { things, each, left, steps },
    ...(made === undefined ? {} : { made }),
  };
}

/**
 * By how many the things selection a takes outnumber those b takes, as the scene gives them: each
 * of b paired one to one with one of a, in the order they stand, the things of a left over the
 * answer. The witness gives the things each takes, in that order, so that the pairs and the things
 * left over are read off it.
 */
function differenceOf(scene: SceneRead, a: Selection, b: Selection): Answered {
  const path = "/goal/difference";
  const one = taken(scene, a);
  const other = taken(scene, b);
  for (const [name, side] of [
    ["a", one],
    ["b", other],
  ] as const) {
    const at = `${path}/${name}`;
    if (side.things.length === 0) return refused(at, "a selection that takes a thing");
    if (side.heads) return refused(at, "a selection that takes no head, whose kind is unknown");
  }
  if (one.things.some((thing) => other.things.includes(thing))) {
    return refused(path, "two selections that share no thing");
  }
  const answer = one.things.length - other.things.length;
  if (answer < 1) return refused(path, "a selection a that outnumbers b");
  return { ok: true, answer, witness: { a: one.things, b: other.things } };
}

/**
 * The group that holds the most things, or the fewest, of the kind where the goal names one, as
 * the scene gives them; the witness gives each group with its count.
 */
function mostOf(scene: SceneRead, asks: "most" | "fewest", of: string | null): Answered {
  const path = `/goal/${asks}`;
  if (scene.groups.length < 2) return refused(path, "two groups or more");
  if (headsGroup(scene.groups) !== undefined) {
    return refused(path, "groups that show no heads, whose kinds are unknown");
  }
  const groups = scene.groups.map((group) => group.id);
  const counts = groups.map((id) => taken(scene, { of, in: id }).things.length);
  const best = asks === "most" ? Math.max(...counts) : Math.min(...counts);
  if (counts.filter((count) => count === best).length !== 1) {
    return refused(path, `one group with the ${asks} things, and no tie`);
  }
  return { ok: true, answer: groups[counts.indexOf(best)] as string, witness: { groups, counts } };
}

/** The answer a goal asks, with its witness, or the reason the scene gives none. */
function answerOf(scene: SceneRead): Answered | null {
  const { goal } = scene;
  if (goal === null) return null;
  if (goal.asks === "reach") return reachOf(scene, goal.thing, goal.to);
  if (goal.asks === "heads") return headsOf(scene, goal.in, goal.of);
  if (goal.asks === "difference") return differenceOf(scene, goal.a, goal.b);
  if (goal.asks === "most" || goal.asks === "fewest") return mostOf(scene, goal.asks, goal.of);
  if (goal.asks === "parts") {
    const path = "/goal/parts";
    const { things, each, bare, heads } = taken(scene, goal.selection);
    if (things.length === 0) {
      return { ok: false, error: { path, message: "a selection that takes a thing" } };
    }
    if (heads) return refused(path, "a selection that takes no head, whose kind is unknown");
    if (bare) {
      return { ok: false, error: { path, message: "things that each have parts" } };
    }
    return { ok: true, answer: sum(each), witness: { things, each } };
  }
  const path = "/goal/most-parts";
  if (scene.groups.length < 2) {
    return { ok: false, error: { path, message: "two groups or more" } };
  }
  if (headsGroup(scene.groups) !== undefined) {
    return refused(path, "groups that show no heads, whose kinds are unknown");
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
 * lay, no-option; things put into a group or of a kind the scene does not let join, or heads grown
 * in a group that shows none, not-in-scene; past maxItems things in all, too-many; more heads
 * grown than are plain, no-heads. As it reads, it refuses a goal whose selection takes no thing
 * or a thing with no parts; most-parts over fewer than two groups, over a thing with no parts, or
 * with a tie; reach of a thing with no parts, with no bar, of a whole that no count of the thing
 * makes, one or more, within maxItems things in all, on a scene that shows heads, or into a group
 * that would hold a kind too many; parts of a selection that takes a head, and most-parts over a
 * scene that shows heads; heads of a group that shows none, of a kind not its heads', with no bar,
 * or of a whole that heads of both kinds do not make; difference where a selection takes no thing
 * or a head, where the two share a thing, or where a does not outnumber b; most and fewest over
 * fewer than two groups, over a scene that shows heads, or with a tie; and, with a goal, options
 * none of which is the answer.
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
      const { options } = read.scene;
      const made = answered.made ?? null;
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

    // One thing of each pair the scene lets join, in its order, or one head grown; then each
    // option, in its order.
    moves: (scene: Scene): readonly Move[] => [
      ...scene.adds.map((one): Move => ({ add: { to: one.to, thing: one.thing, count: 1 } })),
      ...(scene.grow
        ? [{ grow: { in: headsGroup(scene.groups)?.id ?? "", count: 1 } } satisfies Move]
        : []),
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
