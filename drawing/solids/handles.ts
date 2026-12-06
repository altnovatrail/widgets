// The handles of solids beside the shell's, all of the class solve: the taps of the panel — a
// square of a grid painted or emptied, a thing of Pip's box chosen, a card's number written on a
// square of the plan, a cube put on a tower of a wall — as the learner makes them; the eye put at
// a side and dots supposed on a flat face, which a lesson's fork plays by its options and no tap
// makes; and the solver's showings read off the scene: the answer, what makes a view, the cubes
// hidden and every cube counted. The kind has no handle of the class show of its own: the shell's
// highlight shows a part.

import type { Move, Scene, State } from "../../kinds/solids/kind.js";
import type { Side } from "../../kinds/solids/scene.js";
import file from "../../kinds/solids/solids.handles.json" with { type: "json" };
import type { From } from "../../kinds/solids/views.js";
import type { Arguments, Handle, HandleSpec } from "../../shell/widget.js";
import { moveHandle } from "../handles.js";
import { answerShown, makersShown, type Showing, type Showings } from "./answer.js";
import { countShown, hiddenShown } from "./counting.js";

/** A handle of solids, which acts with a panel that lays the solver's showings. */
export type SolidsHandle = Handle<Scene, State, Move, Showings>;

/** The handle of a name, as the file of solids' handles lists it. */
export function spec(name: string): HandleSpec {
  // The file is JSON by the schema of handles, which its test holds; TypeScript reads it as a union.
  const found = (file.handles as readonly unknown[] as readonly HandleSpec[]).find(
    (handle) => handle.name === name,
  );
  if (found === undefined) throw new Error(`the file of handles of solids has no handle ${name}`);
  return found;
}

/**
 * A showing's handle: what it lays, read off the scene and the side the building is drawn from, or
 * why it is refused.
 */
const showing = (
  name: string,
  of: (scene: Scene, args: Arguments, eye: Side) => Showing | string,
): SolidsHandle => ({
  ...spec(name),
  run(args, hand) {
    const shown = of(hand.scene, args, hand.state.eye ?? "front");
    if (typeof shown === "string") return { ok: false, reason: shown };
    hand.drawing.shows(shown, hand.version);
    return { ok: true };
  },
});

/** The handles of solids beside the shell's, in the order of their file. */
export const solidsHandles: readonly SolidsHandle[] = [
  // Their schemas hold each argument to its type: a square's part, a thing's ID, a side, a
  // tower's part, a number, a face's ID.
  moveHandle(spec("paint"), (args) => ({ paint: args.at as string })),
  moveHandle(spec("choose"), (args) => ({ choose: args.thing as string })),
  moveHandle(spec("look"), (args) => ({ look: args.from as Side })),
  moveHandle(spec("fill"), (args) => ({
    fill: { at: args.at as string, number: args.number as number },
  })),
  moveHandle(spec("add"), (args) => ({ add: args.tower as string })),
  moveHandle(spec("suppose"), (args) => ({
    suppose: { face: args.face as string, dots: args.dots as number },
  })),
  showing("show_answer", answerShown),
  showing("show_makers", (scene, args) => makersShown(scene, args.from as From | undefined)),
  showing("show_hidden", (scene, _args, eye) => hiddenShown(scene, eye)),
  showing("show_count", (scene, _args, eye) => countShown(scene, eye)),
];
