// What the learner's touch and keys mean on the panel of tree, with no DOM: a touch that starts and
// ends on the same target is a tap there, and each target plays one move. A node laid and not grown
// with children to grow, anywhere in its cell, plays grow, where the scene plays it; an option plays
// choose, which the rules let go at a second tap on the option chosen. The root grown, a node grown,
// a leaf, a tick cell, a group of the choices and its things take no tap: they are the pen's, or the
// state's. The move of a fork's option, grow-all, is no tap: a lesson's fork plays it by its view.
// The arrows move a cursor along the targets — the nodes top down, then the options —, and Enter or
// Space taps there. What the panel says after a tap is the part it acted on as it stands: the node
// grown, or the option chosen or let go.

import type { Move, Scene, State } from "../../kinds/tree/kind.js";
import { optionPart } from "../../kinds/tree/scene.js";
import { type Aimed, cursorSaid, type StagePart } from "../panel.js";
import type { Layout } from "./layout.js";
import { targetsOf } from "./shown.js";

/** What a tap lands on: its part, its box, and the move it plays. */
export interface Target extends Aimed {
  readonly move: Move;
}

/**
 * What a tap may land on at a state, in the keys' order: each node laid and not grown with children
 * to grow, top to bottom, where the scene plays grow; the options, where it plays choose.
 */
export function targets(l: Layout, scene: Scene, state: State): readonly Target[] {
  const options = new Map(l.options.map((o) => [optionPart(o.option.id), o.option.id] as const));
  return targetsOf(l, scene, state).map((aimed): Target => {
    const option = options.get(aimed.id);
    return { ...aimed, move: option === undefined ? { grow: aimed.id } : { choose: option } };
  });
}

/**
 * The parts a move acts on, by their IDs: a lesson's next tap marks them — the node a grow grows,
 * the option a choice chooses. A fork's grow-all is no tap and marks none, nor, until the panel of
 * coins, a move of coins.
 */
export function movedParts(stage: { readonly move: Move }): readonly string[] {
  const { move } = stage;
  if ("grow" in move) return [move.grow];
  if ("choose" in move) return [optionPart(move.choose)];
  return [];
}

/** What the panel says after a tap: the part it acted on as it stands, by its label and its look. */
export const tapSaid = (
  target: Target,
  parts: readonly Pick<StagePart, "id" | "label" | "look">[],
): string => cursorSaid(parts.find((part) => part.id === target.id));
