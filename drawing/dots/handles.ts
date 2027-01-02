// The handles of dots beside the shell's, all of the class solve: the taps of the panel — a piece
// shaded or let go, the pieces shaded kept as a copy, a copy let go, a stick laid on an empty
// place, a stick of a text lifted and put on another place, a side of a plane figure walked, a
// length written on one, or how many short sides it is, a staircase's steps pushed out, two halves
// of squares joined, the pencil led to a point of a figure, a sheet's parts drawn apart, a
// triangle's height drawn and its top slid, two points of a ring joined, a side of a picture of angles led
// on or ticked, an angle carried to another or a number written on it, an area passed on to a
// piece, a bulge moved into a hollow or back, a dividing point moved, a half circle's length
// written, a number among the options chosen — as the learner makes them; the bands checked, a
// stick laid on a text and a reading of the picture supposed, which a lesson's fork plays by its
// option and no tap makes; and the solver's showings: the figures of the count, of a size or all;
// the sticks shared and the squares counted; the move that makes the answer; and the answer of any
// goal. All but the move of a text to reach are read off the scene with no search; that one is the
// solver's best path at the state now. No handle shows a state's distance or a move's outcome: the
// solver keeps copies in the count's order alone, so a distance would read a figure kept out of
// that order as a step back. The kind has no handle of the class show of its own: the shell's
// highlight shows a part. A thing of the row of options that a lesson's step hides is refused as
// `bad-arguments`, as the panel lays no tap on it.

import type { Copy } from "../../kinds/dots/copies.js";
import file from "../../kinds/dots/dots.handles.json" with { type: "json" };
import type { Move, Scene, State } from "../../kinds/dots/kind.js";
import { boxThings } from "../../kinds/dots/parts.js";
import type { Way } from "../../kinds/dots/plane.js";
import { boxPart } from "../../kinds/dots/scene.js";
import type { Supposed } from "../../kinds/dots/suppose.js";
import type { Handle } from "../../shell/widget.js";
import { moveHandle, type SceneShowings, sceneHandle, specIn } from "../handles.js";
import { figuresShown, type Showing } from "./shown.js";
import { answerOf, moveShown, sharedShown, squaresShown } from "./stickShown.js";

/** A handle of dots, which acts with a panel that lays the solver's showings. */
export type DotsHandle = Handle<Scene, State, Move, SceneShowings<Showing>>;

/** The handle of a name, as the file of dots' handles lists it. */
export const spec = specIn("dots", file);

/**
 * Chooses a thing among the options as the learner's tap does; refused as `bad-arguments` on a thing
 * the lesson's step hides, which is none of the widget's parts while it stands. Before the panel
 * lays its parts the rules alone judge the call.
 */
const choose: DotsHandle = {
  ...spec("choose"),
  run(args, hand) {
    // Its schema holds the argument to a number or a sum's ID.
    const thing = args.thing as number | string;
    const hidden =
      hand.parts.length > 0 &&
      boxThings(hand.scene).includes(thing) &&
      !hand.parts.includes(boxPart(thing));
    if (hidden) return { ok: false, reason: "bad-arguments" };
    const taken = hand.play({ choose: thing });
    return taken.ok ? { ok: true } : taken;
  },
};

/** The handles of dots beside the shell's, in the order of their file. */
export const dotsHandles: readonly DotsHandle[] = [
  // Their schemas hold each argument to its type: a piece, a copy, the bands, a place, a side and a
  // length, a way, a thing of the box.
  moveHandle(spec("pick"), (args) => ({ pick: args.piece as number })),
  moveHandle(spec("keep"), () => ({ keep: {} })),
  moveHandle(spec("drop"), (args) => ({ drop: args.copy as Copy })),
  moveHandle(spec("check"), (args) => ({ check: args.bands as string[] })),
  moveHandle(spec("lay"), (args) => ({ lay: args.at as string })),
  moveHandle(spec("move"), (args) => ({
    move: { from: args.from as string, to: args.to as string },
  })),
  moveHandle(spec("walk"), (args) => ({ walk: args.side as number })),
  moveHandle(spec("write"), (args) => ({
    write: { side: args.side as number, length: args.length as number },
  })),
  moveHandle(spec("measure"), (args) => ({
    measure: { side: args.side as string, shorts: args.shorts as number },
  })),
  moveHandle(spec("push"), (args) => ({ push: args.steps as Way })),
  moveHandle(spec("join"), (args) => ({ join: args.halves as [string, string] })),
  moveHandle(spec("draw"), (args) => ({ draw: args.point as string })),
  moveHandle(spec("apart"), () => ({ apart: {} })),
  moveHandle(spec("height"), () => ({ height: {} })),
  moveHandle(spec("slide"), (args) => ({ slide: args.top as number })),
  moveHandle(spec("link"), (args) => ({ link: args.points as [string, string] })),
  moveHandle(spec("prolong"), (args) => ({ prolong: args.side as string })),
  moveHandle(spec("carry"), (args) => ({
    carry: { from: args.from as string, to: args.to as string },
  })),
  moveHandle(spec("tick"), (args) => ({ tick: args.side as string })),
  moveHandle(spec("fill"), (args) => ({
    fill: { at: args.at as string, degrees: args.degrees as number },
  })),
  moveHandle(spec("pass"), (args) => ({
    pass: { from: args.from as string, to: args.to as string },
  })),
  moveHandle(spec("fit"), (args) => ({
    fit: { bulge: args.bulge as number, hollow: args.hollow as number },
  })),
  moveHandle(spec("back"), (args) => ({ back: args.bulge as number })),
  moveHandle(spec("shift"), (args) => ({
    shift: { dot: args.dot as string, to: args.to as number },
  })),
  moveHandle(spec("arc"), (args) => ({
    arc: { at: args.at as string, pi: args.pi as number },
  })),
  moveHandle(spec("suppose"), (args) => ({ suppose: args as unknown as Supposed })),
  choose,
  sceneHandle(spec("show_figures"), (scene: Scene, args) => figuresShown(scene, args.size)),
  sceneHandle(spec("show_shared"), (scene: Scene, _args, state: State) =>
    sharedShown(scene, state),
  ),
  sceneHandle(spec("show_squares"), (scene: Scene, args) => squaresShown(scene, args.square)),
  sceneHandle(spec("show_move"), (scene: Scene, _args, state: State, solver) =>
    moveShown(scene, state, solver),
  ),
  sceneHandle(spec("show_answer"), (scene: Scene, _args, state: State, solver) =>
    answerOf(scene, state, solver),
  ),
];
