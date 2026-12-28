// What the tests of the ways to play a scene of solids share: a scene read, the errors of one the
// kind refuses, and where a row of moves comes to.
import { solids } from "./index.js";
import type { Move, Scene, State } from "./kind.js";

export function read(scene: unknown): Scene {
  const r = solids.read(scene);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
}

/** The errors a scene is refused with, each "<path>: <message>"; none where it is read. */
export function errorsOf(scene: unknown): string[] {
  const r = solids.read(scene);
  return r.ok ? [] : r.errors.map(({ path, message }) => `${path}: ${message}`);
}

/** The state a scene comes to by its moves, or why the first refused is. */
export function played(input: unknown, moves: readonly Move[]): State | string {
  const scene = read(input);
  let state = solids.start(scene);
  for (const [version, move] of moves.entries()) {
    const step = solids.play(scene, state, move, { version, seed: "0" });
    if (!step.ok) return step.reason;
    state = step.state;
  }
  return state;
}
