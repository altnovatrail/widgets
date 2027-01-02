// What the panels of bars for the lessons of grade 6 lay alike, worked out with no DOM: a number in
// a piece of a strip, left out where no type a child reads holds it; a number at the right end of a
// line, which a tutor's answer or a supposition stands in place of; the cards of numbers, each as
// wide as its words ask; and the parts of a count with its two buttons.
import { hiddenOptions, optionPart } from "../../kinds/bars/parts.js";
import type { Option } from "../../kinds/bars/scene.js";
import { reckon } from "../cards/picture.js";
import type { Box } from "../frame.js";
import type { Drawn } from "../line/shapes.js";
import { type LaidPill, pillsUnder, type StagePart } from "../panel.js";
import type { LaidCounter, Sizes } from "./counter.js";
import {
  type Figure,
  inBoxed,
  type LaidCard,
  LOOSE,
  type ModeShowing,
  placeFigure,
} from "./modePanel.js";
import { type LaidNumber, LEAST_FACE } from "./percent.js";

/** How much of a piece its number takes across, at most. */
const WITHIN = 0.94;

/** The type a text takes in a box, the panel's at most; a wider face is squeezed into the box. */
export const faceIn = (text: string, { width }: Pick<Box, "width">, most: number): number =>
  Math.min(most, (WITHIN * width) / (LOOSE * reckon(text)));

/** The least width of a box that holds a text in the least type. */
export const holding = (text: string): number => (LEAST_FACE * LOOSE * reckon(text)) / WITHIN;

/** A text in the middle of a box, or none where its type would be too small to read. */
export function numberIn(look: string, box: Box, text: string, most: number): Figure[] {
  const size = faceIn(text, box, most);
  // The least width gives the least type but for the last digit of a fraction.
  if (size < LEAST_FACE - 1e-6) return [];
  return [{ drawn: inBoxed(look, box, size, text), room: WITHIN * box.width }];
}

/** A number at the right end of a line, in a room of its own. */
export function endNumber(
  text: string,
  is: LaidNumber["is"],
  { to, y, width }: { readonly to: number; readonly y: number; readonly width: number },
  { line }: Sizes,
): LaidNumber {
  const place = { x: to - width / 2, y: y + line.room / 2, size: line.number, room: width - 4 };
  return { place, text, is, box: { x: to - width, y, width, height: line.room } };
}

/** A number laid, or the answer the tutor shows in its place, in a type its room takes. */
export function laidFigure(
  { place, text, is }: LaidNumber,
  showing?: ModeShowing,
  writes: (n: number) => string = String,
): Drawn {
  const answer = showing?.number ?? null;
  const [look, said] = answer === null ? [is, text] : ["answer", writes(answer)];
  // The room is reckoned by the widest figure, which a point, a comma and a line are not.
  const size = Math.min(place.size, place.room / reckon(said));
  return placeFigure({ ...place, size, room: Number.MAX_SAFE_INTEGER }, look, said);
}

/** The cards of numbers to lay, to the right end of their room, each wide enough for its words. */
export function numberCards(
  cards: readonly { readonly id: string; readonly n: number; readonly text: string }[],
  on: number | null,
  { from, to, y }: { readonly from: number; readonly to: number; readonly y: number },
  { card }: Sizes,
): { readonly cards: LaidCard[]; readonly from: number } {
  const room = (to - from - (cards.length - 1) * card.gap) / cards.length;
  const widths = cards.map(({ text }) =>
    Math.min(room, Math.max(card.width, reckon(text) * card.face + 12)),
  );
  const all = widths.reduce((sum, width) => sum + width, (cards.length - 1) * card.gap);
  let x = to - all;
  const first = x;
  const laid = cards.map(({ id, n, text }, i): LaidCard => {
    const width = widths[i] as number;
    const box = { x, y, width, height: card.height };
    x += width + card.gap;
    return { id, n, text, box, on: on === n };
  });
  return { cards: laid, from: first };
}

/** The options under a top, and the foot of the panel under those the step shows, or under it. */
export function optionsUnder(
  scene: { readonly options: readonly Option[] | null },
  {
    hidden,
    width,
    top,
    foot,
  }: { hidden: readonly string[]; width: number; top: number; foot: number },
  s: Sizes,
): { readonly options: readonly LaidPill<Option>[]; readonly height: number } {
  const gone = hiddenOptions(scene, hidden);
  const shows = ({ id }: Option) => !gone.has(optionPart(id));
  const { laid } = pillsUnder(scene.options, width, s.edge, top, s.pill, shows);
  const feet = laid.map(({ box }) => box.y + box.height);
  return { options: laid, height: Math.max(foot, ...feet) + s.top };
}

/** The parts of a count between its two buttons, from the left. */
export function counterParts(
  { count, steps }: LaidCounter,
  says: { readonly count: string; readonly less: string; readonly more: string },
  id: string,
): StagePart[] {
  return [
    ...steps.map((step) => ({
      id: step.id,
      label: step.by > 0 ? says.more : says.less,
      look: "",
      box: step.box,
    })),
    ...(count === null ? [] : [{ id, label: says.count, look: String(count.n), box: count.box }]),
  ].sort((a, b) => a.box.x - b.box.x);
}

/** Why the rules refused a tap, by the codes a panel has words of; the words of none otherwise. */
export const refusalOf = (
  words: Readonly<Record<string, unknown>>,
  codes: readonly string[],
  reason: string,
): string => {
  const said = codes.includes(reason) ? words[reason] : words.refused;
  return typeof said === "string" ? said : "";
};
