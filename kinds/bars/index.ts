// The kind bars as a module's build and the widget take it, within the kind's one limit of states
// and one of work.
import { barsKind } from "./kind.js";
import { withModes } from "./modes.js";

/**
 * The most states a scene's whole state graph may hold, at a build and on a device alike: the
 * value of line's. Options to choose have a state for each and one for none, seven at most; the
 * counts two pairs to add reach within 24 things a group, 625 at most, those of a kind in packs of
 * ten each its most and one, held to this limit, or a way and its way back, beside add or not,
 * multiply them; ways past those the scene reads by their counts, held with the options' choices to
 * this limit, and times the moves from each to what the limit of work takes; deal and pack add a state for each round or box; the pairs of
 * two rows that never cross, 1716 for rows of six and seven, multiply them too, and rows of seven
 * and seven pass the limit of work. A strip cut into 4, into 3 and into 2 has 36 states, and eight
 * numbers to write make 324 of them; a scene of strips past the limit is refused as it is read. Twenty-four
 * heads swapped, beside six options, are 175 states; a job of six cuts played for 24 hours, 1057 at
 * most; pieces that double, 98; a point moved, 588; a store that is refilled, 2730; strips that are at
 * least so long, this limit, past which such a scene is refused as it is read.
 */
export const limit = 5_000;

/**
 * The most work a scene's whole state graph may take, as the search core counts it: the value of
 * line's, measured on its rows (measurements 6.2); a choice's few states take a small part of it,
 * and are not measured of their own.
 */
export const workLimit = 10_000_000;

/** The kind's things in groups and rows alone, which a test of that mode takes with its types. */
export const things = barsKind(limit, workLimit);

export const bars = withModes(things);
