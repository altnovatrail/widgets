// The kind balance as a module's build and the widget take it, within the kind's one limit of
// states and one of work.
import { balanceKind } from "./kind.js";

/**
 * The most states a scene's whole state graph may hold, at a build and on a device alike: a tap
 * chooses one of at most ten options or lets it go, so a scene has eleven states at most.
 */
export const limit = 20;

/**
 * The most work a scene's whole state graph may take, as the search core counts it: a state is one
 * short ID, so the eleven states of ten options take a small part of it. The answer's work is the
 * core of constraints', within that core's own limit.
 */
export const workLimit = 100_000;

export const balance = balanceKind(limit, workLimit);
