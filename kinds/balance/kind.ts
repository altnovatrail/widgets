// The kind balance: balances with things on their pans, a tap that chooses the answer among the
// scene's options, and a goal whose answer — the heaviest or the lightest thing, or "It cannot be
// told" — is read off the scene with no search. Its state graph is the option chosen, which the
// search core still lays and holds within the kind's limits, so that a lesson's walkthrough leads
// to the answer by a tap.
import { isObject } from "../../cores/json.js";
import type { Ask, Kind, Played, Read } from "../../cores/kind.js";
import { type Scene as Given, optionPart, readScene } from "./scene.js";
import { type Answer, answerOf, witnessOf } from "./weights.js";

/** A scene as the kind plays it: as read, with the goal's answer. */
export interface Scene extends Given {
  readonly answer: Answer | null;
}

/** The option chosen, a thing by its ID or a word, or none. */
export type State = { readonly chosen: string | null };

/** A tap on an option, by its ID. */
export type Move = { readonly choose: string };

/** The option a state holds chosen; one no option of the scene names counts as none. */
function chosenOf(scene: Scene, state: State): string | null {
  const chosen = isObject(state) ? state.chosen : null;
  return typeof chosen === "string" && scene.options.includes(chosen) ? chosen : null;
}

/** The option that answers the goal: the thing told, or "untold". */
function answerOption(answer: Answer): string {
  return "told" in answer ? answer.told : "untold";
}

/**
 * The kind balance with its limits of states and of work. A move refuses what is no tap,
 * not-a-move, and an ID no option of the scene names, not-an-option; the option chosen chosen
 * again is let go.
 */
export function balanceKind(limit: number, workLimit: number): Kind<Scene, State, Move> {
  return {
    limit,
    workLimit,

    read(input: unknown): Read<Scene> {
      const read = readScene(input);
      if (!read.ok) return read;
      const scene = read.scene;
      // Balances no weights fit are refused with a goal or without, so none is drawn.
      const answer = answerOf(scene, scene.goal?.which ?? null);
      if (answer === null) return { ok: true, scene: { ...scene, answer: null } };
      if ("path" in answer) return { ok: false, errors: [answer] };
      if (!scene.options.includes(answerOption(answer))) {
        return {
          ok: false,
          errors: [{ path: "/options", message: "options that hold the goal's answer" }],
        };
      }
      return { ok: true, scene: { ...scene, answer } };
    },

    start: (): State => ({ chosen: null }),

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play(scene: Scene, state: State, move: Move): Played<State> {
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

    moves: (scene: Scene): readonly Move[] => scene.options.map((id) => ({ choose: id })),

    hasGoal: (scene: Scene) => scene.goal !== null,

    meets: (scene: Scene, state: State): boolean =>
      scene.answer !== null && chosenOf(scene, state) === answerOption(scene.answer),

    asks(scene: Scene): Ask<State> {
      const { answer } = scene;
      if (answer === null) return { key: "fewest" };
      const witness = witnessOf(scene, answer);
      return "told" in answer
        ? { key: "parts", parts: [optionPart(answer.told)], witness }
        : { key: "untold", witness };
    },
  };
}
