// The kind balance as a module's build and the widget take it, within the kind's one limit of
// states and one of work.
import { balanceKind } from "./kind.js";

/**
 * The most states a scene's whole state graph may hold, at a build and on a device alike: the
 * values of cells', within which a graph ends within a second on the stand-in for a phone
 * (measurements 11.1). A tap among options has eleven states at most, times what the row of the
 * chain may hold and the thing supposed — 384 on the row of Сам, 64 on Ключ's, whose goal of the
 * chain chooses no option —; moves on balances have one for each way of changing them, and a scene
 * whose graph passes the limit enters no module.
 */
export const limit = 3_000;

/**
 * The most work a scene's whole state graph may take, as the search core counts it: the value of
 * cells', within which a graph ends within a second on the stand-in for a phone (measurements
 * 11.1). The answer's work, where a tap chooses it, is the core of constraints', within that
 * core's own limit.
 */
export const workLimit = 6_000_000;

export const balance = balanceKind(limit, workLimit);
