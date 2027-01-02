// The kind tree as a module's build and the widget take it, within the kind's one limit of states
// and one of work.
import { withCases } from "./cases.js";
import { treeKind } from "./kind.js";

/**
 * The most states a scene's whole state graph may hold, at a build and on a device alike: the value
 * of line's. A tree that grows has a state for each set of its nodes grown that a learner's taps
 * reach, the options to choose one for each chosen and one for none: the topic's widest tree, four
 * pets each given three things to wear, is 16 sets times 6, 96. A scene of one group that plays
 * grow-all has at most the sets of each order's tree: two of five stickers, 32 and 16. A tree whose
 * sets pass it, as three levels of four, three and two grown from the root, 6 561, or four in lists
 * of three, does not decide: such a scene names the nodes that grow.
 */
export const limit = 5_000;

/**
 * The most work a scene's whole state graph may take, as the search core counts it: the value of
 * line's, measured on its rows (measurements 6.2); a tree within the limit of states takes a small
 * part of it, which the kind's test holds, and is not measured of its own.
 */
export const workLimit = 10_000_000;

export const tree = withCases(treeKind(limit, workLimit));
