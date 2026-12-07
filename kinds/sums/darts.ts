// The moves on a target: a dart thrown into a ring of the board the goal impossible throws at, up
// to the darts it names, for listing what darts can score; and an option of the task chosen, the
// answer of a score or of a total the darts cannot make. Undo is the shell's.
import { isObject } from "../../cores/json.js";
import type { Played } from "../../cores/kind.js";
import type { Move, State } from "./kind.js";
import type { Scene } from "./scene.js";
import type { Board } from "./targets.js";

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

/** The board the scene throws darts at, or null where it throws none. */
const thrownAt = (scene: Scene): Board | null =>
  scene.throws > 0 ? (scene.targets?.[0] ?? null) : null;

/**
 * The rings of the darts a state throws at the board, from 1, the centre, ascending, so that two
 * orders of the same throws are one JSON; from outside, a ring the board lacks and a dart past
 * those the scene throws count as none.
 */
export function dartsOf(scene: Scene, state: State): readonly number[] {
  const board = thrownAt(scene);
  const darts: unknown = isObject(state) ? state.darts : undefined;
  const value: unknown = board !== null && isObject(darts) ? darts[board.id] : undefined;
  if (board === null || !Array.isArray(value)) return [];
  return value
    .filter(
      (ring): ring is number => Number.isInteger(ring) && ring >= 1 && ring <= board.rings.length,
    )
    .slice(0, scene.throws)
    .sort((a, b) => a - b);
}

/** The option a state holds chosen; a number no option has counts as none. */
export function optionOf(scene: Scene, state: State): number | null {
  const value: unknown = isObject(state) ? state.chosen : undefined;
  return typeof value === "number" && scene.options?.includes(value) === true ? value : null;
}

/**
 * A state of a target: the darts thrown, by the board's ID, where the scene throws any, a board
 * none hit yet left out; and the option chosen, where the scene has options; {} where neither.
 */
export function targetState(scene: Scene, darts: readonly number[], chosen: number | null): State {
  const board = thrownAt(scene);
  const state: { darts?: Record<string, readonly number[]>; chosen?: number | null } = {};
  if (board !== null) state.darts = darts.length === 0 ? {} : { [board.id]: darts };
  if (scene.options !== null) state.chosen = chosen;
  return state;
}

function throwDart(scene: Scene, state: State, value: unknown): Played<State> {
  if (
    !isObject(value) ||
    Object.keys(value).length !== 2 ||
    typeof value.board !== "string" ||
    typeof value.ring !== "number"
  ) {
    return refuse("not-a-move");
  }
  // The scene throws only at its one board, so a board of another ID is none the target has.
  const target = thrownAt(scene);
  if (target === null || target.id !== value.board) return refuse("no-board");
  if (!Number.isInteger(value.ring) || value.ring < 1 || value.ring > target.rings.length) {
    return refuse("no-ring");
  }
  const darts = dartsOf(scene, state);
  if (darts.length >= scene.throws) return refuse("no-dart");
  const thrown = [...darts, value.ring].sort((a, b) => a - b);
  return { ok: true, state: targetState(scene, thrown, optionOf(scene, state)) };
}

/**
 * A move on a target. It refuses a fill or a supposition, which a target has no place for, a choice
 * with no options and a throw where the scene throws none, op-not-in-scene; a board the target
 * lacks, no-board; a ring the board lacks, no-ring; a dart past those the scene throws, no-dart;
 * and an option the scene lacks, no-option.
 */
export function playTarget(scene: Scene, state: State, named: string, move: Move): Played<State> {
  const m = move as Record<string, unknown>;
  if (named === "throw") {
    return scene.throws === 0 ? refuse("op-not-in-scene") : throwDart(scene, state, m.throw);
  }
  if (named !== "choose" || scene.options === null) return refuse("op-not-in-scene");
  if (typeof m.choose !== "number") return refuse("not-a-move");
  if (!scene.options.includes(m.choose)) return refuse("no-option");
  const chosen = optionOf(scene, state) === m.choose ? null : m.choose;
  return { ok: true, state: targetState(scene, dartsOf(scene, state), chosen) };
}

/** A throw into each ring while darts are left to throw, then the choice of each option. */
export function targetMoves(scene: Scene, state: State): readonly Move[] {
  const board = thrownAt(scene);
  const throws =
    board === null || dartsOf(scene, state).length >= scene.throws
      ? []
      : board.rings.map((_, r): Move => ({ throw: { board: board.id, ring: r + 1 } }));
  const choices = (scene.options ?? []).map((option): Move => ({ choose: option }));
  return [...throws, ...choices];
}
