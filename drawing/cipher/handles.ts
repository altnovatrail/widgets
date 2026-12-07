// The handles of cipher beside the shell's, all of the class solve: the taps of the panel — a line
// of the key put into a slot, a word or a strip of Pip's box chosen — as the learner makes them; a
// word supposed under the note, which a lesson's fork plays by its option and no tap makes; and the
// solver's showings read off the scene: where each code and letter stands in the key, and the
// answer. The kind has no handle of the class show of its own: the shell's highlight shows a part.
import file from "../../kinds/cipher/cipher.handles.json" with { type: "json" };
import type { Move, Scene, State } from "../../kinds/cipher/kind.js";
import type { Handle } from "../../shell/widget.js";
import { moveHandle, type SceneShowings, sceneHandle, specIn } from "../handles.js";
import { answerShown, lookupShown, type Showing } from "./showings.js";

/** A handle of cipher, which acts with a panel that lays the solver's showings. */
export type CipherHandle = Handle<Scene, State, Move, SceneShowings<Showing>>;

/** The handle of a name, as the file of cipher's handles lists it. */
export const spec = specIn("cipher", file);

/** The handles of cipher beside the shell's, in the order of their file. */
export const cipherHandles: readonly CipherHandle[] = [
  // Their schemas hold each argument to its type: a slot and a line by their parts, a thing by its ID.
  moveHandle(
    spec("fill"),
    (args): Move => ({ fill: { at: args.at as string, line: args.line as string } }),
  ),
  moveHandle(spec("choose"), (args): Move => ({ choose: args.thing as string })),
  moveHandle(spec("suppose"), (args): Move => ({ suppose: args.thing as string })),
  sceneHandle(spec("show_lookup"), (scene: Scene, args) =>
    lookupShown(scene, args.at as string | undefined),
  ),
  sceneHandle(spec("show_answer"), (scene: Scene) => answerShown(scene)),
];
