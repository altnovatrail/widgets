// The kind cycle as a module's build and the widget take it, within the kind's one limit of states
// and one of work.
import { cycleKind } from "./kind.js";

/**
 * The most states a scene's whole state graph may hold, at a build and on a device alike: the
 * value of line's. A dial has a state for each clock chosen and one for none, nine at most.
 */
export const limit = 5_000;

/**
 * The most work a scene's whole state graph may take, as the search core counts it: the value of
 * line's, measured on its rows (measurements 6.2); a dial's few states take a small part of it,
 * and are not measured of their own.
 */
export const workLimit = 10_000_000;

export const cycle = cycleKind(limit, workLimit);
