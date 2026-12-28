// The kind boxes whole: a bag with a box for each colour, of kind.ts, things shared out among boxes,
// of spread.ts, or a total laid in heaps no two of which are alike, of heaps.ts, told by the
// scene's root member, with one name, one schema and one pair of limits.
import { isObject } from "../../cores/json.js";
import type { Kind, Played } from "../../cores/kind.js";
import {
  type HeapsMove,
  type HeapsScene,
  type HeapsState,
  heapsAsk,
  heapsMeet,
  heapsMovesFrom,
  heapsStart,
  playHeaps,
  readHeaps,
} from "./heaps.js";
import type { Move, Scene, State } from "./kind.js";
import {
  playSpread,
  readSpread,
  type SpreadMove,
  type SpreadScene,
  type SpreadState,
  spreadAsk,
  spreadMeets,
  spreadMovesFrom,
  spreadStart,
} from "./spread.js";

/** A scene of any mode, with its state and its moves. */
export type AnyScene = Scene | SpreadScene | HeapsScene;
export type AnyState = State | SpreadState | HeapsState;
export type AnyMove = Move | SpreadMove | HeapsMove;

/** Whether a scene shares things out among boxes. */
export const isSpread = (scene: AnyScene): scene is SpreadScene =>
  "mode" in scene && scene.mode === "spread";
/** Whether a scene lays a total in heaps. */
export const isHeaps = (scene: AnyScene): scene is HeapsScene =>
  "mode" in scene && scene.mode === "heaps";
/** Whether a scene lays a bag. */
export const isBag = (scene: AnyScene): scene is Scene => !("mode" in scene);

/** Every move of the kind but a tap on an option, which each mode's is, and the modes that play it. */
const playedBy: Readonly<Record<string, readonly ("bag" | "spread" | "heaps")[]>> = {
  out: ["bag"],
  draw: ["bag"],
  round: ["spread"],
  put: ["spread"],
  give: ["heaps"],
  take: ["heaps"],
  suppose: ["spread", "heaps"],
};

/** Whether a move is another mode's alone, an operation this scene does not play. */
function isForeign(scene: AnyScene, move: unknown): boolean {
  if (!isObject(move)) return false;
  const [name, ...others] = Object.keys(move);
  const modes = name === undefined || !Object.hasOwn(playedBy, name) ? undefined : playedBy[name];
  return others.length === 0 && modes?.includes("mode" in scene ? scene.mode : "bag") === false;
}

const foreign: Played<never> = { ok: false, reason: "op-not-in-scene" };

/** The bag, the things shared out and the heaps as one kind, each call answered by the scene's mode. */
export function withModes(bag: Kind<Scene, State, Move>): Kind<AnyScene, AnyState, AnyMove> {
  const { limit, workLimit } = bag;
  return {
    limit,
    workLimit,
    read: (input) => {
      if (isObject(input) && input.spread !== undefined) return readSpread(input);
      if (isObject(input) && input.heaps !== undefined) return readHeaps(input);
      return bag.read(input);
    },
    start: (scene) => {
      if (isSpread(scene)) return spreadStart(scene);
      return isHeaps(scene) ? heapsStart(scene) : bag.start(scene);
    },
    play: (scene, state, move, at) => {
      if (isForeign(scene, move)) return foreign;
      if (isSpread(scene)) return playSpread(scene, state as SpreadState, move as SpreadMove);
      if (isHeaps(scene)) return playHeaps(scene, state as HeapsState, move as HeapsMove);
      return bag.play(scene, state as State, move as Move, at);
    },
    moves: (scene, state) => {
      if (isSpread(scene)) return spreadMovesFrom(scene, state as SpreadState);
      if (isHeaps(scene)) return heapsMovesFrom(scene, state as HeapsState);
      return bag.moves(scene, state as State);
    },
    hasGoal: (scene) => scene.goal !== null,
    meets: (scene, state) => {
      if (isSpread(scene)) return spreadMeets(scene, state as SpreadState);
      if (isHeaps(scene)) return heapsMeet(scene, state as HeapsState);
      return bag.meets(scene, state as State);
    },
    asks: (scene) => {
      if (isSpread(scene)) return spreadAsk(scene);
      if (isHeaps(scene)) return heapsAsk(scene);
      return bag.asks?.(scene) ?? { key: "fewest" };
    },
  };
}
