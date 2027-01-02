// The handles of line beside the shell's: a move of each operation, as the learner or a lesson's
// fork makes it; the solver's showings at the state now — the best path, each move's outcome, the
// distance and the graph's layers —; the showings of the rule of a row read off the scene, the
// copies of its part and the answer of its goal; those of a queue, its answer and a step of its
// derivation; and the answer of gears and of a ring; all of the class solve. And the count of the
// posts or the gaps, of the class show, from the module of show handles. A new operation of the
// registry comes with its handle here and in the file of handles, once the drawing plays it: until
// then it stands in `UNDRAWN` of sample.ts. A tap's handle that names a place, a thing among the
// options or a way of the panel a lesson's step hides is refused, as no tap reaches it.
import type { Json } from "../../cores/kind.js";
import { aloneNames } from "../../kinds/line/alone.js";
import { type Way, wayPart } from "../../kinds/line/gears.js";
import type { Move } from "../../kinds/line/kind.js";
import { isPlace } from "../../kinds/line/line.js";
import { boxPart, parts } from "../../kinds/line/parts.js";
import { NEXT } from "../../kinds/line/step.js";
import { moveHandle, solverHandle } from "../handles.js";
import type { Shown } from "../solver.js";
import { gearsGoal } from "./chain.js";
import { roundGoal } from "./round.js";
import { copiesOf, laysAnswer, ruleGoal } from "./rule.js";
import { commonTold } from "./shared.js";
import { type LineHandle, showCount, spec } from "./show.js";
import { orderGoal, queueAnswer, queueStep } from "./told.js";

const move = (name: string, made: (args: { readonly [name: string]: Json }) => Move): LineHandle =>
  moveHandle(spec(name), made);
const showing = (name: string, shown: Shown): LineHandle => solverHandle(spec(name), shown);

/**
 * Whether a part, by its ID, is one the lesson's step hides, which is none of the widget's parts
 * while it stands: a part of the scene the drawing laid none of. Before the drawing lays its parts,
 * and for an ID of no part, the rules alone judge the call.
 */
const hides = (hand: Parameters<LineHandle["run"]>[1], id: string): boolean =>
  hand.parts.length > 0 &&
  !hand.parts.includes(id) &&
  parts(hand.scene).some((part) => part.id === id);

/** The part of a thing of the box an argument names, or none where it names no thing. */
const thingOf = (thing: Json | undefined): string =>
  typeof thing === "string" ? boxPart(thing) : "";

/**
 * Puts a thing of the box on a place, as the learner's two taps do; refused as `bad-arguments` on a
 * place or a thing the step hides.
 */
const fill: LineHandle = {
  ...spec("fill"),
  run(args, hand) {
    const at = args.at;
    // A scene that plays no fill leaves the move to the kind's own refusals.
    const fills = hand.scene.operations.some(({ op }) => op.name === "fill");
    if (
      fills &&
      ((isPlace(hand.scene.line, at) && hides(hand, String(at))) ||
        hides(hand, thingOf(args.thing)))
    ) {
      return { ok: false, reason: "bad-arguments" };
    }
    const taken = hand.play({ fill: args });
    return taken.ok ? { ok: true } : taken;
  },
};

/**
 * A move of a tap as its handle plays it, refused as `bad-arguments` where it names a part the
 * lesson's step hides, by `named`: a thing of the box chosen or joining a queue, a way of the panel
 * marked on a gear, a place supposed, the last of a run. A lesson's own moves on it still play.
 */
const tapped = (
  name: string,
  made: (args: { readonly [name: string]: Json }) => Move,
  named: (args: { readonly [name: string]: Json }) => string,
): LineHandle => ({
  ...spec(name),
  run(args, hand) {
    if (hides(hand, named(args))) return { ok: false, reason: "bad-arguments" };
    const taken = hand.play(made(args));
    return taken.ok ? { ok: true } : taken;
  },
});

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
 * Lays the answer of the scene's goal of patterns, of a queue's, of gears', of a ring's or of lists
 * of numbers, read off the scene with no search of moves: so it shows on a row only to look at,
 * which no move can fill, and past the kind's limit. Refused where the panel has nothing to show it on.
 */
const showAnswer: LineHandle = {
  ...spec("show_answer"),
  run(_args, hand) {
    const rule = ruleGoal(hand.scene);
    if (typeof rule !== "string") {
      if (!laysAnswer(hand.scene.line, rule)) return { ok: false, reason: "no-rule" };
      hand.drawing.answer(rule, hand.version);
      return { ok: true };
    }
    const gears = gearsGoal(hand.scene);
    if (typeof gears !== "string") {
      hand.drawing.chain(gears, hand.version);
      return { ok: true };
    }
    const round = roundGoal(hand.scene);
    if (typeof round !== "string") {
      hand.drawing.round(round, hand.version);
      return { ok: true };
    }
    const shared = commonTold(hand.scene, hand.state);
    if (shared === null) return { ok: false, reason: "no-rule" };
    if (shared !== undefined) {
      hand.drawing.told(shared, hand.version);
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
  move("jump", (args) => ({ jump: args.times === undefined ? (args.direction as Json) : args })),
  fill,
  tapped(
    "choose",
    (args) => ({ choose: args.thing as Json }),
    (args) => thingOf(args.thing),
  ),
  tapped(
    "suppose",
    (args) => ({ suppose: args }),
    // A run whose last place shows shows whole, as a step hides a row's end alone.
    (args) => String(Array.isArray(args.run) ? args.run[1] : args.at),
  ),
  tapped(
    "change",
    (args) => ({ change: args }),
    (args) => thingOf(args.joins),
  ),
  // Its schema holds the way to one of the three.
  tapped(
    "turn",
    (args) => ({ turn: args }),
    (args) => wayPart(args.way as Way),
  ),
  move("cross_out", (args) => ({ cross_out: args })),
  move("pair", (args) => ({ pair: args.places as Json })),
  move("next", (args) => ({ next: args.list as Json })),
  move("step", () => ({ step: NEXT })),
  // The pictures that take the whole panel: each handle's arguments are its operation's move.
  ...aloneNames.map((name) => move(name, (args) => ({ [name]: args }))),
  showing("show_best_path", "best_path"),
  showing("show_outcomes", "outcomes"),
  showing("show_distance", "distance"),
  showing("show_graph", "graph"),
  showCount,
  showPeriod,
  showAnswer,
  showStep,
];
