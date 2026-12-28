// What the learner's touch and keys mean on the panel of cards: a tap that starts and ends on the
// same card or option a tap acts on is the move that chooses it, or lets it go, or, on an option
// that names a count, lays the count or takes it back, or, on one that names a tile, tries it in
// the gap. Where a tap lays tiles, a tap on a gap chooses it, a tile of the box tapped then lies in
// it, and the gap chosen tapped again turns the tile in it, or, empty, is let go. Where a tap fills
// the circles, a part or a circle's total is chosen alike, and a number of the box tapped then is
// written there, or taken back where it is written there already; the slot chosen tapped again
// stays chosen. A tap on a circle's name, where the scene lets it, writes beside it how many are
// outside the circle. The arrows move a cursor along what a tap acts on, in the scene's order, and
// Enter or Space taps there. Nothing here names the DOM.

import { partsOf } from "../../kinds/cards/circles.js";
import { lying, type Move, type Scene, type State } from "../../kinds/cards/kind.js";
import { laidOptions } from "../../kinds/cards/parts.js";
import { circleIds, type missId, missIds, numberId } from "../../kinds/cards/scene.js";
import type { Point } from "../frame.js";
import { type Aimed, inAimed, tappedOn } from "../panel.js";
import type { CirclesLaid } from "./circles.js";
import { acted, type Layout, partBoxes } from "./layout.js";
import { regionAt } from "./three.js";

/** What a tap acts on: by its box, or, a part of circles laid so, by the whole of its shape. */
export interface Target extends Aimed {
  /** The circles whose part it is, found by its shape. */
  readonly circles?: CirclesLaid;
}

/** Whether a point of the stage lies on a target. */
export const holds = (target: Target, p: Point): boolean =>
  target.circles === undefined ? inAimed(target, p) : regionAt(target.circles, p) === target.id;

/** Whether a tap fills the circles with numbers of their box. */
export const fills = (scene: Scene): boolean => (scene.circles?.fill ?? null) !== null;

/**
 * What a tap acts on in the circles: a total to fill, a count outside a circle it writes, then the
 * parts it fills or chooses — after those counts, as they stand in the shape of the part outside —,
 * then the numbers of their box.
 */
function circleTargets(scene: Scene): readonly string[] {
  const circles = scene.circles;
  if (circles === null) return [];
  const totals = circleIds.slice(0, circles.sets.length);
  return [
    ...totals,
    ...missIds(circles),
    ...partsOf(circles),
    ...(circles.fill?.numbers ?? []).map(numberId),
  ];
}

/**
 * What a tap acts on, in the scene's order: the cards a tap chooses, the gaps and the tiles of the
 * box where a tap lays tiles, the parts of the circles a tap chooses or fills and the circles'
 * totals it fills, and the numbers of their box, then each option a tap chooses, counts by or
 * tries a tile by, in the order the panel lays them.
 */
export function targets(scene: Scene): readonly string[] {
  const on = acted(scene);
  return [
    ...scene.groups.flatMap((g) => g.cards.map((c) => c.id)).filter((id) => on.has(id)),
    ...circleTargets(scene).filter((id) => on.has(id)),
    ...laidOptions(scene)
      .filter((o) => on.has(o.id))
      .map((o) => o.id),
  ];
}

/**
 * What a tap acts on with its box on the stage, in the scene's order: none on a heading, a hairline
 * or the table, nor on a card or an option a tap does not act on. A circle's total is aimed at by
 * its box over the circle, not by the circle, whose room its parts share; a part of three circles
 * by its whole shape, since its cards lie wider than the room of its count; the count outside a
 * circle by the circle's name and total with it, a part under them coming before it.
 */
export function aimed(scene: Scene, l: Layout): readonly Target[] {
  const boxes = partBoxes(l);
  const totals = new Map(
    (l.circles?.circles ?? []).flatMap((c) =>
      c.total === null ? [] : [[c.id, c.total.box] as const],
    ),
  );
  const names = new Map(
    (l.circles?.circles ?? []).flatMap(({ miss }) =>
      miss === null ? [] : [[miss.id, miss.touch] as const],
    ),
  );
  return targets(scene).flatMap((id) => {
    const box = totals.get(id) ?? names.get(id) ?? boxes.get(id);
    if (box === undefined) return [];
    const c = l.circles;
    const shaped = c?.shaped === true && c.regions.some((region) => region.id === id);
    return [shaped ? { id, box, circles: c } : { id, box }];
  });
}

/**
 * The move of a tap on what it acts on with no gap chosen: the count an option names, the tile it
 * tries, the count outside the circle it is, else the choice of it.
 */
export function moveOf(scene: Scene, id: string): Move {
  const circle = missIds(scene.circles).indexOf(id as ReturnType<typeof missId>);
  if (circle !== -1) return { miss: circleIds[circle] as (typeof circleIds)[number] };
  const counter = scene.counters.find((c) => c.id === id);
  if (counter !== undefined) return { count: counter.json };
  const tried = scene.options.find((o) => o.id === id)?.try ?? null;
  return tried === null ? { choose: id } : { try: { card: tried } };
}

/** What a tap, or Enter, on a target does. */
export interface Acted {
  readonly move?: Move;
  /** The gap or slot chosen after it, by its ID, or null where none is; left out where it is let go. */
  readonly gap?: string | null;
  /**
   * Whether the panel is to say to tap the gap first: a tile of the box tapped with none chosen,
   * or a number of the box of the circles with no part chosen.
   */
  readonly gapFirst?: true;
}

/**
 * What a tap does on a target with the gap chosen, if any: a gap not chosen is chosen; the gap
 * chosen turns the tile laid in it and stays chosen, or, empty, is let go; a tile of the box lies
 * in the gap chosen, which stays chosen so that another tile takes its place — the tile lying there
 * already makes no move —, or with none chosen is the choice of it where a tap chooses it; anything
 * else makes its move, and lets the gap go. A slot of the circles is chosen, and, chosen, stays so:
 * with none chosen a number does nothing there, so a child told after a wrong number to tap the
 * part, then its number, must not lose the part by the first of the two taps. A number of their box
 * is written in the slot chosen, which stays chosen, the rules taking it back where it is written
 * there already.
 */
export function act(scene: Scene, state: State, gap: string | undefined, id: string): Acted {
  const fill = scene.circles?.fill ?? null;
  if (fill?.at.includes(id)) return { gap: id };
  const number = fill?.numbers.find((n) => numberId(n) === id);
  if (number !== undefined) {
    return gap === undefined ? { gapFirst: true } : { move: { fill: { at: gap, number } }, gap };
  }
  const lays = scene.box.length > 0;
  if (lays && scene.gaps.includes(id)) {
    if (gap !== id) return { gap: id };
    return lying(scene, state).has(id) ? { move: { turn: { at: id } }, gap: id } : { gap: null };
  }
  if (lays && scene.box.includes(id)) {
    // The tile lying in the gap chosen already, tapped in its row, stays as it lies, turned or not.
    if (gap !== undefined && lying(scene, state).get(gap)?.card === id) return { gap };
    if (gap !== undefined) return { move: { place: { at: gap, card: id } }, gap };
    if (scene.choosable.includes(id)) return { move: { choose: id } };
    return { gapFirst: true };
  }
  return { move: moveOf(scene, id) };
}

/** What a touch pressed at one point of the stage and lifted at another acts on; none off a target. */
export const tapOn = (scene: Scene, l: Layout, from: Point, to: Point): string | undefined =>
  tappedOn(aimed(scene, l), from, to, holds)?.id;
