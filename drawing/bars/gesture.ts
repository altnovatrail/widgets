// What the learner's touch and keys mean on the panel of bars, with no DOM: a touch that starts and
// ends on the same target is a tap there. A button «+» under a group puts one thing of its kind
// there, `add`; «+2» under a fence grows one of its heads, `grow`; an option chooses it, and the
// one chosen again lets it go, `choose`. In rows a thing moves by two taps: a tap on a thing of a
// row things may leave chooses it — no move —, a tap on another thing of its row chooses that one
// and on itself lets it go; while it is chosen, a tap anywhere on a row a way leads to from its own
// moves one thing of its kind there, `move`. A group's holder, a head, a cell, a gap and the bar
// take no tap: they are the pen's, and so are the things of a row none leaves. The arrows move a
// cursor along the targets — the things or the rows top down, the buttons, then the options —, and
// Enter or Space taps there. What the panel says after a tap is what the groups it changed now hold
// and how far the bar is filled, or the thing or the option as it stands, or, where the rules refuse
// the move, why.

import type { Move } from "../../kinds/bars/kind.js";
import type { Scene } from "../../kinds/bars/scene.js";
import type { Box } from "../frame.js";
import { cursorSaid, type StagePart } from "../panel.js";
import { addPart, growPart, type Layout, optionPart } from "./layout.js";
import { groupName, heldSaid, type Language, refusal } from "./text.js";

/**
 * What a tap lands on: its part, its box, and the move it plays — or, a thing of a row things may
 * leave, the thing it chooses to move, or lets go where it is the one chosen, which is no move.
 */
export interface Target {
  readonly id: string;
  readonly box: Box;
  readonly move?: Move;
  readonly pick?: string;
}

/** Whether things may leave a group's row: a way of move leads from it. */
const leaves = (scene: Scene, group: string): boolean =>
  scene.ways.some((way) => way.from === group);

/**
 * The targets of the rows, top down: while a thing is chosen, each row a way leads to from its own
 * as a whole, a tap there moving one thing of its kind; and the things of every other row things
 * may leave, but those a fence hides, a tap choosing one.
 */
function rowTargets(l: Layout, scene: Scene, picked: string | null): Target[] {
  const chosen = l.things.find((t) => t.standing.part === picked);
  const from = chosen?.standing.group;
  return l.groups.flatMap((g): Target[] => {
    const id = g.group.id;
    if (chosen !== undefined && scene.ways.some((way) => way.from === from && way.to === id)) {
      const thing = chosen.standing.thing;
      return [
        { id, box: g.box, move: { move: { from: from as string, to: id, count: 1, thing } } },
      ];
    }
    if (!leaves(scene, id)) return [];
    return l.things
      .filter((t) => t.standing.group === id && !t.standing.hidden)
      .map((t) => ({ id: t.standing.part, box: t.box, pick: t.standing.part }));
  });
}

/**
 * What a tap may land on, in the keys' order: in rows by group where the scene moves things, the
 * things and the rows the thing chosen may go to, top down; each button the scene plays, group by
 * group; then the options. One thing or one head at a tap.
 */
export function targets(l: Layout, scene: Scene, picked: string | null = null): readonly Target[] {
  return [
    ...rowTargets(l, scene, picked),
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
 * The parts a move's taps land on, by their IDs, which a lesson's next tap marks: the button that
 * adds the thing or grows the heads, the option chosen, or the two rows a thing moves between.
 */
export function movedParts(stage: { readonly move: Move }): readonly string[] {
  const { move } = stage;
  if ("choose" in move) return [optionPart(move.choose)];
  if ("add" in move) return [addPart(move.add.to, move.add.thing)];
  if ("grow" in move) return [growPart(move.grow.in)];
  return [move.move.from, move.move.to];
}

/** What a group holds, its things or its heads grown, but those a fence hides. */
function heldIn(
  l: Layout,
  group: Scene["groups"][number],
  grown: boolean,
  lang: Language,
  bar: { readonly filled: number; readonly whole: number } | null,
): string {
  // What a fence hides is the statement's unknown: it is not counted aloud.
  const things = l.things.filter((t) => t.standing.group === group.id && !t.standing.hidden);
  const count = grown
    ? things.filter((t) => t.standing.thing === group.heads?.grown).length
    : things.length;
  return heldSaid(groupName(group, lang), { grown, count }, bar, lang);
}

/**
 * What the panel says after a tap, on the layout of the state it played to: why, where the rules
 * refused its move; after a choice, or a thing chosen to move or let go, the part as it stands;
 * after a thing added or a head grown, what the group holds — its things, or its heads grown — and
 * how far the bar is filled where the scene fills it; after a thing moved, what the row it left and
 * the row it joined hold.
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
  if (move === undefined || "choose" in move) {
    return cursorSaid(parts.find((part) => part.id === target.id));
  }
  const ids =
    "move" in move ? [move.move.from, move.move.to] : ["add" in move ? move.add.to : move.grow.in];
  const groups = scene.groups.filter((g) => ids.includes(g.id));
  if (groups.length === 0) return "";
  const bar =
    scene.fill && l.bar !== null
      ? {
          filled: Math.max(0, ...l.things.map((t) => t.standing.cells?.[1] ?? 0)),
          whole: l.bar.whole,
        }
      : null;
  return groups.map((g) => heldIn(l, g, "grow" in move, lang, bar)).join(" ");
}
