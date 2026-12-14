// The kind bars: things in groups, with the strips of their parts in its mode of parts, or in rows
// that pair them one to one in its mode of rows. A learner taps an option of those the scene lays,
// choose, the guess of a riddle or the answer of a task; another tap moves the choice, and a tap on
// the option chosen lets it go. Where the scene lets a kind of thing join a group, add puts more of
// them there, as many as the scene lets at most, and take takes the last added back; where it shows
// heads over a fence and lets them grow, grow gives plain heads the grown kind's parts; where it
// lets things go from a row to another, move takes them from the end of one and puts them at the
// end of the other; where it lets two rows pair, pair joins a thing of one to a thing of the other.
// A goal's answer is read off the scene, whatever a move reaches: how many parts the things a
// selection takes have, the group whose things have the most parts, how many of a thing a group
// takes to make the whole of the bar, how many heads are of a kind once the parts make it, by how
// many one selection's things outnumber another's, or the group that holds the most or the fewest
// things, after the moves the statement tells, the fewest things added or moved that make two
// groups hold as many, or the things of the longer of two rows left over once they pair column by
// column. A state meets the goal where the option chosen is the answer — its ID the number in
// figures, or the group's ID —, or, where no other option is chosen, where the things added, the
// heads grown or the things moved make the answer, or the pairs are those the goal asks.
import { isObject } from "../../cores/json.js";
import type { Ask, Json, Kind, Played, Read, SceneError } from "../../cores/kind.js";
import {
  added,
  type Counts,
  countIs,
  countsJson,
  countsOf,
  grownBy,
  moved,
  sameCounts,
  standing,
  thingsIn,
  totalOf,
} from "./counts.js";
import {
  columnPairs,
  inColumns,
  joined,
  type Pair,
  pairMoves,
  pairRows,
  pairsJson,
  pairsOf,
} from "./pairing.js";
import {
  type Goal,
  type Group,
  headsGroup,
  type Moved,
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
 * A scene of bars as the kind reads it, with the answer its goal asks — a whole number, a group's
 * ID, or the things of a row left over — and the witness that shows it, and, where the scene lays options, the one whose ID
 * is the answer; null each with no goal, and the option with none. Under reach, on a scene that
 * plays add, the counts that make the whole, the thing added to its group as many times as the
 * answer; under heads, on a scene that plays grow, the counts with the heads grown that the
 * answer asks; under a goal after the moves the statement tells, on a scene that plays move, the
 * counts those moves reach; under same, the counts the fewest moves reach; null elsewhere. Under
 * paired no option answers.
 */
export type Scene = SceneRead & {
  readonly answer: number | string | readonly string[] | null;
  readonly witness: { readonly [member: string]: Json } | null;
  readonly answering: string | null;
  readonly made: Counts | null;
};

/**
 * Each group's count of each kind it holds, shows heads of or the scene lets join it, where the
 * scene plays add, grow or move; the pairs, each under its lower thing's part, where it plays pair;
 * the option chosen, by its ID, or null, where the scene lays options.
 */
export type State = {
  readonly counts?: { readonly [group: string]: Json };
  readonly pairs?: { readonly [lower: string]: string };
  readonly chosen?: string | null;
};

/**
 * A tap on an option, by its ID; things of a kind put into a group, or the last added taken back;
 * heads of a group grown; things gone from a group to another, of a kind, or the last of its row
 * where the move names none; two things of two rows joined, or parted, by their parts.
 */
export type Move =
  | { readonly choose: string }
  | { readonly add: { readonly to: string; readonly thing: string; readonly count: number } }
  | { readonly take: { readonly from: string; readonly thing: string; readonly count: number } }
  | { readonly pair: { readonly things: readonly [string, string] } }
  | { readonly grow: { readonly in: string; readonly count: number } }
  | {
      readonly move: {
        readonly from: string;
        readonly to: string;
        readonly count: number;
        readonly thing?: string;
      };
    };

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

/** The option a state holds chosen; one the scene does not lay counts as none. */
export function chosenOf(scene: SceneRead, state: State): string | null {
  const value: unknown = isObject(state) ? state.chosen : undefined;
  return typeof value === "string" && scene.options?.some((option) => option.id === value) === true
    ? value
    : null;
}

/** A state of the scene: a member for what it plays, so that one position is one JSON. */
const stateOf = (
  scene: SceneRead,
  counts: Counts,
  chosen: string | null,
  pairs: readonly Pair[] = [],
): State => ({
  ...(scene.adds.length > 0 || scene.grow || scene.ways.length > 0
    ? { counts: countsJson(counts) }
    : {}),
  ...(scene.pair ? { pairs: pairsJson(scene, pairs) } : {}),
  ...(scene.options === null ? {} : { chosen }),
});

/** A count of a move: a whole number from 1 to maxItems. */
const isCount = (count: unknown): count is number =>
  typeof count === "number" && Number.isInteger(count) && count >= 1 && count <= maxItems;

/** How many things of a kind stand in a group past those the scene gives it. */
const addedOf = (scene: SceneRead, counts: Counts, group: string, thing: string): number =>
  countIs(counts, group, thing) -
  (scene.groups.find((one) => one.id === group)?.items.find(([id]) => id === thing)?.[1] ?? 0);

/**
 * The last things of a kind added to a group taken back, the way back of add: refused past those
 * the group holds more of than the scene gives it, none-added, and on a scene that also plays move,
 * where a thing moved in is told from one added by no count.
 */
function take(scene: SceneRead, state: State, value: unknown): Played<State> {
  if (scene.adds.length === 0 || scene.ways.length > 0) return refuse("op-not-in-scene");
  if (!isObject(value) || Object.keys(value).length !== 3) return refuse("not-a-move");
  const { from, thing, count } = value;
  if (typeof from !== "string" || typeof thing !== "string" || !isCount(count)) {
    return refuse("not-a-move");
  }
  if (!scene.adds.some((one) => one.to === from && one.thing === thing)) {
    return refuse("not-in-scene");
  }
  const counts = countsOf(scene, state);
  if (addedOf(scene, counts, from, thing) < count) return refuse("none-added");
  return {
    ok: true,
    state: stateOf(scene, added(counts, from, thing, -count), chosenOf(scene, state)),
  };
}

/** Two things of the two rows joined, or parted where they are a pair, by their parts. */
function pair(scene: SceneRead, state: State, value: unknown): Played<State> {
  if (!scene.pair) return refuse("op-not-in-scene");
  if (!isObject(value) || Object.keys(value).length !== 1) return refuse("not-a-move");
  const { things } = value;
  if (!Array.isArray(things) || things.length !== 2 || things[0] === things[1]) {
    return refuse("not-a-move");
  }
  if (things.some((part) => typeof part !== "string")) return refuse("not-a-move");
  const done = joined(scene, pairsOf(scene, state), [things[0], things[1]]);
  if (!done.ok) return refuse(done.reason);
  return {
    ok: true,
    state: stateOf(scene, countsOf(scene, state), chosenOf(scene, state), done.pairs),
  };
}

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
  const pair = scene.adds.find((one) => one.to === to && one.thing === thing);
  if (pair === undefined) return refuse("not-in-scene");
  const counts = countsOf(scene, state);
  if (thingsIn(counts) + count > maxItems) return refuse("too-many");
  if (pair.most !== null && addedOf(scene, counts, to, thing) + count > pair.most) {
    return refuse("too-many");
  }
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

/**
 * Things gone along a way the scene gives, from the end of one row to the end of the other: of the
 * kind the move names, as a tap on a thing chooses it, or the last of the row.
 */
function move(scene: SceneRead, state: State, value: unknown): Played<State> {
  if (scene.ways.length === 0) return refuse("op-not-in-scene");
  if (!isObject(value)) return refuse("not-a-move");
  const { from, to, count, thing } = value;
  const size = Object.keys(value).length;
  if (
    size !== (thing === undefined ? 3 : 4) ||
    typeof from !== "string" ||
    typeof to !== "string" ||
    (thing !== undefined && typeof thing !== "string") ||
    typeof count !== "number" ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > maxItems
  ) {
    return refuse("not-a-move");
  }
  const kind = (thing as string | undefined) ?? null;
  if (!scene.ways.some((way) => way.from === from && way.to === to)) return refuse("not-in-scene");
  if (kind !== null && !scene.things.has(kind)) return refuse("not-in-scene");
  const counts = moved(countsOf(scene, state), from, to, count, kind);
  if (counts === null) return refuse("none-left");
  return { ok: true, state: stateOf(scene, counts, chosenOf(scene, state)) };
}

function play(scene: SceneRead, state: State, played: Move): Played<State> {
  const m: unknown = played;
  if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
  if (Object.hasOwn(m, "add")) return add(scene, state, m.add);
  if (Object.hasOwn(m, "grow")) return grow(scene, state, m.grow);
  if (Object.hasOwn(m, "move")) return move(scene, state, m.move);
  if (Object.hasOwn(m, "take")) return take(scene, state, m.take);
  if (Object.hasOwn(m, "pair")) return pair(scene, state, m.pair);
  if (!Object.hasOwn(m, "choose")) return refuse("not-a-move");
  if (scene.options === null) return refuse("op-not-in-scene");
  if (typeof m.choose !== "string") return refuse("not-a-move");
  if (!scene.options.some((option) => option.id === m.choose)) return refuse("no-option");
  const chosen = chosenOf(scene, state) === m.choose ? null : m.choose;
  return {
    ok: true,
    state: stateOf(scene, countsOf(scene, state), chosen, pairsOf(scene, state)),
  };
}

/**
 * The things a selection takes as the scene gives them, or at the counts given, in the order they
 * stand: group by group, a group's kinds in the order of their IDs, each thing by its part; heads
 * all of the plain kind, which only the goal of heads reads so, the kind of a head being what it
 * asks.
 */
function taken(
  scene: SceneRead,
  selection: Selection,
  counts: Counts = countsOf(scene, {}),
): Taken & { readonly bare: boolean; readonly heads: boolean } {
  const things: string[] = [];
  const each: number[] = [];
  let bare = false;
  let heads = false;
  for (const one of standing(scene, counts)) {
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
      readonly answer: number | string | readonly string[];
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
  const joins = scene.adds.find((add) => add.to === to && add.thing === thing);
  if (scene.adds.length > 0 && joins === undefined) {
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
  if (joins?.most != null && count > joins.most) {
    return refused(path, "a whole made within the most things the scene's add puts");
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
 * The counts once the moves a statement tells are made, from the scene's own, or the error of the
 * first a group cannot make: more things than it holds then, or a kind too many for the group they
 * join.
 */
function afterOf(
  scene: SceneRead,
  after: readonly Moved[],
  path: string,
): { readonly counts: Counts } | { readonly error: SceneError } {
  let counts = countsOf(scene, {});
  for (const [i, one] of after.entries()) {
    const next = moved(counts, one.from, one.to, one.count, one.thing);
    const at = `${path}/after/${i}/move`;
    if (next === null) return { error: { path: at, message: "things the group holds then" } };
    const kinds = next.find(([id]) => id === one.to)?.[1].filter(([, n]) => n > 0) ?? [];
    if (kinds.length > maxInGroup) {
      return { error: { path: at, message: `a group of at most ${maxInGroup} kinds of things` } };
    }
    counts = next;
  }
  return { counts };
}

/** The counts a goal's moves reach, as a state holds them, where the scene plays move. */
const madeBy = (scene: SceneRead, after: readonly Moved[], counts: Counts) =>
  after.length > 0 &&
  after.every((one) => scene.ways.some((way) => way.from === one.from && way.to === one.to))
    ? { made: counts }
    : {};

/** The kinds a goal read after the statement's moves names, by its selections and its moves. */
function named(goal: Goal): Set<string> {
  const kinds: (string | null)[] = [];
  if (goal.asks === "difference") kinds.push(goal.a.of, goal.b.of);
  if (goal.asks === "most" || goal.asks === "fewest") kinds.push(goal.of);
  if (goal.asks === "difference" || goal.asks === "most" || goal.asks === "fewest") {
    kinds.push(...goal.after.map((one) => one.thing));
  }
  return new Set(kinds.filter((kind): kind is string => kind !== null));
}

/**
 * Whether counts agree with those a goal's moves reach where the goal reads them: as many things in
 * each group, and as many of each kind the goal or its moves name.
 */
const agrees = (counts: Counts, made: Counts, kinds: ReadonlySet<string>): boolean =>
  made.every(
    ([group]) =>
      totalOf(counts, group) === totalOf(made, group) &&
      [...kinds].every((kind) => countIs(counts, group, kind) === countIs(made, group, kind)),
  );

/**
 * By how many the things selection a takes outnumber those b takes, once the moves the statement
 * tells are made: each of b paired one to one with one of a, in the order they stand, the things
 * of a left over the answer. The witness gives the things each takes, in that order, so that the
 * pairs and the things left over are read off it.
 */
function differenceOf(
  scene: SceneRead,
  a: Selection,
  b: Selection,
  after: readonly Moved[],
): Answered {
  const path = "/goal/difference";
  const made = afterOf(scene, after, path);
  if ("error" in made) return { ok: false, error: made.error };
  const one = taken(scene, a, made.counts);
  const other = taken(scene, b, made.counts);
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
  const witness = { a: one.things, b: other.things };
  return { ok: true, answer, witness, ...madeBy(scene, after, made.counts) };
}

/**
 * The group that holds the most things, or the fewest, of the kind where the goal names one, once
 * the moves the statement tells are made; the witness gives each group with its count.
 */
function mostOf(
  scene: SceneRead,
  asks: "most" | "fewest",
  of: string | null,
  after: readonly Moved[],
): Answered {
  const path = `/goal/${asks}`;
  if (scene.groups.length < 2) return refused(path, "two groups or more");
  if (headsGroup(scene.groups) !== undefined) {
    return refused(path, "groups that show no heads, whose kinds are unknown");
  }
  const made = afterOf(scene, after, path);
  if ("error" in made) return { ok: false, error: made.error };
  const groups = scene.groups.map((group) => group.id);
  const counts = groups.map((id) => taken(scene, { of, in: id }, made.counts).things.length);
  const best = asks === "most" ? Math.max(...counts) : Math.min(...counts);
  if (counts.filter((count) => count === best).length !== 1) {
    return refused(path, `one group with the ${asks} things, and no tie`);
  }
  const answer = groups[counts.indexOf(best)] as string;
  return { ok: true, answer, witness: { groups, counts }, ...madeBy(scene, after, made.counts) };
}

/**
 * The fewest moves that make two groups hold as many things, as the scene gives them: one moved at
 * a time from the group of more to the other, half the difference, where the scene lets them go
 * that way and the difference is even, one added to the group of fewer first where it is odd and
 * the scene lets a thing join; else one added at a time, the whole difference; each within maxItems
 * things in all and the add's most. The witness gives the things each holds, in the order they
 * stand, and the moves that make them as many, in turn and of the kind's form, so that a showing
 * plays them.
 */
function sameOf(scene: SceneRead, a: string, b: string): Answered {
  const path = "/goal/same";
  const counts = countsOf(scene, {});
  const difference = totalOf(counts, a) - totalOf(counts, b);
  if (difference === 0) return refused(path, "two groups that do not hold as many");
  const [more, fewer] = difference > 0 ? [a, b] : [b, a];
  const apart = Math.abs(difference);
  const way = scene.ways.find((one) => one.from === more && one.to === fewer);
  // Of the pairs that add into the group of fewer, the first whose most takes the whole difference.
  const joins = scene.adds.filter((one) => one.to === fewer);
  const joining = joins.find((one) => (one.most ?? maxItems) >= apart) ?? joins[0];
  const within = (count: number): boolean =>
    thingsIn(counts) + count <= maxItems && count <= (joining?.most ?? maxItems);
  const half = Math.floor(apart / 2);
  const moving: Json[] = half > 0 ? [{ move: { from: more, to: fewer, count: half } }] : [];
  let answer: number;
  let by: Json[];
  let made: Counts;
  if (way !== undefined && apart % 2 === 0) {
    answer = half;
    by = moving;
    made = moved(counts, more, fewer, half, null) as Counts;
  } else if (way !== undefined && joining !== undefined && within(1)) {
    // An odd difference: one thing added makes it even, and half of the rest moves.
    answer = half + 1;
    by = [{ add: { to: fewer, thing: joining.thing, count: 1 } }, ...moving];
    made = moved(added(counts, fewer, joining.thing, 1), more, fewer, half, null) as Counts;
  } else if (joining !== undefined && within(apart)) {
    answer = apart;
    by = [{ add: { to: fewer, thing: joining.thing, count: apart } }];
    made = added(counts, fewer, joining.thing, apart);
  } else if (way !== undefined && joining === undefined) {
    return refused(path, "an even difference, where things move one at a time");
  } else if (joining !== undefined) {
    const most = joining.most === null ? "" : " and the add's most";
    return refused(path, `as many made within ${maxItems} things in all${most}`);
  } else {
    return refused(path, "a scene that lets things join the group of fewer or go to it");
  }
  const witness = {
    a: taken(scene, { of: null, in: a }).things,
    b: taken(scene, { of: null, in: b }).things,
    by,
  };
  return { ok: true, answer, witness, made };
}

/**
 * The things of the longer of two rows left over once each thing of one is paired with the thing
 * in its place in the other, column by column, by their parts; the witness those pairs, as a state
 * writes them. Refused on a scene that plays no pair and of two rows that hold as many, whose key
 * would name no part.
 */
function pairedOf(scene: SceneRead): Answered {
  const path = "/goal/paired";
  if (pairRows(scene) === null) return refused(path, "a scene that plays pair");
  const { pairs, over } = columnPairs(scene);
  if (over.length === 0) return refused(path, "two rows that do not hold as many");
  return { ok: true, answer: over, witness: { pairs: pairsJson(scene, pairs) } };
}

/** The answer a goal asks, with its witness, or the reason the scene gives none. */
function answerOf(scene: SceneRead): Answered | null {
  const { goal } = scene;
  if (goal === null) return null;
  if (goal.asks === "paired") return pairedOf(scene);
  if (goal.asks === "reach") return reachOf(scene, goal.thing, goal.to);
  if (goal.asks === "heads") return headsOf(scene, goal.in, goal.of);
  if (goal.asks === "difference") return differenceOf(scene, goal.a, goal.b, goal.after);
  if (goal.asks === "most" || goal.asks === "fewest") {
    return mostOf(scene, goal.asks, goal.of, goal.after);
  }
  if (goal.asks === "same") return sameOf(scene, goal.a, goal.b);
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
  if (typeof answer === "number") return { key: "value", value: answer, witness };
  return { key: "parts", parts: typeof answer === "string" ? [answer] : answer, witness };
}

/**
 * The kind bars with its limits of states and of work. It refuses what is no move, not-a-move; a
 * move of an operation the scene does not play, op-not-in-scene, take where it plays move too; a
 * tap on an option it does not lay, no-option; things put into a group or taken back of a kind the
 * scene does not let join, heads grown in a group that shows none, things moved along no way it
 * gives or of a thing it lacks, or a thing paired that it lacks, not-in-scene; past maxItems things
 * in all, or past the most an add's pair puts, too-many; more heads grown than are plain, no-heads;
 * more things moved than the group holds, none-left; more taken back than were added, none-added;
 * two things of one row paired, same-row, and a pair whose line would cross another's, crossing. As
 * it reads, it refuses a goal whose selection takes no thing or a thing with no parts; most-parts
 * over fewer than two groups, over a thing with no parts, or with a tie; reach of a thing with no
 * parts, with no bar, of a whole that no count of the thing makes, one or more, within maxItems
 * things in all and the most the scene's add puts, on a scene that shows heads, or into a group
 * that would hold a kind too many; parts of a selection that takes a head, and most-parts over a
 * scene that shows heads; heads of a group that shows none, of a kind not its heads', with no bar,
 * or of a whole that heads of both kinds do not make; difference where a selection takes no thing
 * or a head, where the two share a thing, or where a does not outnumber b; most and fewest over
 * fewer than two groups, over a scene that shows heads, or with a tie; a move the statement tells
 * of more things than the group then holds, or of a kind too many for the group they join; same of
 * two groups that hold as many, or that no way the scene gives makes as many — an odd difference to
 * move, past maxItems things or the add's most to add, or neither; paired on a scene that plays no
 * pair or of two rows that hold as many; and, with a goal but paired, options none of which is the
 * answer.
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
      // The things left over answer paired, which no option names.
      if (options === null || read.scene.goal?.asks === "paired") {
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

    // One thing of each pair the scene lets join, in its order, and, where nothing moves, one
    // taken back where one was added; one head grown; one thing of each kind along each way, as a tap on it and on
    // the other row moves it; each pair a learner can join or part, as two taps make it; then each
    // option, in its order.
    moves: (scene: Scene, state: State): readonly Move[] => [
      ...scene.adds.map((one): Move => ({ add: { to: one.to, thing: one.thing, count: 1 } })),
      ...(scene.ways.length > 0 ? [] : scene.adds)
        .filter((one) => addedOf(scene, countsOf(scene, state), one.to, one.thing) > 0)
        .map((one): Move => ({ take: { from: one.to, thing: one.thing, count: 1 } })),
      ...(scene.grow
        ? [{ grow: { in: headsGroup(scene.groups)?.id ?? "", count: 1 } } satisfies Move]
        : []),
      ...scene.ways.flatMap(({ from, to }) =>
        (countsOf(scene, {}).find(([id]) => id === from)?.[1] ?? []).map(
          ([thing]): Move => ({ move: { from, to, count: 1, thing } }),
        ),
      ),
      ...pairMoves(scene, pairsOf(scene, state)).map((things): Move => ({ pair: { things } })),
      ...(scene.options ?? []).map((option): Move => ({ choose: option.id })),
    ],

    hasGoal: (scene: Scene) => scene.goal !== null,

    // A wrong option chosen meets none. Under same, with none chosen, the two groups hold as many,
    // whatever kinds were moved: the counts the fewest moves reach are one way among several.
    meets(scene: Scene, state: State): boolean {
      const chosen = chosenOf(scene, state);
      if (scene.goal?.asks === "paired")
        return chosen === null && inColumns(scene, pairsOf(scene, state));
      if (scene.answering !== null && chosen !== null) return chosen === scene.answering;
      if (scene.made === null) return false;
      const counts = countsOf(scene, state);
      const { goal } = scene;
      if (goal?.asks === "same") return totalOf(counts, goal.a) === totalOf(counts, goal.b);
      if (goal?.asks === "difference" || goal?.asks === "most" || goal?.asks === "fewest") {
        return agrees(counts, scene.made, named(goal));
      }
      return sameCounts(counts, scene.made);
    },

    asks,
  };
}
