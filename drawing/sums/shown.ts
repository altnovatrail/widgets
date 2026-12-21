// What a state of a wall or a magic figure lays on the panel of sums, worked out with no DOM over
// its layout: each place's number — given in ink, put there by the child in ink on its open
// outline, the "?" in the violet of the marks until a number is put there, then that number in
// violet —; a fork's supposition, the number supposed and what the rules then force faded in
// their places; a solver's showing's numbers in its green, over what the state lays; each card of
// the row of options, faded where a pool's card is spent in a place, the card chosen on a disc; every part
// with its label and what it shows; and what a tap acts on — each place to fill, then each card —
// where the scene has a box.

import { chosenOf, filledOf, type Scene, type State } from "../../kinds/sums/kind.js";
import { cardPart, parts } from "../../kinds/sums/parts.js";
import { type Supposition, supposition } from "../../kinds/sums/suppose.js";
import type { Brick } from "../../kinds/sums/wall.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import { cellCentre } from "../line/box.js";
import { circle, type Drawn, words } from "../line/shapes.js";
import { thingFigures } from "../line/thing.js";
import type { Aimed, StagePart } from "../panel.js";
import { fillable, type LaidLine, type LaidTag, type Layout } from "./layout.js";
import {
  boxLabel,
  brickLabel,
  circleLabel,
  type Language,
  lineLabel,
  said,
  tagLabel,
} from "./text.js";

/** How far the disc behind the card chosen reaches past the card. */
const CHOSEN_OUT = 4;

const holdsOf = (scene: Scene, index: number): Brick =>
  (scene.places[index] as { holds: Brick }).holds;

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
 * What a state lays over the layout: each place's number or "?" — a supposition's numbers faded,
 * the one supposed in place of what was put there, a solver's showing's numbers in the green over
 * both —, each card of the box, faded where it is spent, and the disc behind the card chosen. The
 * supposition is the state's, worked out by the caller where it keeps one; the numbers shown are
 * the tutor's showings', by their places' parts.
 */
export function shownFigures(
  l: Layout,
  scene: Scene,
  state: State,
  laid: Supposition | null = supposition(scene, state),
  shown: ReadonlyMap<string, number> = new Map(),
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
    if (typeof holds === "number") figures.push(words("number", x, y, l.type, String(holds)));
    else if (told !== undefined) figures.push(words("number shown", x, y, l.type, String(told)));
    else if (guess !== undefined) {
      figures.push(words("number supposed", x, y, l.type, String(guess)));
    } else if (put !== undefined) {
      const look = holds === "?" ? "number asked" : "number filled";
      figures.push(words(look, x, y, l.type, String(put)));
    } else if (holds === "?") figures.push(words("asked-sign", x, y, l.type, "?"));
  }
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

/**
 * Every part the panel reports at a state, in the kind's order: the bricks, or the circles, the
 * lines with their bands as outlines and the tags; then the row of options and its cards. A place shows the
 * number put there, or the number a supposition lays there, a card whether it is chosen or spent.
 */
export function partsOf(
  l: Layout,
  scene: Scene,
  state: State,
  lang: Language,
  laid: Supposition | null = supposition(scene, state),
): StagePart[] {
  const filled = filledOf(scene, state);
  const supposed = supposedNumbers(laid);
  const spent = spentCards(scene, state);
  const chosen = chosenOf(scene, state);
  const words = said(lang);
  const places = new Map(l.places.map((p) => [p.id, p]));
  const lines = new Map<string, LaidLine>(l.lines.map((line) => [line.id, line]));
  const tags = new Map<string, LaidTag>(l.tags.map((tag) => [tag.id, tag]));
  const cards = new Map(l.cards.map((card) => [card.id, card]));
  let ringed = false;
  return parts(scene).flatMap((part): StagePart[] => {
    switch (part.of) {
      case "brick":
      case "slot": {
        const place = places.get(part.id);
        if (place === undefined) return [];
        const holds = holdsOf(scene, place.index);
        const label =
          part.of === "brick"
            ? brickLabel(part.row, part.place, holds, lang)
            : circleLabel(part.slot, holds, lang);
        const put = filled.get(place.index);
        const guess = supposed.get(part.id);
        let look = put === undefined ? "" : String(put);
        // A given number stands under a supposition, as the panel draws it.
        if (guess !== undefined && typeof holds !== "number") look = words.supposed(guess);
        return [{ id: part.id, label, look, box: place.box }];
      }
      case "line": {
        const line = lines.get(part.id) as LaidLine;
        const circles = part.slots.map((id) => Number(id.slice("slot-".length)));
        return [
          {
            id: part.id,
            label: lineLabel(part.line, circles, lang),
            look: "",
            box: line.box,
            outline: [line.outline],
          },
        ];
      }
      case "tag": {
        const tag = tags.get(part.id) as LaidTag;
        return [{ id: part.id, label: tagLabel(tag.line, tag.sum, lang), look: "", box: tag.box }];
      }
      case "box":
        return l.box === null
          ? []
          : [{ id: part.id, label: boxLabel(lang), look: "", box: l.box.box }];
      case "card": {
        const card = cards.get(part.id);
        if (card === undefined) return [];
        const isChosen = !ringed && chosen === part.number && !spent.has(part.id);
        ringed ||= isChosen;
        const look = isChosen ? words.chosen : spent.has(part.id) ? words.spent : "";
        return [{ id: part.id, label: words.card(part.number), look, box: card.cell as Box }];
      }
      default:
        return [];
    }
  });
}

/**
 * What a tap acts on, in the keys' order, where the scene has the row of options: each place to fill — an
 * empty one and the "?" —, then each card; nothing on a figure with no box.
 */
export function targetsOf(l: Layout, scene: Scene): Aimed[] {
  if (scene.box === null) return [];
  return [
    ...l.places.filter((p) => fillable(scene, p)).map(({ id, box }) => ({ id, box })),
    ...l.cards.map(({ id, cell }) => ({ id, box: cell })),
  ];
}
