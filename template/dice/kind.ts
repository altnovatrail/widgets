// The rules of the test host's kind that draws at random: a die rolled at each move, its face from
// the place of the widget's seed that the move's version names. No kind of the package draws at
// random yet, so the test host holds the seed in the engines on this one; it is never released.
import type { Kind } from "../../cores/kind.js";
import { placeAt } from "../../cores/random.js";

/** A die of so many faces. */
export interface Scene {
  readonly faces: number;
}

/** The faces rolled so far, the first first. */
export type State = { readonly rolls: readonly number[] };

/** The one move: a roll. */
export type Move = { readonly roll: { readonly [name: string]: never } };

/** The most faces a die may have. */
export const MOST_FACES = 100;

export const dice: Kind<Scene, State, Move> = {
  // It has no goal, so no graph is ever built.
  limit: 1,
  workLimit: 1,
  read(input) {
    const faces = (input as { faces?: unknown } | null)?.faces;
    if (
      typeof input !== "object" ||
      input === null ||
      Array.isArray(input) ||
      Object.keys(input).some((name) => name !== "faces")
    ) {
      return { ok: false, errors: [{ path: "", message: "a scene is an object of faces alone" }] };
    }
    if (!Number.isSafeInteger(faces) || (faces as number) < 2 || (faces as number) > MOST_FACES) {
      return {
        ok: false,
        errors: [
          { path: "/faces", message: `the faces are a whole number from 2 to ${MOST_FACES}` },
        ],
      };
    }
    return { ok: true, scene: { faces: faces as number } };
  },
  start: () => ({ rolls: [] }),
  play(scene, state, move, at) {
    const roll = (move as { roll?: unknown } | null)?.roll;
    if (
      typeof move !== "object" ||
      move === null ||
      Object.keys(move).join() !== "roll" ||
      typeof roll !== "object" ||
      roll === null ||
      Array.isArray(roll) ||
      Object.keys(roll).length > 0
    ) {
      return { ok: false, reason: "no-such-move" };
    }
    const face = Number(placeAt(at, ["dice", "roll"]).below(BigInt(scene.faces))) + 1;
    return { ok: true, state: { rolls: [...state.rolls, face] } };
  },
  moves: () => [{ roll: {} }],
  hasGoal: () => false,
  meets: () => false,
};
