// What the learner's touch and keys mean on the panel of boxes, with no DOM: a touch that starts and
// ends on the same target is a tap there, and each target plays one move. A row with a ball still
// in, anywhere across it, takes a ball of its colour out, where the scene plays out; the button,
// and the bag where the scene plays draw and not out, take one ball without looking while one is
// left; an option chooses it, where the scene plays choose, and the one chosen, tapped again, is
// let go by the kind's rule. A ball, a box, a slot and the bag where the scene plays out take no
// tap: they are the pen's. The arrows move a cursor along the targets — the bag, the rows top
// down, the button, the options —, and Enter or Space taps there. What the panel says after a tap
// is the part it acted on as it stands: the box a ball went to, the option chosen or let go. Over a
// scene a tap plays a move on, the panel lays the learner's undo and reset.

import { type Move, outOf, type Scene, type State } from "../../kinds/boxes/kind.js";
import type { AnyMove } from "../../kinds/boxes/modes.js";
import { moveButton, PUT, ROUND } from "../../kinds/boxes/parts.js";
import { ballName, boxPart, DRAW, optionPart, rowPart } from "../../kinds/boxes/scene.js";
import { type Aimed, cursorSaid, type StagePart } from "../panel.js";
import type { Layout } from "./layout.js";
import { targetsOf } from "./shown.js";

/** What a tap lands on: its part, its box and the move it plays. */
export interface Target extends Aimed {
  readonly move: Move;
}

/**
 * What a tap may land on at a state, in the keys' order, each one move the rules take: the bag,
 * where the scene plays draw and not out, and the button, a draw of one; each row with a ball
 * still in, a ball of its colour out; the options, a choice.
 */
export function targets(l: Layout, scene: Scene, state: State): readonly Target[] {
  const rows = new Map(
    scene.balls.map((ball) => [rowPart(ballName(ball)), ballName(ball)] as const),
  );
  const options = new Map((scene.options ?? []).map((o) => [optionPart(o.id), o.id] as const));
  return targetsOf(l, scene, state).map((aimed): Target => {
    const ball = rows.get(aimed.id);
    if (ball !== undefined) return { ...aimed, move: { out: ball } };
    const option = options.get(aimed.id);
    return { ...aimed, move: option === undefined ? { draw: 1 } : { choose: option } };
  });
}

/**
 * The part a move's taps land on, by its ID, which a lesson's next tap marks: the row a ball comes
 * out of, the button that draws, that lays a round or a thing, or that puts things into a box or
 * takes them out, the option chosen; none for a number supposed, which only a fork's option plays.
 */
export function movedParts(stage: { readonly move: AnyMove }): readonly string[] {
  const { move } = stage;
  if ("out" in move) return [rowPart(move.out)];
  if ("draw" in move) return [DRAW];
  if ("round" in move) return [ROUND];
  if ("put" in move) return [PUT];
  if ("give" in move) return [moveButton("give", move.give.box, move.give.count)];
  if ("take" in move) return [moveButton("take", move.take.box, move.take.count)];
  if ("suppose" in move) return [];
  return [optionPart(move.choose)];
}

/**
 * How many taps make a move, each a version of its own: a draw of n balls, n rounds and n things
 * more are n taps of their button.
 */
export function taps(move: AnyMove): number {
  if ("draw" in move) return move.draw;
  if ("round" in move) return move.round;
  return "put" in move ? move.put : 1;
}

/** The box a move filled, from the state before to the state after; none where no ball came out. */
export function filledBox(scene: Scene, before: State, after: State): string | undefined {
  const was = outOf(scene, before);
  const now = outOf(scene, after);
  const ball = scene.balls
    .map(ballName)
    .find((name) => (now.get(name) ?? 0) > (was.get(name) ?? 0));
  return ball === undefined ? undefined : boxPart(ball);
}

/**
 * What the panel says after a tap, on the parts of the state it played to: after a ball out or a
 * draw, the box the ball went to as it stands, so a draw tells which colour the bag gave; after a
 * choice, the option chosen or let go; nothing where the move filled no box.
 */
export function tapSaid(
  target: Target,
  scene: Scene,
  before: State,
  after: State,
  parts: readonly Pick<StagePart, "id" | "label" | "look">[],
): string {
  const id = "choose" in target.move ? target.id : filledBox(scene, before, after);
  return id === undefined ? "" : cursorSaid(parts.find((part) => part.id === id));
}

/**
 * Whether the panel lays the learner's undo and reset over a scene: one on which a tap plays a
 * move — takes a ball out, draws or chooses —, by the scene alone, so that the bar neither comes
 * nor goes with the width. A ball out comes back by no move, and a finger has no key chord. A bag
 * only to look at takes none.
 */
export const undoes = (scene: Pick<Scene, "out" | "draw" | "choose">): boolean =>
  scene.out || scene.draw !== null || scene.choose;
