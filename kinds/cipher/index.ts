// The kind cipher as a module's build and the widget take it, within the kind's one limit of states
// and one of work.
import { cipherKind } from "./kind.js";

/**
 * The most states a scene's whole state graph may hold, at a build and on a device alike: the
 * value of line's. The graph is each slot filled with its one line or not and the choice of each
 * thing of the box, at most two to the power of eight slots times seven, and from the start each
 * word of the box supposed, six more, far within it.
 */
export const limit = 5_000;

/**
 * The most work a scene's whole state graph may take, as the search core counts it: the value of
 * line's, measured on its rows (measurements 6.2); the largest note, word and box take a part of
 * it, which the kind's tests hold and measurements 15.1 times. A goal's key and the solver's
 * showings are the core of constraints', within that core's one limit of work.
 */
export const workLimit = 10_000_000;

export const cipher = cipherKind(limit, workLimit);
