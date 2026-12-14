// The handles of line beside the shell's: a move of each operation, as the learner or a lesson's
// fork makes it; the solver's showings at the state now — the best path, each move's outcome, the
// distance and the graph's layers —; the showings of the rule of a row read off the scene, the
// copies of its part and the answer of its goal; those of a queue, its answer and a step of its
// derivation; and the answer of gears; all of the class solve. And the count of the posts
// or the gaps, of the class show, from the module of show handles. A new operation of the registry
// comes with its handle here and in the file of handles, once the drawing plays it: until then it
// stands in `UNDRAWN` of sample.ts.
import type { Json } from "../../cores/kind.js";
import type { Move } from "../../kinds/line/kind.js";
import { isPlace } from "../../kinds/line/line.js";
import { moveHandle, solverHandle } from "../handles.js";
import type { Shown } from "../solver.js";
import { gearsGoal } from "./chain.js";
import { copiesOf, ruleGoal } from "./rule.js";
import { type LineHandle, showCount, spec } from "./show.js";
import { orderGoal, queueAnswer, queueStep } from "./told.js";

const move = (name: string, made: (args: { readonly [name: string]: Json }) => Move): LineHandle =>
  moveHandle(spec(name), made);
const showing = (name: string, shown: Shown): LineHandle => solverHandle(spec(name), shown);

/**
 * Puts a thing of the box on a place, as the learner's two taps do; refused as `bad-arguments` on a
 * place the step hides, which is none of the widget's parts while it stands.
 */
const fill: LineHandle = {
  ...spec("fill"),
  run(args, hand) {
    const at = args.at;
    // Parts not laid yet, or a scene that plays no fill, leave the move to the kind's own refusals.
    const fills = hand.scene.operations.some(({ op }) => op.name === "fill");
    if (
      fills &&
      hand.parts.length > 0 &&
      isPlace(hand.scene.line, at) &&
      !hand.parts.includes(String(at))
    ) {
      return { ok: false, reason: "bad-arguments" };
    }
    const taken = hand.play({ fill: args });
    return taken.ok ? { ok: true } : taken;
  },
};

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
 * Lays the answer of the scene's goal of patterns, of a queue's or of gears', read off the scene
 * with no search of moves: so it shows on a row only to look at, which no move can fill, and past
 * the kind's limit.
 */
const showAnswer: LineHandle = {
  ...spec("show_answer"),
  run(_args, hand) {
    const rule = ruleGoal(hand.scene);
    if (typeof rule !== "string") {
      hand.drawing.answer(rule, hand.version);
      return { ok: true };
    }
    const gears = gearsGoal(hand.scene);
    if (typeof gears !== "string") {
      hand.drawing.chain(gears, hand.version);
      return { ok: true };
    }
    const order = orderGoal(hand.scene);
    if (typeof order === "string") return { ok: false, reason: order };
    hand.drawing.told(queueAnswer(hand.scene.line, order), hand.version);
    return { ok: true };
  },
};

/** Lays a step of the derivation of a queue's answer, by its number from 1, as the key's witness holds it. */
const showStep: LineHandle = {
  ...spec("show_step"),
  run(args, hand) {
    const order = orderGoal(hand.scene);
    if (order === "no-goal") return { ok: false, reason: order };
    const told =
      order === "no-rule" ? "no-steps" : queueStep(hand.scene.line, order, Number(args.n));
    if (typeof told === "string") return { ok: false, reason: told };
    hand.drawing.told(told, hand.version);
    return { ok: true };
  },
};

/** The handles of line beside the shell's, in the order of their file. */
export const lineHandles: readonly LineHandle[] = [
  move("post", (args) => ({ post: args })),
  move("cut", (args) => ({ cut: args })),
  move("jump", (args) => ({ jump: args.direction as Json })),
  fill,
  move("choose", (args) => ({ choose: args.thing as Json })),
  move("suppose", (args) => ({ suppose: args })),
  move("change", (args) => ({ change: args })),
  move("turn", (args) => ({ turn: args })),
  showing("show_best_path", "best_path"),
  showing("show_outcomes", "outcomes"),
  showing("show_distance", "distance"),
  showing("show_graph", "graph"),
  showCount,
  showPeriod,
  showAnswer,
  showStep,
];
