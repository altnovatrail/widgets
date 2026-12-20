// The handles of cipher beside the shell's, all of the class solve: the taps of the panel — a line
// of the key put into a slot, a word or a strip among the options chosen — as the learner makes them; a
// word supposed under the note, which a lesson's fork plays by its option and no tap makes; and the
// solver's showings read off the scene: where each code and letter stands in the key, and the
// answer. The kind has no handle of the class show of its own: the shell's highlight shows a part.
// A handle that chooses a thing among the options a lesson's step hides is refused, as no tap reaches
// it; a supposition plays with the box hidden, since it lays the word under the note, not on the box.

import file from "../../kinds/cipher/cipher.handles.json" with { type: "json" };
import { thingPart } from "../../kinds/cipher/goals.js";
import type { Move, Scene, State } from "../../kinds/cipher/kind.js";
import type { Arguments, Hand, Handle } from "../../shell/widget.js";
import { moveHandle, type SceneShowings, sceneHandle, specIn } from "../handles.js";
import { answerShown, lookupShown, type Showing } from "./showings.js";

/** A handle of cipher, which acts with a panel that lays the solver's showings. */
export type CipherHandle = Handle<Scene, State, Move, SceneShowings<Showing>>;

/** The handle of a name, as the file of cipher's handles lists it. */
export const spec = specIn("cipher", file);

/**
 * Whether a thing among the options, by its ID, is one the lesson's step hides, which is none of the
 * widget's parts while it stands: a thing of the scene's box the panel laid no part of. Before the
 * panel lays its parts, and for anything else, the rules alone judge the call.
 */
function hiddenThing(hand: Hand<Scene, State, Move, SceneShowings<Showing>>, thing: string) {
  return (
    hand.parts.length > 0 &&
    (hand.scene.box ?? []).some((t) => t.id === thing) &&
    !hand.parts.includes(thingPart(thing))
  );
}

/**
 * A move on a thing among the options as its handle plays it, refused as `bad-arguments` where the
 * lesson's step hides the thing; a lesson's own moves on it still play.
 */
const thingHandle = (name: string, made: (thing: string) => Move): CipherHandle => ({
  ...spec(name),
  run(args: Arguments, hand) {
    // Its schema holds the argument to a string.
    const thing = args.thing as string;
    if (hiddenThing(hand, thing)) return { ok: false, reason: "bad-arguments" };
    const taken = hand.play(made(thing));
    return taken.ok ? { ok: true } : taken;
  },
});

/** The handles of cipher beside the shell's, in the order of their file. */
export const cipherHandles: readonly CipherHandle[] = [
  // Their schemas hold each argument to its type: a slot and a line by their parts, a thing by its ID.
  moveHandle(
    spec("fill"),
    (args): Move => ({ fill: { at: args.at as string, line: args.line as string } }),
  ),
  thingHandle("choose", (thing): Move => ({ choose: thing })),
  moveHandle(spec("suppose"), (args): Move => ({ suppose: args.thing as string })),
  sceneHandle(spec("show_lookup"), (scene: Scene, args) =>
    lookupShown(scene, args.at as string | undefined),
  ),
  sceneHandle(spec("show_answer"), (scene: Scene) => answerShown(scene)),
];
