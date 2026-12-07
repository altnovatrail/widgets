// What the learner's touch and keys mean on the panel of bars, with no DOM: a touch that starts and
// ends on the same target is a tap there, and each target plays one move. A button «+» under a
// group puts one thing of its kind there, `add`; «+2» under a fence grows one of its heads, `grow`;
// an option chooses it, and the one chosen again lets it go, `choose`. A group, a thing, a head, a
// cell, a gap and the bar take no tap: they are the pen's. The arrows move a cursor along the
// targets, the buttons first and then the options, and Enter or Space taps there. What the panel
// says after a tap is what the group now holds and how far the bar is filled, or the option as it
// stands, or, where the rules refuse the move, why.

import type { Move } from "../../kinds/bars/kind.js";
import type { Scene } from "../../kinds/bars/scene.js";
import type { Box } from "../frame.js";
import { cursorSaid, type StagePart } from "../panel.js";
import { addPart, growPart, type Layout, optionPart } from "./layout.js";
import { groupName, heldSaid, type Language, refusal } from "./text.js";

/** A move a tap plays: a thing added, a head grown, an option chosen. */
export type TapMove = Exclude<Move, { readonly move: unknown }>;

/** What a tap lands on: its part, its box and the move it plays. */
export interface Target {
  readonly id: string;
  readonly box: Box;
  readonly move: TapMove;
}

/**
 * What a tap may land on, in the keys' order: each button the scene plays, group by group, then the
 * options; one thing or one head at a tap.
 */
export function targets(l: Layout): readonly Target[] {
  return [
    ...l.groups.flatMap((g) =>
      g.buttons.map(
        (b): Target => ({
          id: b.id,
          box: b.box,
          move:
            "add" in b.move
              ? { add: { to: b.move.add.to, thing: b.move.add.thing, count: 1 } }
              : { grow: { in: b.move.grow.in, count: 1 } },
        }),
      ),
    ),
    ...l.options.map(
      (o): Target => ({
        id: optionPart(o.option.id),
        box: o.box,
        move: { choose: o.option.id },
      }),
    ),
  ];
}

/**
 * The part a move's taps land on, by its ID, which a lesson's next tap marks: the button that adds
 * the thing or grows the heads, or the option chosen; none for a move between rows.
 */
export function movedParts(stage: { readonly move: Move }): readonly string[] {
  const { move } = stage;
  if ("choose" in move) return [optionPart(move.choose)];
  if ("add" in move) return [addPart(move.add.to, move.add.thing)];
  if ("grow" in move) return [growPart(move.grow.in)];
  return [];
}

/**
 * What the panel says after a tap, on the layout of the state it played to: why, where the rules
 * refused its move; after a choice the option as it stands; after a thing added or a head grown,
 * what the group holds — its things, or its heads grown — and how far the bar is filled where the
 * scene fills it.
 */
export function tapSaid(
  target: Target,
  scene: Scene,
  l: Layout,
  parts: readonly Pick<StagePart, "id" | "label" | "look">[],
  refused: string | undefined,
  lang: Language,
): string {
  if (refused !== undefined) return refusal(refused, lang);
  const { move } = target;
  if ("choose" in move) return cursorSaid(parts.find((part) => part.id === target.id));
  const id = "add" in move ? move.add.to : move.grow.in;
  const group = scene.groups.find((g) => g.id === id);
  if (group === undefined) return "";
  // What a fence hides is the statement's unknown: it is not counted aloud.
  const things = l.things.filter((t) => t.standing.group === id && !t.standing.hidden);
  const grown = "grow" in move;
  const count = grown
    ? things.filter((t) => t.standing.thing === group.heads?.grown).length
    : things.length;
  const bar =
    scene.fill && l.bar !== null
      ? {
          filled: Math.max(0, ...l.things.map((t) => t.standing.cells?.[1] ?? 0)),
          whole: l.bar.whole,
        }
      : null;
  return heldSaid(groupName(group, lang), { grown, count }, bar, lang);
}
