// A row of numbers that runs through zero on the panel of line: each number a card, an arc over the
// two that make 0 together once they are out, the count of the numbers under them where a fork's
// option counts, the sum, and the buttons that lead the row on. A phone lays at most ten cards on a
// line, so there a row with room for more stands on two: as far as the partner of its first number,
// then the rest. A long row shows its first two, those about zero, and its last ones, with dots
// between. The room past the last number is no card, or it would tell where the row ends.
import { numberPart, runsOf } from "../../kinds/line/aloneParts.js";
import type { State } from "../../kinds/line/line.js";
import {
  isLong,
  numbersOf,
  partners,
  type Row,
  rowOf,
  tailOf,
  ZERO,
  type ZeroOptions,
} from "../../kinds/line/zero.js";
import type { Device } from "../cards/picture.js";
import { button, buttonRow, type Fitted, type Margins, said } from "../cells/alonePicture.js";
import type { Box } from "../frame.js";
import type { StagePart } from "../panel.js";
import type { AlonePicture, AloneTarget } from "./alonePicture.js";
import { aloneWords, whole } from "./aloneText.js";
import { circle, path, rect } from "./shapes.js";

/** The sizes of the picture in CSS px: a card, the room between two, an arc's rise and the lines of words. */
const SIZES = {
  phone: {
    wide: 36,
    tall: 34,
    gap: 3,
    arc: 15,
    type: 15,
    count: 16,
    small: 11,
    line: 24,
    text: 15,
  },
  ipad: { wide: 52, tall: 48, gap: 7, arc: 20, type: 21, count: 22, small: 15, line: 34, text: 20 },
} as const;

/** The most cards one line of a phone holds, each wide enough for a finger. */
export const PHONE_CARDS = 10;
/** The room of the dots between two runs of a long row, in cards. */
const DOTS = 0.7;

/** The numbers of a row by the lines they stand on, each line in its runs. */
function linesOf(options: ZeroOptions, on: Device): readonly (readonly (readonly number[])[])[] {
  const runs = runsOf(options, options.room);
  const all = runs.flat();
  if (isLong(options) || on === "ipad" || all.length <= PHONE_CARDS) return [runs];
  const paired = all.length - tailOf(options, options.room).length;
  const first = Math.max(paired <= PHONE_CARDS ? paired : 0, Math.ceil(all.length / 2));
  return [[all.slice(0, first)], [all.slice(first)]];
}

const row = (options: ZeroOptions, state: State): Row =>
  rowOf(options, state) ?? { places: options.places, out: [] };

/** The place of each number among those a fork's option counts, from 1. */
function countedAs(options: ZeroOptions, { places, counted }: Row): ReadonlyMap<number, number> {
  if (counted === undefined) return new Map();
  const all = counted === "tail" ? tailOf(options, places) : numbersOf(options, places);
  return new Map(
    all.filter((n) => counted !== "no-zero" || n !== 0).map((n, i) => [n, i + 1] as const),
  );
}

export function zeroPicture(
  options: ZeroOptions,
  width: number,
  on: Device,
  s: Margins,
): AlonePicture {
  const z = SIZES[on];
  const long = isLong(options);
  const lines = linesOf(options, on);
  const pairs = partners(options);
  const shownNumbers = lines.flat(2);
  // The pairs whose two numbers stand on one line, the widest arc the highest.
  const arched = pairs.filter((n) =>
    lines.some((runs) => [n, -n].every((one) => runs.flat().includes(one))),
  );
  const units = Math.max(...lines.map((runs) => runs.flat().length + (runs.length - 1) * DOTS));
  const most = Math.max(...lines.map((runs) => runs.flat().length + runs.length - 1));
  const wide = Math.min(z.wide, (width - 2 * s.edge - (most - 1) * z.gap) / units);
  const cards = new Map<number, Box>();
  const dots: { readonly x: number; readonly y: number }[] = [];
  const top = s.top + arched.length * z.arc + (arched.length > 0 ? 4 : 0);
  lines.forEach((runs, i) => {
    const count = runs.flat().length;
    const taken = (count + (runs.length - 1) * DOTS) * wide + (count + runs.length - 2) * z.gap;
    const firstLine = lines[0]?.[0]?.length ?? 0;
    // A second line begins where the first does.
    let x =
      i === 0 ? (width - taken) / 2 : (width - firstLine * wide - (firstLine - 1) * z.gap) / 2;
    const y = top + i * (z.tall + z.count);
    runs.forEach((numbers, k) => {
      if (k > 0) {
        dots.push({ x: x + (wide * DOTS) / 2, y: y + z.tall / 2 });
        x += wide * DOTS + z.gap;
      }
      for (const n of numbers) {
        cards.set(n, { x, y, width: wide, height: z.tall });
        x += wide + z.gap;
      }
    });
  });
  const foot = top + lines.length * (z.tall + z.count);
  const sum: Box = { x: s.edge, y: foot + 2, width: width - 2 * s.edge, height: z.line };
  let bottom = sum.y + sum.height;
  const laidRow = (texts: readonly (readonly string[])[]) => {
    const laid = buttonRow(texts, width, bottom + s.gap, on, s.edge);
    bottom = laid.bottom;
    return laid;
  };
  const w = { en: aloneWords("en").zero, ru: aloneWords("ru").zero };
  const both = [w.en, w.ru];
  const all = long
    ? laidRow([both.flatMap((one) => [one.pairs(true), one.pairs(false)])])
    : undefined;
  const ends =
    options.room > options.places
      ? laidRow([both.map((one) => one.less), both.map((one) => one.more)])
      : undefined;

  /** The numbers on the panel at a state, in the row's order. */
  const standing = ({ places }: Row): readonly number[] => {
    const there = new Set(numbersOf(options, places));
    return shownNumbers.filter((n) => there.has(n));
  };
  const makes = ({ places }: Row): number =>
    numbersOf(options, places).reduce((total, n) => total + n, 0);

  return {
    bottom,

    shown(state, lang) {
      const t = aloneWords(lang).zero;
      const now = row(options, state);
      const { places, out } = now;
      const counted = countedAs(options, now);
      const isOut = (n: number): boolean => out.includes(Math.abs(n));
      const arcs = arched.flatMap((n): readonly Fitted[] => {
        if (!out.includes(n)) return [];
        const [from, to] = [cards.get(-n), cards.get(n)] as [Box, Box];
        const rise = top - 2 - (arched.indexOf(n) + 1) * z.arc;
        const [a, b] = [from.x + from.width / 2, to.x + to.width / 2];
        const r = Math.min(8, (b - a) / 2, top - 2 - rise);
        const middle = (a + b) / 2;
        return [
          path(
            "alone-arc",
            `M${a} ${top - 2}V${rise + r}Q${a} ${rise} ${a + r} ${rise}H${b - r}Q${b} ${rise} ${b} ${rise + r}V${top - 2}`,
          ),
          circle("alone-knot", middle, rise, z.arc / 2 - 0.5),
          said("alone-zero", { x: middle - 8, y: rise - 8, width: 16, height: 16 }, z.small, "0"),
        ];
      });
      const last = numbersOf(options, places).at(-1) as number;
      return [
        ...arcs,
        ...standing(now).flatMap((n): readonly Fitted[] => {
          const b = cards.get(n) as Box;
          const look = `${isOut(n) ? " out" : ""}${n === 0 ? " nought" : ""}`;
          const nth = counted.get(n);
          return [
            rect(`alone-card${look}`, b.x, b.y, b.width, b.height, 5),
            said(
              `alone-number${look}`,
              { ...b, x: b.x + 1, width: b.width - 2 },
              Math.min(z.type, b.width * 0.52),
              whole(n),
            ),
            ...(nth === undefined
              ? []
              : [
                  said(
                    "alone-count",
                    { ...b, y: b.y + b.height, height: z.count },
                    z.small,
                    String(nth),
                  ),
                ]),
          ];
        }),
        ...dots.flatMap(({ x, y }) =>
          // No dots lead to a run the row does not reach yet.
          x > (cards.get(last)?.x ?? width)
            ? []
            : [-1, 0, 1].map((i) => circle("alone-dot", x + i * wide * 0.2, y, 1.6)),
        ),
        said(
          "alone-line",
          sum,
          z.text,
          now.counted === undefined
            ? t.sum(options.write ? makes(now) : undefined)
            : t.counted(counted.size),
        ),
        ...(all === undefined
          ? []
          : button(all.boxes[0] as Box, all.type, t.pairs(out.length > 0))),
        ...(ends === undefined
          ? []
          : [
              ...button(
                ends.boxes[0] as Box,
                ends.type,
                t.less,
                places > options.places ? "" : "off",
              ),
              ...button(
                ends.boxes[1] as Box,
                ends.type,
                t.more,
                places < options.room ? "" : "off",
              ),
            ]),
      ];
    },

    parts(state, lang) {
      const t = aloneWords(lang).zero;
      const now = row(options, state);
      const counted = countedAs(options, now);
      const out = now.out.length > 0;
      return [
        ...standing(now).map((n): StagePart => {
          const nth = counted.get(n);
          return {
            id: numberPart(n),
            label: whole(n),
            look: [
              ...(now.out.includes(Math.abs(n)) ? [t.out] : []),
              ...(nth === undefined ? [] : [t.nth(nth)]),
            ].join(", "),
            box: cards.get(n) as Box,
          };
        }),
        {
          id: "sum",
          label: t.sumPart,
          look:
            now.counted === undefined
              ? t.sum(options.write ? makes(now) : undefined)
              : t.counted(counted.size),
          box: sum,
        },
        ...(ends === undefined
          ? []
          : [
              { id: "less", label: t.less, look: "", box: ends.boxes[0] as Box },
              { id: "more", label: t.more, look: "", box: ends.boxes[1] as Box },
            ]),
        ...(all === undefined
          ? []
          : [{ id: "pairs", label: t.pairs(out), look: "", box: all.boxes[0] as Box }]),
      ];
    },

    targets(state) {
      const now = row(options, state);
      return [
        // Of a long row no card is tapped: all its pairs go out by one button.
        ...(long ? [] : standing(now)).map(
          (n): AloneTarget => ({
            id: numberPart(n),
            box: cards.get(n) as Box,
            plays: { [ZERO]: { pair: Math.abs(n) } },
          }),
        ),
        ...(all === undefined
          ? []
          : [
              {
                id: "pairs",
                box: all.boxes[0] as Box,
                plays: { [ZERO]: { pairs: now.out.length > 0 ? "back" : "out" } },
              },
            ]),
        ...(ends === undefined
          ? []
          : (["less", "more"] as const).map((id, i) => ({
              id,
              box: ends.boxes[i] as Box,
              plays: { [ZERO]: { end: id } },
            }))),
      ];
    },
  };
}

/** The parts a move on the row acts on: the two numbers of a pair, or a button. */
export function zeroMoveParts(move: Readonly<Record<string, unknown>>): readonly string[] {
  if (typeof move.pair === "number") return [numberPart(-move.pair), numberPart(move.pair)];
  if (move.pairs !== undefined) return ["pairs"];
  return typeof move.end === "string" ? [move.end] : [];
}
