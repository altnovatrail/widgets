// The handles of line beside the shell's: a move of each operation, as the learner or a lesson's
// fork makes it; the solver's showings at the state now — the best path, each move's outcome, the
// distance and the graph's layers —; and the showings of the rule of a row read off the scene, the
// copies of its part and the answer of its goal; all of the class solve. And the count of the posts
// or the gaps, of the class show, from the module of show handles. A new operation of the registry
// comes with its handle here and in the file of handles, once the drawing plays it: until then it
// stands in `UNDRAWN` of sample.ts.
import type { Json } from "../../cores/kind.js";
import type { Move } from "../../kinds/line/kind.js";
import { moveHandle, solverHandle } from "../handles.js";
import type { Shown } from "../solver.js";
import { copiesOf, ruleGoal } from "./rule.js";
import { type LineHandle, showCount, spec } from "./show.js";

const move = (name: string, made: (args: { readonly [name: string]: Json }) => Move): LineHandle =>
  moveHandle(spec(name), made);
const showing = (name: string, shown: Shown): LineHandle => solverHandle(spec(name), shown);

/** Outlines each copy of the part the row repeats; refused where the row repeats none. */
const showPeriod: LineHandle = {
  ...spec("show_period"),
  run(_args, hand) {
    const goal = ruleGoal(hand.scene);
    const copies = copiesOf(hand.scene.line, typeof goal === "string" ? undefined : goal.pattern);
    if (copies === null) return { ok: false, reason: "no-rule" };
    hand.drawing.period(copies);
    return { ok: true };
  },
};

/**
 * Lays the answer of the scene's goal of patterns, read off the scene with no search: so it shows
 * on a row only to look at, which no move can fill, and past the kind's limit.
 */
const showAnswer: LineHandle = {
  ...spec("show_answer"),
  run(_args, hand) {
    const goal = ruleGoal(hand.scene);
    if (typeof goal === "string") return { ok: false, reason: goal };
    hand.drawing.answer(goal, hand.version);
    return { ok: true };
  },
};

/** The handles of line beside the shell's, in the order of their file. */
export const lineHandles: readonly LineHandle[] = [
  move("post", (args) => ({ post: args })),
  move("cut", (args) => ({ cut: args })),
  move("jump", (args) => ({ jump: args.direction as Json })),
  move("fill", (args) => ({ fill: args })),
  move("choose", (args) => ({ choose: args.thing as Json })),
  move("suppose", (args) => ({ suppose: args })),
  move("change", (args) => ({ change: args })),
  showing("show_best_path", "best_path"),
  showing("show_outcomes", "outcomes"),
  showing("show_distance", "distance"),
  showing("show_graph", "graph"),
  showCount,
  showPeriod,
  showAnswer,
];
