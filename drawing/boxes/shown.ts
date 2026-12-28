// What a state of boxes lays on the panel, worked out with no DOM over its layout: each row's balls
// still in the bag from the left and, past them, the ring each ball taken leaves, so the last of a
// colour still in stands where it stood; each box's slots filled from the left, one for each ball
// of its colour out, the rest the ring of an empty slot; the option chosen ringed; every part with
// its label and what it shows; and what a tap acts on.

import { chosenOf, outOf, type Scene, type State } from "../../kinds/boxes/kind.js";
import { BAG } from "../../kinds/boxes/parts.js";
import {
  ballName,
  boxPart,
  DRAW,
  optionPart,
  placePart,
  rowPart,
} from "../../kinds/boxes/scene.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import type { Drawn } from "../line/shapes.js";
import { type Aimed, chosenRing, type StagePart } from "../panel.js";
import { type Layout, TARGET } from "./layout.js";
import { ballAt } from "./pictures.js";
import {
  ballLabel,
  ballsSaid,
  boxLabel,
  type Language,
  rowLabel,
  said,
  slotLabel,
  wantSaid,
} from "./text.js";

/** The balls out of each colour at a state, by its row's place in the scene. */
const outIn = (scene: Scene, state: State): readonly number[] => {
  const out = outOf(scene, state);
  return scene.balls.map((ball) => out.get(ballName(ball)) ?? 0);
};

/** The balls still in the bag at a state. */
const leftIn = (scene: Scene, state: State): number =>
  scene.balls.reduce((sum, { count }) => sum + count, 0) -
  outIn(scene, state).reduce((sum, n) => sum + n, 0);

/**
 * What a state lays over the layout: each ball of a row, or the ring of a ball taken past those
 * still in; each slot of a box, filled from the left; the ring round the option chosen.
 */
export function shownFigures(
  l: Layout,
  scene: Scene,
  state: State,
): { figures: Drawn[]; stamps: Stamp[] } {
  const out = outIn(scene, state);
  const stamps: Stamp[] = [];
  l.rows.forEach((row, i) => {
    const still = row.balls.length - (out[i] ?? 0);
    row.balls.forEach((box, k) => {
      stamps.push(ballAt(box, k < still ? row.color : null, row.letter));
    });
  });
  l.boxes.forEach((box, i) => {
    box.slots.forEach((slot, k) => {
      stamps.push(ballAt(slot, k < (out[i] ?? 0) ? box.color : null, box.letter));
    });
  });
  const chosen = chosenOf(scene, state);
  const o = l.options.find((laid) => laid.option.id === chosen);
  return { figures: o === undefined ? [] : [chosenRing(o.box, o.box.height / 2)], stamps };
}

/**
 * Every part the panel reports at a state, in the order of the kind's parts: the bag, with what the
 * goal wants of it, each row with
 * its balls, each box with its slots, the button, the options.
 */
export function partsOf(l: Layout, scene: Scene, state: State, lang: Language): StagePart[] {
  const words = said(lang);
  const out = outIn(scene, state);
  const left = leftIn(scene, state);
  const chosen = chosenOf(scene, state);
  const rows = l.rows.flatMap((row, i): StagePart[] => {
    const id = rowPart(row.name);
    const still = row.balls.length - (out[i] ?? 0);
    return [
      { id, label: rowLabel(row.name, lang), look: ballsSaid(still, lang), box: row.box },
      ...row.balls.map((box, k) => ({
        id: placePart(id, k + 1),
        label: ballLabel(row.name, lang),
        look: k < still ? "" : words.taken,
        box,
      })),
    ];
  });
  const boxes = l.boxes.flatMap((box, i): StagePart[] => {
    const id = boxPart(box.name);
    const filled = out[i] ?? 0;
    return [
      { id, label: boxLabel(box.name, lang), look: ballsSaid(filled, lang), box: box.box },
      ...box.slots.map((slot, k) => ({
        id: placePart(id, k + 1),
        label: slotLabel(box.name, lang),
        look: k < filled ? words.filled : words.empty,
        box: slot,
      })),
    ];
  });
  const button: StagePart[] =
    l.button === null || scene.draw === null
      ? []
      : [
          {
            id: DRAW,
            label: scene.draw.label,
            look: left === 0 ? words.noBalls : "",
            box: l.button.box,
          },
        ];
  const inBag = ballsSaid(left, lang);
  const holds = scene.goal === null ? inBag : `${inBag}, ${wantSaid(scene.goal.want, lang)}`;
  return [
    { id: BAG, label: words.looks[scene.look], look: holds, box: l.bag },
    ...rows,
    ...boxes,
    ...button,
    ...l.options.map((o) => ({
      id: optionPart(o.option.id),
      label: o.option.label,
      look: o.option.id === chosen ? words.chosen : "",
      box: o.box,
    })),
  ];
}

/** A box widened, about its middle, to at least the least side a tap acts on. */
const widened = (b: Box): Box => {
  const width = Math.max(TARGET, b.width);
  const height = Math.max(TARGET, b.height);
  return { x: b.x - (width - b.width) / 2, y: b.y - (height - b.height) / 2, width, height };
};

/**
 * What a tap acts on at a state, top to bottom, each one tap that no move refuses: where the scene
 * plays draw and not out, the bag, while it holds a ball; where it plays out, each row with a ball
 * still in, widened to 24 across; the button, while the bag holds a ball; where it plays choose,
 * the options.
 */
export function targetsOf(l: Layout, scene: Scene, state: State): Aimed[] {
  const out = outIn(scene, state);
  const any = leftIn(scene, state) > 0;
  const draws = scene.draw !== null && any;
  const rows = scene.out
    ? l.rows.flatMap((row, i) =>
        row.balls.length > (out[i] ?? 0) ? [{ id: rowPart(row.name), box: widened(row.box) }] : [],
      )
    : [];
  return [
    ...(draws && !scene.out ? [{ id: BAG, box: l.bag }] : []),
    ...rows,
    ...(draws && l.button !== null ? [{ id: DRAW, box: l.button.box }] : []),
    ...(scene.choose ? l.options.map((o) => ({ id: optionPart(o.option.id), box: o.box })) : []),
  ];
}
