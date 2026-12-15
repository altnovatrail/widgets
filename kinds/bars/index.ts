// The kind bars as a module's build and the widget take it, within the kind's one limit of states
// and one of work.
import { barsKind } from "./kind.js";

/**
 * The most states a scene's whole state graph may hold, at a build and on a device alike: the
 * value of line's. Options to choose have a state for each and one for none, seven at most; the
 * counts two pairs to add reach within 20 things in all, 231 at most, or a way and its way back,
 * beside add or not, multiply them; the pairs of two rows that never cross, 1716 for rows of six
 * and seven, do too, and rows of seven and seven pass the limit of work.
 */
export const limit = 5_000;

/**
 * The most work a scene's whole state graph may take, as the search core counts it: the value of
 * line's, measured on its rows (measurements 6.2); a choice's few states take a small part of it,
 * and are not measured of their own.
 */
export const workLimit = 10_000_000;

export const bars = barsKind(limit, workLimit);
