// The kind games whole: a game on one count, of kind.ts — a heap, two heaps or a strip —, or on
// places, of placesKind.ts, by the scene's member `places`; with one name, one schema and one pair
// of limits.
import { isObject } from "../../cores/json.js";
import type { Kind, Played } from "../../cores/kind.js";
import type { Move, Scene, State } from "./kind.js";
import {
  type PlacesMove,
  type PlacesState,
  placesAsk,
  placesGraphState,
  placesMeet,
  placesMoves,
  placesStart,
  playPlaces,
} from "./placesKind.js";
import { type PlacesScene, readPlacesScene } from "./placesScene.js";

/** A scene on either, with its state and its moves. */
export type AnyScene = Scene | PlacesScene;
export type AnyState = State | PlacesState;
export type AnyMove = Move | PlacesMove;

/** Whether a scene is one of places. */
export const isPlaces = (scene: AnyScene): scene is PlacesScene => "mode" in scene;

/** The moves each of the two plays; the opponent's own turn is of both. */
const ofCounts = ["take", "mark", "suppose"];
const ofPlaces = ["cover", "partner"];

const foreign: Played<never> = { ok: false, reason: "op-not-in-scene" };

/** The game on one count and the game on places as one kind, each call answered by the scene's own. */
export function withPlaces(counted: Kind<Scene, State, Move>): Kind<AnyScene, AnyState, AnyMove> {
  return {
    limit: counted.limit,
    workLimit: counted.workLimit,
    read: (input) =>
      isObject(input) && Object.hasOwn(input, "places")
        ? readPlacesScene(input)
        : counted.read(input),
    start: (scene) => (isPlaces(scene) ? placesStart(scene) : counted.start(scene)),
    play(scene, state, move, at) {
      const others = isPlaces(scene) ? ofCounts : ofPlaces;
      if (isObject(move) && others.some((name) => Object.hasOwn(move, name))) return foreign;
      return isPlaces(scene)
        ? playPlaces(scene, state as PlacesState, move as PlacesMove)
        : counted.play(scene, state as State, move as Move, at);
    },
    moves: (scene, state) =>
      isPlaces(scene)
        ? placesMoves(scene, state as PlacesState)
        : counted.moves(scene, state as State),
    graphState: (scene, state) =>
      isPlaces(scene)
        ? placesGraphState(scene, state as PlacesState)
        : (counted.graphState?.(scene, state as State) ?? state),
    hasGoal: (scene) => scene.goal !== null,
    meets: (scene, state) =>
      isPlaces(scene)
        ? placesMeet(scene, state as PlacesState)
        : counted.meets(scene, state as State),
    asks: (scene) =>
      isPlaces(scene) ? placesAsk(scene) : (counted.asks?.(scene) ?? { key: "fewest" }),
  };
}
