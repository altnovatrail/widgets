// The kind sums as a module's build and the widget take it, within the kind's one limit of states
// and one of work.
import { sumsKind } from "./kind.js";

/**
 * The most states a scene's whole state graph may hold, at a build and on a device alike: the
 * value of line's. The graph is the fills of the "?" by the numbers of the box and the choice of
 * each, at most 11 times 11 states with a box of ten, and up to three times as many where a
 * column asks a row that holds the "?", far within it.
 */
export const limit = 5_000;

/**
 * The most work a scene's whole state graph may take, as the search core counts it: the value of
 * line's, measured on its rows (measurements 6.2); the largest scene of each figure takes a small
 * part of it, which the kind's tests hold and measurements 14.1 times. A goal's key and the
 * solver's showings are the core of constraints', within that core's one limit of work.
 */
export const workLimit = 10_000_000;

export const sums = sumsKind(limit, workLimit);
