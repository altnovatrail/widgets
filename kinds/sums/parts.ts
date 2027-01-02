// The parts of a scene of sums, each with its ID, which the widget's parts carry and a handle, a
// mark of the pen and a lesson's step name: each brick, by its row from the bottom and its place
// from the left; or each circle of a magic figure, by its place, each line, the band along its
// circles, and each line's tag, where the scene gives each line its sum; or each carry place and
// each cell of a column and each column, the band from its carry to its result's cell; or each
// place of a number, by its column from the right, the sum of its digits, those taken by turns and
// each of its tests; or each cell of a product, by its number and its column from the right, its two
// factors and its result, the line that says which factor is the smaller, and the line under them; the row of
// options and each of its
// cards, a second card of one number by its count; or each board of a target, its rings from the
// centre, its darts and its total, and the options. They follow the scene alone, never the layout,
// so a part keeps its ID on an iPad and on a phone.
//
// A lesson's step may hide the row of options whole, by "box", or a card of it by its own name, and an option
// of a target by its own, so that they come on one scene from a later step with every other part
// where it stood; a box whose every card is hidden goes whole. Of a picture of its own the tray and
// its cards hide by the same names, and the buttons that answer. No other part of sums hides.
import { type HiddenSection, hiddenSection } from "../hidden.js";
import { columnOf, columnPart, isCell } from "./column.js";
import { ALTERNATING, DIGIT_SUM, type TestNumber, testPart } from "./number.js";
import { type Alone, offeredAlone, partsAlone, trayAlone } from "./pictures.js";
import { factorPart, factors, hasWorking, RESULT, SMALLER, WORKING } from "./product.js";
import type { Scene } from "./scene.js";
import { boardPart, dartPart, optionPart, ringPart, totalPart } from "./targets.js";
import type { Place } from "./wall.js";

export type Part =
  | { readonly id: string; readonly of: "brick"; readonly row: number; readonly place: number }
  | { readonly id: string; readonly of: "slot"; readonly slot: number }
  | {
      readonly id: string;
      readonly of: "line";
      readonly line: string;
      readonly slots: readonly string[];
    }
  | { readonly id: string; readonly of: "tag"; readonly line: string }
  | { readonly id: string; readonly of: "cell"; readonly row: number; readonly column: number }
  | { readonly id: string; readonly of: "carry"; readonly column: number }
  | { readonly id: string; readonly of: "place"; readonly column: number }
  | { readonly id: string; readonly of: "digit-sum" }
  | { readonly id: string; readonly of: "alternating" }
  | {
      /** A factor of a product, from 1, or its result, null, and its cells from the first. */
      readonly id: string;
      readonly of: "number";
      readonly factor: number | null;
      readonly places: readonly string[];
    }
  | { readonly id: string; readonly of: "smaller"; readonly factor: number }
  | { readonly id: string; readonly of: "working" }
  | { readonly id: string; readonly of: "test"; readonly by: TestNumber }
  | {
      readonly id: string;
      readonly of: "column";
      readonly column: number;
      /** Its carry place, where it has one, and its cells from the top. */
      readonly places: readonly string[];
    }
  | { readonly id: string; readonly of: "box" }
  | { readonly id: string; readonly of: "card"; readonly number: number; readonly copy: number }
  | { readonly id: string; readonly of: "board"; readonly board: string }
  | { readonly id: string; readonly of: "ring"; readonly board: string; readonly ring: number }
  | { readonly id: string; readonly of: "dart"; readonly board: string; readonly dart: number }
  | { readonly id: string; readonly of: "total"; readonly board: string }
  | { readonly id: string; readonly of: "option"; readonly number: number }
  /** A part of a picture of its own, and a button of it. */
  | { readonly id: string; readonly of: "picture" | "button" };

/** The part of the row of options. */
export const BOX = "box";

/** A card's part: `box-5`, a second card of 5 `box-5-2`. */
export const cardPart = (number: number, copy: number): string =>
  copy === 1 ? `box-${number}` : `box-${number}-${copy}`;

/** The parts of the cards among the options in the order it shows them; none where the scene has none. */
export function cardParts(scene: Pick<Scene, "box">): string[] {
  const seen = new Map<number, number>();
  return (scene.box ?? []).map((number) => {
    const copy = (seen.get(number) ?? 0) + 1;
    seen.set(number, copy);
    return cardPart(number, copy);
  });
}

/** What a lesson's step hides of the row of options: the box whole, or which of its cards by their parts. */
export const boxHidden = (scene: Pick<Scene, "box">, hidden: readonly string[]): HiddenSection =>
  hiddenSection(BOX, cardParts(scene), hidden);

/** What a lesson's step hides of a target's options, by their parts. */
export const optionsHidden = (
  scene: Pick<Scene, "options">,
  hidden: readonly string[],
): HiddenSection => hiddenSection(null, (scene.options ?? []).map(optionPart), hidden);

/**
 * Each board of a target in its order — the board, its rings from the centre, its darts, those
 * given or, on the board the darts are thrown at, those the scene throws, in the order a state
 * holds them, and its total —; then the options in the order the scene shows them, but those the
 * step hides.
 */
function targetParts(
  scene: Pick<Scene, "targets" | "options" | "throws">,
  hidden: readonly string[],
): Part[] {
  const all: Part[] = [];
  for (const { id: board, rings, hits } of scene.targets ?? []) {
    all.push({ id: boardPart(board), of: "board", board });
    for (const [r] of rings.entries()) {
      all.push({ id: ringPart(board, r + 1), of: "ring", board, ring: r + 1 });
    }
    const darts = hits.length > 0 ? hits.length : scene.throws;
    for (let dart = 1; dart <= darts; dart++) {
      all.push({ id: dartPart(board, dart), of: "dart", board, dart });
    }
    all.push({ id: totalPart(board), of: "total", board });
  }
  const options = optionsHidden(scene, hidden);
  for (const number of scene.options ?? []) {
    const id = optionPart(number);
    if (!options.members.has(id)) all.push({ id, of: "option", number });
  }
  return all;
}

/** The buttons of a picture of its own that answer, which a step may hide. */
const answers: readonly string[] = ["can", "never"];

/** A picture's parts in its order, its tray and its cards after them, but what the step hides. */
function aloneParts(alone: Alone, hidden: readonly string[]): Part[] {
  const box = trayAlone(alone);
  const tray = boxHidden({ box }, hidden);
  const shown = partsAlone(alone).filter(
    ({ id }) => !(answers.includes(id) && hidden.includes(id)),
  );
  if (box === null || tray.whole) return [...shown];
  const cards = box
    .map((number): Part => ({ id: cardPart(number, 1), of: "card", number, copy: 1 }))
    .filter(({ id }) => !tray.members.has(id));
  return [...shown, { id: BOX, of: "box" }, ...cards];
}

/**
 * Every part of the scene, in its order: the bricks from the bottom row up, each row from the left;
 * or the circles, then the lines in the shape's order and their tags; or a column's carry places from
 * the left, its cells, the rows from the top, each from the left, then its columns from the left; or a
 * number's places from the first, the sum of its digits, those taken by turns and its tests; or a
 * product's cells, the factors' first, then its numbers, the line that says which factor is the
 * smaller and the line under it;
 * then, where it has one, the row of
 * options and its cards in the order it shows them. A target's are its boards' and its options', and
 * those of a picture of its own its own and its tray's. The
 * box, a card or an option that the step's hidden parts name is left out; any other name hides
 * nothing.
 */
export function parts(
  scene: Pick<
    Scene,
    | "places"
    | "magic"
    | "column"
    | "product"
    | "number"
    | "box"
    | "targets"
    | "options"
    | "throws"
    | "alone"
  >,
  hidden: readonly string[] = [],
): Part[] {
  if (scene.alone !== null) return aloneParts(scene.alone, hidden);
  if (scene.targets !== null) return targetParts(scene, hidden);
  const all: Part[] = [];
  const magic = scene.magic;
  const column = scene.column;
  if (column !== null) {
    for (const spot of scene.places) {
      if (isCell(spot)) all.push({ id: spot.id, of: "cell", row: spot.row, column: spot.column });
      else all.push({ id: spot.id, of: "carry", column: columnOf(spot) });
    }
    for (let c = column.width; c >= 1; c--) {
      const places = scene.places.filter((spot) => columnOf(spot) === c);
      all.push({ id: columnPart(c), of: "column", column: c, places: places.map((p) => p.id) });
    }
  } else if (scene.number !== null) {
    for (const spot of scene.places) all.push({ id: spot.id, of: "place", column: columnOf(spot) });
    if (scene.number.digitSum) all.push({ id: DIGIT_SUM, of: "digit-sum" });
    if (scene.number.alternating) all.push({ id: ALTERNATING, of: "alternating" });
    for (const by of scene.number.by) all.push({ id: testPart(by), of: "test", by });
  } else if (scene.product !== null) {
    const cells = scene.places.filter(isCell);
    for (const { id, row, column } of cells) all.push({ id, of: "cell", row, column });
    for (let row = 1; row <= factors + 1; row++) {
      const factor = row > factors ? null : row;
      const places = cells.filter((cell) => cell.row === row).map((cell) => cell.id);
      const id = factor === null ? RESULT : factorPart(factor);
      all.push({ id, of: "number", factor, places });
    }
    if (scene.product.smaller !== null) {
      all.push({ id: SMALLER, of: "smaller", factor: scene.product.smaller });
    }
    if (hasWorking(scene)) all.push({ id: WORKING, of: "working" });
  } else if (magic === null) {
    for (const { id, row, place } of scene.places as readonly Place[]) {
      all.push({ id, of: "brick", row, place });
    }
  } else {
    for (const [i, { id }] of scene.places.entries()) all.push({ id, of: "slot", slot: i + 1 });
    for (const line of magic.lines) {
      const slots = line.slots.map((at) => (scene.places[at] as { id: string }).id);
      all.push({ id: line.id, of: "line", line: line.name, slots });
    }
    for (const line of magic.lines) {
      if (line.tag !== null) all.push({ id: line.tag, of: "tag", line: line.name });
    }
  }
  const box = boxHidden(scene, hidden);
  if (scene.box === null || box.whole) return all;
  all.push({ id: BOX, of: "box" });
  const seen = new Map<number, number>();
  for (const number of scene.box) {
    const copy = (seen.get(number) ?? 0) + 1;
    seen.set(number, copy);
    const id = cardPart(number, copy);
    if (!box.members.has(id)) all.push({ id, of: "card", number, copy });
  }
  return all;
}

/**
 * The row of number cards and the options of a target, that a task's own buttons say already, by
 * their parts. The cards of a pool, each to use once, are given by the puzzle, so they stay.
 */
export const offered = (scene: Scene): readonly string[] => [
  ...(scene.alone === null ? [] : offeredAlone(scene.alone)),
  ...(scene.box === null || scene.once ? [] : [BOX]),
  ...(scene.options ?? []).map(optionPart),
];
