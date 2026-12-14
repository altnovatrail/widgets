// The handles of bars beside the shell's: the taps of the panel — things of a kind put into a
// group or taken back, plain heads of a fence grown, things moved from a row to another, two things
// of two rows paired, an option chosen — as the learner makes them, any count as a fork's option
// makes it, all of the class solve; the solver's showings, the count in steps, the answer and the
// pairs of two rows, read off the scene with no search, of the class solve too; and a row's things
// numbered, of the class show, from the module of show handles. The shell's highlight shows a part.
import type { Move, Scene, State } from "../../kinds/bars/kind.js";
import { moveHandle, sceneHandle } from "../handles.js";
import { type BarsHandle, showCount, spec } from "./show.js";
import { answerShown, pairsShown, stepsShown } from "./showings.js";

/** The handles of bars beside the shell's, in the order of their file. */
export const barsHandles: readonly BarsHandle[] = [
  // Their schemas hold each argument to its type: a group, a thing and an option by the kind's
  // patterns of their IDs, a count a whole number within the kind's limits.
  moveHandle(
    spec("add"),
    (args): Move => ({
      add: { to: args.to as string, thing: args.thing as string, count: args.count as number },
    }),
  ),
  moveHandle(
    spec("take"),
    (args): Move => ({
      take: { from: args.from as string, thing: args.thing as string, count: args.count as number },
    }),
  ),
  moveHandle(
    spec("grow"),
    (args): Move => ({
      grow: { in: args.in as string, count: args.count as number },
    }),
  ),
  moveHandle(
    spec("move"),
    (args): Move => ({
      move: {
        from: args.from as string,
        to: args.to as string,
        count: args.count as number,
        ...(typeof args.thing === "string" ? { thing: args.thing } : {}),
      },
    }),
  ),
  moveHandle(
    spec("pair"),
    (args): Move => ({ pair: { things: args.things as readonly [string, string] } }),
  ),
  moveHandle(spec("choose"), (args): Move => ({ choose: args.option as string })),
  sceneHandle(spec("show_steps"), (scene: Scene) => stepsShown(scene)),
  sceneHandle(spec("show_answer"), (scene: Scene, _args, state: State) =>
    answerShown(scene, state),
  ),
  sceneHandle(spec("show_pairs"), (scene: Scene, args, state: State) =>
    pairsShown(scene, state, args.rows as readonly string[] | undefined),
  ),
  showCount,
];
