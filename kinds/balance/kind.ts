// The kind balance: balances with things on their pans, and either a tap that chooses the answer
// among the scene's options — the heaviest or the lightest thing, the ball apart, or "It cannot be
// told", read off the scene with no search — or moves on the balances, as a task's solution makes
// them, toward a level balance that tells how many of one thing weigh as much as some things, or
// which number some shapes stand for, a row of shapes and numbers a level balance. The state graph
// of a tap is the option chosen, which the search core still lays and holds within the kind's
// limits, so that a lesson's walkthrough leads to the answer by a tap; that of the moves is every
// way the balances can be changed, its fewest moves a hint.
import { isObject } from "../../cores/json.js";
import type { Ask, Json, Kind, Played, Read } from "../../cores/kind.js";
import { measureOf, startOf, type Weigh, type Weighed, weigh, weighsFrom } from "./level.js";
import { oddOf } from "./odd.js";
import { askedOf, type Scene as Given, optionPart, readScene } from "./scene.js";
import { answerOf, witnessOf } from "./weights.js";

/** The answer of a goal a tap meets: its option, a thing or untold, and the witness that tells it. */
export interface Answer {
  readonly option: string;
  readonly witness: { readonly [member: string]: Json };
}

/** A scene as the kind plays it: as read, with the answer of a goal a tap meets. */
export interface Scene extends Given {
  readonly answer: Answer | null;
}

/** The option chosen, a thing by its ID or a word, or none. */
export type Chosen = { readonly chosen: string | null };

/** The option chosen, in a scene of options; the balances as moved, in a scene of moves. */
export type State = Chosen | Weighed;

/** A tap on an option, by its ID, or a move on the balances. */
export type Move = { readonly choose: string } | Weigh;

/** The option a state holds chosen; one no option of the scene names counts as none. */
function chosenOf(scene: Scene, state: unknown): string | null {
  const chosen = isObject(state) ? state.chosen : null;
  return typeof chosen === "string" && scene.options.includes(chosen) ? chosen : null;
}

/** The answer of a goal a tap meets, or why the scene is refused; null for any other goal. */
function answerFor(
  scene: Given,
): Answer | { readonly path: string; readonly message: string } | null {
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

/**
 * The kind balance with its limits of states and of work. A tap refuses what is no tap,
 * not-a-move, and an ID no option of the scene names, not-an-option; the option chosen chosen again
 * is let go. A move on the balances refuses as weigh of ./level.ts says.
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
      if (answer === null) return { ok: true, scene: { ...scene, answer: null } };
      if ("path" in answer) return { ok: false, errors: [answer] };
      if (!scene.options.includes(answer.option)) {
        return {
          ok: false,
          errors: [{ path: "/options", message: "options that hold the goal's answer" }],
        };
      }
      return { ok: true, scene: { ...scene, answer } };
    },

    start: (scene: Scene): State => (weighs(scene) ? startOf(scene) : { chosen: null }),

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play(scene: Scene, state: State, move: Move): Played<State> {
      if (weighs(scene)) return weigh(scene, state, move);
      const m: unknown = move;
      if (!isObject(m) || Object.keys(m).length !== 1 || typeof m.choose !== "string") {
        return { ok: false, reason: "not-a-move" };
      }
      if (!scene.options.includes(m.choose)) return { ok: false, reason: "not-an-option" };
      return {
        ok: true,
        state: { chosen: chosenOf(scene, state) === m.choose ? null : m.choose },
      };
    },

    moves: (scene: Scene, state: State): readonly Move[] =>
      weighs(scene) ? weighsFrom(scene, state) : scene.options.map((id) => ({ choose: id })),

    hasGoal: (scene: Scene) => scene.goal !== null,

    meets(scene: Scene, state: State): boolean {
      if (weighs(scene)) return measureOf(scene, state) !== undefined;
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
