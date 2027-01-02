// The kind cards whole: cards in groups and circles, of kind.ts, or a mode with a root member of its
// own — number cards laid in heaps, of heaps.ts, digits picked with no order, of set.ts, or digits
// laid in the places of a date or a time, of places.ts —, with one name, one schema and one pair of
// limits. A mode is a line of the table: the moves it plays and its rules.
import { isObject } from "../../cores/json.js";
import type { Json, Kind, Played } from "../../cores/kind.js";
import {
  type HeapsMove,
  type HeapsScene,
  type HeapsState,
  heapsAsk,
  heapsGraphState,
  heapsMeet,
  heapsMoves,
  heapsStart,
  playHeaps,
  readHeaps,
} from "./heaps.js";
import type { Move, Scene, State } from "./kind.js";
import {
  type PlacesMove,
  type PlacesScene,
  type PlacesState,
  placesAsk,
  placesGraphState,
  placesMeet,
  placesMoves,
  placesStart,
  playPlaces,
  readPlaces,
} from "./places.js";
import {
  playSet,
  readSet,
  type SetMove,
  type SetScene,
  type SetState,
  setAsk,
  setGraphState,
  setMeets,
  setMoves,
  setStart,
} from "./set.js";

/** A scene of a mode with a root member of its own, with its state and its moves. */
export type ModeScene = HeapsScene | SetScene | PlacesScene;
export type ModeState = HeapsState | SetState | PlacesState;
export type ModeMove = HeapsMove | SetMove | PlacesMove;
/** A scene of any mode, with its state and its moves. */
export type AnyScene = Scene | ModeScene;
export type AnyState = State | ModeState;
export type AnyMove = Move | ModeMove;

/** The modes with a root member of their own, by it. */
export type ModeName = ModeScene["mode"];

/** The rules of a mode, as the kind has them. */
type Rules<S, T extends Json, M extends Json> = Pick<
  Kind<S, T, M>,
  "read" | "start" | "play" | "moves" | "graphState" | "meets"
> &
  Required<Pick<Kind<S, T, M>, "asks">>;

interface Mode {
  readonly plays: readonly string[];
  readonly rules: Rules<AnyScene, AnyState, AnyMove>;
}

// The table holds every mode's rules by one type: each is called on its own scene alone, which
// modeOf tells.
const mode = <S extends AnyScene, T extends AnyState, M extends AnyMove>(
  plays: readonly string[],
  rules: Rules<S, T, M>,
): Mode => ({ plays, rules: rules as unknown as Mode["rules"] });

const modes: Readonly<Record<ModeName, Mode>> = {
  heaps: mode<HeapsScene, HeapsState, HeapsMove>(["write", "put", "choose", "aside"], {
    read: readHeaps,
    start: heapsStart,
    play: playHeaps,
    moves: heapsMoves,
    graphState: heapsGraphState,
    meets: heapsMeet,
    asks: heapsAsk,
  }),
  set: mode<SetScene, SetState, SetMove>(["pick", "keep", "orders", "without"], {
    read: readSet,
    start: setStart,
    play: playSet,
    moves: setMoves,
    graphState: setGraphState,
    meets: setMeets,
    asks: setAsk,
  }),
  places: mode<PlacesScene, PlacesState, PlacesMove>(["lay", "back", "keep", "guess"], {
    read: readPlaces,
    start: placesStart,
    play: playPlaces,
    moves: placesMoves,
    graphState: placesGraphState,
    meets: placesMeet,
    asks: placesAsk,
  }),
};

const modeNames = Object.keys(modes) as readonly ModeName[];

/** The moves of cards in groups and circles. */
const ofThings = ["choose", "count", "place", "turn", "try", "fill", "miss", "suppose"];

/** The mode of a scene, or null for cards in groups and circles. */
export const modeOf = (scene: AnyScene): ModeName | null => ("mode" in scene ? scene.mode : null);

/** Every move some mode plays, by its name. */
const everyMove = [...new Set([...ofThings, ...modeNames.flatMap((name) => modes[name].plays)])];

const foreign: Played<never> = { ok: false, reason: "op-not-in-scene" };

/** The kind of cards in groups and every mode as one kind, each call answered by the scene's mode. */
export function withModes(things: Kind<Scene, State, Move>): Kind<AnyScene, AnyState, AnyMove> {
  const { limit, workLimit } = things;
  const own = mode<Scene, State, Move>(ofThings, {
    read: (input) => things.read(input),
    start: (scene) => things.start(scene),
    play: (scene, state, move, at) => things.play(scene, state, move, at),
    moves: (scene, state) => things.moves(scene, state),
    graphState: (scene, state) => things.graphState?.(scene, state) ?? state,
    meets: (scene, state) => things.meets(scene, state),
    asks: (scene) => things.asks?.(scene) ?? { key: "fewest" },
  });
  const of = (name: ModeName | null): Mode => (name === null ? own : modes[name]);
  const rules = (scene: AnyScene) => of(modeOf(scene)).rules;
  /** Whether a move is one of another mode's alone, an operation this scene does not play. */
  const isForeign = (scene: AnyScene, move: unknown): boolean => {
    const { plays } = of(modeOf(scene));
    return (
      isObject(move) && everyMove.some((name) => Object.hasOwn(move, name) && !plays.includes(name))
    );
  };
  return {
    limit,
    workLimit,
    read: (input) => {
      const given = isObject(input) ? modeNames.find((name) => input[name] !== undefined) : null;
      return of(given ?? null).rules.read(input);
    },
    start: (scene) => rules(scene).start(scene),
    play: (scene, state, move, at) =>
      isForeign(scene, move) ? foreign : rules(scene).play(scene, state, move, at),
    moves: (scene, state) => rules(scene).moves(scene, state),
    graphState: (scene, state) => rules(scene).graphState?.(scene, state) ?? state,
    hasGoal: (scene) => scene.goal !== null,
    meets: (scene, state) => rules(scene).meets(scene, state),
    asks: (scene) => rules(scene).asks(scene),
  };
}
