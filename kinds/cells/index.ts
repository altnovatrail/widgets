// The kind cells as a module's build and the widget take it: the registry's operations and goals,
// within the kind's one limit of states.
import { cellsKind } from "./kind.js";
import { registry } from "./registry.js";

/**
 * The most states a scene's whole state graph may hold, at a build and on a device alike. It
 * bounds every scene of every operation, so a new operation whose scenes need more raises it, and
 * every scene of the kind is proved again.
 */
export const limit = 10_000;

export const cells = cellsKind(registry, limit);
