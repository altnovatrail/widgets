// The kind games as a module's build and the widget take it, within the kind's one limit of states
// and one of work.
import { gamesKind } from "./kind.js";

/**
 * The most states a scene's whole state graph may hold, at a build and on a device alike: the
 * value of line's. A game has a state for each number left and each turn, 37 at the largest, and
 * marks toward a goal one state each, so every scene the kind reads keeps far within it, which the
 * kind's test holds. The game itself is laid within the core of games' own limits.
 */
export const limit = 5_000;

/**
 * The most work a scene's whole state graph may take, as the search core counts it: the value of
 * line's, measured on its rows (measurements 6.2); the largest scene takes a part of a hundredth of
 * it, which the kind's test holds.
 */
export const workLimit = 10_000_000;

export const games = gamesKind(limit, workLimit);
