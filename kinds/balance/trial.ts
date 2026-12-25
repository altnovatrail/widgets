// The learner's own weighing: things alike put on the pans and taken off, the balance's answer to a
// weighing, and the log of the weighings made. The balance answers against the learner, by the core
// of games: of its three answers — level, the left pan lower, the right — the one after which the
// most weighings are still needed, on a tie the one that leaves the most things possible, and level
// before a tilt where those are as many. The game counts alone, how many things can still be the one
// and how many weighings are made, since which of them they are changes nothing, so its graph is small
// whatever the learner weighs. The state holds the things on the pans and the log; what can still be the
// one follows from the log. After a weighing its things stay on the pans, for the answer to be seen,
// and the next thing put empties them first: the state says whether they do, since the same things
// may be laid again for a weighing not yet made.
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
import type { Ask, GameKey, Played } from "../../cores/kind.js";
import { type Alike, type AlikeGoal, type Odd, panMost } from "./alike.js";
import { paramsOf } from "./chain.js";
import { type Scene, type Tilt, tilts } from "./scene.js";

/** The things on two pans, each by its place among the letters, from 1, in that order. */
type Pans = { readonly left: readonly number[]; readonly right: readonly number[] };

/** A weighing made: its pans, and the balance's answer, the lower pan or level. */
export type Weighing = Pans & { readonly tilt: Tilt };

/**
 * The things on the pans now, whether they lie there as the last weighing left them, and the weighings
 * made, the first first.
 */
export type Trial = Pans & { readonly weighed: boolean; readonly log: readonly Weighing[] };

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

export const trialStart = (): Trial => EMPTY;

const all = (alike: Alike): number[] => alike.letters.map((_, i) => i + 1);

/** The things that can still be the one after a weighing, of those that could before it. */
function left(odd: Odd, before: readonly number[], w: Weighing): number[] {
  if (w.tilt === "level") return before.filter((n) => !w.left.includes(n) && !w.right.includes(n));
  const lower = w.tilt === "left" ? w.left : w.right;
  const higher = w.tilt === "left" ? w.right : w.left;
  return before.filter((n) => (odd === "heavier" ? lower : higher).includes(n));
}

/** The things that can still be the one after the weighings of a log, in order. */
export const possibleOf = (alike: Alike, log: readonly Weighing[]): readonly number[] =>
  log.reduce((before, w) => left(alike.odd, before, w), all(alike));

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

/** A log as a state holds it, its answers such that one thing at least fits them all. */
function logIn(alike: Alike, value: unknown): Weighing[] | undefined {
  if (!Array.isArray(value) || value.length > alike.log) return undefined;
  const log: Weighing[] = [];
  for (const item of value as unknown[]) {
    const pans = isObject(item) ? pansIn(alike, item) : undefined;
    const tilt = tilts.find((t) => isObject(item) && item.tilt === t);
    if (pans === undefined || tilt === undefined || !balanced(pans)) return undefined;
    log.push({ ...pans, tilt });
  }
  return possibleOf(alike, log).length === 0 ? undefined : log;
}

const same = (a: readonly number[], b: readonly number[]): boolean =>
  a.length === b.length && a.every((n, i) => n === b[i]);

/** The last weighing of a log, where it was of these pans. */
function lastOf(pans: Pans, log: readonly Weighing[]): Weighing | undefined {
  const last = log.at(-1);
  return last !== undefined && same(last.left, pans.left) && same(last.right, pans.right)
    ? last
    : undefined;
}

/** What a state holds; one no weighing leaves counts as the start. */
export function trialOf(scene: TrialScene, state: unknown): Trial {
  if (!isObject(state)) return EMPTY;
  const [pans, log] = [pansIn(scene.alike, state), logIn(scene.alike, state.log)];
  const { weighed } = state;
  if (pans === undefined || log === undefined || typeof weighed !== "boolean") return EMPTY;
  return !weighed || lastOf(pans, log) !== undefined ? { ...pans, weighed, log } : EMPTY;
}

/** The weighing the pans still show: the last made, until the next thing is put. */
export const shownWeighing = (trial: Trial): Weighing | undefined =>
  trial.weighed ? trial.log.at(-1) : undefined;

/** The things on the pans as the next thing put finds them: none after a weighing. */
const pansFor = (trial: Trial): Pans => (trial.weighed ? EMPTY : trial);

/** How many things can still be the one, and how many weighings are made. */
type Counts = { readonly possible: number; readonly made: number };

/** How many of the things that can still be the one lie on each pan. */
type Split = { readonly left: number; readonly right: number };

/** The balance's answers to a split, those that leave the most things first, level first on a tie. */
function answersTo(odd: Odd, state: Counts, split: Split): Outcome<Counts>[] {
  const made = state.made + 1;
  const [ifLeft, ifRight] =
    odd === "heavier" ? [split.left, split.right] : [split.right, split.left];
  return (
    [
      ["level", state.possible - split.left - split.right],
      ["left", ifLeft],
      ["right", ifRight],
    ] as const
  )
    .filter(([, possible]) => possible > 0)
    .sort(([, a], [, b]) => b - a)
    .map(([answer, possible]) => ({ answer, state: { possible, made } }));
}

/**
 * Every split a weighing may make: the pans hold as many things, so where they differ in those that
 * can still be the one, things cleared make up the rest. The evenest three heaps first, by which the
 * first best move is the one a solution makes.
 */
function splitsOf(alike: Alike, { possible }: Counts): Split[] {
  const cleared = alike.letters.length - possible;
  const most = panMost(alike);
  const splits: Split[] = [];
  for (let l = 0; l <= Math.min(possible, most); l += 1) {
    for (let r = 0; r <= Math.min(possible - l, most); r += 1) {
      const fill = l === 0 && r === 0 ? 2 : Math.abs(l - r);
      if (fill <= cleared) splits.push({ left: l, right: r });
    }
  }
  const largest = (s: Split) => Math.max(s.left, s.right, possible - s.left - s.right);
  return splits.sort(
    (a, b) => largest(a) - largest(b) || Math.abs(a.left - a.right) - Math.abs(b.left - b.right),
  );
}

const gameOf = ({ alike, goal }: TrialScene): Game<Counts, Split> => {
  const most = goal !== null && "possible" in goal ? goal.possible : 1;
  return {
    moves: (state) => (state.made < alike.log ? splitsOf(alike, state) : []),
    answers: (state, split) => answersTo(alike.odd, state, split),
    meets: (state) => state.possible <= most,
  };
};

// A scene's game is laid once, at the first weighing or proof that asks it.
const graphs = new WeakMap<TrialScene, GameGraph<Counts, Split>>();

function graphOf(scene: TrialScene): GameGraph<Counts, Split> {
  const known = graphs.get(scene);
  if (known !== undefined) return known;
  const laid = gameGraph(
    gameOf(scene),
    { possible: scene.alike.letters.length, made: 0 },
    gameLimits,
  );
  // At most twelve counts by at most five of the weighings made are far within the core's limits.
  if (!laid.ok) throw new RangeError("the learner's weighing passed the limits of a game");
  graphs.set(scene, laid.graph);
  return laid.graph;
}

/** The pans weighed: the answer against the learner written in the log, the things left as they lie. */
function weighed(scene: TrialScene, log: readonly Weighing[], pans: Pans): Trial {
  const possible = possibleOf(scene.alike, log);
  const on = (pan: readonly number[]) => pan.filter((n) => possible.includes(n)).length;
  const answer = reply(
    graphOf(scene),
    { possible: possible.length, made: log.length },
    { left: on(pans.left), right: on(pans.right) },
  );
  const tilt = answer?.answer as Tilt;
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
 * The moves worth trying from a state: the first thing that can still be the one on the pan with
 * fewer, and the pans weighed. One thing of those alike is as good as another, so the graph holds
 * one of each way to weigh; a learner who takes other letters stands off it, where a hint has no
 * path but every step is judged by its goal. None once the one is found.
 */
export function trialMoves(scene: TrialScene, state: unknown): readonly TrialMove[] {
  const trial = trialOf(scene, state);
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

/** Whether a state meets a goal of the learner's weighing. */
export function trialMeets(scene: TrialScene, state: unknown, goal: AlikeGoal): boolean {
  const trial = trialOf(scene, state);
  if ("laid" in goal) return trial.left.length === goal.laid && trial.right.length === goal.laid;
  if ("weighed" in goal) return trial.log[0]?.left.length === goal.weighed;
  return possibleOf(scene.alike, trial.log).length <= goal.possible;
}

/**
 * The fewest weighings that are sure, whatever the balance answers, with the unluckiest line, each
 * weighing of the first things that can still be the one; unreachable where the log has no room for
 * them.
 */
function sureKey(scene: TrialScene): GameKey<Trial> {
  const graph = graphOf(scene);
  const found = line(graph, { possible: scene.alike.letters.length, made: 0 });
  if (found === undefined) {
    return { key: "unreachable", layers: graph.layers.map((layer) => layer.length) };
  }
  let trial = EMPTY;
  const steps = found.steps.map(({ move, answer }) => {
    const split = move as Split;
    const possible = possibleOf(scene.alike, trial.log);
    const pans = {
      left: possible.slice(0, split.left),
      right: possible.slice(split.left, split.left + split.right),
    };
    trial = weighed(scene, trial.log, pans);
    return { move: { weigh: pans }, answer };
  });
  return { key: steps.length, line: steps, end: trial };
}

/** What a goal of the learner's weighing asks. */
export function trialAsks(scene: TrialScene, goal: AlikeGoal): Ask<Trial> {
  if ("laid" in goal) return { key: "fewest" };
  if ("possible" in goal) return { key: "game", game: sureKey(scene) };
  const n = goal.weighed;
  const level = scene.alike.letters.length - 2 * n;
  return {
    key: "value",
    value: Math.max(n, level),
    witness: { possible: { level, left: n, right: n } },
  };
}
