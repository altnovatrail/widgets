// The kind boxes as a module's build and the widget take it, within the kind's one limit of states
// and one of work.
import { boxesKind } from "./kind.js";

/**
 * The most states a scene's whole state graph may hold, at a build and on a device alike: the
 * value of line's. A bag has a state for each count out of each colour, at most 729 — three
 * colours of eight —, times one for each option and one for none where a tap chooses: five
 * options keep the largest bag within it, six pass it, and that scene does not decide.
 */
export const limit = 5_000;

/**
 * The most work a scene's whole state graph may take, as the search core counts it: the value of
 * line's, measured on its rows (measurements 6.2); the largest bag within the limit of states
 * takes a part of it, which the kind's test holds, and is not measured of its own.
 */
export const workLimit = 10_000_000;

export const boxes = boxesKind(limit, workLimit);
