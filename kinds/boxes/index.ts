// The kind boxes as a module's build and the widget take it, within the kind's one limit of states
// and one of work.
import { boxesKind } from "./kind.js";
import { withModes } from "./modes.js";

/**
 * The most states a scene's whole state graph may hold, at a build and on a device alike: the
 * value of line's. A bag has a state for each count out of each colour, at most 2,401 — four
 * colours of six —, so every bag decides where no tap chooses; where one does, times one for each
 * option and one for none: three colours of eight, 729, keep within it with five options and pass
 * it with six, four colours of six pass it with any, and a scene past it does not decide. Things shared
 * out have a state for each count of them laid, 61 at most, and heaps one for each thing given
 * towards those that show the answer, as many, each times the options' choices: both decide.
 */
export const limit = 5_000;

/**
 * The most work a scene's whole state graph may take, as the search core counts it: the value of
 * line's, measured on its rows (measurements 6.2); the largest bag within the limit of states
 * takes a part of it, which the kind's test holds, and is not measured of its own.
 */
export const workLimit = 10_000_000;

/** The kind's bag alone, which a test of that mode takes with its types. */
export const bag = boxesKind(limit, workLimit);

export const boxes = withModes(bag);
