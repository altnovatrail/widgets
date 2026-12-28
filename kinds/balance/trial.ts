// The learner's own weighing: things alike put on the pans and taken off, the balance's answer to a
// weighing, and the log of the weighings made, the first of which the scene may give. The balance
// answers against the learner, by the core of games: of its three answers — level, the left pan lower,
// the right — the one after which the most weighings are still needed, on a tie the one that leaves
// the most answers possible, and level before a tilt where those are as many; where the goal asks how
// many things a first weighing leaves, the one that leaves the most of them. A thing that can still
// be the one is one answer where the scene says which way it differs, and two where it may be lighter
// or heavier and nobody knows. The game counts alone, how many things can still be the lighter one, the
// heavier one or either, and how many weighings are made, since which of them they are changes nothing,
// so its graph is small whatever the learner weighs. The state holds the things on the pans and the
// log; what can still be the one follows from the log. After a weighing its things stay on the pans,
// for the answer to be seen, and the next thing put empties them first: the state says whether they do,
// since the same things may be laid again for a weighing not yet made.
import {
  type Game,
  type GameGraph,
  gameGraph,
  gameLimits,
  line,
  type Outcome,
  reply,
} from "../../cores/games.js";
import { isObject } from "../../cores/json.js";
import type { Ask, GameKey, Json, Played } from "../../cores/kind.js";
import {
  type Alike,
  type AlikeGoal,
  maxAlike,
  maxLog,
  minAlike,
  panMost,
  trialPart,
  type Weighing,
} from "./alike.js";
import { paramsOf } from "./chain.js";
import { type Scene, type Tilt, tilts } from "./scene.js";
import { bothTold, type Classes, classesOf, kindTold, possibleIn, stillOf } from "./still.js";

export type { Weighing };

/** The things on two pans, each by its place among the letters, from 1, in that order. */
type Pans = Pick<Weighing, "left" | "right">;

/**
 * The things on the pans now, whether they lie there as the last weighing left them, and the weighings
 * made, the first first.
 */
export type Trial = {
  readonly left: readonly number[];
  readonly right: readonly number[];
  readonly weighed: boolean;
  readonly log: readonly LoggedWeighing[];
};

/** A weighing as a state writes it. */
type LoggedWeighing = {
  readonly left: readonly number[];
  readonly right: readonly number[];
  readonly tilt: Tilt;
};

/** Where a thing lies: on a pan, or beside the balance. */
export const places = ["left", "right", "beside"] as const;
export type Place = (typeof places)[number];

/**
 * A move of the learner's weighing: a thing put on a pan or beside the balance; what lies on the pans
 * weighed; or so many things laid on the pans at once and weighed, as a fork's option plays it.
 */
export type TrialMove =
  | { readonly put: number; readonly on: Place }
  | {
      readonly weigh:
        | true
        | { readonly left: readonly number[]; readonly right: readonly number[] };
    };

/** A scene of the learner's own weighing. */
export type TrialScene = Scene & { readonly alike: Alike };

/** Whether the learner weighs on a scene: it lays things alike. */
export const isTrial = <S extends Pick<Scene, "alike">>(
  scene: S,
): scene is S & { readonly alike: Alike } => scene.alike !== null;

const EMPTY: Trial = { left: [], right: [], weighed: false, log: [] };

/** The start: empty pans and an empty log, or the last of the weighings the scene gives, as it stands. */
export function trialStart({ alike }: Pick<TrialScene, "alike">): Trial {
  const log = alike.made.map(({ left, right, tilt }) => ({ left, right, tilt }));
  const last = log.at(-1);
  return last === undefined ? EMPTY : { left: last.left, right: last.right, weighed: true, log };
}

const all = (alike: Alike): number[] => alike.letters.map((_, i) => i + 1);

/** The things that can still be the one after the weighings of a log, in order. */
export const possibleOf = (alike: Alike, log: readonly Weighing[]): readonly number[] =>
  possibleIn(stillOf(alike, log));

/** A list of things as a state holds them, each once and in order; undefined for any other value. */
function thingsIn(alike: Alike, value: unknown): number[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const found = all(alike).filter((n) => value.includes(n));
  return found.length === value.length ? found : undefined;
}

/** Two pans as a state or a move holds them, no thing on both; undefined for any other value. */
function pansIn(alike: Alike, value: Readonly<Record<string, unknown>>): Pans | undefined {
  const [l, r] = [thingsIn(alike, value.left), thingsIn(alike, value.right)];
  if (l === undefined || r === undefined || l.some((n) => r.includes(n))) return undefined;
  return Math.max(l.length, r.length) > panMost(alike) ? undefined : { left: l, right: r };
}

const balanced = (pans: Pans): boolean =>
  pans.left.length > 0 && pans.left.length === pans.right.length;

const same = (a: readonly number[], b: readonly number[]): boolean =>
  a.length === b.length && a.every((n, i) => n === b[i]);

const samePans = (a: Pans, b: Pans): boolean => same(a.left, b.left) && same(a.right, b.right);

/**
 * A log as a state holds it, the weighings the scene gives first, its answers such that one thing at
 * least fits them all.
 */
function logIn(alike: Alike, value: unknown): LoggedWeighing[] | undefined {
  if (!Array.isArray(value) || value.length > alike.log) return undefined;
  const log: LoggedWeighing[] = [];
  for (const item of value as unknown[]) {
    const pans = isObject(item) ? pansIn(alike, item) : undefined;
    const tilt = tilts.find((t) => isObject(item) && item.tilt === t);
    if (pans === undefined || tilt === undefined || !balanced(pans)) return undefined;
    log.push({ ...pans, tilt });
  }
  const given = alike.made.every((made, i) => {
    const held = log[i];
    return held !== undefined && held.tilt === made.tilt && samePans(held, made);
  });
  return given && possibleOf(alike, log).length > 0 ? log : undefined;
}

/** The last weighing of a log, where it was of these pans. */
function lastOf(pans: Pans, log: readonly Weighing[]): Weighing | undefined {
  const last = log.at(-1);
  return last !== undefined && samePans(last, pans) ? last : undefined;
}

/** What a state holds; one no weighing leaves counts as the start. */
export function trialOf(scene: TrialScene, state: unknown): Trial {
  if (!isObject(state)) return trialStart(scene);
  const [pans, log] = [pansIn(scene.alike, state), logIn(scene.alike, state.log)];
  const { weighed } = state;
  if (pans === undefined || log === undefined || typeof weighed !== "boolean") {
    return trialStart(scene);
  }
  return !weighed || lastOf(pans, log) !== undefined
    ? { ...pans, weighed, log }
    : trialStart(scene);
}

/** The weighing the pans still show: the last made, until the next thing is put. */
export const shownWeighing = (trial: Trial): Weighing | undefined =>
  trial.weighed ? trial.log.at(-1) : undefined;

/** The things on the pans as the next thing put finds them: none after a weighing. */
const pansFor = (trial: Trial): Pans => (trial.weighed ? EMPTY : trial);

/**
 * How many things can still be the one as the lighter alone, as the heavier alone and as either, and
 * how many weighings are made.
 */
type Counts = {
  readonly light: number;
  readonly heavy: number;
  readonly both: number;
  readonly made: number;
};

/** How many things of each of the three lie on a pan, in their order; the cleared ones count for none. */
type OnPan = readonly [light: number, heavy: number, both: number];

/** What lies on each pan of the things that can still be the one. */
type Split = { readonly left: OnPan; readonly right: OnPan };

const total = ([light, heavy, both]: OnPan): number => light + heavy + both;

/** How many answers are left: a thing that may be lighter or heavier has two of its own. */
const answersIn = ({ light, heavy, both }: Pick<Counts, "light" | "heavy" | "both">): number =>
  light + heavy + 2 * both;

/** What each answer of the balance leaves of what could be, level first, then the left pan lower. */
function leftBy(counts: Counts, { left, right }: Split) {
  const [l, r] = [left, right];
  return [
    [
      "level",
      {
        light: counts.light - l[0] - r[0],
        heavy: counts.heavy - l[1] - r[1],
        both: counts.both - l[2] - r[2],
      },
    ],
    ["left", { light: r[0] + r[2], heavy: l[1] + l[2], both: 0 }],
    ["right", { light: l[0] + l[2], heavy: r[1] + r[2], both: 0 }],
  ] as const;
}

/** The balance's answers to a split, those that leave the most answers first, level first on a tie. */
function answersTo(counts: Counts, split: Split): Outcome<Counts>[] {
  const made = counts.made + 1;
  return leftBy(counts, split)
    .filter(([, left]) => answersIn(left) > 0)
    .sort(([, a], [, b]) => answersIn(b) - answersIn(a))
    .map(([answer, left]) => ({ answer, state: { ...left, made } }));
}

/**
 * The answer to the first weighing where the goal asks how many things it leaves at most: the one that
 * leaves the most things, level first on a tie. Another may need as many weighings after it and leave
 * fewer things, each lighter or heavier still, and the learner would count those.
 */
function mostLeft(counts: Counts, split: Split): Tilt {
  const things = ({ light, heavy, both }: Counts): number => light + heavy + both;
  const [first] = answersTo(counts, split).sort((a, b) => things(b.state) - things(a.state));
  return first?.answer as Tilt;
}

/** What a pan may hold of the things that can still be the one, at most so many of them. */
function pansOf({ light, heavy, both }: Counts, most: number): OnPan[] {
  const pans: OnPan[] = [];
  for (let l = 0; l <= Math.min(light, most); l += 1) {
    for (let h = 0; h <= Math.min(heavy, most - l); h += 1) {
      for (let b = 0; b <= Math.min(both, most - l - h); b += 1) pans.push([l, h, b]);
    }
  }
  return pans;
}

/**
 * Every split a weighing may make: the pans hold as many things, so where they differ in those that
 * can still be the one, things cleared make up the rest. Those whose worst answer leaves the fewest
 * answers first, then the evenest, by which the first best move is the one a solution makes.
 */
function splitsOf(alike: Alike, counts: Counts): Split[] {
  const cleared = alike.letters.length - counts.light - counts.heavy - counts.both;
  const pans = pansOf(counts, panMost(alike));
  const fits = (left: OnPan, right: OnPan): boolean => {
    const [l, r] = [total(left), total(right)];
    return (
      left[0] + right[0] <= counts.light &&
      left[1] + right[1] <= counts.heavy &&
      left[2] + right[2] <= counts.both &&
      (l + r === 0 ? 2 : Math.abs(l - r)) <= cleared
    );
  };
  return pans
    .flatMap((left) => pans.filter((right) => fits(left, right)).map((right) => ({ left, right })))
    .map((split) => ({
      split,
      worst: Math.max(...leftBy(counts, split).map(([, left]) => answersIn(left))),
      uneven: Math.abs(total(split.left) - total(split.right)),
    }))
    .sort((a, b) => a.worst - b.worst || a.uneven - b.uneven)
    .map(({ split }) => split);
}

/**
 * Whether counts meet a goal of weighings: the kind told, one answer left of a thing and its kind, or
 * at most so many things left, else one.
 */
function countsMeet(counts: Counts, goal: Scene["goal"]): boolean {
  const { light, heavy, both } = counts;
  if (goal !== null && "told" in goal) return answersIn(counts) === 1;
  if (goal !== null && "kind" in goal) return both === 0 && (light === 0 || heavy === 0);
  return light + heavy + both <= (goal !== null && "possible" in goal ? goal.possible : 1);
}

const gameOf = ({ alike, goal }: Pick<TrialScene, "alike" | "goal">): Game<Counts, Split> => ({
  moves: (counts) => (counts.made < alike.log ? splitsOf(alike, counts) : []),
  answers: answersTo,
  meets: (counts) => countsMeet(counts, goal),
});

/** The things by their classes counted, and the weighings made. */
function countsOf(alike: Alike, log: readonly Weighing[]): Counts {
  const { light, heavy, both } = classesOf(alike, log);
  return { light: light.length, heavy: heavy.length, both: both.length, made: log.length };
}

function laidGame(scene: Pick<TrialScene, "alike" | "goal">): GameGraph<Counts, Split> {
  const laid = gameGraph(gameOf(scene), countsOf(scene.alike, scene.alike.made), gameLimits);
  // Few counts by at most five of the weighings made are far within the core's limits.
  if (!laid.ok) throw new RangeError("the learner's weighing passed the limits of a game");
  return laid.graph;
}

// A scene's game is laid once, at the first weighing or proof that asks it.
const graphs = new WeakMap<TrialScene, GameGraph<Counts, Split>>();

function graphOf(scene: TrialScene): GameGraph<Counts, Split> {
  const known = graphs.get(scene) ?? laidGame(scene);
  graphs.set(scene, known);
  return known;
}

/** The pans weighed: the answer against the learner written in the log, the things left as they lie. */
function weighed(scene: TrialScene, log: Trial["log"], pans: Pans): Trial {
  const { light, heavy, both } = classesOf(scene.alike, log);
  const on = (pan: readonly number[]): OnPan => {
    const of = (things: readonly number[]) => things.filter((n) => pan.includes(n)).length;
    return [of(light), of(heavy), of(both)];
  };
  const split = { left: on(pans.left), right: on(pans.right) };
  const counts = countsOf(scene.alike, log);
  const counted = log.length === 0 && scene.goal !== null && "weighed" in scene.goal;
  const tilt = counted
    ? mostLeft(counts, split)
    : (reply(graphOf(scene), counts, split)?.answer as Tilt);
  return { left: pans.left, right: pans.right, weighed: true, log: [...log, { ...pans, tilt }] };
}

/** Why what lies on the pans is not weighed; undefined where it is. */
function weighRefused(scene: TrialScene, trial: Trial, pans: Pans): string | undefined {
  if (pans.left.length === 0 && pans.right.length === 0) return "pans-empty";
  if (!balanced(pans)) return "unlike-pans";
  if (trial.weighed && lastOf(pans, trial.log) !== undefined) return "weighed-already";
  return trial.log.length >= scene.alike.log ? "log-full" : undefined;
}

/**
 * A move of the learner's weighing. A thing put goes where the move says, from wherever it lies; after
 * a weighing the pans are emptied first, so it starts the next. Refused: a thing the scene lacks,
 * no-thing; where it lies already, there-already; a pan with as many as the other can take, pan-full.
 * A weighing is refused with nothing on the pans, pans-empty; with more on one, unlike-pans; of what
 * was weighed last and lies there still, weighed-already; past the log's room, log-full. Anything else is not-a-move.
 */
export function trialPlay(scene: TrialScene, state: unknown, move: unknown): Played<Trial> {
  const trial = trialOf(scene, state);
  const put = paramsOf(move, ["put", "on"]);
  if (put !== undefined) {
    const on = places.find((place) => place === put.on);
    if (on === undefined) return { ok: false, reason: "not-a-move" };
    const n = put.put as number;
    if (!all(scene.alike).includes(n)) return { ok: false, reason: "no-thing" };
    const pans = pansFor(trial);
    const there =
      on === "beside" ? ![...pans.left, ...pans.right].includes(n) : pans[on].includes(n);
    // A thing taken off a pan just weighed lies beside the balance once the pans are emptied.
    const emptied = pans !== trial && [...trial.left, ...trial.right].includes(n);
    if (there && !emptied) return { ok: false, reason: "there-already" };
    if (on !== "beside" && pans[on].length >= panMost(scene.alike)) {
      return { ok: false, reason: "pan-full" };
    }
    const pan = (side: "left" | "right") => {
      const others = pans[side].filter((other) => other !== n);
      return side === on ? [...others, n].sort((a, b) => a - b) : others;
    };
    return {
      ok: true,
      state: { left: pan("left"), right: pan("right"), weighed: false, log: trial.log },
    };
  }
  const weigh = paramsOf(move, ["weigh"])?.weigh;
  const lists = paramsOf(weigh, ["left", "right"]);
  const pans = weigh === true ? trial : lists && pansIn(scene.alike, lists);
  if (pans === undefined) return { ok: false, reason: "not-a-move" };
  const reason = weighRefused(scene, trial, pans);
  return reason === undefined
    ? { ok: true, state: weighed(scene, trial.log, { left: pans.left, right: pans.right }) }
    : { ok: false, reason };
}

/** Whether the pans can be weighed as they lie, by which the panel's button is lit. */
export const canWeigh = (scene: TrialScene, trial: Trial): boolean =>
  weighRefused(scene, trial, trial) === undefined;

/** The pan a tap puts a thing beside the balance on: the one with fewer things, the left on a tie. */
export function lighterPan(trial: Trial): "left" | "right" {
  const pans = pansFor(trial);
  return pans.left.length <= pans.right.length ? "left" : "right";
}

/**
 * The things of a split on their pans: of each class the first in the letters' order, those of the left
 * pan before the right's, and things cleared where one pan holds fewer, or where neither holds any.
 */
function laidBy(alike: Alike, log: readonly Weighing[], split: Split): Pans {
  const classes: Classes = classesOf(alike, log);
  const [l, r] = [total(split.left), total(split.right)];
  const each = Math.max(l, r, 1);
  const take = (list: readonly number[], before: number, count: number) =>
    list.slice(before, before + count);
  const pan = (own: OnPan, before: OnPan, trueBefore: number) =>
    [
      ...take(classes.light, before[0], own[0]),
      ...take(classes.heavy, before[1], own[1]),
      ...take(classes.both, before[2], own[2]),
      ...take(classes.cleared, trueBefore, each - total(own)),
    ].sort((a, b) => a - b);
  return { left: pan(split.left, [0, 0, 0], 0), right: pan(split.right, split.left, each - l) };
}

/** The pans of the best weighing after a log, or undefined where none is needed or none is sure. */
function aimOf(scene: TrialScene, log: readonly Weighing[]): Pans | undefined {
  const node = graphOf(scene).at(countsOf(scene.alike, log));
  const best = node === undefined || node.best === null ? undefined : node.next[node.best];
  return best === undefined ? undefined : laidBy(scene.alike, log, best.move);
}

/** Whether the things on the pans are the first of those of an aim, as taps in turn lay them. */
const towards = (pans: Pans, aim: Pans): boolean =>
  same(pans.left, aim.left.slice(0, pans.left.length)) &&
  same(pans.right, aim.right.slice(0, pans.right.length));

/**
 * The moves worth trying where a thing may be the lighter or the heavier one, or the scene gives
 * weighings made: at the first weighing any number of things in turn, those that can still be the one
 * first; and at every weighing the things of the best one. Every other mix of things cleared and not
 * would multiply the states past a scene's limit.
 */
function mixedMoves(scene: TrialScene, trial: Trial): readonly TrialMove[] {
  const { alike } = scene;
  const pans = pansFor(trial);
  const on = lighterPan(trial);
  // Past the log's room a thing put leads to no weighing, but may still be one a goal asks laid.
  const lays = scene.goal !== null && "laid" in scene.goal;
  const full = pans[on].length >= panMost(alike) || (trial.log.length >= alike.log && !lays);
  const aim = aimOf(scene, trial.log);
  const aimed = aim !== undefined && towards(pans, aim) ? aim[on][pans[on].length] : undefined;
  const first = trial.log.length === alike.made.length;
  const { cleared } = classesOf(alike, trial.log);
  const plain = [...possibleOf(alike, trial.log), ...cleared].find(
    (n) => !pans.left.includes(n) && !pans.right.includes(n),
  );
  const next = [...new Set([...(first ? [plain] : []), aimed])];
  return [
    ...(full ? [] : next.flatMap((n) => (n === undefined ? [] : [{ put: n, on } as const]))),
    ...(canWeigh(scene, trial) ? [{ weigh: true } as const] : []),
  ];
}

/**
 * The moves worth trying from a state: the first thing that can still be the one on the pan with
 * fewer, and the pans weighed. One thing of those alike is as good as another, so the graph holds
 * one of each way to weigh; a learner who takes other letters stands off it, where a hint has no
 * path but the goal is judged as well. None once the one is found.
 */
export function trialMoves(scene: TrialScene, state: unknown): readonly TrialMove[] {
  const trial = trialOf(scene, state);
  if (scene.alike.odd === "unknown" || scene.alike.made.length > 0) return mixedMoves(scene, trial);
  const possible = possibleOf(scene.alike, trial.log);
  if (possible.length === 1) return [];
  const pans = pansFor(trial);
  const next = possible.find((n) => !pans.left.includes(n) && !pans.right.includes(n));
  const on = lighterPan(trial);
  return [
    ...(next === undefined || pans[on].length >= panMost(scene.alike)
      ? []
      : [{ put: next, on } as const]),
    ...(canWeigh(scene, trial) ? [{ weigh: true } as const] : []),
  ];
}

/**
 * Whether a state meets a goal of the learner's weighing. Which things can still be the one after the
 * weighings given, and how many things so many weighings serve, are read off the scene, and no state
 * holds them.
 */
export function trialMeets(scene: TrialScene, state: unknown, goal: AlikeGoal): boolean {
  const trial = trialOf(scene, state);
  if ("laid" in goal) {
    // The pans of a weighing the scene gives are none the learner laid.
    const own = !trial.weighed || trial.log.length > scene.alike.made.length;
    return own && trial.left.length === goal.laid && trial.right.length === goal.laid;
  }
  if ("weighed" in goal) return trial.log[0]?.left.length === goal.weighed;
  if ("kind" in goal) return kindTold(stillOf(scene.alike, trial.log));
  if ("told" in goal) return bothTold(stillOf(scene.alike, trial.log));
  return "possible" in goal && possibleOf(scene.alike, trial.log).length <= goal.possible;
}

/**
 * The fewest weighings that are sure, whatever the balance answers, with the unluckiest line, each
 * weighing of the first things that can still be the one; unreachable where the log has no room for
 * them.
 */
function sureKey(scene: TrialScene): GameKey<Trial> {
  const graph = graphOf(scene);
  let trial = trialStart(scene);
  const found = line(graph, countsOf(scene.alike, trial.log));
  if (found === undefined) {
    return { key: "unreachable", layers: graph.layers.map((layer) => layer.length) };
  }
  const steps = found.steps.map(({ move, answer }) => {
    const pans = laidBy(scene.alike, trial.log, move as Split);
    trial = weighed(scene, trial.log, pans);
    return { move: { weigh: pans }, answer };
  });
  return { key: steps.length, line: steps, end: trial };
}

/** The fewest weighings sure to find the one of so many things that differ so; null past the log's most. */
function fewestFor(alike: Alike, things: number): number | null {
  const letters = Array.from({ length: things }, (_, i) => String(i + 1));
  const graph = laidGame({ alike: { ...alike, letters, log: maxLog, made: [] }, goal: null });
  const value = graph.nodes[0]?.value;
  return typeof value === "number" ? value : null;
}

/** The most things so many weighings are sure to find the one among, and what one thing more takes. */
export type Served = { readonly things: number; readonly next: number | null };

/**
 * The most things alike among which so many weighings are sure to find the one, or undefined where
 * they serve fewer than a scene may lay, or as many, so that more may be served too.
 */
export function servedBy(alike: Alike, weighings: number): Served | undefined {
  for (let things = minAlike; things < maxAlike; things += 1) {
    const [these, next] = [fewestFor(alike, things), fewestFor(alike, things + 1)];
    if (these === null || these > weighings) return undefined;
    if (next === null || next > weighings) return { things, next };
  }
  return undefined;
}

/** What a goal of the learner's weighing asks. */
export function trialAsks(scene: TrialScene, goal: AlikeGoal): Ask<Trial> {
  const { alike } = scene;
  if ("laid" in goal) return { key: "fewest" };
  if ("possible" in goal || "kind" in goal || "told" in goal) {
    return { key: "game", game: sureKey(scene) };
  }
  if ("still" in goal) {
    const still = stillOf(alike, alike.made);
    const witness: Json = { lighter: [...still.light], heavier: [...still.heavy] };
    return { key: "parts", parts: possibleIn(still).map(trialPart), witness: { still: witness } };
  }
  if ("most" in goal) {
    const served = servedBy(alike, goal.most) as Served;
    return { key: "value", value: served.things, witness: { served } };
  }
  const n = goal.weighed;
  const level = alike.letters.length - 2 * n;
  // Tilted, a thing of either pan may be the one where nobody knows which way it differs.
  const tilted = alike.odd === "unknown" ? 2 * n : n;
  return {
    key: "value",
    value: Math.max(tilted, level),
    witness: { possible: { level, left: tilted, right: tilted } },
  };
}
