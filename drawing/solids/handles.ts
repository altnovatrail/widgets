// The handles of solids beside the shell's, all of the class solve: the taps of the panel — a
// square of a grid painted or emptied, a thing among the options chosen, a card's number written on
// a square of the plan, a cube put on a tower of a wall, a cut taken out of a block, a layer
// lifted, a square of a net folded, a painted block sawn apart, a die rolled — as the learner makes
// them; the eye put at a side and what a fork's option supposes — dots on a flat face, cubes by
// their paint, the die on the next square —, which a lesson's fork plays by its options and no tap
// makes; and the solver's showings read off the scene: the answer, what makes a view, the cubes
// hidden and every cube counted. The kind has no handle of the class show of its own: the shell's
// highlight shows a part. A tap's handle that names a thing among the options a lesson's step
// hides, writes the number of a card it hides or moves by a button it hides is refused, as no tap
// reaches it.

import {
  type AnySupposed,
  type Move,
  type Scene,
  type State,
  squareOf,
} from "../../kinds/solids/kind.js";
import { sawPart } from "../../kinds/solids/paint.js";
import { boxPart, type Side } from "../../kinds/solids/scene.js";
import file from "../../kinds/solids/solids.handles.json" with { type: "json" };
import { rollBackPart, rollPart } from "../../kinds/solids/track.js";
import type { From } from "../../kinds/solids/views.js";
import type { Arguments, Hand, Handle } from "../../shell/widget.js";
import { moveHandle, sceneHandle, specIn } from "../handles.js";
import { answerShown, makersShown, type Showing, type Showings } from "./answer.js";
import { buttonsOf } from "./buttons.js";
import { countShown, hiddenShown } from "./counting.js";

/** A handle of solids, which acts with a panel that lays the solver's showings. */
export type SolidsHandle = Handle<Scene, State, Move, Showings>;

/** The handle of a name, as the file of solids' handles lists it. */
export const spec = specIn("solids", file);

/**
 * A showing's handle: what it lays, read off the scene and the side the building is drawn from, or
 * why it is refused.
 */
const showing = (
  name: string,
  of: (scene: Scene, args: Arguments, eye: Side) => Showing | string,
): SolidsHandle =>
  sceneHandle(spec(name), (scene, args, state) => of(scene, args, state.eye ?? "front"));

/**
 * Whether a thing among the options, by its ID, is one the lesson's step hides, which is none of the
 * widget's parts while it stands: a thing of the scene's box the panel laid no part of. Before the
 * panel lays its parts, and for anything else, the rules alone judge the call.
 */
function hiddenThing(hand: Hand<Scene, State, Move, Showings>, thing: string): boolean {
  return (
    hand.parts.length > 0 &&
    hand.scene.box.some((t) => t.id === thing) &&
    !hand.parts.includes(boxPart(thing))
  );
}

/**
 * A move of the panel's taps on the row of options as its handle plays it, refused as `bad-arguments` where
 * it names a thing the lesson's step hides.
 */
const tapHandle = (
  name: string,
  made: (args: Arguments) => { thing: string; move: Move },
): SolidsHandle => ({
  ...spec(name),
  run(args, hand) {
    const { thing, move } = made(args);
    if (hiddenThing(hand, thing)) return { ok: false, reason: "bad-arguments" };
    const taken = hand.play(move);
    return taken.ok ? { ok: true } : taken;
  },
});

/**
 * A move of a button as its handle plays it, refused as `bad-arguments` where the lesson's step hides
 * the button, by the parts the panel laid; on a scene with no such button the rules judge the call.
 */
const buttonHandle = (
  name: string,
  made: (args: Arguments, state: State) => { button: string; move: Move },
): SolidsHandle => ({
  ...spec(name),
  run(args, hand) {
    const { button, move } = made(args, hand.state);
    const there = buttonsOf(hand.scene).includes(button) && hand.parts.length > 0;
    if (there && !hand.parts.includes(button)) return { ok: false, reason: "bad-arguments" };
    const taken = hand.play(move);
    return taken.ok ? { ok: true } : taken;
  },
});

/** The handles of solids beside the shell's, in the order of their file. */
export const solidsHandles: readonly SolidsHandle[] = [
  // Their schemas hold each argument to its type: a square's part, a thing's ID, a side, a
  // tower's part, a number, a face's ID, a cut's ID, a layer's level, a square's number.
  moveHandle(spec("paint"), (args) => ({ paint: args.at as string })),
  tapHandle("choose", (args) => ({
    thing: args.thing as string,
    move: { choose: args.thing as string },
  })),
  moveHandle(spec("look"), (args) => ({ look: args.from as Side })),
  // A card's ID is its number in figures.
  tapHandle("fill", (args) => ({
    thing: String(args.number),
    move: { fill: { at: args.at as string, number: args.number as number } },
  })),
  moveHandle(spec("add"), (args) => ({ add: args.tower as string })),
  // The schema holds the arguments to one of the three forms, so they are the supposition as given.
  moveHandle(spec("suppose"), (args) => ({ suppose: { ...args } as AnySupposed })),
  moveHandle(spec("take"), (args) => ({ take: args.cut as string })),
  moveHandle(spec("lift"), (args) => ({ lift: args.layer as number })),
  moveHandle(spec("fold"), (args) => ({ fold: args.square as string })),
  buttonHandle("saw", () => ({ button: sawPart, move: { saw: true } })),
  buttonHandle("roll", (args, state) => {
    const square = args.square as number;
    return {
      button: square < squareOf(state) ? rollBackPart : rollPart,
      move: { roll: square },
    };
  }),
  showing("show_answer", answerShown),
  showing("show_makers", (scene, args) => makersShown(scene, args.from as From | undefined)),
  showing("show_hidden", (scene, _args, eye) => hiddenShown(scene, eye)),
  showing("show_count", (scene, _args, eye) => countShown(scene, eye)),
];
