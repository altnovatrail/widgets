// The core of enumeration: what a key that is a count, a maximum or a minimum reads off a scene's
// whole state graph, which the search core builds within the kind's limit. It adds no state to the
// graph and walks it no deeper, so the kind's one limit bounds it as it bounds the search.
import { canonicalKey } from "./key.js";
import type { Json } from "./kind.js";
import type { StateGraph, StateNode } from "./search.js";

/**
 * The states of the graph that meet the goal, in the graph's order; where images is given, the
 * first of each class alone, a state being one with every state images makes of it. images gives a
 * state's whole orbit under the scene's symmetries, so that the first of a class stands for it
 * whichever of its states the graph finds first.
 */
export function counted<State extends Json, Move>(
  graph: StateGraph<State, Move>,
  images?: (state: State) => readonly State[],
): StateNode<State, Move>[] {
  const seen = new Set<string>();
  const found: StateNode<State, Move>[] = [];
  for (const node of graph.nodes) {
    if (!node.goal || seen.has(node.key)) {
      continue;
    }
    found.push(node);
    for (const image of images?.(node.state) ?? []) {
      seen.add(canonicalKey(image));
    }
  }
  return found;
}

/**
 * How many ways of the fewest moves lead from the scene to a state that meets the goal, and the
 * nearest such states, in the graph's order; undefined where no state meets it. A way is a sequence
 * of moves, so two moves from one state to another are two ways; a move that leads to a state of
 * its own layer or an earlier one starts no way of the fewest moves. The count is a sum that may
 * pass the safe integers, which the caller checks: it then is no longer exact.
 */
export function ways<State, Move>(
  graph: StateGraph<State, Move>,
): { readonly count: number; readonly ends: readonly StateNode<State, Move>[] } | undefined {
  const nearest = graph.nodes.find((node) => node.goal);
  if (nearest === undefined) {
    return undefined;
  }
  // The graph lists its states by layers, so every way into a state is summed before it is read.
  const count: number[] = graph.nodes.map((node) => (node.layer === 0 ? 1 : 0));
  for (const node of graph.nodes) {
    for (const edge of node.next) {
      if ((graph.nodes[edge.to] as StateNode<State, Move>).layer === node.layer + 1) {
        count[edge.to] = (count[edge.to] as number) + (count[node.index] as number);
      }
    }
  }
  const ends = graph.nodes.filter((node) => node.goal && node.layer === nearest.layer);
  return {
    count: ends.reduce((sum, node) => sum + (count[node.index] as number), 0),
    ends,
  };
}

/**
 * The greatest or least measure of a state that meets the goal, and the index of every state of
 * that measure, in the order given; undefined where no state meets it. Throws a RangeError where a
 * measure is no safe integer: a kind's rules are exact, so a fraction is a fault of the kind.
 */
export function extreme<State>(
  nodes: readonly { readonly index: number; readonly goal: boolean; readonly state: State }[],
  which: "max" | "min",
  measure: (state: State) => number,
): { readonly value: number; readonly at: readonly number[] } | undefined {
  let value: number | undefined;
  let at: number[] = [];
  for (const node of nodes) {
    if (!node.goal) {
      continue;
    }
    const measured = measure(node.state);
    if (!Number.isSafeInteger(measured)) {
      throw new RangeError(`a measure is a safe integer: ${String(measured)}`);
    }
    if (value === undefined || (which === "max" ? measured > value : measured < value)) {
      value = measured;
      at = [node.index];
    } else if (measured === value) {
      at.push(node.index);
    }
  }
  return value === undefined ? undefined : { value, at };
}
