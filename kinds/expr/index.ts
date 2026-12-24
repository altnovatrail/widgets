// The kind expr as a module's build and the widget take it, within the kind's one limit of states
// and one of work.
import { exprKind } from "./kind.js";

/**
 * The most states a scene's whole state graph may hold, at a build and on a device alike: the
 * values of line's. A chain has a state for every way of filling its places from the row of options, with
 * each card chosen or none, times every number supposed on a fork, or none: a task's three tiles to fill
 * beside a box of five numbers take 1,296 states, a key's four places beside seven cards 3,200,
 * at nine tenths of the limit of work where its numbers reach 1000, and four places beside eight
 * cards pass the limit, so their scene enters no module.
 */
export const limit = 5_000;

/**
 * The most work a scene's whole state graph may take, as the search core counts it: the value of
 * line's, within which a graph ends within a second on the stand-in for a phone (measurements 6.2).
 */
export const workLimit = 10_000_000;

export const expr = exprKind(limit, workLimit);
