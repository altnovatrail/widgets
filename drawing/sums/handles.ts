// The handles of sums beside the shell's, all of the class solve: the taps of the panel as the
// learner makes them — on a wall or a magic figure a number of Pip's box put into a place and a
// card chosen, on a target a dart thrown into a ring and an option chosen —; a number supposed in a
// place, which a lesson's fork plays by its option and no tap makes; and the solver's showings read
// off the scene: the steps a child fills the figure in, the answer, and the totals the darts can
// score. The kind has no handle of the class show of its own: the shell's highlight shows a part.
import type { Move, Scene, State } from "../../kinds/sums/kind.js";
import file from "../../kinds/sums/sums.handles.json" with { type: "json" };
import type { Handle } from "../../shell/widget.js";
import { moveHandle, type SceneShowings, sceneHandle, specIn } from "../handles.js";
import { answerShown, type Showing, stepsShown, totalsShown } from "./showings.js";

/** A handle of sums, which acts with a panel that lays the solver's showings. */
export type SumsHandle = Handle<Scene, State, Move, SceneShowings<Showing>>;

/** The handle of a name, as the file of sums' handles lists it. */
export const spec = specIn("sums", file);

/** The handles of sums beside the shell's, in the order of their file. */
export const sumsHandles: readonly SumsHandle[] = [
  // Their schemas hold each argument to its type: a place by the kind's pattern, a number, a board
  // by its ID's.
  moveHandle(
    spec("fill"),
    (args): Move => ({
      fill: { at: args.at as string, number: args.number as number },
    }),
  ),
  moveHandle(spec("choose"), (args): Move => ({ choose: args.number as number })),
  moveHandle(
    spec("suppose"),
    (args): Move => ({
      suppose: { at: args.at as string, number: args.number as number },
    }),
  ),
  moveHandle(
    spec("throw"),
    (args): Move => ({
      throw: { board: args.board as string, ring: args.ring as number },
    }),
  ),
  sceneHandle(spec("show_steps"), (scene: Scene) => stepsShown(scene)),
  sceneHandle(spec("show_answer"), (scene: Scene) => answerShown(scene)),
  sceneHandle(spec("show_totals"), (scene: Scene) => totalsShown(scene)),
];
