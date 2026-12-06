// The kind cells as a module's build and the widget take it: the registry's operations and goals,
// within the kind's one limit of states and one of work.
import { cellsKind } from "./kind.js";
import { registry } from "./registry.js";

/**
 * The most states a scene's whole state graph may hold, at a build and on a device alike. It
 * bounds every scene of every operation, and is as low as a hint on a phone asks: a new operation
 * whose scenes need more makes the moves faster before it raises it, measured by just graphs, and
 * every scene of the kind is proved again.
 */
export const limit = 3_000;

/**
 * The most work a scene's whole state graph may take, as the search core counts it, at a build and
 * on a device alike: as much as a phone's stand-in does within a second on the operation whose
 * work is slowest, measured by just graphs. It refuses a scene whose states carry hundreds of
 * marks or places, or have a hundred thousand moves to try, though their count is within the
 * limit of states; a change of it, or of how the search counts work, proves every scene again.
 */
export const workLimit = 6_000_000;

/**
 * The most tries the reading of a scene makes as it parts the cells every way into parts of one
 * shape, for the goals that count the ways or the cells of a part: a scene past it is refused, so a
 * change of it proves every such scene again.
 */
export { alikeTries } from "./alike.js";
/**
 * The most places of a task's set of figures the reading of a scene tries for the answer of the
 * figures that fill the cells, beside the two limits of the graph: a scene past it is refused, so
 * a change of it proves every scene of a set again.
 */
export { fillTries } from "./set.js";

export const cells = cellsKind(registry, limit, workLimit);
