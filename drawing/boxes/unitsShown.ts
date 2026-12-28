// What a state of things shared out or of heaps lays on the panel, worked out with no DOM over its
// layout: the things still in the hand from its start and the ring each one taken leaves; the things
// each box holds, from its foot, and the ones a fork's number says it holds past those, dashed; the
// number in each heap, two alike ringed; the line of how many are laid; the option chosen ringed;
// every part with its label and what it shows; and what a tap acts on. A button the rules would
// refuse stays a target, drawn quiet: a tap there says why.
import type { Played } from "../../cores/kind.js";
import {
  alikeIn,
  type HeapsMove,
  type HeapsScene,
  type HeapsState,
  heapsLaid,
  heapsOf,
  playHeaps,
} from "../../kinds/boxes/heaps.js";
import { isSpread } from "../../kinds/boxes/modes.js";
import { HAND, heapPart, LAID } from "../../kinds/boxes/parts.js";
import { optionPart } from "../../kinds/boxes/scene.js";
import {
  heldIn,
  laidIn,
  playSpread,
  type SpreadMove,
  type SpreadScene,
  type SpreadState,
  spreadOf,
} from "../../kinds/boxes/spread.js";
import { type Drawn, rect, words as written } from "../line/shapes.js";
import { type Aimed, chosenRing, type StagePart } from "../panel.js";
import { heapLabel, holdsSaid, type Language, laidSaid, moveSaid, said } from "./text.js";
import { type LaidMove, type UnitsLayout, unit } from "./units.js";

/** A scene of either mode, with its state and its moves. */
export type UnitsScene = SpreadScene | HeapsScene;
export type UnitsState = SpreadState | HeapsState;
export type UnitsMove = SpreadMove | HeapsMove;

/** What each box holds at a state. */
export const heldAt = (scene: UnitsScene, state: UnitsState): readonly number[] =>
  isSpread(scene)
    ? heldIn(scene, spreadOf(scene, state as SpreadState))
    : heapsOf(scene, state as HeapsState);

/** A move of either mode played by its rules. */
const played = (scene: UnitsScene, state: UnitsState, move: UnitsMove): Played<UnitsState> =>
  isSpread(scene)
    ? playSpread(scene, state as SpreadState, move as SpreadMove)
    : playHeaps(scene, state as HeapsState, move as HeapsMove);

/** The option chosen at a state, by its ID; one the scene does not lay counts as none. */
const chosenAt = (scene: UnitsScene, state: UnitsState): string | null => {
  const id = state.chosen ?? null;
  return scene.options?.some((option) => option.id === id) === true ? id : null;
};

/** Whether the learner or a fork's option lays things on a scene of heaps. */
const lays = (scene: HeapsScene): boolean => scene.give || scene.suppose;

/** The line of how many things are laid, in the words of the mode, as heaps hold them. */
export const lineSaid = (scene: UnitsScene, heaps: readonly number[], lang: Language): string => {
  const laid = heapsLaid(heaps);
  if (isSpread(scene)) return laidSaid({ laid, of: null, alike: false }, lang);
  if (!lays(scene) && laid === 0) return `${said(lang).inAll}: ${scene.total}`;
  return laidSaid({ laid, of: scene.total, alike: alikeIn(heaps).includes(true) }, lang);
};

/** The number a fork's option says the fullest box holds; none on heaps, whose row lies whole. */
const supposedAt = (scene: UnitsScene, state: UnitsState): number =>
  isSpread(scene) ? (spreadOf(scene, state as SpreadState).supposed ?? 0) : 0;

/**
 * What a state lays over the layout, and a showing's heaps where one stands: each thing of the
 * showing past the state's faded, and its number in place of the state's.
 */
export function unitFigures(
  l: UnitsLayout,
  scene: UnitsScene,
  state: UnitsState,
  lang: Language,
  shown?: readonly number[],
): Drawn[] {
  const held = heldAt(scene, state);
  const heaps = shown ?? held;
  const left = isSpread(scene)
    ? (scene.things ?? 0) - laidIn(scene, spreadOf(scene, state as SpreadState))
    : 0;
  const supposed = supposedAt(scene, state);
  const figures: Drawn[] = (l.hand?.cells ?? []).map((cell, i) =>
    unit(i < left ? "unit" : "unit gone", cell),
  );
  const alike = isSpread(scene) ? [] : alikeIn(heaps);
  l.heaps.forEach(({ box, cells, count }, i) => {
    const now = held[i] as number;
    const then = heaps[i] as number;
    if (alike[i] === true) {
      figures.push(rect("alike", box.x, box.y, box.width, box.height, 6));
    }
    cells.forEach((cell, k) => {
      if (k < now) figures.push(unit("unit", cell));
      else if (k < then) figures.push(unit("unit faded", cell));
      else if (i === 0 && k < supposed) figures.push(unit("unit asked", cell));
    });
    if (count !== null && !isSpread(scene) && (lays(scene) || then > 0)) {
      const look = then === now ? "heap-count" : "heap-count shown";
      figures.push(written(look, count.x, count.y, count.size, String(then)));
    }
  });
  const chosen = chosenAt(scene, state);
  const option = l.options.find((laid) => laid.option.id === chosen);
  if (option !== undefined) figures.push(chosenRing(option.box, option.box.height / 2));
  if (l.line !== null) {
    const { box, size } = l.line;
    const line = lineSaid(scene, heaps, lang);
    figures.push(written("laid-line", box.x + box.width / 2, box.y + box.height / 2, size, line));
  }
  return figures;
}

/** Whether the rules would refuse a button's move at a state. */
export const isQuiet = (scene: UnitsScene, state: UnitsState, button: LaidMove): boolean =>
  !played(scene, state, button.move).ok;

/** Every part the panel reports at a state, in the order of the kind's parts. */
export function unitParts(
  l: UnitsLayout,
  scene: UnitsScene,
  state: UnitsState,
  lang: Language,
): StagePart[] {
  const words = said(lang);
  const heaps = heldAt(scene, state);
  const names = isSpread(scene) ? scene.names : null;
  const alike = isSpread(scene) ? [] : alikeIn(heaps);
  const supposed = supposedAt(scene, state);
  const left = l.hand === null ? 0 : l.hand.cells.length - heapsLaid(heaps);
  const buttons = l.buttons.map((button): StagePart & { readonly at: number } => ({
    id: button.id,
    at:
      "give" in button.move
        ? button.move.give.box
        : "take" in button.move
          ? button.move.take.box
          : 0,
    label: moveSaid(button.move, lang) ?? button.face,
    look: isQuiet(scene, state, button) ? words.notNow : "",
    box: button.box,
  }));
  const boxes = l.heaps.flatMap(({ place, box }): StagePart[] => {
    const held = heaps[place - 1] as number;
    const look = [
      holdsSaid(held, lang),
      ...(alike[place - 1] === true ? [words.alike] : []),
      ...(place === 1 && supposed > held ? [words.asked(supposed)] : []),
    ].join(", ");
    const own = buttons.filter(({ at }) => at === place);
    return [
      { id: heapPart(place), label: heapLabel(names?.[place - 1] ?? null, place, lang), look, box },
      ...own.map(({ at: _at, ...part }) => part),
    ];
  });
  const chosen = chosenAt(scene, state);
  return [
    ...(l.hand === null
      ? []
      : [{ id: HAND, label: words.hand, look: holdsSaid(left, lang), box: l.hand.box }]),
    ...(l.line === null
      ? []
      : [{ id: LAID, label: words.line, look: lineSaid(scene, heaps, lang), box: l.line.box }]),
    ...boxes,
    ...buttons.filter(({ at }) => at === 0).map(({ at: _at, ...part }) => part),
    ...l.options.map((o) => ({
      id: optionPart(o.option.id),
      label: o.option.label,
      look: o.option.id === chosen ? words.chosen : "",
      box: o.box,
    })),
  ];
}

/** What a tap lands on: a button, whether or not the rules take its move now, or an option. */
export function unitTargets(
  l: UnitsLayout,
  scene: UnitsScene,
): readonly (Aimed & { readonly move: UnitsMove })[] {
  return [
    ...l.buttons.map(({ id, box, move }) => ({ id, box, move })),
    ...(scene.choose ? l.options : []).map(({ option, box }) => ({
      id: optionPart(option.id),
      box,
      move: { choose: option.id },
    })),
  ];
}

/**
 * The part a tap's words are of, after its move: the box a thing went into or came out of; after a
 * round, the hand or the line of how many are laid; the option chosen or let go.
 */
export function unitTold(
  target: Aimed & { readonly move: UnitsMove },
  scene: UnitsScene,
  state: UnitsState,
): string {
  const { move } = target;
  if ("give" in move) return heapPart(move.give.box);
  if ("take" in move) return heapPart(move.take.box);
  if ("put" in move && isSpread(scene)) {
    // The next box holds the thing; the last one, once it makes the round whole.
    return heapPart(spreadOf(scene, state as SpreadState).more || scene.boxes);
  }
  if ("round" in move) return isSpread(scene) && scene.things !== null ? HAND : LAID;
  return target.id;
}
