// The handles of the class solve that every kind's drawing writes alike: a move of an operation,
// played by the kind's rules as the tutor's, a showing of what the solver computes at the state
// now, and a showing the kind reads off its scene with no solver. A kind names each by its file of
// handles and gives the move its arguments make, or what the showing lays.
import type { Json } from "../cores/kind.js";
import type {
  Answer,
  Answers,
  Arguments,
  Handle,
  HandleSpec,
  Solved,
  Trail,
} from "../shell/widget.js";
import type { Shown } from "./solver.js";

/**
 * The handle of a name as a kind's file of handles lists it: the file is JSON by the schema of
 * handles, which the kind's test holds, and TypeScript reads it as a union of its handles.
 */
export function specIn(
  kind: string,
  file: { readonly handles: readonly unknown[] },
): (name: string) => HandleSpec {
  const listed = file.handles as readonly HandleSpec[];
  return (name) => {
    const found = listed.find((handle) => handle.name === name);
    if (found === undefined) {
      throw new Error(`the file of handles of ${kind} has no handle ${name}`);
    }
    return found;
  };
}

/** A drawing that shows the solver's answers for a handle. */
export interface SolverShowing<State extends Json, Move extends Json> {
  /**
   * Shows what the solver computed at the state of a version: it goes once the drawing lays
   * another version, and at clear.
   */
  solver(shown: Shown, answers: Answers<State, Move>, version: number): void;
}

/** A drawing that lays the showings a kind reads off its scene. */
export interface SceneShowings<Showing> {
  /**
   * Lays a showing made at the state of a version, beside one made at the same version before; it
   * goes once the drawing lays another version, and at clear.
   */
  shows(showing: Showing, version: number): void;
}

/**
 * A handle that shows what the kind reads off the scene, with its arguments and the state now, and
 * where a showing needs it what the solver computes at that state, asked only then, since a handle
 * of the class solve alone may ask it: the showing the drawing lays, or the reason the handle is
 * refused.
 */
export function sceneHandle<
  Scene,
  State extends Json,
  Move extends Json,
  Showing extends object,
  D extends SceneShowings<Showing>,
>(
  spec: HandleSpec,
  of: (
    scene: Scene,
    args: Arguments,
    state: State,
    solver: () => Solved<State, Move>,
    trail: Trail<State, Move> | undefined,
  ) => Showing | string,
): Handle<Scene, State, Move, D> {
  return {
    ...spec,
    run(args, hand): Answer {
      const shown = of(hand.scene, args, hand.state, () => hand.solver(), hand.trail);
      if (typeof shown === "string") return { ok: false, reason: shown };
      hand.drawing.shows(shown, hand.version);
      return { ok: true };
    },
  };
}

/** A handle that plays the move its arguments make, by the kind's rules, as the tutor's. */
export function moveHandle<Scene, State extends Json, Move extends Json, D>(
  spec: HandleSpec,
  made: (args: Arguments) => Move,
): Handle<Scene, State, Move, D> {
  return {
    ...spec,
    run(args, hand): Answer {
      const taken = hand.play(made(args));
      return taken.ok ? { ok: true } : taken;
    },
  };
}

/** A handle that shows what the solver computes at the state now, where the scene has a goal. */
export function solverHandle<
  Scene,
  State extends Json,
  Move extends Json,
  D extends SolverShowing<State, Move>,
>(spec: HandleSpec, shown: Shown): Handle<Scene, State, Move, D> {
  return {
    ...spec,
    run(_args, hand): Answer {
      const solved = hand.solver();
      if (!solved.ok) return solved;
      hand.drawing.solver(shown, solved.answers, hand.version);
      return { ok: true };
    },
  };
}
