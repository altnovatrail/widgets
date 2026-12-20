// The kind line as a module's build and the widget take it: the registry's operations and goals,
// within the kind's one limit of states and one of work.
import { lineKind } from "./kind.js";
import { registry } from "./registry.js";

/**
 * The most states a scene's whole state graph may hold, at a build and on a device alike. A row
 * whose empty places a learner fills from the row of options has a state for every way of filling them, the
 * box's things and none on each: six empty places and a box of three, the largest row the lesson of
 * patterns fills, take 4,096 states. Posts on twelve free places take as many, and thirteen pass.
 */
export const limit = 5_000;

/**
 * The most work a scene's whole state graph may take, as the search core counts it, at a build and
 * on a device alike: the lesson's largest row to fill takes most of it, and a graph within it ends
 * within the second on the stand-in for a phone. A change of it proves every scene again.
 */
export const workLimit = 10_000_000;

export const line = lineKind(registry, limit, workLimit);
