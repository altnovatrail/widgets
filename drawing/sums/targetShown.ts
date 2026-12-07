// What a state of a target lays on the panel of sums, worked out with no DOM over its layout: on
// the board the darts are thrown at, each dart thrown in its ring, in the order the state holds
// them, and each one still to throw in its slot under the board, a slot whose dart is thrown left
// dashed; the ring round the option chosen; and every part with its label and what it shows.

import { dartsOf, optionOf } from "../../kinds/sums/darts.js";
import type { Scene, State } from "../../kinds/sums/kind.js";
import { optionPart, totalPart } from "../../kinds/sums/targets.js";
import { circle, type Drawn } from "../line/shapes.js";
import { chosenRing, type StagePart } from "../panel.js";
import {
  dartBox,
  dartsIn,
  type LaidBoard,
  type LaidDart,
  type TargetLayout,
} from "./targetLayout.js";
import { boardLabel, dartLabel, type Language, ringLabel, said, totalLabel } from "./text.js";

/**
 * The darts of a board at a state: the darts given; or, on the board the darts are thrown at, each
 * dart thrown in its ring, then each still to throw in its slot, in the order of the darts' parts.
 */
export function dartsAt(b: LaidBoard, l: TargetLayout, scene: Scene, state: State): LaidDart[] {
  if (b.quiver.length === 0) return [...b.darts];
  const thrown = dartsOf(scene, state);
  const at = dartsIn(b.rings, b.centre, l.dart, thrown);
  return b.quiver.map((slot, d) => {
    const ring = thrown[d];
    if (ring === undefined) return slot;
    const p = at[d] as { x: number; y: number };
    return { id: slot.id, ring, at: p, box: dartBox(p, l.dart) };
  });
}

/** What a state lays over the layout: the darts thrown and those still to throw, and the ring round the option chosen. */
export function shownTargets(l: TargetLayout, scene: Scene, state: State): Drawn[] {
  const figures: Drawn[] = [];
  for (const b of l.boards) {
    if (b.quiver.length === 0) continue;
    const darts = dartsAt(b, l, scene, state);
    b.quiver.forEach((slot, d) => {
      const dart = darts[d] as LaidDart;
      if (dart.ring !== null) figures.push(circle("dart-slot", slot.at.x, slot.at.y, l.dart));
      figures.push(circle("dart", dart.at.x, dart.at.y, l.dart));
    });
  }
  const chosen = optionOf(scene, state);
  const o = l.options.find((laid) => laid.option.number === chosen);
  if (o !== undefined) figures.push(chosenRing(o.box, o.box.height / 2));
  return figures;
}

/**
 * Every part the panel reports at a state, in the kind's order: each board, its rings, its darts —
 * a dart thrown showing its ring — and its total; then the options, the one chosen showing it.
 */
export function targetParts(
  l: TargetLayout,
  scene: Scene,
  state: State,
  lang: Language,
): StagePart[] {
  const words = said(lang);
  const chosen = optionOf(scene, state);
  const all: StagePart[] = [];
  for (const b of l.boards) {
    const name = boardLabel(b.board.label, b.index, lang);
    all.push({ id: b.id, label: name, look: "", box: b.box });
    for (const ring of b.rings) {
      all.push({
        id: ring.id,
        label: ringLabel(name, ring.ring, ring.score, lang),
        look: "",
        box: ring.box,
        outline: ring.outline,
      });
    }
    const given = b.quiver.length === 0;
    for (const [d, dart] of dartsAt(b, l, scene, state).entries()) {
      const thrown = dart.ring === null ? words.toThrow : words.inRing(dart.ring);
      all.push({
        id: dart.id,
        label: dartLabel(name, d + 1, given ? dart.ring : null, lang),
        look: given ? "" : thrown,
        box: dart.box,
      });
    }
    all.push({ id: totalPart(b.board.id), label: totalLabel(name, lang), look: "", box: b.total });
  }
  for (const o of l.options) {
    all.push({
      id: optionPart(o.option.number),
      label: words.option(o.option.number),
      look: o.option.number === chosen ? words.optionChosen : "",
      box: o.box,
    });
  }
  return all;
}
