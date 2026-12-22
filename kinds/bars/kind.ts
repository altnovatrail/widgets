// The kind bars: things in groups, with the strips of their parts in its mode of parts, or in rows
// that pair them one to one in its mode of rows. A learner taps an option of those the scene lays,
// choose, the guess of a riddle or the answer of a task; another tap moves the choice, and a tap on
// the option chosen lets it go. Where the scene lets a kind of thing join a group, add puts more of
// them there, as many as the scene lets at most, and take takes the last added back; where it shows
// heads over a fence and lets them grow, grow gives plain heads the grown kind's parts, or takes
// them back; where it lets things go from a row to another, move takes them from the end of one and puts them at the
// end of the other; where it lets two rows pair, pair joins a thing of one to a thing of the other;
// where it deals, deal gives every holder a thing a round; where it packs, pack draws a box round
// the next line of things, where they stand; on either the options are parts a lesson's step marks,
// and no tap chooses one; where its rows are ages, year puts one more into every row at once, or
// takes one from each.
// A goal's answer is read off the scene, whatever a move reaches: how many parts the things a
// selection takes have, the group whose things have the most parts, how many of a thing a group
// takes to make the whole of the bar, how many heads are of a kind once the parts make it, by how
// many one selection's things outnumber another's, or the group that holds the most or the fewest
// things, after the moves the statement tells, the fewest things added or moved that make two
// groups hold as many, the things of the longer of two rows left over once they pair column by
// column, the fewest things passed that make every group hold as many, how many more a group takes
// to hold a number, how many things the groups hold with their copies, how many each holder gets
// once the things are dealt out, how many boxes of a size the things fill, how old a person is, by
// how many years one is older than another or what some ages make together, at a time asked, or in
// how many years, or how many ago, an age or a sum of ages is a number. A state meets the goal
// where the option chosen is the answer — its ID the number in figures, or the group's ID —, or,
// where no other option is chosen, where the things added, the heads grown, the things moved, the
// rounds dealt, the boxes packed or the years passed make the answer, or the pairs are those the
// goal asks.
import { isObject } from "../../cores/json.js";
import type { Ask, Json, Kind, Played, Read, SceneError } from "../../cores/kind.js";
import {
  added,
  agedBy,
  type Counts,
  capOf,
  countIs,
  countsJson,
  countsOf,
  dealtBy,
  grownBy,
  laidIn,
  mostRounds,
  moved,
  roundsOf,
  sameCounts,
  standing,
  thingsIn,
  totalOf,
  yearsOf,
  yearsRange,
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
  laidCount,
  type Moved,
  maxHeads,
  maxHeld,
  maxInGroup,
  maxItems,
  maxYears,
  packOf,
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
 * ID, or the things of a row left over — and the witness that shows it, and, where the scene lays
 * options, the one whose ID is the answer; null each with no goal, and the option with none. Under
 * reach, on a scene that plays add, the counts that make the whole, the thing added to its group as
 * many times as the answer; under heads, on a scene that plays grow, the counts with the heads
 * grown that the answer asks; under a goal after the moves the statement tells, on a scene that
 * plays move, the counts those moves reach; under same, the counts the fewest moves reach; under a
 * goal of ages, on a scene that plays year, those of the time it asks or the years it finds; null
 * elsewhere. Under paired no option answers.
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
 * the rounds dealt, the boxes packed or the years passed, back below 0, where it plays those;
 * the option chosen, by its ID, or null, where the scene lays options and a tap chooses one.
 */
export type State = {
  readonly counts?: { readonly [group: string]: Json };
  readonly pairs?: { readonly [lower: string]: string };
  readonly dealt?: number;
  readonly packed?: number;
  readonly years?: number;
  readonly chosen?: string | null;
};

/**
 * A tap on an option, by its ID; things of a kind put into a group, or the last added taken back;
 * heads of a group grown, or gone back where the count is below 0; things gone from a group to
 * another, of a kind, or the last of its row where the move names none; two things of two rows joined, or parted, by their parts; rounds
 * dealt; boxes packed; years passed, or gone back where the count is below 0.
 */
export type Move =
  | { readonly choose: string }
  | { readonly add: { readonly to: string; readonly thing: string; readonly count: number } }
  | { readonly take: { readonly from: string; readonly thing: string; readonly count: number } }
  | { readonly pair: { readonly things: readonly [string, string] } }
  | { readonly grow: { readonly in: string; readonly count: number } }
  | { readonly deal: { readonly count: number } }
  | { readonly pack: { readonly count: number } }
  | { readonly year: { readonly count: number } }
  | {
      readonly move: {
        readonly from: string;
        readonly to: string;
        readonly count: number;
        readonly thing?: string;
      };
    };

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

/**
 * Whether a tap on an option chooses it: where the scene lays options, but for one that deals or
 * packs, whose state is its rounds or its boxes alone, so that a step of a lesson that awaits them
 * compares no choice, its options the parts another step marks.
 */
export const choosing = (scene: Pick<SceneRead, "options" | "deal" | "pack">): boolean =>
  scene.options !== null && scene.deal === null && scene.pack === null;

/** The option a state holds chosen; one the scene does not lay counts as none. */
export function chosenOf(scene: SceneRead, state: State): string | null {
  if (!choosing(scene)) return null;
  const value: unknown = isObject(state) ? state.chosen : undefined;
  return typeof value === "string" && scene.options?.some((option) => option.id === value) === true
    ? value
    : null;
}

/**
 * A state of the scene: a member for what it plays, so that one position is one JSON — the rounds
 * dealt, the boxes packed or the years passed, from which the counts are read, in place of the
 * counts.
 */
const stateOf = (
  scene: SceneRead,
  counts: Counts,
  chosen: string | null,
  pairs: readonly Pair[] = [],
  rounds = 0,
): State => ({
  ...(scene.adds.length > 0 || scene.grow || scene.ways.length > 0
    ? { counts: countsJson(counts) }
    : {}),
  ...(scene.pair ? { pairs: pairsJson(scene, pairs) } : {}),
  ...(scene.deal === null ? {} : { dealt: rounds }),
  ...(scene.pack === null ? {} : { packed: rounds }),
  ...(scene.year === null ? {} : { years: rounds }),
  ...(choosing(scene) ? { chosen } : {}),
});

/** Whether a group lays more things at the counts than it may: maxHeld, a pack of ten as one. */
const overfull = (scene: SceneRead, counts: Counts, group: string): boolean =>
  laidIn(scene, counts, group) > maxHeld;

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
  const next = added(counts, to, thing, count);
  if (countIs(next, to, thing) > capOf(scene, thing) || overfull(scene, next, to)) {
    return refuse("too-many");
  }
  return { ok: true, state: stateOf(scene, next, chosenOf(scene, state)) };
}

/** The count of a move that takes one, from 1 to maxItems, as the move's only member. */
function countIn(value: unknown): number | null {
  if (!isObject(value) || Object.keys(value).length !== 1) return null;
  return isCount(value.count) ? value.count : null;
}

/**
 * Rounds dealt out: each a thing for every holder, in their order, from the groups that hold the
 * things, the first first. Refused past the things they hold, none-left, and past the most a holder
 * holds, too-many.
 */
function deal(scene: SceneRead, state: State, value: unknown): Played<State> {
  const { deal: dealt } = scene;
  if (dealt === null) return refuse("op-not-in-scene");
  const count = countIn(value);
  if (count === null) return refuse("not-a-move");
  const rounds = roundsOf(scene, state) + count;
  const given = countsOf({ ...scene, deal: null }, {});
  const things = dealt.from.reduce((n, group) => n + countIs(given, group, dealt.thing), 0);
  if (rounds * dealt.to.length > things) return refuse("none-left");
  if (rounds > mostRounds(scene)) return refuse("too-many");
  return { ok: true, state: stateOf(scene, [], chosenOf(scene, state), [], rounds) };
}

/**
 * Boxes drawn round the next lines of things, each a box's worth, the last what is left where the
 * scene lets it: refused past the full boxes where it does not, short, and with nothing left to
 * pack, empty.
 */
function pack(scene: SceneRead, state: State, value: unknown): Played<State> {
  if (scene.pack === null) return refuse("op-not-in-scene");
  const count = countIn(value);
  if (count === null) return refuse("not-a-move");
  const boxes = roundsOf(scene, state) + count;
  const most = mostRounds(scene);
  if (boxes > most) {
    const { group, thing, size } = scene.pack;
    return refuse(countIs(countsOf(scene, {}), group, thing) > most * size ? "short" : "empty");
  }
  return { ok: true, state: stateOf(scene, [], chosenOf(scene, state), [], boxes) };
}

/**
 * Years that pass, each one more in every row, or go back below 0, one fewer: refused before the
 * first year of the youngest, not-born, and past the most the scene lets, the rows hold or years
 * go either way, too-many.
 */
function year(scene: SceneRead, state: State, value: unknown): Played<State> {
  if (scene.year === null) return refuse("op-not-in-scene");
  if (!isObject(value) || Object.keys(value).length !== 1) return refuse("not-a-move");
  const { count } = value;
  if (typeof count !== "number" || !isCount(Math.abs(count)) || Math.abs(count) > maxYears) {
    return refuse("not-a-move");
  }
  const years = yearsOf(scene, state) + count;
  const { back, on } = yearsRange(scene);
  if (!born(scene, years)) return refuse("not-born");
  if (years < back || years > on) return refuse("too-many");
  return { ok: true, state: stateOf(scene, [], chosenOf(scene, state), [], years) };
}

/**
 * Plain heads of the group given the grown kind's parts, as many as the count, or, below 0, the last
 * heads grown gone back to the plain kind's: refused past the heads still plain, no-heads, and past
 * those grown, none-grown.
 */
function grow(scene: SceneRead, state: State, value: unknown): Played<State> {
  if (!scene.grow) return refuse("op-not-in-scene");
  if (!isObject(value) || Object.keys(value).length !== 2) return refuse("not-a-move");
  const { in: group, count } = value;
  if (
    typeof group !== "string" ||
    typeof count !== "number" ||
    !isCount(Math.abs(count)) ||
    Math.abs(count) > maxHeads
  ) {
    return refuse("not-a-move");
  }
  const heads = headsGroup(scene.groups);
  if (heads?.heads == null || heads.id !== group) return refuse("not-in-scene");
  const counts = countsOf(scene, state);
  if (countIs(counts, group, heads.heads.plain) < count) return refuse("no-heads");
  if (countIs(counts, group, heads.heads.grown) < -count) return refuse("none-grown");
  return {
    ok: true,
    state: stateOf(scene, grownBy(counts, heads, count), chosenOf(scene, state)),
  };
}

/** The moves of one head: one grown, whatever is left plain, and one gone back where one has grown. */
function growMoves(scene: SceneRead, counts: Counts): Move[] {
  const group = headsGroup(scene.groups);
  if (group?.heads == null) return [];
  const back = countIs(counts, group.id, group.heads.grown) > 0;
  return (back ? [1, -1] : [1]).map((count) => ({ grow: { in: group.id, count } }));
}

/**
 * Whether things gone from a group open a pack of ten: of a kind in packs, more taken past whole
 * packs than the group holds loose, as a tap moves a pack or a loose thing and never opens a pack.
 */
const opensPack = (scene: SceneRead, before: Counts, after: Counts, group: string): boolean =>
  (before.find(([id]) => id === group)?.[1] ?? []).some(
    ([thing, n]) =>
      scene.things.get(thing)?.packs === true &&
      (n - countIs(after, group, thing)) % packOf > n % packOf,
  );

/**
 * Things gone along a way the scene gives, from the end of one row to the end of the other: of the
 * kind the move names, as a tap on a thing chooses it, or the last of the row; of a kind in packs
 * of ten, whole packs and loose things, refused where it would open a pack, none-left.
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
  const before = countsOf(scene, state);
  const counts = moved(before, from, to, count, kind);
  if (counts === null || opensPack(scene, before, counts, from)) return refuse("none-left");
  const over = counts.find(([id]) => id === to)?.[1].some(([id, n]) => n > capOf(scene, id));
  if (over === true || overfull(scene, counts, to)) return refuse("too-many");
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
  if (Object.hasOwn(m, "deal")) return deal(scene, state, m.deal);
  if (Object.hasOwn(m, "pack")) return pack(scene, state, m.pack);
  if (Object.hasOwn(m, "year")) return year(scene, state, m.year);
  if (!Object.hasOwn(m, "choose")) return refuse("not-a-move");
  if (scene.options === null || !choosing(scene)) return refuse("op-not-in-scene");
  if (typeof m.choose !== "string") return refuse("not-a-move");
  if (!scene.options.some((option) => option.id === m.choose)) return refuse("no-option");
  const chosen = chosenOf(scene, state) === m.choose ? null : m.choose;
  return {
    ok: true,
    state: stateOf(
      scene,
      countsOf(scene, state),
      chosen,
      pairsOf(scene, state),
      yearsOf(scene, state),
    ),
  };
}

/** The counts moves reach played in turn from the scene's start, or null where one is refused. */
function playedThrough(scene: SceneRead, moves: readonly Json[]): Counts | null {
  let state = stateOf(scene, countsOf(scene, {}), null);
  for (const one of moves) {
    const next = play(scene, state, one as Move);
    if (!next.ok) return null;
    state = next.state;
  }
  return countsOf(scene, state);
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
): Taken & {
  /** How many things they are, a pack of ten counted as ten. */
  readonly count: number;
  readonly bare: boolean;
  readonly heads: boolean;
} {
  const things: string[] = [];
  const each: number[] = [];
  let count = 0;
  let bare = false;
  let heads = false;
  for (const one of standing(scene, counts)) {
    const takes =
      (selection.of === null || selection.of === one.thing) &&
      (selection.in === null || selection.in === one.group);
    if (!takes) continue;
    const parts = scene.things.get(one.thing)?.parts ?? null;
    things.push(one.part);
    count += one.ten ? packOf : 1;
    each.push(parts ?? 0);
    if (parts === null) bare = true;
    if (one.head) heads = true;
  }
  return { things, each, count, bare, heads };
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
  const into = countsOf(scene, {}).find(([id]) => id === to)?.[1] ?? [];
  if (things.length + count > maxItems || laidCount(scene.things, into) + count > maxHeld) {
    return refused(path, `a whole made within ${maxItems} things in all and ${maxHeld} a group`);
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
 * first a group cannot make: more things than it holds then, a kind too many for the group they
 * join, or more than it lays.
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
    if (overfull(scene, next, one.to)) {
      const message = `a group that lays at most ${maxHeld} things then, a pack of ten as one`;
      return { error: { path: at, message } };
    }
    counts = next;
  }
  return { counts };
}

/**
 * The counts a goal's moves reach, as a state holds them, where the scene plays move and lets each
 * in turn: along a way it gives, within what a group lays, a pack of ten whole.
 */
const madeBy = (scene: SceneRead, after: readonly Moved[], counts: Counts) =>
  after.length > 0 &&
  scene.ways.length > 0 &&
  playedThrough(
    scene,
    after.map((one) => ({
      move: {
        from: one.from,
        to: one.to,
        count: one.count,
        ...(one.thing === null ? {} : { thing: one.thing }),
      },
    })),
  ) !== null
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
  const answer = one.count - other.count;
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
  const counts = groups.map((id) => taken(scene, { of, in: id }, made.counts).count);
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
 * things in all, the add's most and what a group lays, a pack of ten moved whole. The witness gives
 * the things each holds, in the order they stand, and the moves that make them as many, in turn and
 * of the kind's form, so that a showing plays them.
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
  if (playedThrough(scene, by) === null) {
    return refused(path, `as many made within ${maxHeld} things a group lays, a pack of ten whole`);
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

/**
 * How many things a selection takes in each group as the scene gives them, or at the counts given,
 * group by group in the scene's order; refused where it takes a head, whose kind is unknown.
 */
function perGroup(
  scene: SceneRead,
  of: string | null,
  path: string,
  counts: Counts = countsOf(scene, {}),
): { readonly groups: string[]; readonly counts: number[] } | { readonly error: SceneError } {
  const groups = scene.groups.map((group) => group.id);
  const each = groups.map((id) => taken(scene, { of, in: id }, counts));
  if (each.some((one) => one.heads)) {
    return { error: { path, message: "things that are no heads, whose kinds are unknown" } };
  }
  return { groups, counts: each.map((one) => one.count) };
}

/**
 * How many things a selection takes, each group's counted as many times as the copies it stands
 * for; the witness gives each group the selection reads, its count and its copies.
 */
function totalAnswer(scene: SceneRead, selection: Selection): Answered {
  const path = "/goal/total";
  const read = perGroup(scene, selection.of, path);
  if ("error" in read) return { ok: false, error: read.error };
  const taking = scene.groups.filter((g) => selection.in === null || selection.in === g.id);
  const groups = taking.map((g) => g.id);
  const counts = groups.map((id) => read.counts[read.groups.indexOf(id)] ?? 0);
  const copies = taking.map((g) => g.copies);
  const answer = counts.reduce((n, count, i) => n + count * (copies[i] ?? 1), 0);
  if (answer === 0) return refused(path, "a selection that takes a thing");
  return { ok: true, answer, witness: { groups, counts, copies } };
}

/**
 * How many things each holder gets once the things of the kind are dealt out a thing each round,
 * the rest left over; where the scene deals them into as many holders, the counts its rounds reach.
 */
function inEachAnswer(scene: SceneRead, into: number, of: string | null): Answered {
  const path = "/goal/in-each";
  const read = perGroup(scene, of, path);
  if ("error" in read) return { ok: false, error: read.error };
  const things = sum(read.counts);
  if (things < into) return refused(path, "as many things as the holders, at least");
  const each = Math.floor(things / into);
  const { deal: dealt } = scene;
  const dealing =
    dealt !== null &&
    dealt.to.length === into &&
    (of === null || of === dealt.thing) &&
    each <= mostRounds(scene);
  const made = dealing ? dealtBy(scene, countsOf(scene, {}), each) : undefined;
  return {
    ok: true,
    answer: each,
    witness: { things, into, each, left: things % into },
    ...(made === undefined ? {} : { made }),
  };
}

/**
 * How many boxes of a size the things of the kind fill: the full ones alone, rounding down, or one
 * more for the rest, rounding up.
 */
function groupsAnswer(
  scene: SceneRead,
  size: number,
  round: "up" | "down",
  of: string | null,
): Answered {
  const path = "/goal/groups";
  const read = perGroup(scene, of, path);
  if ("error" in read) return { ok: false, error: read.error };
  const things = sum(read.counts);
  const full = Math.floor(things / size);
  const answer = round === "down" ? full : Math.ceil(things / size);
  if (answer === 0) return refused(path, "things that fill a box, at least");
  return { ok: true, answer, witness: { things, size, full, left: things % size } };
}

/** Whether the boxes a scene packs are those a goal counts: of its size, round all its things. */
const packsAsked = (scene: SceneRead, goal: Extract<Goal, { readonly asks: "groups" }>): boolean =>
  scene.pack !== null &&
  scene.pack.size === goal.size &&
  scene.groups.every(
    ({ id, items }) =>
      id === scene.pack?.group || items.every(([thing]) => goal.of !== null && thing !== goal.of),
  ) &&
  (goal.of === null || goal.of === scene.pack.thing);

/**
 * How many things each giver passes to each taker so that every giver gives what it holds past the
 * share and every taker gets what it lacks, each along a chain of the scene's ways: a flow found by
 * paths that augment it, by giver and taker in the scene's order; null where none passes them all.
 */
function evenFlow(
  scene: SceneRead,
  groups: readonly string[],
  over: readonly number[],
  short: readonly number[],
): number[][] | null {
  const reach = groups.map((from) => reachedFrom(scene, from));
  const flow = groups.map(() => groups.map(() => 0));
  const gives = [...over];
  const lacks = [...short];
  for (;;) {
    // A path from a giver with things left, through takers it reaches and back to givers that
    // already pass to them, to a taker still short.
    const back = new Map<number, number>();
    const queue = groups.flatMap((_, i) => ((gives[i] ?? 0) > 0 ? [i] : []));
    const seen = new Set(queue);
    let end = -1;
    for (let k = 0; k < queue.length && end < 0; k++) {
      const i = queue[k] as number;
      for (const [j, to] of groups.entries()) {
        if (!reach[i]?.has(to) || back.has(j)) continue;
        back.set(j, i);
        if ((lacks[j] ?? 0) > 0) {
          end = j;
          break;
        }
        for (const [g] of groups.entries()) {
          if ((flow[g]?.[j] ?? 0) > 0 && !seen.has(g)) {
            seen.add(g);
            queue.push(g);
            back.set(-1 - g, j);
          }
        }
      }
    }
    if (end < 0) break;
    // The path back from the taker short to the giver it starts from: each hop a giver that passes
    // more to a taker, and, but for the first giver, passes as much less to the taker before.
    const hops: { giver: number; taker: number; before: number | null }[] = [];
    for (let taker = end; ; ) {
      const giver = back.get(taker) as number;
      const before = back.get(-1 - giver) ?? null;
      hops.push({ giver, taker, before });
      if (before === null) break;
      taker = before;
    }
    const first = (hops.at(-1) as { giver: number }).giver;
    let most = Math.min(gives[first] ?? 0, lacks[end] ?? 0);
    for (const { giver, before } of hops) {
      if (before !== null) most = Math.min(most, flow[giver]?.[before] ?? 0);
    }
    for (const { giver, taker, before } of hops) {
      const row = flow[giver] as number[];
      row[taker] = (row[taker] ?? 0) + most;
      if (before !== null) row[before] = (row[before] ?? 0) - most;
    }
    gives[first] = (gives[first] ?? 0) - most;
    lacks[end] = (lacks[end] ?? 0) - most;
  }
  return lacks.every((n) => n === 0) ? flow : null;
}

/** The groups a chain of the scene's ways leads to from a group, by their IDs, with the way there. */
function reachedFrom(scene: SceneRead, from: string): Map<string, string> {
  const before = new Map<string, string>();
  const queue = [from];
  for (let k = 0; k < queue.length; k++) {
    const at = queue[k] as string;
    for (const way of scene.ways) {
      if (way.from !== at || way.to === from || before.has(way.to)) continue;
      before.set(way.to, at);
      queue.push(way.to);
    }
  }
  return before;
}

/** The ways of a chain from a group to another, in turn, by the groups each leaves from. */
function chainOf(scene: SceneRead, from: string, to: string): [string, string][] {
  const before = reachedFrom(scene, from);
  const hops: [string, string][] = [];
  for (let at = to; at !== from; at = before.get(at) as string) {
    hops.unshift([before.get(at) as string, at]);
  }
  return hops;
}

/**
 * The fewest things passed that make every group hold as many of the kind, or of every thing: those
 * past the share each group holds; refused of things in packs of ten where the scene moves things.
 * The witness gives each group with its count, the share, and the moves that make them even: where
 * the scene's ways pass them all, along chains of its ways, giver by giver in the scene's order,
 * with the counts they reach; else each group past the share giving to each one short of it in
 * turn.
 */
function evenOutAnswer(scene: SceneRead, of: string | null): Answered {
  const path = "/goal/even-out";
  if (scene.groups.length < 2) return refused(path, "two groups or more");
  const read = perGroup(scene, of, path);
  if ("error" in read) return { ok: false, error: read.error };
  // Things passed a few at a time would open a pack: only a question of rows that move nothing.
  const packs = countsOf(scene, {}).some(([, kinds]) =>
    kinds.some(
      ([id, n]) => n > 0 && (of === null || of === id) && scene.things.get(id)?.packs === true,
    ),
  );
  if (packs && scene.ways.length > 0) {
    return refused(path, "things not in packs of ten, where the scene moves them");
  }
  const { groups, counts } = read;
  const things = sum(counts);
  if (things % groups.length !== 0) return refused(path, "things that share out evenly");
  const each = things / groups.length;
  if (counts.every((count) => count === each)) {
    return refused(path, "groups that do not hold as many");
  }
  const over = counts.map((count) => Math.max(0, count - each));
  const short = counts.map((count) => Math.max(0, each - count));
  const step = (from: string, to: string, count: number): Json => ({
    move: of === null ? { from, to, count } : { from, to, count, thing: of },
  });
  const flow = evenFlow(scene, groups, over, short);
  const by: Json[] = [];
  if (flow !== null) {
    for (const [i, from] of groups.entries()) {
      for (const [j, to] of groups.entries()) {
        const count = flow[i]?.[j] ?? 0;
        if (count <= 0) continue;
        for (const [a, b] of chainOf(scene, from, to)) {
          by.push(step(a, b, count));
        }
      }
    }
  } else {
    const lacking = [...short];
    for (const [i, from] of groups.entries()) {
      let left = over[i] ?? 0;
      for (const [j, to] of groups.entries()) {
        const count = Math.min(left, lacking[j] ?? 0);
        if (count <= 0) continue;
        by.push(step(from, to, count));
        left -= count;
        lacking[j] = (lacking[j] ?? 0) - count;
      }
    }
  }
  const made = flow === null ? null : playedThrough(scene, by);
  const answer = sum(over);
  const witness = { groups, counts, each, by };
  return { ok: true, answer, witness, ...(made === null ? {} : { made }) };
}

/**
 * How many more of the kind, or of any thing, a group takes to hold the target, once the moves the
 * statement tells are made; where it tells none and the scene adds such things to the group, the
 * counts with them added. The witness gives the things the group holds then and the target.
 */
function toReachAnswer(
  scene: SceneRead,
  goal: Extract<Goal, { readonly asks: "to-reach" }>,
): Answered {
  const path = "/goal/to-reach";
  const after = afterOf(scene, goal.after, path);
  if ("error" in after) return { ok: false, error: after.error };
  const held = taken(scene, { of: goal.of, in: goal.in }, after.counts);
  if (held.heads) return refused(path, "things that are no heads, whose kinds are unknown");
  const answer = goal.target - held.count;
  if (answer < 1) return refused(path, "a target past what the group holds");
  // Of the pairs that add into the group, the first whose most takes the whole answer.
  const joins = scene.adds.filter(
    (one) => one.to === goal.in && (goal.of === null || one.thing === goal.of),
  );
  const join = joins.find((one) => (one.most ?? maxItems) >= answer) ?? joins[0];
  const next = join === undefined ? null : added(after.counts, goal.in, join.thing, answer);
  const fits =
    join !== undefined &&
    next !== null &&
    goal.after.length === 0 &&
    (join.most === null || answer <= join.most) &&
    thingsIn(next) <= maxItems &&
    countIs(next, goal.in, join.thing) <= capOf(scene, join.thing) &&
    !overfull(scene, next, goal.in);
  const witness = { things: held.things, target: goal.target };
  return { ok: true, answer, witness, ...(fits && next !== null ? { made: next } : {}) };
}

/** The ages of some people as the scene gives them. */
const agesOf = (scene: SceneRead, people: readonly string[]): number[] =>
  people.map((id) => totalOf(countsOf(scene, {}), id));

/** The counts so many years from now, where the scene plays year and its years reach them. */
function agedTo(scene: SceneRead, years: number): { readonly made?: Counts } {
  const { back, on } = yearsRange(scene);
  if (scene.year === null || years === 0 || years < back || years > on) return {};
  return { made: agedBy(countsOf(scene, {}), years) };
}

/** Whether everyone of the scene is born so many years from now: in their first year, or older. */
const born = (scene: SceneRead, years: number): boolean =>
  scene.groups.every((group) => totalOf(countsOf(scene, {}), group.id) + years >= 1);

/** The goals of ages: an age, a gap between two or a sum at a time, or the years to one. */
type AgesGoal = Extract<
  Goal,
  { readonly asks: "age" | "age-gap" | "sum-of-ages" | "years-until" | "years-ago" }
>;

const isAges = (goal: Goal): goal is AgesGoal =>
  goal.asks === "age" ||
  goal.asks === "age-gap" ||
  goal.asks === "sum-of-ages" ||
  goal.asks === "years-until" ||
  goal.asks === "years-ago";

/**
 * How old a person is, by how many years one is older than another, or what some ages make
 * together, at a time so many years from now, everyone a year older each; or in how many years, or
 * how many ago, an age or a sum of ages is the number. The witness gives the people, their ages
 * now, the years, back below 0, and the ages reached, so that a table of both times is read off it.
 */
function agesAnswer(scene: SceneRead, goal: AgesGoal): Answered {
  const path = `/goal/${goal.asks}`;
  const people =
    goal.asks === "age" ? [goal.who] : goal.asks === "age-gap" ? [goal.a, goal.b] : goal.people;
  const ages = agesOf(scene, people);
  let years: number;
  if ("is" in goal) {
    const on = goal.asks === "years-until";
    // A sum grows by one a year for each person.
    const apart = on ? goal.is - sum(ages) : sum(ages) - goal.is;
    if (apart < 1 || apart % people.length !== 0 || apart / people.length > maxYears) {
      const message = `a number reached in 1 to ${maxYears} whole years, one more a year for each person`;
      return refused(path, on ? message : message.replace("more", "fewer"));
    }
    years = (on ? 1 : -1) * (apart / people.length);
  } else {
    years = goal.years;
  }
  if (!born(scene, years)) return refused(path, "a time when everyone is a year old at least");
  const reached = ages.map((age) => age + years);
  const [a = 0, b = 0] = reached;
  const answer = "is" in goal ? Math.abs(years) : goal.asks === "age-gap" ? a - b : sum(reached);
  if (answer < 1) return refused(path, "a person a older than b");
  return { ok: true, answer, witness: { people, ages, years, reached }, ...agedTo(scene, years) };
}

/** The answer a goal asks, with its witness, or the reason the scene gives none. */
function answerOf(scene: SceneRead): Answered | null {
  const { goal } = scene;
  if (goal === null) return null;
  if (isAges(goal)) return agesAnswer(scene, goal);
  if (goal.asks === "paired") return pairedOf(scene);
  if (goal.asks === "total") return totalAnswer(scene, goal.selection);
  if (goal.asks === "in-each") return inEachAnswer(scene, goal.into, goal.of);
  if (goal.asks === "groups") return groupsAnswer(scene, goal.size, goal.round, goal.of);
  if (goal.asks === "even-out") return evenOutAnswer(scene, goal.of);
  if (goal.asks === "to-reach") return toReachAnswer(scene, goal);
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
 * move of an operation the scene does not play, op-not-in-scene, take where it plays move too and
 * a tap on an option where it deals or packs; a tap on an option it does not lay, no-option; things
 * put into a group or taken back of a kind the scene does not let join, heads grown in a group that
 * shows none, things moved along no way it gives or of a thing it lacks, or a thing paired that it
 * lacks, not-in-scene; past maxItems things in all, past what a group lays or a holder holds, past
 * the most an add's pair puts, or past the years the scene lets pass or maxYears either way,
 * too-many; a year gone back past the youngest's first, not-born; more heads grown than are plain,
 * no-heads; more gone back than have grown, none-grown; more things moved than the group holds, a pack of ten opened, or a round past the
 * things left, none-left; a box past the full ones, short, or past the things left, empty; more
 * taken back than were added, none-added; two things of one row paired, same-row, a pair whose line
 * would cross another's, crossing, and, by place, one of two places, place. As it reads, it refuses
 * a goal whose selection takes no thing or a thing with no parts; most-parts over fewer than two
 * groups, over a thing with no parts, or with a tie; reach of a thing with no parts, with no bar,
 * of a whole that no count of the thing makes, one or more, within maxItems things in all and the
 * most the scene's add puts, on a scene that shows heads, or into a group that would hold a kind
 * too many; parts of a selection that takes a head, and most-parts over a scene that shows heads;
 * heads of a group that shows none, of a kind not its heads', with no bar, or of a whole that heads
 * of both kinds do not make; difference where a selection takes no thing or a head, where the two
 * share a thing, or where a does not outnumber b; most and fewest over fewer than two groups, over
 * a scene that shows heads, or with a tie; a move the statement tells of more things than the group
 * then holds, of a kind too many for the group they join, or past what it lays; same of two groups
 * that hold as many, or that no way the scene gives makes as many — an odd difference to move, past
 * maxItems things or the add's most to add, past what a group lays or by a pack of ten opened, or
 * neither; paired on a scene that plays no pair or of two rows that hold as many; even-out over one
 * group, of things that do not share out evenly, of groups that already hold as many or, on a scene
 * that moves things, of things in packs of ten; to-reach of a target the group already holds; total
 * that takes no thing; in-each of fewer things than holders; groups of things that fill no box; a
 * goal of ages at a time when someone of the scene is not born, a gap where a is not older than b,
 * and a number no whole years reach; a number answer past maxItems; and, with a goal but paired,
 * options none of which is the answer.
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
      if (typeof answer === "number" && answer > maxItems) {
        return {
          ok: false,
          errors: [{ path: "/goal", message: `an answer of ${maxItems} at most` }],
        };
      }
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
    // taken back where one was added; one head grown, and one gone back where one has grown; one
    // thing of each kind along each way, and a pack of a kind in packs of ten, as a tap on it and on the other row moves it; each pair a
    // learner can join or part, as two taps make it; then each option, in its order.
    moves: (scene: Scene, state: State): readonly Move[] => [
      ...scene.adds.map((one): Move => ({ add: { to: one.to, thing: one.thing, count: 1 } })),
      ...(scene.ways.length > 0 ? [] : scene.adds)
        .filter((one) => addedOf(scene, countsOf(scene, state), one.to, one.thing) > 0)
        .map((one): Move => ({ take: { from: one.to, thing: one.thing, count: 1 } })),
      ...(scene.grow ? growMoves(scene, countsOf(scene, state)) : []),
      ...scene.ways.flatMap(({ from, to }) =>
        (countsOf(scene, {}).find(([id]) => id === from)?.[1] ?? []).flatMap(([thing]): Move[] => [
          { move: { from, to, count: 1, thing } },
          ...(scene.things.get(thing)?.packs === true
            ? [{ move: { from, to, count: packOf, thing } } satisfies Move]
            : []),
        ]),
      ),
      ...pairMoves(scene, pairsOf(scene, state)).map((things): Move => ({ pair: { things } })),
      ...(scene.deal === null ? [] : [{ deal: { count: 1 } } satisfies Move]),
      ...(scene.pack === null ? [] : [{ pack: { count: 1 } } satisfies Move]),
      ...(scene.year === null ? [] : [1, -1].map((count): Move => ({ year: { count } }))),
      ...(choosing(scene) ? (scene.options ?? []) : []).map(
        (option): Move => ({ choose: option.id }),
      ),
    ],

    hasGoal: (scene: Scene) => scene.goal !== null,

    // A wrong option chosen meets none. Under same, with none chosen, the two groups hold as many,
    // whatever kinds were moved: the counts the fewest moves reach are one way among several.
    meets(scene: Scene, state: State): boolean {
      const chosen = chosenOf(scene, state);
      if (scene.goal?.asks === "paired")
        return chosen === null && inColumns(scene, pairsOf(scene, state));
      if (scene.answering !== null && chosen !== null) return chosen === scene.answering;
      // The boxes drawn, which no count of the things tells.
      if (scene.goal?.asks === "groups" && packsAsked(scene, scene.goal)) {
        return roundsOf(scene, state) === scene.answer;
      }
      if (scene.made === null) return false;
      const counts = countsOf(scene, state);
      const { goal } = scene;
      if (goal?.asks === "same") return totalOf(counts, goal.a) === totalOf(counts, goal.b);
      // Every group holding its share, whatever went where, as under same.
      if (goal?.asks === "even-out") {
        const held = scene.groups.map(
          (group) => taken(scene, { of: goal.of, in: group.id }, counts).count,
        );
        return held.every((n) => n === held[0]);
      }
      if (goal?.asks === "to-reach") {
        return taken(scene, { of: goal.of, in: goal.in }, counts).count === goal.target;
      }
      if (goal?.asks === "difference" || goal?.asks === "most" || goal?.asks === "fewest") {
        return agrees(counts, scene.made, named(goal));
      }
      return sameCounts(counts, scene.made);
    },

    asks,
  };
}
