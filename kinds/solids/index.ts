// The kind solids as a module's build and the widget take it, within the kind's one limit of
// states and one of work.
import { solidsKind } from "./kind.js";

/**
 * The most states a scene's whole state graph may hold, at a build and on a device alike: the
 * values of line's. A grid a learner paints has a state for every way of painting its squares, with
 * each picture among the options chosen or none: a task's grid of three columns by three squares beside
 * five pictures takes 3,072 states, past the 3,000 of cells', and a second grid beside it passes,
 * as would the eye beside it: a scene that names a view to look at has five times the states. A
 * larger grid, painted toward its view alone, adds a state for each of its squares.
 */
export const limit = 5_000;

/**
 * The most work a scene's whole state graph may take, as the search core counts it: the value of
 * line's, within which a graph ends within a second on the stand-in for a phone (measurements 6.2).
 */
export const workLimit = 10_000_000;

export const solids = solidsKind(limit, workLimit);
