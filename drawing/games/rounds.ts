// The takes made and the log they are written into, worked out with no DOM from the way the learner
// came, which the shell gives as a view's trail: every take of either player in its order, and the
// rounds, a column each — what the learner took and what it left, what the opponent took and what
// that left; a game the opponent begins opens with a round without the learner's take. The answer's
// takes may follow those made.
import { after, type Ply, type Turn } from "../../kinds/games/game.js";
import { type Move, pliesOf, positionOf, type State } from "../../kinds/games/kind.js";
import type { Scene } from "../../kinds/games/scene.js";
import type { Trail, View } from "../../shell/widget.js";

export type Seen = Pick<View<Scene, State, Move>, "scene" | "state"> & {
  readonly trail?: Trail<State, Move> | undefined;
};

/** Every take that led to a state from where its trail starts; none for a state alone. */
export function made({ scene, trail }: Pick<Seen, "scene" | "trail">): readonly Ply[] {
  const plies: Ply[] = [];
  let position = positionOf(scene, trail?.from ?? {});
  for (const { move } of trail?.moves ?? []) {
    const played = pliesOf(scene, position, move);
    plies.push(...played);
    const last = played.at(-1);
    if (last !== undefined) position = after(last);
  }
  return plies;
}

/** A take in the log: it, and whether it was made or the answer shows it. */
export interface Entry {
  readonly ply: Ply;
  readonly shown: boolean;
}

/** A round: the take of each of the two, none where it was not made. */
export type Round = { readonly [who in Turn]?: Entry };

/** The rounds of takes, those made first, then the answer's: the learner's take opens one. */
export function roundsOf(plies: readonly Ply[], answer: readonly Ply[] = []): readonly Round[] {
  const all = [
    ...plies.map((ply): Entry => ({ ply, shown: false })),
    ...answer.map((ply): Entry => ({ ply, shown: true })),
  ];
  const rounds: Round[] = [];
  for (const entry of all) {
    const { who } = entry.ply;
    const last = rounds.at(-1);
    if (who === "child" || last === undefined) rounds.push({ [who]: entry });
    else rounds[rounds.length - 1] = { ...last, other: entry };
  }
  return rounds;
}

/**
 * The rounds a log with room for so many shows once they are more: the last of them, or, with an
 * answer among them, those from the round it begins in, since its first take is the one to make now.
 */
export function inSight(rounds: readonly Round[], most: number): readonly Round[] {
  const last = Math.max(0, rounds.length - most);
  const answer = rounds.findIndex(
    ({ child, other }) => child?.shown === true || other?.shown === true,
  );
  const from = answer < 0 ? last : Math.min(last, answer);
  return rounds.slice(from, from + most);
}
