// The handles of dots beside the shell's, all of the class solve: the taps of the panel — a piece
// shaded or let go, the pieces shaded kept as a copy, a copy let go, a number of Pip's box chosen —
// as the learner makes them; the bands checked, which a lesson's fork plays by its option and a tap
// makes for one band alone; and the solver's showings read off the scene's goal with no search:
// the figures of the count, of a size or all, and the answer. No handle shows a state's distance, a
// move's outcome or the best path: the solver keeps copies in the count's order alone, so a
// distance would read a figure kept out of that order as a step back. The kind has no handle of
// the class show of its own: the shell's highlight shows a part.

import type { Copy } from "../../kinds/dots/copies.js";
import file from "../../kinds/dots/dots.handles.json" with { type: "json" };
import type { Move, Scene, State } from "../../kinds/dots/kind.js";
import type { Handle } from "../../shell/widget.js";
import { moveHandle, type SceneShowings, sceneHandle, specIn } from "../handles.js";
import { answerShown, figuresShown, type Showing } from "./shown.js";

/** A handle of dots, which acts with a panel that lays the solver's showings. */
export type DotsHandle = Handle<Scene, State, Move, SceneShowings<Showing>>;

/** The handle of a name, as the file of dots' handles lists it. */
export const spec = specIn("dots", file);

/** The handles of dots beside the shell's, in the order of their file. */
export const dotsHandles: readonly DotsHandle[] = [
  // Their schemas hold each argument to its type: a piece, a copy, the bands, a thing of the box.
  moveHandle(spec("pick"), (args) => ({ pick: args.piece as number })),
  moveHandle(spec("keep"), () => ({ keep: {} })),
  moveHandle(spec("drop"), (args) => ({ drop: args.copy as Copy })),
  moveHandle(spec("check"), (args) => ({ check: args.bands as string[] })),
  moveHandle(spec("choose"), (args) => ({ choose: args.thing as number | string })),
  sceneHandle(spec("show_figures"), (scene: Scene, args) => figuresShown(scene, args.size)),
  sceneHandle(spec("show_answer"), answerShown),
];
