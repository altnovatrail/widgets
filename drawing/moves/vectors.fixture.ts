// What the Node tests of the drawing of moves share: the scene vectors with the states their
// sequences reach, a scene by its vector's name, a scene of the tests' own, a view of a scene after
// moves, with the trail the shell gives, what a view lays, and the widths a panel is tried at.
import { moves } from "../../kinds/moves/index.ts";
import type { Move, State } from "../../kinds/moves/kind.ts";
import type { Scene } from "../../kinds/moves/scene.ts";
import type { Solved } from "../../shell/widget.ts";
import { namedIn, PANEL, readBy, vectorsOf } from "../vectors.fixture.ts";
import type { Seen } from "./rows.ts";
import type { Item, Over } from "./shown.ts";

/** The widths every vector is laid at: the phone's panel, a phone's whole width and the test host's. */
export const WIDTHS = [PANEL, 390, 640] as const;

const folder = new URL("../../kinds/moves/vectors/", import.meta.url);

/** Every vector whose scene the kind reads, with the states its sequences reach. */
export const vectors = vectorsOf(folder, moves);

/** The scene of a vector, by its file's name without the extension. */
export const named = (file: string): Scene => namedIn(vectors, file);

/** A scene of the tests' own, read by the kind. */
export const sceneOf = (input: unknown): Scene => readBy(moves, input);

/** A view of a scene after moves from a state, its start where none is given. */
export function seenOf(scene: Scene, played: readonly Move[] = [], from?: State): Seen {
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
