// The kind bars whole: things in groups and rows, of kind.ts, or strips of amounts, of
// stripsKind.ts, told by the scene's root member, with one name, one schema and one pair of limits.
import { isObject } from "../../cores/json.js";
import type { Kind, Played } from "../../cores/kind.js";
import type { Move, Scene, State } from "./kind.js";
import {
  playStrips,
  readStrips,
  type StripsMove,
  type StripsScene,
  type StripsState,
  stripsAsk,
  stripsGraphState,
  stripsMeet,
  stripsMoves,
  stripsStart,
} from "./stripsKind.js";

/** A scene of either mode, with its state and its moves. */
export type AnyScene = Scene | StripsScene;
export type AnyState = State | StripsState;
export type AnyMove = Move | StripsMove;

/** Whether a scene lays strips. */
export const isStrips = (scene: AnyScene): scene is StripsScene => "strips" in scene;

/** The moves one mode alone plays, by their names; take is either's, told by what it names. */
const ofThings = ["add", "grow", "move", "pair", "deal", "pack", "year"];
const ofStrips = ["cut", "write", "suppose"];

/** Whether a move is one of the other mode's, an operation this scene does not play. */
function isForeign(scene: AnyScene, move: unknown): boolean {
  if (!isObject(move)) return false;
  const { take } = move;
  const [others, member] = isStrips(scene) ? [ofThings, "from"] : [ofStrips, "bar"];
  return (
    others.some((name) => Object.hasOwn(move, name)) ||
    (isObject(take) && Object.hasOwn(take, member))
  );
}

const foreign: Played<never> = { ok: false, reason: "op-not-in-scene" };

/** The kind of things and the strips as one kind, each call answered by the scene's mode. */
export function withStrips(things: Kind<Scene, State, Move>): Kind<AnyScene, AnyState, AnyMove> {
  const { limit, workLimit } = things;
  return {
    limit,
    workLimit,
    read: (input) =>
      isObject(input) && input.strips !== undefined ? readStrips(input) : things.read(input),
    start: (scene) => (isStrips(scene) ? stripsStart(scene) : things.start(scene)),
    play: (scene, state, move, at) => {
      if (isForeign(scene, move)) return foreign;
      return isStrips(scene)
        ? playStrips(scene, state as StripsState, move as StripsMove)
        : things.play(scene, state as State, move as Move, at);
    },
    moves: (scene, state) =>
      isStrips(scene) ? stripsMoves(scene) : things.moves(scene, state as State),
    graphState: (scene, state) =>
      isStrips(scene) ? stripsGraphState(scene, state as StripsState) : state,
    hasGoal: (scene) => scene.goal !== null,
    meets: (scene, state) =>
      isStrips(scene)
        ? stripsMeet(scene, state as StripsState)
        : things.meets(scene, state as State),
    asks: (scene) =>
      isStrips(scene) ? stripsAsk(scene) : (things.asks?.(scene) ?? { key: "fewest" }),
  };
}
