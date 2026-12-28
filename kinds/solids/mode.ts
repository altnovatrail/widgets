// What a way to play a scene of solids gives the kind where a scene lays it: the members of the
// state it keeps, their check, its moves and what a goal of its own asks of the state. A scene
// that lays none of it has none of these members, and no move of it.
import type { Members } from "../../cores/json.js";
import type { Played } from "../../cores/kind.js";
import type { Move, State } from "./kind.js";
import type { Scene } from "./scene.js";

/** A move of a way: the form of its value, and the state it plays to or why it is refused. */
export interface Act {
  readonly form: (value: unknown) => boolean;
  readonly play: (scene: Scene, state: State, value: unknown) => Played<State>;
}

export interface Mode {
  /** The members of the state at the start; none where the scene lays none of it. */
  readonly start: (scene: Scene) => Partial<State>;
  /** Whether a state's members of it are such as its moves play to. */
  readonly holds: (scene: Scene, state: Members) => boolean;
  readonly acts: Readonly<Record<string, Act>>;
  /** The moves the state graph tries. */
  readonly moves: (scene: Scene, state: State) => readonly Move[];
  /** Whether the state meets a goal of its own, whatever is chosen; null for any other goal. */
  readonly meets: (scene: Scene, state: State) => boolean | null;
}

export const refuse = (reason: string): Played<State> => ({ ok: false, reason });

/** The value of a move with nothing to say: true. */
export const isTrue = (value: unknown): boolean => value === true;

/** A list as a number of it from 1. */
export const upTo = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);
