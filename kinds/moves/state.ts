// What every mode of moves shares of a state and of a move: their forms, the ways laid, and what a
// mode of its own file gives the kind. A state holds the numbers alone, never the log.
import { isObject } from "../../cores/json.js";
import type { Ask, Played } from "../../cores/kind.js";
import type { Left, Wiped } from "./board.js";
import type { Aboard, Bank } from "./boat.js";
import type { Changed, CountersScene, Rest } from "./countersScene.js";
import type { Water } from "./jugs.js";
import type { BoardScene, BoatScene, JugScene, Scene, ThingsScene } from "./scene.js";
import type { ViewFrom } from "./stream.js";
import type { Turned } from "./things.js";

/**
 * On jugs, what each holds by its ID; on a road, how many minutes have run; on a road or of a
 * train with a riddle's row, the number chosen alone, null for none; on a river, how many riders of
 * each sort are on the far bank, by its ID, and the bank the boat is at; of things turned over, how
 * many stand up; of a train, how many seconds it has gone; of a board, the numbers left, from the
 * least; of beads how many there are of each colour, by its name, and the rest written under each
 * gap, null for none yet; of two days, how many of the car's minutes short of the school they meet;
 * of a river with its stream the minutes run and from where it is seen; and on a river whose riders
 * are told by their minutes, how many have gone by. On two ways those laid too, in the order laid.
 */
export type State = {
  readonly holds?: { readonly [jug: string]: number };
  readonly laid?: readonly string[];
  readonly minute?: number;
  readonly chosen?: number | null;
  readonly far?: { readonly [rider: string]: number };
  readonly boat?: Bank;
  readonly up?: number;
  readonly second?: number;
  readonly board?: Left;
  readonly beads?: { readonly [color: string]: number };
  readonly rests?: readonly (number | null)[];
  readonly meet?: number;
  readonly view?: ViewFrom;
  readonly minutes?: number;
};

/**
 * A move of water; a way of the scene laid whole, by its ID; so many minutes run; a number of the
 * riddle's row chosen, the one chosen let go; the boat taken over with so many of each sort aboard;
 * so many things turned over, of those that stood up and of those that did not; so many seconds
 * run; two numbers of a board wiped, their difference written; two beads of two colours changed for
 * those of the third, and the rest of a gap written; the place two meet on a road moved to so many
 * minutes short of its end; or a river seen from the bank or from the water.
 */
export type Move =
  | Water
  | { readonly lay: string }
  | { readonly minute: number }
  | { readonly choose: number }
  | { readonly cross: Aboard }
  | { readonly turn: Turned }
  | { readonly second: number }
  | { readonly wipe: Wiped }
  | { readonly change: Changed }
  | { readonly rest: Rest }
  | { readonly meet: number }
  | { readonly view: ViewFrom };

/** A scene that may tell two ways, each laid whole. */
export type Told = JugScene | BoatScene | ThingsScene | BoardScene | CountersScene;

/** A scene that may lay a riddle's row of numbers. */
type Guessing = { readonly box: readonly number[] | null };

export const refuse = (reason: string): Played<State> => ({ ok: false, reason });

/** The ways laid at a state, in the order laid: each a way of the scene, once. */
export function laidOf(scene: Told, state: State): readonly string[] {
  const laid: unknown = isObject(state) ? state.laid : undefined;
  if (!Array.isArray(laid)) return [];
  const known = (scene.ways ?? []).filter(({ id }) => laid.includes(id)).length;
  return known === laid.length ? (laid as readonly string[]) : [];
}

/** The number a state holds chosen; one no number of the row counts as none. */
export function chosenOf({ box }: Guessing, state: State): number | null {
  const chosen: unknown = isObject(state) ? state.chosen : undefined;
  return typeof chosen === "number" && box?.includes(chosen) === true ? chosen : null;
}

/** A number of a riddle's row chosen; the one chosen is let go. */
export function choose(scene: Guessing, state: State, n: unknown): Played<State> {
  if (typeof n !== "number") return refuse("not-a-move");
  if (scene.box === null) return refuse("op-not-in-scene");
  if (!scene.box.includes(n)) return refuse("no-number");
  return { ok: true, state: { chosen: chosenOf(scene, state) === n ? null : n } };
}

/** The rules of a mode whose scenes have a file of their own for them. */
export interface Rules<S extends Scene> {
  start(scene: S): State;
  play(scene: S, state: State, move: Readonly<Record<string, unknown>>): Played<State>;
  /** The moves of the learner's own from a state, but for a way laid. */
  moves(scene: S, state: State): readonly Move[];
  meets(scene: S, state: State): boolean;
  asks(scene: S): Ask<State>;
}
