// The kind balance: balances with things on their pans, and either a tap that chooses the answer
// among the scene's options — the heaviest or the lightest thing, the ball apart, or "It cannot be
// told", read off the scene with no search —, with a row of the chain a tap fills and a thing a
// fork's tap supposes beside it, or moves on the balances, as a task's solution makes them, toward
// a level balance that tells how many of one thing weigh as much as some things, or which number
// some shapes stand for, a row of shapes and numbers a level balance; or the row of options of numbers
// beside such rows, a tap on a number the answer and the shapes' numbers written from it. Beside
// balances of things the numbers answer a count: a tap chooses one where the scene gives no moves,
// and where it does they are parts a lesson's step marks, the moves alone changing the state. The
// state graph of a tap is the option chosen, the row and the thing supposed, which the search core
// still lays and holds within the kind's limits, so that a lesson's walkthrough leads to the answer
// by a tap; that of the moves is every way the balances can be changed, its fewest moves a hint;
// that of the box every number chosen and written, and what is taken off and supposed, or the new
// row the rows are joined into. Or things alike, one of them heavier or lighter, that the learner lays on
// the pans and weighs, the balance answering against them: trial.ts. Or two groups on a beam whose
// pivot is at the mean of all, which the learner moves until it is level: leverKind.ts.
import { isObject } from "../../cores/json.js";
import type { Ask, Json, Kind, Played, Read } from "../../cores/kind.js";
import { type AlikeGoal, maxAlike } from "./alike.js";
import {
  askedValueOf,
  type Boxed,
  type BoxMove,
  boxMeets,
  boxMoves,
  boxPlay,
  boxStart,
  type Found,
  foundOf,
  shapesOf,
} from "./box.js";
import { chainOf, holdsChain, paramsOf, type Row, rowOf, supposedOf } from "./chain.js";
import { type Joining, toldTogether } from "./join.js";
import { measureOf, startOf, type Weigh, type Weighed, weigh, weighsFrom } from "./level.js";
import {
  isLever,
  type LeverMove,
  type LeverState,
  leverAsks,
  leverMeets,
  leverMoves,
  leverPlay,
  leverStart,
} from "./leverKind.js";
import { oddOf } from "./odd.js";
import {
  askedOf,
  asksCount,
  asksTogether,
  type Scene as Given,
  optionPart,
  readScene,
} from "./scene.js";
import {
  isTrial,
  servedBy,
  type Trial,
  type TrialMove,
  trialAsks,
  trialMeets,
  trialMoves,
  trialPlay,
  trialStart,
} from "./trial.js";
import { answerOf, countedOf, witnessOf } from "./weights.js";

/** The answer of a goal a tap meets: its option, a thing or untold, and the witness that tells it. */
export interface Answer {
  readonly option: string;
  readonly witness: { readonly [member: string]: Json };
}

/**
 * A scene as the kind plays it: as read, with the answer of a goal a tap meets, and the chain of a
 * goal of the row, every thing heaviest first; beside a box, the shapes' numbers in the order the
 * rows tell them, the number a goal of a number or of a count asks, and for a count weights that
 * show it, in the scene's order of things.
 */
export interface Scene extends Given {
  readonly answer: Answer | null;
  readonly chain: readonly string[] | null;
  readonly found: readonly Found[] | null;
  readonly value: number | null;
  readonly weights: readonly number[] | null;
}

/**
 * The option chosen, a thing by its ID or a word, or none; where the scene lays them, the row of
 * the chain and the thing supposed.
 */
export type Chosen = {
  readonly chosen: string | null;
  readonly order?: Row;
  readonly supposed?: string | null;
};

/** The number chosen, or none, beside balances whose count it answers. */
export type Picked = { readonly chosen: number | null };

/**
 * The option chosen, in a scene of options; the balances as moved, in a scene of moves; the number
 * chosen and the numbers written, in a scene of the box beside rows, or the number chosen and the
 * new row where the scene joins them; the number chosen alone, beside
 * balances; the things on the pans and the log of the learner's own weighings; or what the moves on a
 * beam have made.
 */
export type State = Chosen | Weighed | Boxed | Joining | Picked | Trial | LeverState;

/**
 * A tap on an option, by its ID, a thing put on a place of the row, a thing supposed, a move on the
 * balances, a move of the box, a move of the learner's own weighing, or one on a beam.
 */
export type Move =
  | { readonly choose: string }
  | { readonly order: { readonly at: number; readonly thing: string } }
  | { readonly suppose: { readonly thing: string } }
  | Weigh
  | BoxMove
  | TrialMove
  | LeverMove;

/** The option a state holds chosen; one no option of the scene names counts as none. */
function chosenOf(scene: Scene, state: unknown): string | null {
  const chosen = isObject(state) ? state.chosen : null;
  return typeof chosen === "string" && scene.options.includes(chosen) ? chosen : null;
}

/** A state of a scene of options, its members those the scene lays, in one order. */
function tapped(scene: Scene, chosen: string | null, order: Row, supposed: string | null): Chosen {
  return {
    chosen,
    ...(scene.places > 0 ? { order } : {}),
    ...(scene.suppose ? { supposed } : {}),
  };
}

type Refusal = { readonly path: string; readonly message: string };

/** The answer of a goal a tap meets, or why the scene is refused; null for any other goal. */
function answerFor(scene: Given): Answer | Refusal | null {
  const goal = scene.goal;
  // Balances no weights fit are refused with a goal or without, so none is drawn.
  const weighed = answerOf(
    scene,
    goal !== null && "which" in goal ? goal.which : null,
    goal !== null && "weight" in goal ? goal.weight : undefined,
  );
  if (weighed !== null && "path" in weighed) return weighed;
  if (weighed !== null) {
    return {
      option: "told" in weighed ? weighed.told : "untold",
      witness: witnessOf(scene, weighed),
    };
  }
  if (goal === null || !("odd" in goal)) return null;
  const odd = oddOf(scene, goal.odd);
  if ("path" in odd) return odd;
  return {
    option: odd.told ?? "untold",
    witness: {
      steps: odd.steps.map((step) => ({ ...step, lost: [...step.lost], left: [...step.left] })),
    },
  };
}

/** The shapes' numbers as the witness gives them, by a row each, or by the rows joined. */
const foundJson = (found: readonly Found[]): Json =>
  found.map((f) => ("joined" in f ? { ...f, joined: [...f.joined] } : { ...f }));

/** The chain a goal of the row asks, or why the scene is refused; null for any other goal. */
function chainFor(scene: Given): readonly string[] | Refusal | null {
  if (scene.goal === null || !("order" in scene.goal)) return null;
  const chain = chainOf(scene);
  if (chain === undefined) {
    return {
      path: "/goal",
      message: "balances whose steps put every thing in one chain, heaviest first",
    };
  }
  if (!chain.every((thing) => scene.options.includes(thing))) {
    return { path: "/options", message: "options that hold every thing of the chain" };
  }
  return chain;
}

const lacksAnswer: Refusal = { path: "/box", message: "a box that holds the answer" };

/**
 * The shapes' numbers the rows tell beside a box, and the number its goal asks, or why the scene is
 * refused: rows that do not tell, one at a time or added and shared, every shape the goal of the shapes' numbers names,
 * or the things a number asks; balances that leave a count open; a box that lacks that number, or a
 * shape's number of the goal of the shapes' numbers.
 */
function boxFor(scene: Given): Pick<Scene, "found" | "value" | "weights"> | Refusal {
  const weights = null;
  if (scene.box.length === 0) return { found: null, value: null, weights };
  const goal = scene.goal;
  if (asksCount(goal)) {
    const counted = countedOf(scene);
    if ("path" in counted) return counted;
    return scene.box.includes(counted.count)
      ? { found: null, value: counted.count, weights: counted.weights }
      : lacksAnswer;
  }
  const found = foundOf(scene);
  if (goal !== null && "values" in goal) {
    const told = shapesOf(scene).every((shape) => found.some((f) => f.thing === shape));
    if (!told) {
      return {
        path: "/goal",
        message: "rows that tell every shape's number, one row at a time or added and shared",
      };
    }
    // Every number the rows tell is one a child writes from the box.
    if (!found.every((f) => scene.box.includes(f.number))) {
      return { path: "/box", message: "a box that holds every shape's number" };
    }
  }
  if (goal === null || !("weight" in goal)) return { found, value: null, weights };
  // One of each may be told together where no thing is told alone.
  const value = asksTogether(goal) ? toldTogether(scene)?.number : askedValueOf(scene, found);
  if (value === undefined) {
    return {
      path: "/goal",
      message: "rows that tell the things asked, one row at a time or added and shared",
    };
  }
  if (!scene.box.includes(value)) return lacksAnswer;
  return { found, value, weights };
}

/** Why things alike are refused: so many weighings serve no fewer things than a scene lays at most. */
function trialRefused({ alike, goal }: Given): Refusal | undefined {
  if (alike === null || goal === null || !("most" in goal)) return undefined;
  return servedBy(alike, goal.most) === undefined
    ? { path: "/goal/most", message: `weighings that serve a number of things below ${maxAlike}` }
    : undefined;
}

/** The number a state holds chosen; one no number of the box counts as none. */
function pickedOf(scene: Scene, state: unknown): number | null {
  const chosen = isObject(state) ? state.chosen : null;
  return typeof chosen === "number" && scene.box.includes(chosen) ? chosen : null;
}

/** A tap on a number beside balances: the one chosen tapped again is let go. */
function pick(scene: Scene, state: State, move: unknown): Played<State> {
  const n = paramsOf(move, ["choose"])?.choose;
  if (n === undefined) return { ok: false, reason: "not-a-move" };
  if (typeof n !== "number" || !scene.box.includes(n)) return { ok: false, reason: "not-in-box" };
  return { ok: true, state: { chosen: pickedOf(scene, state) === n ? null : n } };
}

/** A tap, a thing put on a place or a thing supposed, in a scene of options. */
function tap(scene: Scene, state: State, move: unknown): Played<State> {
  const m: Readonly<Record<string, unknown>> =
    isObject(move) && Object.keys(move).length === 1 ? move : {};
  const [chosen, order, supposed] = [
    chosenOf(scene, state),
    rowOf(scene, state),
    supposedOf(scene, state),
  ];
  if (typeof m.choose === "string") {
    // The goal of the chain asks the row alone, and a step that expects its state compares the
    // option chosen too: an option chosen there would make a right row wrong.
    if (scene.chain !== null) return { ok: false, reason: "op-not-in-scene" };
    if (!scene.options.includes(m.choose)) return { ok: false, reason: "not-an-option" };
    return {
      ok: true,
      state: tapped(scene, chosen === m.choose ? null : m.choose, order, supposed),
    };
  }
  const put = paramsOf(m.order, ["at", "thing"]);
  if (put !== undefined) {
    if (scene.places === 0) return { ok: false, reason: "op-not-in-scene" };
    const { at, thing } = put;
    if (!Number.isSafeInteger(at) || (at as number) < 1 || (at as number) > scene.places) {
      return { ok: false, reason: "no-place" };
    }
    if (typeof thing !== "string" || !scene.things.has(thing)) {
      return { ok: false, reason: "no-thing" };
    }
    const row = { ...order, [String(at)]: thing };
    return { ok: true, state: tapped(scene, chosen, rowOf(scene, { order: row }), supposed) };
  }
  const supposing = paramsOf(m.suppose, ["thing"]);
  if (supposing !== undefined) {
    if (!scene.suppose) return { ok: false, reason: "op-not-in-scene" };
    const thing = supposing.thing;
    if (typeof thing !== "string" || !scene.things.has(thing)) {
      return { ok: false, reason: "no-thing" };
    }
    return { ok: true, state: tapped(scene, chosen, order, thing) };
  }
  return { ok: false, reason: "not-a-move" };
}

/**
 * The kind balance with its limits of states and of work. A tap refuses what is no tap,
 * not-a-move, an ID no option of the scene names, not-an-option, and any option where the goal asks
 * the chain, op-not-in-scene; the option chosen chosen again is let go. A thing put on the row
 * refuses a scene with no row, op-not-in-scene, a place past it, no-place, and a thing the scene
 * lacks, no-thing; a supposition, a scene that is no fork, op-not-in-scene, and a thing the scene
 * lacks, no-thing. A number beside balances refuses one no number of the box, not-in-box. A move on
 * the balances refuses as weigh of ./level.ts says, one of the learner's own weighing as trialPlay of
 * ./trial.ts, one on a beam as leverPlay of ./leverKind.ts.
 */
export function balanceKind(limit: number, workLimit: number): Kind<Scene, State, Move> {
  const weighs = (scene: Scene) => scene.moves.length > 0;
  const picks = (scene: Scene) =>
    scene.box.length > 0 && scene.moves.length === 0 && asksCount(scene.goal);
  const boxes = (scene: Scene) => scene.box.length > 0 && !asksCount(scene.goal);
  return {
    limit,
    workLimit,

    read(input: unknown): Read<Scene> {
      const read = readScene(input);
      if (!read.ok) return read;
      const scene = read.scene;
      if (isTrial(scene)) {
        const refused = trialRefused(scene);
        if (refused !== undefined) return { ok: false, errors: [refused] };
        const none = { answer: null, chain: null, found: null, value: null, weights: null };
        return { ok: true, scene: { ...scene, ...none } };
      }
      if (isLever(scene)) {
        const none = { answer: null, chain: null, found: null, value: null, weights: null };
        return { ok: true, scene: { ...scene, ...none } };
      }
      const answer = answerFor(scene);
      if (answer !== null && "path" in answer) return { ok: false, errors: [answer] };
      const chain = chainFor(scene);
      if (chain !== null && "path" in chain) return { ok: false, errors: [chain] };
      if (answer !== null && !scene.options.includes(answer.option)) {
        return {
          ok: false,
          errors: [{ path: "/options", message: "options that hold the goal's answer" }],
        };
      }
      const box = boxFor(scene);
      if ("path" in box) return { ok: false, errors: [box] };
      return { ok: true, scene: { ...scene, answer, chain, ...box } };
    },

    start(scene: Scene): State {
      if (isTrial(scene)) return trialStart(scene);
      if (isLever(scene)) return leverStart(scene);
      if (boxes(scene)) return boxStart(scene);
      if (picks(scene)) return { chosen: null };
      return weighs(scene) ? startOf(scene) : tapped(scene, null, {}, null);
    },

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play(scene: Scene, state: State, move: Move): Played<State> {
      if (isTrial(scene)) return trialPlay(scene, state, move);
      if (isLever(scene)) return leverPlay(scene, state, move);
      if (boxes(scene)) return boxPlay(scene, state, move);
      if (picks(scene)) return pick(scene, state, move);
      return weighs(scene) ? weigh(scene, state, move) : tap(scene, state, move);
    },

    // A tap on each option, where the goal is no chain; each thing on each place of the row, in the
    // scene's order of things; each thing supposed. The row and the supposition are few — three
    // places, eight things —, so a hint and a showing still find the learner's state in the graph
    // after either.
    moves(scene: Scene, state: State): readonly Move[] {
      if (isTrial(scene)) return trialMoves(scene, state);
      if (isLever(scene)) return leverMoves(scene, state);
      if (boxes(scene)) return boxMoves(scene, state);
      if (picks(scene)) return scene.box.map((n) => ({ choose: n }));
      if (weighs(scene)) return weighsFrom(scene, state);
      const things = [...scene.things.keys()];
      const places = Array.from({ length: scene.places }, (_, i) => i + 1);
      return [
        ...(scene.chain === null ? scene.options.map((id) => ({ choose: id })) : []),
        ...places.flatMap((at) => things.map((thing) => ({ order: { at, thing } }))),
        ...(scene.suppose ? things.map((thing) => ({ suppose: { thing } })) : []),
      ];
    },

    hasGoal: (scene: Scene) => scene.goal !== null,

    meets(scene: Scene, state: State): boolean {
      if (isTrial(scene)) {
        return scene.goal !== null && trialMeets(scene, state, scene.goal as AlikeGoal);
      }
      if (isLever(scene)) return leverMeets(scene, state);
      if (boxes(scene)) return boxMeets(scene, state, scene.found ?? [], scene.value);
      if (picks(scene)) return pickedOf(scene, state) === scene.value;
      if (weighs(scene)) return measureOf(scene, state) !== undefined;
      if (scene.chain !== null) return holdsChain(rowOf(scene, state), scene.chain);
      return scene.answer !== null && chosenOf(scene, state) === scene.answer.option;
    },

    asks(scene: Scene): Ask<State> {
      const { answer, goal } = scene;
      // The core asks a scene with a goal alone, and a scene of things alike, or of a beam, has its own.
      if (isTrial(scene)) return trialAsks(scene, goal as AlikeGoal);
      if (isLever(scene)) return leverAsks(scene);
      if (boxes(scene)) {
        // A number is a tap on the box, read off the rows; the shapes' numbers are written, and the
        // new row filled, by moves.
        if (scene.value === null) return { key: "fewest" };
        const told = asksTogether(goal) ? toldTogether(scene) : undefined;
        const witness: Answer["witness"] =
          told === undefined
            ? { values: foundJson(scene.found ?? []) }
            : { together: { ...told, joined: [...told.joined] } };
        return { key: "value", value: scene.value, witness };
      }
      if (picks(scene) && scene.value !== null) {
        const ids = [...scene.things.keys()];
        const weights = Object.fromEntries(ids.map((id, i) => [id, scene.weights?.[i] ?? 0]));
        return { key: "value", value: scene.value, witness: { weights } };
      }
      if (askedOf(goal) !== undefined) {
        // The core measures only a state that meets the goal, which shows the count or the number.
        return { key: "measures", measures: (state) => [measureOf(scene, state) as number] };
      }
      if (answer === null) return { key: "fewest" };
      return answer.option === "untold"
        ? { key: "untold", witness: answer.witness }
        : { key: "parts", parts: [optionPart(answer.option)], witness: answer.witness };
    },
  };
}
