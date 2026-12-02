// The kind cells as a module's build and the widget take it: the registry's operations and goals,
// within the kind's one limit of states.
import { cellsKind } from "./kind.js";
import { registry } from "./registry.js";

/**
 * The most states a scene's whole state graph may hold, at a build and on a device alike. It
 * bounds every scene of every operation, and is as low as a hint on a phone asks: a new operation
 * whose scenes need more makes the moves faster before it raises it, measured by just graphs, and
 * every scene of the kind is proved again.
 */
export const limit = 3_000;

export const cells = cellsKind(registry, limit);
