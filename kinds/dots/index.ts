// The kind dots as a module's build and the widget take it, within the kind's one limit of states
// and one of work.
import { dotsKind } from "./kind.js";

/**
 * The most states a scene's whole state graph may hold, at a build and on a device alike: the
 * value of line's. A drawing has a state for every set of its pieces shaded, with each number of
 * Pip's box chosen or none, and the count reads every set of pieces within the same limit: the
 * topic's most cut drawing, nine pieces beside a box of five, takes 3,072 states, and a drawing of
 * thirteen pieces passes the limit by its sets alone, so its count enters no module. A scene that
 * keeps copies has those states again for each count of figures the solver has kept in the
 * count's order: six tiles of seven squares beside a box of five take 3,072 too.
 */
export const limit = 5_000;

/**
 * The most work a scene's whole state graph may take, as the search core counts it: the value of
 * line's, measured on its rows (measurements 6.2); the topic's most cut drawing takes under half
 * of it, and is not measured of its own.
 */
export const workLimit = 10_000_000;

export const dots = dotsKind(limit, workLimit);
