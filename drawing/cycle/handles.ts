// The handles of cycle beside the shell's, all of the class solve: the taps of the panel — a clock
// of a dial that turns hopped by whole hours, Pip's peg of a wheel, a page or a strip hopped by
// whole days, a clock or a day chosen — as the learner makes them, a hop of any count but 0 as a
// fork's option makes it; and the solver's showings, the way the goal counts and the answer, both
// read off the scene with no search. One handle a move serves every mode, its forms by `oneOf`: a
// clock named is a dial's form, a day or the days alone the others'. The kind has no handle of the
// class show of its own: the shell's highlight shows a part.

import file from "../../kinds/cycle/cycle.handles.json" with { type: "json" };
import { clockPart } from "../../kinds/cycle/dial.js";
import { type Move, onPage, onWheel, type Scene, type State } from "../../kinds/cycle/kind.js";
import type { Arguments, Handle } from "../../shell/widget.js";
import { moveHandle, type SceneShowings, sceneHandle, specIn } from "../handles.js";
import { answerShown, type Showing, wayShown } from "./shown.js";

/** A handle of cycle, which acts with a panel that lays the solver's showings. */
export type CycleHandle = Handle<Scene, State, Move, SceneShowings<Showing>>;

/** The handle of a name, as the file of cycle's handles lists it. */
export const spec = specIn("cycle", file);

/**
 * The handle of a move whose form must fit the scene's mode, refused `not-a-move` where it does
 * not: a clock's ID alone tells a dial's choice from a wheel's, which a clock named `tue` would
 * otherwise blur.
 */
function formHandle(name: string, made: (args: Arguments) => Move): CycleHandle {
  const handle: CycleHandle = moveHandle(spec(name), made);
  return {
    ...handle,
    run(args, hand) {
      const dial = !onWheel(hand.scene) && !onPage(hand.scene);
      if ((args.clock !== undefined) !== dial) return { ok: false, reason: "not-a-move" };
      return handle.run(args, hand);
    },
  };
}

/**
 * Whether a choice names a clock to choose the lesson's step hides, which is none of the widget's
 * parts while it stands. Before the panel lays its parts, and for a day or a clock of no choice,
 * the rules alone judge the call.
 */
function hiddenClock(hand: Parameters<CycleHandle["run"]>[1], clock: unknown): boolean {
  const scene = hand.scene;
  if (onWheel(scene) || onPage(scene) || typeof clock !== "string") return false;
  return (
    hand.parts.length > 0 &&
    scene.among?.includes(clock) === true &&
    !hand.parts.includes(clockPart(clock))
  );
}

/** A choice of a clock or a day, refused as `bad-arguments` on a clock the step hides. */
function chooseHandle(): CycleHandle {
  const handle = formHandle("choose", (args) => ({ choose: (args.clock ?? args.day) as string }));
  return {
    ...handle,
    run(args, hand) {
      if (hiddenClock(hand, args.clock)) return { ok: false, reason: "bad-arguments" };
      return handle.run(args, hand);
    },
  };
}

/** The handles of cycle beside the shell's, in the order of their file. */
export const cycleHandles: readonly CycleHandle[] = [
  // Their schemas hold each argument to its type and each form to its members: a clock or a day
  // by its ID, the hours or the days a whole number.
  formHandle("hop", (args): Move => {
    const by = args.by as number;
    return args.clock === undefined
      ? { hop: { by } }
      : { hop: { clock: args.clock as string, by } };
  }),
  chooseHandle(),
  sceneHandle(spec("show_best_path"), (scene: Scene) => wayShown(scene)),
  sceneHandle(spec("show_answer"), (scene: Scene) => answerShown(scene)),
];
