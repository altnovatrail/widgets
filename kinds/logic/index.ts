// The kind logic as a module's build and the widget take it, within the kind's one limit of states
// and one of work.
import { logicKind } from "./kind.js";

/**
 * The most states a scene's whole state graph may hold, at a build and on a device alike: the
 * values of line's. A match of four names and four things filled into its line of pairs has 209
 * ways of pairing some of them, each with every item among the options chosen or none, so a box of four
 * names and the two words holds 1,463 states. Five names and five things have 1,546 ways, whose
 * choices the search holds apart from the pairs but for the one that answers: 3,098 states at most.
 */
export const limit = 5_000;

/**
 * The most work a scene's whole state graph may take, as the search core counts it: the value of
 * line's, measured on its rows (measurements 6.2); a match's graph is far smaller than the rows
 * measured, and is not measured of its own.
 */
export const workLimit = 10_000_000;

export const logic = logicKind(limit, workLimit);
