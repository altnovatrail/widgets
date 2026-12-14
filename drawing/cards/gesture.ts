// What the learner's touch and keys mean on the panel of cards: a tap that starts and ends on the
// same card or option a tap acts on is the move that chooses it, or lets it go, or, on an option
// that names a count, lays the count or takes it back, or, on one that names a tile, tries it in
// the gap. Where a tap lays tiles, a tap on a gap chooses it, a tile of the box tapped then lies in
// it, and the gap chosen tapped again turns the tile in it, or, empty, is let go. The arrows move a
// cursor along what a tap acts on, in the scene's order, and Enter or Space taps there. Nothing
// here names the DOM.
import { lying, type Move, type Scene, type State } from "../../kinds/cards/kind.js";
import { laidOptions } from "../../kinds/cards/parts.js";
import type { Point } from "../frame.js";
import { type Aimed, tapIn } from "../panel.js";
import { acted, type Layout, partBoxes } from "./layout.js";

/**
 * What a tap acts on, in the scene's order: the cards a tap chooses, the gaps and the tiles of the
 * box where a tap lays tiles, then each option a tap chooses, counts by or tries a tile by, in the
 * order the panel lays them.
 */
export function targets(scene: Scene): readonly string[] {
  const on = acted(scene);
  return [
    ...scene.groups.flatMap((g) => g.cards.map((c) => c.id)).filter((id) => on.has(id)),
    ...laidOptions(scene)
      .filter((o) => on.has(o.id))
      .map((o) => o.id),
  ];
}

/**
 * What a tap acts on with its box on the stage, in the scene's order: none on a heading, a hairline
 * or the table, nor on a card or an option a tap does not act on.
 */
export function aimed(scene: Scene, l: Layout): readonly Aimed[] {
  const boxes = partBoxes(l);
  return targets(scene).flatMap((id) => {
    const box = boxes.get(id);
    return box === undefined ? [] : [{ id, box }];
  });
}

/**
 * The move of a tap on what it acts on with no gap chosen: the count an option names, the tile it
 * tries, else the choice of it.
 */
export function moveOf(scene: Scene, id: string): Move {
  const counter = scene.counters.find((c) => c.id === id);
  if (counter !== undefined) return { count: counter.json };
  const tried = scene.options.find((o) => o.id === id)?.try ?? null;
  return tried === null ? { choose: id } : { try: { card: tried } };
}

/** What a tap, or Enter, on a target does. */
export interface Acted {
  readonly move?: Move;
  /** The gap chosen after it, by its ID, or null where none is; left out where it is let go. */
  readonly gap?: string | null;
  /** Whether the panel is to say to tap the gap first: a tile of the box tapped with none chosen. */
  readonly gapFirst?: true;
}

/**
 * What a tap does on a target with the gap chosen, if any: a gap not chosen is chosen; the gap
 * chosen turns the tile laid in it and stays chosen, or, empty, is let go; a tile of the box lies in
 * the gap chosen, which stays chosen so that another tile takes its place — the tile lying there
 * already makes no move —, or with none chosen is
 * the choice of it where a tap chooses it; anything else makes its move, and lets the gap go.
 */
export function act(scene: Scene, state: State, gap: string | undefined, id: string): Acted {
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
  tapIn(aimed(scene, l), from, to)?.id;
