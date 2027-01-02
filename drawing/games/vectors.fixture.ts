// What the Node tests of the drawing of games share: the scene vectors with the states their
// sequences reach, a scene by its vector's name, a scene of the tests' own, a view of a scene after
// moves, with the trail the shell gives, what a view lays, and the widths a panel is tried at.
import { counted as games } from "../../kinds/games/index.ts";
import type { Move, State } from "../../kinds/games/kind.ts";
import type { Scene } from "../../kinds/games/scene.ts";
import { namedIn, PANEL, readBy, vectorsOf } from "../vectors.fixture.ts";
import type { Seen } from "./rounds.ts";
import type { Item, Over } from "./shown.ts";

/** The widths every vector is laid at: the phone's panel, a phone's whole width and the test host's. */
export const WIDTHS = [PANEL, 390, 640] as const;

/** Every vector of a game on one count whose scene the kind reads, with the states its sequences reach. */
export const vectors = vectorsOf(new URL("../../kinds/games/vectors/", import.meta.url), games);

/** The scene of a vector, by its file's name without the extension. */
export const named = (file: string): Scene => namedIn(vectors, file);

/** A scene of the tests' own, read by the kind. */
export const sceneOf = (input: unknown): Scene => readBy(games, input);

/** A view of a scene after moves from a state, its start where none is given. */
export function seenOf(scene: Scene, played: readonly Move[] = [], from?: State): Seen {
  const start = from ?? games.start(scene);
  const stages: { move: Move; state: State }[] = [];
  let state = start;
  for (const move of played) {
    const next = games.play(scene, state, move, { version: 0, seed: "0" });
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

/** How many figures and things a view lays whose look has every class named. */
export const laidWith = (items: readonly Item[], ...looks: readonly string[]): number =>
  items.filter((item) => {
    const { look } = "roomed" in item ? item.roomed : item;
    return looks.every((name) => look.split(" ").includes(name));
  }).length;

export { overlap, within } from "../boxes.fixture.ts";
export { PANEL };
