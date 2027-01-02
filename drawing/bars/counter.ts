// What the panels of bars that ask under their strips lay alike, worked out with no DOM: a line that
// asks a number, its words and the "?"; the line of a count between two buttons that make it one
// less and one more, with the words of what is counted before it, and the "?" where the goal asks
// that very number; the figures of both and the parts they report. They stand at the sizes of the
// panel of percents.
import type { Box } from "../frame.js";
import type { StagePart } from "../panel.js";
import {
  boxed,
  FIGURE,
  type Figure,
  inBoxed,
  type Line,
  lineBeside,
  lineFigure,
  lineIn,
  looked,
  type ModeShowing,
  type NumberPlace,
  placeFigure,
  plain,
} from "./modePanel.js";
import type { LaidNumber, PERCENT_SIZES } from "./percent.js";
import { answerLook, type Language, lookOf, tryingLook } from "./percentText.js";

export type Sizes = (typeof PERCENT_SIZES)["phone"];

/** A number asked, with the words before it; none before one that stands alone. */
export interface LaidAsk {
  readonly words: Line;
  readonly number: LaidNumber;
  readonly box: Box;
}

/** A button that makes the count one more or one less. */
export interface LaidStep {
  readonly id: string;
  readonly by: 1 | -1;
  readonly box: Box;
  readonly spent: boolean;
}

/** The count: what is counted, how many now, and the buttons at its sides. */
export interface LaidCounter {
  readonly words: Line | null;
  readonly count: { readonly n: number; readonly place: NumberPlace; readonly box: Box } | null;
  readonly steps: readonly LaidStep[];
}

/** How a number of a scene is written: as it is, or as the decimal or the fraction it counts. */
export type Writes = (n: number) => string;

/** What stands at a "?": the mark, or the number supposed there. */
const atAsked = (supposed: number | null, writes: Writes): Pick<LaidNumber, "text" | "is"> =>
  supposed === null ? { text: "?", is: "asked" } : { text: writes(supposed), is: "trying" };

/** A line that asks: the words, then the number, from the left end of its room. */
export function askLine(
  text: string,
  supposed: number | null,
  answer: number | null,
  { x, y, width }: { readonly x: number; readonly y: number; readonly width: number },
  { line }: Sizes,
  writes: Writes = String,
): LaidAsk {
  const figures = Math.max(2, writes(answer ?? 0).length, writes(supposed ?? 0).length);
  const room = FIGURE * line.number * figures;
  const middle = y + line.room / 2;
  const said = lineBeside(text, x, middle, width - room - 6, line.size);
  const end = x + said.room;
  return {
    words: said,
    number: {
      ...atAsked(supposed, writes),
      place: { x: end + 4 + room / 2, y: middle, size: line.number, room },
      box: { x: end + 2, y, width: room + 4, height: line.room },
    },
    box: { x, y, width: end + 6 + room - x, height: line.room },
  };
}

/** The room the count and its two buttons take. */
export const counterWidth = ({ card }: Sizes): number => 3 * card.width + 2 * card.gap;

/** The count between its two buttons, at the right end of the line, and its words at the left. */
export function counterLine(
  text: string | null,
  n: number,
  { from, to, y }: { readonly from: number; readonly to: number; readonly y: number },
  {
    ids,
    spent,
    shown,
  }: {
    /** The parts of the button of one less, of the count and of the button of one more. */
    readonly ids: readonly [string, string, string];
    readonly spent: readonly [boolean, boolean];
    readonly shown: (id: string) => boolean;
  },
  s: Sizes,
): LaidCounter {
  const { card, line } = s;
  const [less, count, more] = ids;
  const x = to - counterWidth(s);
  const middle = y + card.height / 2;
  const box = (place: number): Box => ({
    x: x + place * (card.width + card.gap),
    y,
    width: card.width,
    height: card.height,
  });
  const steps: LaidStep[] = [
    { id: less, by: -1, box: box(0), spent: spent[0] },
    { id: more, by: 1, box: box(2), spent: spent[1] },
  ];
  const place = { x: box(1).x + card.width / 2, y: middle, size: line.number, room: card.width };
  return {
    words:
      text === null || !shown(count)
        ? null
        : lineIn(text, from, middle, x - from - card.gap, line.size),
    count: shown(count) ? { n, place, box: box(1) } : null,
    steps: steps.filter(({ id }) => shown(id)),
  };
}

export const askFigures = (
  { words, number }: LaidAsk,
  showing: ModeShowing | undefined,
  writes: Writes = String,
): Figure[] => {
  const answer = showing?.number ?? null;
  return [
    lineFigure("row-words", words),
    plain(
      answer === null
        ? placeFigure(number.place, number.is, number.text)
        : placeFigure(number.place, "answer", writes(answer)),
    ),
  ];
};

export function counterFigures({ words, count, steps }: LaidCounter, { card }: Sizes): Figure[] {
  return [
    ...(words === null ? [] : [lineFigure("row-words", words)]),
    ...(count === null ? [] : [plain(placeFigure(count.place, "told", String(count.n)))]),
    ...steps.flatMap(({ by, box, spent }) => {
      const faint = spent ? " spent" : "";
      return [
        boxed(`button mover${faint}`, box, 8),
        inBoxed(`button-face mover${faint}`, box, card.face + 6, by > 0 ? "+" : "−"),
      ].map(plain);
    }),
  ];
}

/** The part of a number asked, by its ID: what is asked, the number supposed and the answer. */
export function askPart(
  id: string,
  { words, number, box }: LaidAsk,
  showing: ModeShowing | undefined,
  lang: Language,
  writes: Writes = String,
): StagePart {
  const answer = showing?.number ?? null;
  return {
    id,
    label: words.text,
    look: looked(
      number.is === "trying" ? tryingLook(number.text, lang) : lookOf("asked", lang),
      answer !== null && answerLook(writes(answer), lang),
    ),
    box,
  };
}
