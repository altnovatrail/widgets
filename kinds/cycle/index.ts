// The kind cycle as a module's build and the widget take it, within the kind's one limit of states
// and one of work.
import { cycleKind } from "./kind.js";

/**
 * The most states a scene's whole state graph may hold, at a build and on a device alike: the
 * value of line's. A clock that turns has a state for each hour of a whole turn either way, 25,
 * and the clocks to choose one for each chosen and one for none: two clocks that turn beside six
 * to choose, the most a dial holds, are 4 375 states.
 */
export const limit = 5_000;

/**
 * The most work a scene's whole state graph may take, as the search core counts it: the value of
 * line's, measured on its rows (measurements 6.2); a dial's largest graph, under the longest IDs,
 * keeps within it, which the kind's test holds, and is not measured of its own.
 */
export const workLimit = 10_000_000;

export const cycle = cycleKind(limit, workLimit);
