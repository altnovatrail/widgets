// The handles of dots beside the shell's, of the class solve: the bands checked, which a lesson's
// fork plays by its option and a tap makes for one band alone. The kind's other moves wait for
// their handles, `UNHANDLED` of sample.ts; the kind has no handle of the class show of its own:
// the shell's highlight shows a part.
import file from "../../kinds/dots/dots.handles.json" with { type: "json" };
import type { Move, Scene, State } from "../../kinds/dots/kind.js";
import type { Handle } from "../../shell/widget.js";
import { moveHandle, specIn } from "../handles.js";

/** The handle of a name, as the file of dots' handles lists it. */
export const spec = specIn("dots", file);

/** The handles of dots beside the shell's, in the order of their file. */
export const dotsHandles: readonly Handle<Scene, State, Move, unknown>[] = [
  // Its schema holds the argument to a list of one band or more, each once.
  moveHandle(spec("check"), (args) => ({ check: args.bands as string[] })),
];
