// The kind moves as a module's build and the widget take it, within the kind's one limit of states
// and one of work.
import { movesKind } from "./kind.js";

/**
 * The most states a scene's whole state graph may hold, at a build and on a device alike: the
 * value of line's. Two jugs come to tens of states, three with a tap to a few thousand at the
 * largest capacities, and a road to one a minute, so every scene the kind reads keeps within it,
 * which the kind's test holds.
 */
export const limit = 5_000;

/**
 * The most work a scene's whole state graph may take, as the search core counts it: the value of
 * line's, measured on its rows (measurements 6.2); the largest scene of three jugs takes a part of
 * it, which the kind's test holds.
 */
export const workLimit = 10_000_000;

export const moves = movesKind(limit, workLimit);
