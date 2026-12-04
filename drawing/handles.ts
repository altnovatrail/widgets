// The handles of the class solve that every kind's drawing writes alike: a move of an operation,
// played by the kind's rules as the tutor's, and a showing of what the solver computes at the state
// now. A kind names each by its file of handles and gives the move its arguments make.
import type { Json } from "../cores/kind.js";
import type { Answer, Answers, Arguments, Handle, HandleSpec } from "../shell/widget.js";
import type { Shown } from "./solver.js";

/** A drawing that shows the solver's answers for a handle. */
export interface SolverShowing<State extends Json, Move extends Json> {
  /**
   * Shows what the solver computed at the state of a version: it goes once the drawing lays
   * another version, and at clear.
   */
  solver(shown: Shown, answers: Answers<State, Move>, version: number): void;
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
