// The kind line as a module's build and the widget take it: the registry's operations and goals,
// within the kind's one limit of states and one of work.
import { lineKind } from "./kind.js";
import { registry } from "./registry.js";

/**
 * The most states a scene's whole state graph may hold, at a build and on a device alike: the
 * same as the kind cells', which bounds a hint on a phone; posts on eleven free places, the
 * course's largest scene of posts, take 2,048 states.
 */
export const limit = 3_000;

/**
 * The most work a scene's whole state graph may take, as the search core counts it, at a build and
 * on a device alike: the same as the kind cells'. A state of the line carries a few numbers, so the
 * course's scenes take a small part of it; a change of it proves every scene again.
 */
export const workLimit = 6_000_000;

export const line = lineKind(registry, limit, workLimit);
