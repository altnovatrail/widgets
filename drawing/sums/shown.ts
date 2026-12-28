// What a state of a wall, a magic figure, a column or a number lays on the panel of sums, worked out with no
// DOM over its layout: each place's number — given in ink, put there by the child in ink on its open
// outline, the "?" in the violet of the marks until a number is put there, then that number in
// violet; a star, or a letter until a digit stands for it, then its name small at the corner —; a fork's supposition, the number supposed and what the rules then force faded in
// their places, with the sums of the two equal lines it is read against at their ends, the place
// they share crossed out of both while it is open, and each test's yes or no; the sum of a number's digits; a solver's showing's numbers in its green, over what the state lays; each card of
// the row of options, faded where a pool's card is spent in a place, the card chosen on a disc; every part
// with its label and what it shows; and what a tap acts on — each place to fill, then each card —
// where the scene has a box.

import { isLetter, STAR } from "../../kinds/sums/column.js";
import type { Holds } from "../../kinds/sums/figure.js";
import { chosenOf, filledOf, isApart, type Scene, type State } from "../../kinds/sums/kind.js";
import { ALTERNATING, DIGIT_SUM, readBy, type TestNumber } from "../../kinds/sums/number.js";
import { cardPart, type Part, parts } from "../../kinds/sums/parts.js";
import { onesAt, WORKING } from "../../kinds/sums/product.js";
import { type Supposition, supposition } from "../../kinds/sums/suppose.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box, Point } from "../frame.js";
import { cellCentre } from "../line/box.js";
import { circle, type Drawn, path, rect, words } from "../line/shapes.js";
import { thingFigures } from "../line/thing.js";
import type { Aimed, StagePart } from "../panel.js";
import {
  fillable,
  fitted,
  type LaidLine,
  type LaidRow,
  type LaidTag,
  type Layout,
  SIZES,
  TAG_INSET,
} from "./layout.js";
import {
  apartText,
  boxLabel,
  brickLabel,
  byTurnsTexts,
  carryLabel,
  cellLabel,
  circleLabel,
  columnLabel,
  digitSumText,
  divisionText,
  type Language,
  lineLabel,
  type Named,
  numberLabel,
  placeLabel as numberPlaceLabel,
  productCellLabel,
  said,
  smallerLabel,
  tagLabel,
  testLabel,
  withoutLabel,
} from "./text.js";

/** How far the disc behind the card chosen reaches past the card. */
const CHOSEN_OUT = 4;

const holdsOf = (scene: Scene, index: number): Holds =>
  (scene.places[index] as { holds: Holds }).holds;

/** How far a place's number keeps within the place, both sides together. */
const PLACE_INSET = 6;

/** How much of a place's type a letter takes at its top left, where a digit stands for it. */
const LETTER_TAG = 0.55;

/**
 * The cards of a pool a state spends, by their parts: for each number, as many of its cards as
 * places hold it, the first first; none where the box is no pool.
 */
export function spentCards(scene: Scene, state: State): ReadonlySet<string> {
  if (!scene.once) return new Set();
  const count = new Map<number, number>();
  for (const number of filledOf(scene, state).values()) {
    count.set(number, (count.get(number) ?? 0) + 1);
  }
  return new Set(
    [...count].flatMap(([number, n]) =>
      Array.from({ length: n }, (_, k) => cardPart(number, k + 1)),
    ),
  );
}

/**
 * The numbers a supposition lays, by their places' parts: the number supposed, then each number the
 * rules force from it; none where the state holds no supposition.
 */
export function supposedNumbers(laid: Supposition | null): ReadonlyMap<string, number> {
  if (laid === null) return new Map();
  return new Map([[laid.at, laid.number], ...laid.forced.map((f) => [f.at, f.number] as const)]);
}

/**
 * A supposition as a showing of the tutor's leaves it: the numbers shown stand over its own, so of
 * equal lines, of a number with tests and of a product, whose sums and answers are written out and
 * would be of the number no longer seen, it keeps its numbers alone.
 */
export function underShowing(
  scene: Pick<Scene, "magic" | "number" | "product">,
  laid: Supposition | null,
  shown: ReadonlyMap<string, number> | undefined,
): Supposition | null {
  const writes =
    scene.magic?.equal === true || scene.product !== null || (scene.number?.by.length ?? 0) > 0;
  if (laid === null || !writes || shown === undefined || shown.size === 0) return laid;
  const { at, number, forced } = laid;
  return { at, number, forced, ring: null };
}

/**
 * The numbers the places show, in their order: those the scene gives, those put there, supposed or
 * shown; null where a place is open.
 */
function digitsLaid(
  scene: Scene,
  state: State,
  laid: Supposition | null,
  shown: ReadonlyMap<string, number>,
): (number | null)[] {
  const filled = filledOf(scene, state);
  const supposed = supposedNumbers(laid);
  return scene.places.map(({ id, holds }, i) => {
    if (typeof holds === "number") return holds;
    return shown.get(id) ?? supposed.get(id) ?? filled.get(i) ?? null;
  });
}

/**
 * What each of equal lines off a grid comes to once its circles all hold a number, by the line's
 * part: none of a grid, whose own sums a child works out, and none that a supposition holds against
 * another, which writes them itself.
 */
export function sumsWritten(
  scene: Scene,
  numbers: readonly (number | null)[],
  laid: Supposition | null,
): ReadonlyMap<string, number> {
  const magic = scene.magic;
  if (magic?.equal !== true || magic.shape === "grid") return new Map();
  const held = new Set(laid?.against?.lines.map(({ line }) => line));
  return new Map(
    magic.lines.flatMap(({ id, slots }) => {
      const on = slots.map((at) => numbers[at] ?? null);
      if (held.has(id) || on.includes(null)) return [];
      return [[id, on.reduce<number>((all, n) => all + (n ?? 0), 0)] as const];
    }),
  );
}

/** A line's sum in its pill at the line's end. */
function endSum(l: Layout, end: Box, sum: number, look: string): Drawn[] {
  const at = cellCentre(end);
  const type = fitted(sum, end.width - TAG_INSET, SIZES[l.device].tag.type);
  return [
    rect(`tag${look}`, end.x, end.y, end.width, end.height, end.height / 2),
    words(`tag-sum${look}`, at.x, at.y, type, String(sum)),
  ];
}

/**
 * What a supposition writes out of two equal lines: the sum of each at its end, red where they
 * differ, and a stroke through the place they share while it is open.
 */
function againstLaid(l: Layout, { against }: Supposition): Drawn[] {
  if (against === undefined) return [];
  const figures: Drawn[] = [];
  const [one, other] = against.lines;
  const look = one?.sum === other?.sum ? "" : " broken";
  for (const { line, sum } of against.lines) {
    const laid = l.lines.find(({ id }) => id === line);
    const end = laid?.end;
    if (laid === undefined || end === undefined) continue;
    const at = cellCentre(end);
    if (laid.name.startsWith("diagonal")) {
      // Off its last box's corner, which the hairline of the line already reaches under.
      const half = SIZES[l.device].circle / 2;
      const x = laid.to.x + Math.sign(at.x - laid.to.x) * half;
      figures.push(path("side", `M${x} ${laid.to.y + half}L${at.x} ${at.y}`));
    }
    figures.push(...endSum(l, end, sum, look));
  }
  const out = l.places.find(({ id }) => id === against.without)?.box;
  if (out !== undefined) {
    const [a, b] = [out.x + PLACE_INSET, out.x + out.width - PLACE_INSET];
    const [top, bottom] = [out.y + PLACE_INSET, out.y + out.height - PLACE_INSET];
    figures.push(path("crossed", `M${a} ${bottom}L${b} ${top}`));
  }
  return figures;
}

/** What a test of a number says, its answer once a supposition lays every digit. */
function testSaid(
  by: TestNumber,
  digits: readonly (number | null)[],
  laid: Supposition | null,
  lang: Language,
): string {
  const holds = laid?.tests?.find((t) => t.by === by)?.holds;
  const last = digits.includes(null) ? null : readBy(digits as number[], by);
  return testLabel(by, holds, lang, last);
}

/** What the line under a product says, and whether it takes the tap that takes the result apart. */
interface Working {
  readonly text: string;
  readonly taps: boolean;
}

/**
 * The line under a product: the result shared by the factor a supposition lays; else the result
 * taken apart, or the tap that does it; blank where the scene lets none be.
 */
function workingOf(
  scene: Scene,
  state: State,
  numbers: readonly (number | null)[],
  laid: Supposition | null,
  lang: Language,
): Working {
  const product = scene.product;
  if (laid?.division !== undefined) return { text: divisionText(laid.division, lang), taps: false };
  if (product?.apart !== true) return { text: "", taps: false };
  const ones = onesAt(product)[2];
  const digit = String(numbers[ones] ?? holdsOf(scene, ones));
  return isApart(scene, state)
    ? { text: apartText(digit), taps: false }
    : { text: said(lang).takeApart(digit.repeat(3)), taps: true };
}

/**
 * What the rows under a figure say: under a number the sum of its digits, those taken by turns and
 * each test; under a product which factor is the smaller, and what is worked out.
 */
function rowsLaid(
  l: Layout,
  scene: Scene,
  state: State,
  digits: readonly (number | null)[],
  laid: Supposition | null,
  lang: Language,
): Drawn[] {
  const { number, product } = SIZES[l.device];
  return l.rows.flatMap(({ id, by, box }): Drawn[] => {
    const { x, y } = cellCentre(box);
    if (by !== null) {
      const failed = laid?.tests?.some((t) => t.by === by && !t.holds) === true;
      const look = failed ? "test-face broken" : "test-face";
      return [words(look, x, y, number.test.type, testSaid(by, digits, laid, lang))];
    }
    if (id === DIGIT_SUM) return [words("digit-sum", x, y, number.sum.type, digitSumText(digits))];
    if (id === ALTERNATING) {
      const high = box.height / 3;
      return byTurnsTexts(digits).flatMap((text, i) =>
        text === "" ? [] : [words("digit-sum", x, box.y + (i + 0.5) * high, number.sum.type, text)],
      );
    }
    if (id !== WORKING) {
      const factor = scene.product?.smaller ?? 1;
      return [words("digit-sum", x, y, product.smaller.type, smallerLabel(factor, lang))];
    }
    const { text, taps } = workingOf(scene, state, digits, laid, lang);
    if (text === "") return [];
    const face = words(taps ? "apart-face" : "digit-sum", x, y, product.working.type, text);
    return taps
      ? [rect("apart", box.x, box.y, box.width, box.height, box.height / 2), face]
      : [face];
  });
}

/**
 * What a state lays over the layout: each place's number or "?" — a supposition's numbers faded,
 * the one supposed in place of what was put there, a solver's showing's numbers in the green over
 * both —, each card of the box, faded where it is spent, and the disc behind the card chosen. The
 * supposition is the state's, worked out by the caller where it keeps one; the numbers shown are
 * the tutor's showings', by their places' parts; the language is that of a number's tests.
 */
export function shownFigures(
  l: Layout,
  scene: Scene,
  state: State,
  laid: Supposition | null = supposition(scene, state),
  shown: ReadonlyMap<string, number> = new Map(),
  lang: Language = "en",
): { figures: Drawn[]; stamps: Stamp[] } {
  const filled = filledOf(scene, state);
  const supposed = supposedNumbers(laid);
  const figures: Drawn[] = [];
  for (const place of l.places) {
    const holds = holdsOf(scene, place.index);
    const put = filled.get(place.index);
    const guess = supposed.get(place.id);
    const told = shown.get(place.id);
    const { x, y } = place.at;
    const digit = told ?? guess ?? put;
    const number = typeof holds === "number" ? holds : (digit ?? 0);
    const type = fitted(number, place.box.width - PLACE_INSET, place.type ?? l.type);
    if (typeof holds === "number") figures.push(words("number", x, y, type, String(holds)));
    else if (told !== undefined) figures.push(words("number shown", x, y, type, String(told)));
    else if (guess !== undefined) {
      figures.push(words("number supposed", x, y, type, String(guess)));
    } else if (put !== undefined) {
      const look = holds === "?" ? "number asked" : "number filled";
      figures.push(words(look, x, y, type, String(put)));
    } else if (holds === "?") figures.push(words("asked-sign", x, y, type, "?"));
    else if (holds === STAR) figures.push(words("star-sign", x, y, type, STAR));
    else if (isLetter(holds)) figures.push(words("letter-sign", x, y, type, holds));
    // A letter a digit stands for keeps its name small at the cell's top left.
    if (isLetter(holds) && digit !== undefined) {
      const size = type * LETTER_TAG;
      const { x: left, y: top } = place.box;
      figures.push(words("letter-tag", left + size * 0.7, top + size * 0.8, size, holds));
    }
  }
  if (laid !== null) figures.push(...againstLaid(l, laid));
  const numbers = digitsLaid(scene, state, laid, shown);
  for (const [line, sum] of sumsWritten(scene, numbers, laid)) {
    const end = l.lines.find(({ id }) => id === line)?.end;
    if (end !== undefined) figures.push(...endSum(l, end, sum, ""));
  }
  figures.push(...rowsLaid(l, scene, state, numbers, laid, lang));
  const spent = spentCards(scene, state);
  const chosen = chosenOf(scene, state);
  const stamps: Stamp[] = [];
  let ringed = false;
  for (const card of l.cards) {
    const at = cellCentre(card.cell);
    const half = l.card / 2;
    if (!ringed && chosen === card.number && !spent.has(card.id)) {
      figures.push(circle("chosen", at.x, at.y, half + CHOSEN_OUT));
      ringed = true;
    }
    stamps.push({
      look: spent.has(card.id) ? "thing faded" : "thing",
      box: { x: at.x - half, y: at.y - half, width: l.card, height: l.card },
      figures: thingFigures({ card: card.number, dots: false }),
    });
  }
  return { figures, stamps };
}

/** A box's four corners, clockwise from the top left. */
const corners = ({ x, y, width, height }: Box): Point[] => [
  { x, y },
  { x: x + width, y },
  { x: x + width, y: y + height },
  { x, y: y + height },
];

/** A circle's or a box's number, by its part. */
const slotOf = (id: string): number => Number(id.slice("slot-".length));

/**
 * Whether the row of options is a box of digits, each as often as asked: a column's, a product's,
 * and a number's with digits given.
 */
export const ofDigits = ({
  column,
  product,
  number,
}: Pick<Scene, "column" | "product" | "number">): boolean =>
  column !== null || product !== null || number?.given === true;

/** How the places of the scene's magic figure are named: a cross of five circles by where they stand. */
const namedOf = ({ magic }: Scene): Named =>
  magic?.shape === "grid"
    ? "boxes"
    : magic?.shape === "cross" && magic.size === 1
      ? "cross"
      : "circles";

/** A place's label, by its part and what the scene gives it. */
function placeLabel(
  part: Extract<Part, { of: "brick" | "slot" | "cell" | "carry" | "place" }>,
  holds: Holds,
  scene: Scene,
  lang: Language,
): string {
  switch (part.of) {
    case "brick":
      return brickLabel(part.row, part.place, holds, lang);
    case "slot":
      return circleLabel(part.slot, holds, lang, namedOf(scene));
    case "place":
      return numberPlaceLabel(part.column, holds, lang);
    case "cell":
      if (scene.product !== null) return productCellLabel(part.row, part.column, holds, lang);
      return cellLabel(part.row, part.column, part.row === scene.column?.rows.length, holds, lang);
    default:
      return carryLabel(part.column, scene.column?.sign ?? "+", holds, lang);
  }
}

/**
 * Every part the panel reports at a state, in the kind's order: the bricks; or the circles, the
 * lines with their bands as outlines and the tags; or a column's places and its columns with their
 * bands; or a number's places, the sum of its digits, those taken by turns and its tests; or a
 * product's cells, its numbers with their bands and the lines under it; then the row of options and
 * its cards. A place shows the number put there, or the number a supposition lays there, a card
 * whether it is chosen or spent, one of two equal lines that a supposition holds against each other
 * its sum, a test its answer. The numbers shown are the tutor's showings', which the sum of the
 * digits counts.
 */
export function partsOf(
  l: Layout,
  scene: Scene,
  state: State,
  lang: Language,
  laid: Supposition | null = supposition(scene, state),
  shown: ReadonlyMap<string, number> = new Map(),
): StagePart[] {
  const filled = filledOf(scene, state);
  const supposed = supposedNumbers(laid);
  const spent = spentCards(scene, state);
  const chosen = chosenOf(scene, state);
  const words = said(lang);
  const places = new Map(l.places.map((p) => [p.id, p]));
  const lines = new Map<string, LaidLine>(l.lines.map((line) => [line.id, line]));
  const tags = new Map<string, LaidTag>(l.tags.map((tag) => [tag.id, tag]));
  const rows = new Map<string, LaidRow>(l.rows.map((row) => [row.id, row]));
  const cards = new Map(l.cards.map((card) => [card.id, card]));
  const digits = ofDigits(scene);
  const numbers = digitsLaid(scene, state, laid, shown);
  const sums = sumsWritten(scene, numbers, laid);
  let ringed = false;
  return parts(scene).flatMap((part): StagePart[] => {
    switch (part.of) {
      case "brick":
      case "slot":
      case "cell":
      case "carry":
      case "place": {
        const place = places.get(part.id);
        if (place === undefined) return [];
        const holds = holdsOf(scene, place.index);
        const label = placeLabel(part, holds, scene, lang);
        const put = filled.get(place.index);
        const guess = supposed.get(part.id);
        let look = put === undefined ? "" : String(put);
        // A given number stands under a supposition, as the panel draws it.
        if (guess !== undefined && typeof holds !== "number") look = words.supposed(guess);
        // A grid's box is square: its outline, its corners, rings it as a square.
        const outline = l.form === "grid" ? { outline: [corners(place.box)] } : {};
        return [{ id: part.id, label, look, box: place.box, ...outline }];
      }
      case "column": {
        const band = lines.get(part.id) as LaidLine;
        const label = columnLabel(part.column, lang);
        return [{ id: part.id, label, look: "", box: band.box, outline: [band.outline] }];
      }
      case "line": {
        const line = lines.get(part.id) as LaidLine;
        const circles = part.slots.map(slotOf);
        const against = laid?.against;
        const held = against?.lines.find(({ line }) => line === part.id)?.sum;
        const sum = held ?? sums.get(part.id);
        const without = held === undefined ? null : (against?.without ?? null);
        return [
          {
            id: part.id,
            label: lineLabel(part.line, circles, lang, namedOf(scene)),
            look:
              sum === undefined
                ? ""
                : withoutLabel(
                    sum,
                    without === null ? null : slotOf(without),
                    lang,
                    namedOf(scene),
                  ),
            box: line.box,
            outline: [line.outline],
          },
        ];
      }
      case "tag": {
        const tag = tags.get(part.id) as LaidTag;
        return [{ id: part.id, label: tagLabel(tag.line, tag.sum, lang), look: "", box: tag.box }];
      }
      case "digit-sum": {
        const { box } = rows.get(part.id) as LaidRow;
        return [{ id: part.id, label: words.digitSum, look: digitSumText(numbers), box }];
      }
      case "alternating": {
        const { box } = rows.get(part.id) as LaidRow;
        const look = byTurnsTexts(numbers)
          .filter((text) => text !== "")
          .join("; ");
        return [{ id: part.id, label: words.byTurns, look, box }];
      }
      case "number": {
        const band = lines.get(part.id) as LaidLine;
        const label = numberLabel(part.factor, lang);
        return [{ id: part.id, label, look: "", box: band.box, outline: [band.outline] }];
      }
      case "smaller": {
        const { box } = rows.get(part.id) as LaidRow;
        return [{ id: part.id, label: smallerLabel(part.factor, lang), look: "", box }];
      }
      case "working": {
        const { box } = rows.get(part.id) as LaidRow;
        const look = workingOf(scene, state, numbers, laid, lang).text;
        return [{ id: part.id, label: words.working, look, box }];
      }
      case "test": {
        const { box } = rows.get(part.id) as LaidRow;
        const holds = laid?.tests?.find((t) => t.by === part.by)?.holds;
        const read = numbers.includes(null) ? null : readBy(numbers as number[], part.by);
        const said = holds === undefined ? "" : words.holds(holds);
        // A test that reads the last digits alone says which.
        const look = said === "" || read === null ? said : `${read}, ${said}`;
        return [{ id: part.id, label: testLabel(part.by, undefined, lang), look, box }];
      }
      case "box":
        return l.box === null
          ? []
          : [{ id: part.id, label: boxLabel(lang, digits), look: "", box: l.box.box }];
      case "card": {
        const card = cards.get(part.id);
        if (card === undefined) return [];
        const isChosen = !ringed && chosen === part.number && !spent.has(part.id);
        ringed ||= isChosen;
        const look = isChosen ? words.chosen : spent.has(part.id) ? words.spent : "";
        const named = digits ? words.digit : words.card;
        return [{ id: part.id, label: named(part.number), look, box: card.cell as Box }];
      }
      default:
        return [];
    }
  });
}

/**
 * What a tap acts on, in the keys' order, where the scene has the row of options: each place to fill — an
 * empty one and the "?" —, the line under a product while its result may still be taken apart, then
 * each card; nothing on a figure with no box.
 */
export function targetsOf(l: Layout, scene: Scene, apart = false): Aimed[] {
  if (scene.box === null) return [];
  const whole = scene.product?.apart === true && !apart;
  return [
    ...l.places.filter((p) => fillable(scene, p)).map(({ id, box }) => ({ id, box })),
    ...l.rows.filter(({ id }) => whole && id === WORKING).map(({ id, box }) => ({ id, box })),
    ...l.cards.map(({ id, cell }) => ({ id, box: cell })),
  ];
}
