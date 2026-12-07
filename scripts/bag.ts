// A bag of balls as a game of the core of games, for the measurement of the core and its tests: balls
// of a few colours drawn one at a time without looking, the bag giving the colour the child least
// wants. The state is how many of each colour are out, the colours in the bag's order, a colour with
// none out left out. It is the game a kind of bags gives the core, kept here so that the core's limits
// are measured before any kind stands on it; a page bundles this module with the core it imports.
// The core's own tests prove their keys, lines and ties on it: a change of its answers' order or
// of a goal changes what they hold.
import type { Game } from "../cores/games.ts";

export { gameGraph, gameLimits, gameProof, reply } from "../cores/games.ts";

/**
 * What the child wants: k balls of the colour named, or of one colour, any; one of each colour named;
 * or balls of n colours, whichever.
 */
export type BagGoal =
  | { readonly k: number; readonly of?: string }
  | { readonly each: readonly string[] }
  | { readonly different: number };

/** A bag: each colour and how many balls of it, in the bag's order, and the goal. */
export interface Bag {
  readonly balls: readonly (readonly [string, number])[];
  readonly goal: BagGoal;
}

/** How many balls of each colour are out. */
export type Out = { readonly [colour: string]: number };

/** The one move of the game: a ball drawn. */
export type Draw = { readonly draw: 1 };

export const draw: Draw = { draw: 1 };

/** The bag's game: its one move, the colours left as the bag's answers, and its goal. */
export function bagGame(bag: Bag): Game<Out, Draw> {
  const { balls, goal } = bag;
  return {
    moves: () => [draw],
    answers: (state) =>
      balls
        .filter(([colour, count]) => (state[colour] ?? 0) < count)
        .map(([colour]) => ({
          answer: colour,
          state: Object.fromEntries(
            balls
              .map(([c]): [string, number] => [c, (state[c] ?? 0) + (c === colour ? 1 : 0)])
              .filter(([, n]) => n > 0),
          ),
        })),
    meets: (state) => {
      if ("each" in goal) {
        return goal.each.every((colour) => (state[colour] ?? 0) > 0);
      }
      if ("different" in goal) {
        return Object.keys(state).length >= goal.different;
      }
      const counts = goal.of === undefined ? Object.values(state) : [state[goal.of] ?? 0];
      return counts.some((n) => n >= goal.k);
    },
  };
}
