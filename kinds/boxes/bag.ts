// The bag's game against the child, on the core of games: the one move a draw of a ball without
// looking, the bag's answers each colour still in it in the scene's order, by which a tie is
// broken, and the goal what the child wants on the table. A ball the child takes out by a tap is
// no move of the game: the child picks its colour. The bag gives a draw and the solver's showings
// the colours it answers with, and the goal sure its key.
import {
  type Game,
  type GameGraph,
  gameGraph,
  gameKey,
  gameLimits,
  line,
  reply,
} from "../../cores/games.js";
import type { GameKey } from "../../cores/kind.js";
import { type BallName, ballName, type Color, namedBall, type Scene, type Want } from "./scene.js";

/** How many balls of each name are out, in the scene's order, none out left out. */
export type Out = { readonly [ball: string]: number };

/** The one move of the bag's game: a ball drawn without looking. */
export type Draw = { readonly draw: 1 };

const one: Draw = { draw: 1 };

/** The balls out in all. */
export const taken = (out: ReadonlyMap<BallName, number>): number =>
  [...out.values()].reduce((sum, count) => sum + count, 0);

/** How many balls of a colour are out, its left and right ones together. */
const outOfColor = (out: ReadonlyMap<BallName, number>, color: Color): number =>
  [...out].reduce((sum, [ball, n]) => sum + (namedBall(ball).color === color ? n : 0), 0);

/** Whether the table holds what the child wants. */
export function holds(want: Want, out: ReadonlyMap<BallName, number>): boolean {
  if ("all" in want) return want.all.every(({ k, of }) => outOfColor(out, of) >= k);
  const colors = [...out.keys()].map((ball) => namedBall(ball).color);
  if ("pair" in want) {
    const some = (color: Color, hand: "left" | "right") =>
      (out.get(ballName({ color, hand })) ?? 0) > 0;
    return (want.pair === null ? colors : [want.pair]).some(
      (color) => some(color, "left") && some(color, "right"),
    );
  }
  if (want.of !== null) return outOfColor(out, want.of) >= want.k;
  return colors.some((color) => outOfColor(out, color) >= want.k);
}

/** The table as JSON, in the scene's order, balls with none out left out. */
export function tableOf(scene: Scene, out: ReadonlyMap<BallName, number>): Out {
  const table: Record<string, number> = {};
  for (const ball of scene.balls) {
    const name = ballName(ball);
    const count = out.get(name) ?? 0;
    if (count > 0) table[name] = count;
  }
  return table;
}

const counts = (table: Out): ReadonlyMap<BallName, number> => new Map(Object.entries(table));

function bagGame(scene: Scene, want: Want): Game<Out, Draw> {
  return {
    moves: () => [one],
    answers: (state) =>
      scene.balls
        .filter((ball) => (state[ballName(ball)] ?? 0) < ball.count)
        .map((ball) => {
          const name = ballName(ball);
          const out = new Map(counts(state));
          out.set(name, (out.get(name) ?? 0) + 1);
          return { answer: name, state: tableOf(scene, out) };
        }),
    meets: (state) => holds(want, counts(state)),
  };
}

// A scene's game is laid once, at the first draw or proof that asks it.
const graphs = new WeakMap<Scene, GameGraph<Out, Draw> | null>();

/**
 * The bag's game graph from an empty table, against what the scene's goal wants, within the core's
 * limits; null on a scene with no goal, and where the game passes them, which no bag the schema
 * takes does.
 */
export function bagGraph(scene: Scene): GameGraph<Out, Draw> | null {
  let graph = graphs.get(scene);
  if (graph === undefined) {
    const want = scene.goal?.want;
    if (want === undefined) return null;
    const result = gameGraph(bagGame(scene, want), {}, gameLimits);
    graph = result.ok ? result.graph : null;
    graphs.set(scene, graph);
  }
  return graph;
}

/**
 * The table once the bag has given n balls one after another, each the colour that keeps what is
 * wanted farthest away, the first in the scene's order on a tie; null where the bag has fewer than
 * n balls left or no game, as bagGraph.
 */
export function drawn(
  scene: Scene,
  out: ReadonlyMap<BallName, number>,
  n: number,
): ReadonlyMap<BallName, number> | null {
  const graph = bagGraph(scene);
  if (graph === null) return null;
  let table = tableOf(scene, out);
  for (let i = 0; i < n; i++) {
    const answer = reply(graph, table, one);
    if (answer === undefined) return null;
    table = answer.state;
  }
  return counts(table);
}

/**
 * The balls the bag gives, by their names, from the table now until it holds what is wanted, on the unluckiest
 * line, the last the ball that must help; none where it holds it already; "unreachable" where the
 * bag can keep it away to the last ball; null where there is no game, as bagGraph.
 */
export function bagLine(
  scene: Scene,
  out: ReadonlyMap<BallName, number>,
): readonly BallName[] | "unreachable" | null {
  const graph = bagGraph(scene);
  if (graph === null) return null;
  const found = line(graph, tableOf(scene, out));
  return found === undefined ? "unreachable" : found.steps.map((step) => step.answer as BallName);
}

/** The key of sure: the value of the bag's game from an empty table, its end a state of the kind. */
export function sureKey<State>(
  scene: Scene,
  stateOf: (out: ReadonlyMap<BallName, number>) => State,
): GameKey<State> {
  const graph = bagGraph(scene);
  return graph === null
    ? { undecided: "limit" }
    : gameKey(graph, (table) => stateOf(counts(table)));
}
