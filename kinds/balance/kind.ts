// The kind balance: balances with things on their pans, and either a tap that chooses the answer
// among the scene's options — the heaviest or the lightest thing, the ball apart, or "It cannot be
// told", read off the scene with no search —, with a row of the chain a tap fills and a thing a
// fork's tap supposes beside it, or moves on the balances, as a task's solution makes them, toward
// a level balance that tells how many of one thing weigh as much as some things, or which number
// some shapes stand for, a row of shapes and numbers a level balance. The state graph of a tap is
// the option chosen, the row and the thing supposed, which the search core still lays and holds
// within the kind's limits, so that a lesson's walkthrough leads to the answer by a tap; that of
// the moves is every way the balances can be changed, its fewest moves a hint.
import { isObject } from "../../cores/json.js";
import type { Ask, Json, Kind, Played, Read } from "../../cores/kind.js";
import { chainOf, holdsChain, paramsOf, type Row, rowOf, supposedOf } from "./chain.js";
import { measureOf, startOf, type Weigh, type Weighed, weigh, weighsFrom } from "./level.js";
import { oddOf } from "./odd.js";
import { askedOf, type Scene as Given, optionPart, readScene } from "./scene.js";
import { answerOf, witnessOf } from "./weights.js";

/** The answer of a goal a tap meets: its option, a thing or untold, and the witness that tells it. */
export interface Answer {
  readonly option: string;
  readonly witness: { readonly [member: string]: Json };
}

/**
 * A scene as the kind plays it: as read, with the answer of a goal a tap meets, and the chain of a
 * goal of the row, every thing heaviest first.
 */
export interface Scene extends Given {
  readonly answer: Answer | null;
  readonly chain: readonly string[] | null;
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

/** The option chosen, in a scene of options; the balances as moved, in a scene of moves. */
export type State = Chosen | Weighed;

/** A tap on an option, by its ID, a thing put on a place of the row, a thing supposed, or a move on the balances. */
export type Move =
  | { readonly choose: string }
  | { readonly order: { readonly at: number; readonly thing: string } }
  | { readonly suppose: { readonly thing: string } }
  | Weigh;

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
 * not-a-move, and an ID no option of the scene names, not-an-option; the option chosen chosen again
 * is let go. A thing put on the row refuses a scene with no row, op-not-in-scene, a place past it,
 * no-place, and a thing the scene lacks, no-thing; a supposition, a scene that is no fork,
 * op-not-in-scene, and a thing the scene lacks, no-thing. A move on the balances refuses as weigh
 * of ./level.ts says.
 */
export function balanceKind(limit: number, workLimit: number): Kind<Scene, State, Move> {
  const weighs = (scene: Scene) => scene.moves.length > 0;
  return {
    limit,
    workLimit,

    read(input: unknown): Read<Scene> {
      const read = readScene(input);
      if (!read.ok) return read;
      const scene = read.scene;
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
      return { ok: true, scene: { ...scene, answer, chain } };
    },

    start: (scene: Scene): State =>
      weighs(scene) ? startOf(scene) : tapped(scene, null, {}, null),

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play(scene: Scene, state: State, move: Move): Played<State> {
      return weighs(scene) ? weigh(scene, state, move) : tap(scene, state, move);
    },

    // A tap on each option; each thing on each place of the row, in the scene's order of things;
    // each thing supposed. The row and the supposition are few — three places, eight things —, so
    // a hint and a showing still find the learner's state in the graph after either.
    moves(scene: Scene, state: State): readonly Move[] {
      if (weighs(scene)) return weighsFrom(scene, state);
      const things = [...scene.things.keys()];
      const places = Array.from({ length: scene.places }, (_, i) => i + 1);
      return [
        ...scene.options.map((id) => ({ choose: id })),
        ...places.flatMap((at) => things.map((thing) => ({ order: { at, thing } }))),
        ...(scene.suppose ? things.map((thing) => ({ suppose: { thing } })) : []),
      ];
    },

    hasGoal: (scene: Scene) => scene.goal !== null,

    meets(scene: Scene, state: State): boolean {
      if (weighs(scene)) return measureOf(scene, state) !== undefined;
      if (scene.chain !== null) return holdsChain(rowOf(scene, state), scene.chain);
      return scene.answer !== null && chosenOf(scene, state) === scene.answer.option;
    },

    asks(scene: Scene): Ask<State> {
      const { answer, goal } = scene;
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
