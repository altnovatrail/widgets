// The kind bars whole: things in groups and rows, of kind.ts, strips of amounts, of stripsKind.ts,
// or heads that bring points or take them away, of points.ts, told by the scene's root member, with
// one name, one schema and one pair of limits.
import { isObject } from "../../cores/json.js";
import type { Kind, Played } from "../../cores/kind.js";
import type { Move, Scene, State } from "./kind.js";
import {
  type PointsMove,
  type PointsScene,
  type PointsState,
  playPoints,
  pointsAsk,
  pointsMeet,
  pointsMoves,
  pointsStart,
  readPoints,
} from "./points.js";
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

/** A scene of any mode, with its state and its moves. */
export type AnyScene = Scene | StripsScene | PointsScene;
export type AnyState = State | StripsState | PointsState;
export type AnyMove = Move | StripsMove | PointsMove;

/** Whether a scene lays strips. */
export const isStrips = (scene: AnyScene): scene is StripsScene => "strips" in scene;
/** Whether a scene lays heads that bring points or take them away. */
export const isPoints = (scene: AnyScene): scene is PointsScene => "kinds" in scene;
/** Whether a scene lays things in groups or rows. */
export const isThings = (scene: AnyScene): scene is Scene => !isStrips(scene) && !isPoints(scene);

/** The moves one mode alone plays, by their names; take is either's of two, told by what it names. */
const ofThings = ["add", "grow", "move", "pair", "deal", "pack", "year"];
const ofStrips = ["cut", "write", "suppose"];
const ofPoints = ["swap"];

/** Whether a move is one of another mode's, an operation this scene does not play. */
function isForeign(scene: AnyScene, move: unknown): boolean {
  if (!isObject(move)) return false;
  const { take } = move;
  const names = (others: readonly string[]) => others.some((name) => Object.hasOwn(move, name));
  if (isPoints(scene)) return names([...ofThings, ...ofStrips, "take"]);
  const [others, member] = isStrips(scene) ? [ofThings, "from"] : [ofStrips, "bar"];
  return names([...others, ...ofPoints]) || (isObject(take) && Object.hasOwn(take, member));
}

const foreign: Played<never> = { ok: false, reason: "op-not-in-scene" };

/** The kind of things, the strips and the points as one kind, each call answered by the scene's mode. */
export function withModes(things: Kind<Scene, State, Move>): Kind<AnyScene, AnyState, AnyMove> {
  const { limit, workLimit } = things;
  return {
    limit,
    workLimit,
    read: (input) => {
      if (isObject(input) && input.strips !== undefined) return readStrips(input);
      if (isObject(input) && input.points !== undefined) return readPoints(input);
      return things.read(input);
    },
    start: (scene) => {
      if (isStrips(scene)) return stripsStart(scene);
      return isPoints(scene) ? pointsStart(scene) : things.start(scene);
    },
    play: (scene, state, move, at) => {
      if (isForeign(scene, move)) return foreign;
      if (isStrips(scene)) return playStrips(scene, state as StripsState, move as StripsMove);
      if (isPoints(scene)) return playPoints(scene, state as PointsState, move as PointsMove);
      return things.play(scene, state as State, move as Move, at);
    },
    moves: (scene, state) => {
      if (isStrips(scene)) return stripsMoves(scene);
      return isPoints(scene) ? pointsMoves(scene) : things.moves(scene, state as State);
    },
    graphState: (scene, state) =>
      isStrips(scene) ? stripsGraphState(scene, state as StripsState) : state,
    hasGoal: (scene) => scene.goal !== null,
    meets: (scene, state) => {
      if (isStrips(scene)) return stripsMeet(scene, state as StripsState);
      if (isPoints(scene)) return pointsMeet(scene, state as PointsState);
      return things.meets(scene, state as State);
    },
    asks: (scene) => {
      if (isStrips(scene)) return stripsAsk(scene);
      if (isPoints(scene)) return pointsAsk(scene);
      return things.asks?.(scene) ?? { key: "fewest" };
    },
  };
}
