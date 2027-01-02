// What the Node tests of the drawing of moves share: the scene vectors with the states their
// sequences reach, a scene by its vector's name, a scene of the tests' own, a view of a scene after
// moves, with the trail the shell gives, what a view lays, and the widths a panel is tried at.
import { moves } from "../../kinds/moves/index.ts";
import type { Move, State } from "../../kinds/moves/kind.ts";
import type {
  BoardScene,
  BoatScene,
  CountersScene,
  DaysScene,
  JugScene,
  RoadScene,
  Scene,
  StreamScene,
  ThingsScene,
  TrainScene,
} from "../../kinds/moves/scene.ts";
import type { Solved } from "../../shell/widget.ts";
import { namedIn, PANEL, readBy, vectorsOf } from "../vectors.fixture.ts";
import type { Item, Over } from "./items.ts";
import type { Seen } from "./rows.ts";

/**
 * The widths every vector is laid at: the phone's panel, a phone's whole width and the test host's.
 */
export const WIDTHS = [PANEL, 390, 640] as const;

const folder = new URL("../../kinds/moves/vectors/", import.meta.url);

/** Every vector whose scene the kind reads, with the states its sequences reach. */
export const vectors = vectorsOf(folder, moves);

/** The scene of a vector, by its file's name without the extension. */
export const named = (file: string): Scene => namedIn(vectors, file);

/** A scene of a mode, or a failure where it is of another. */
function inMode<Mode extends Scene["mode"]>(
  scene: Scene,
  ...modes: readonly Mode[]
): Extract<Scene, { mode: Mode }> {
  if (!modes.some((mode) => mode === scene.mode)) throw new Error(`a scene of ${scene.mode}`);
  return scene as Extract<Scene, { mode: Mode }>;
}

/** The scene of a vector of jugs or of a road; of a river; of things turned over; and of a train. */
export const plain = (file: string): JugScene | RoadScene => inMode(named(file), "jugs", "road");
export const river = (file: string): BoatScene => inMode(named(file), "boat");
export const row = (file: string): ThingsScene => inMode(named(file), "things");
export const rail = (file: string): TrainScene => inMode(named(file), "train");

/** The scene of a vector of a board of numbers. */
export const numbers = (file: string): BoardScene => inMode(named(file), "board");

/** The scene of a vector of beads, of two days, and of a river with its stream. */
export const beads = (file: string): CountersScene => inMode(named(file), "counters");
export const days = (file: string): DaysScene => inMode(named(file), "days");
export const stream = (file: string): StreamScene => inMode(named(file), "stream");

/** A scene of the tests' own, read by the kind. */
export const sceneOf = (input: unknown): Scene => readBy(moves, input);

/** A scene of jugs or of a road of the tests' own. */
export const plainOf = (input: unknown): JugScene | RoadScene =>
  inMode(sceneOf(input), "jugs", "road");

/** A view of a scene after moves from a state, its start where none is given. */
export function seenOf<S extends Scene>(
  scene: S,
  played: readonly Move[] = [],
  from?: State,
): Seen & { readonly scene: S } {
  const start = from ?? moves.start(scene);
  const stages: { move: Move; state: State }[] = [];
  let state = start;
  for (const move of played) {
    const next = moves.play(scene, state, move, { version: 0, seed: "0" });
    if (!next.ok) throw new Error(`${JSON.stringify(move)}: ${next.reason}`);
    state = next.state;
    stages.push({ move, state });
  }
  return { scene, state, trail: { from: start, moves: stages } };
}

/** What a view is laid with where nothing is hidden, shown or moving. */
export const PLAIN: Over = { lang: "en", hidden: new Set() };

/** The texts among what a view lays whose look has a class, in their order. */
export const textsOf = (items: readonly Item[], look: string): string[] =>
  items.flatMap((item) => {
    const drawn = "roomed" in item ? item.roomed : item;
    if (!("el" in drawn) || drawn.el !== "text") return [];
    return drawn.look.split(" ").includes(look) ? [drawn.text] : [];
  });

/** The solver's answer where a test asks for none. */
export const noSolver = (): Solved<State, Move> => {
  throw new Error("the solver is not asked");
};

export { overlap, within } from "../boxes.fixture.ts";
export { PANEL };
