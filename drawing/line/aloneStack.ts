// A strip of squares cut in a stack on the panel of line: the pieces lie on each other from the
// base up, their even ends at the left, so that a cut anywhere goes through them all; past sixteen
// they stand in columns. Or numbers one of which is meant, ten to a line, those
// a question leaves lit. Under it the cuts and the pieces counted, where the scene writes them the
// most pieces there can be, and the button that cuts, or one for each square the learner may cut
// after.
import { cutPart, placesToCut } from "../../kinds/line/aloneParts.js";
import type { State } from "../../kinds/line/line.js";
import {
  type Cut,
  cutOf,
  longest,
  mostAfter,
  mostPlace,
  pieceCount,
  STACK,
  type StackOptions,
} from "../../kinds/line/stack.js";
import type { Device } from "../cards/picture.js";
import {
  type ButtonRow,
  button,
  buttonRow,
  type Fitted,
  type Margins,
  said,
} from "../cells/alonePicture.js";
import type { Box } from "../frame.js";
import type { StagePart } from "../panel.js";
import type { AlonePicture, AloneTarget } from "./alonePicture.js";
import { aloneWords } from "./aloneText.js";
import { path, rect } from "./shapes.js";
import type { Language } from "./text.js";

/** The sizes of the picture in CSS px: a square at the most, the pile's room, the numbers' cells, the lines. */
const SIZES = {
  phone: { square: 26, pile: 134, cell: 19, line: 22, text: 14, type: 12, press: 36, tall: 34 },
  ipad: { square: 42, pile: 200, cell: 30, line: 32, text: 19, type: 17, press: 54, tall: 44 },
} as const;

/** The most pieces that lie on each other in one column of the pile. */
const COLUMN = 16;
/** How many numbers stand on a line, and how many of the doublings the panel writes. */
const IN_LINE = 10;
const GROWS = 7;

export function stackPicture(
  options: StackOptions,
  width: number,
  on: Device,
  s: Margins,
): AlonePicture {
  const z = SIZES[on];
  const { length, ask, write } = options;
  const lines = Math.ceil(length / IN_LINE);
  const room = width - 2 * s.edge;
  const tall = ask ? lines * z.cell : z.pile;
  const area: Box = { x: s.edge, y: s.top, width: room, height: tall };
  const counts: Box = { x: s.edge, y: s.top + tall + 6, width: room, height: z.line };
  const most: Box = { ...counts, y: counts.y + (write ? z.line : 0) };
  const both = [aloneWords("en").stack, aloneWords("ru").stack];
  const cuts = placesToCut(options);
  const head: Box = { ...most, y: most.y + most.height, height: cuts > 0 ? z.line : 0 };
  const under = head.y + head.height + (cuts > 0 ? 2 : s.gap);
  const one: ButtonRow | undefined =
    cuts > 0
      ? undefined
      : buttonRow([both.map((w) => (ask ? w.ask : w.cut))], width, under, on, s.edge);
  const apart = Math.min(z.press / 5, 8);
  const placeBox = (at: number): Box => ({
    x: width / 2 + (at - 1 - cuts / 2) * (z.press + apart) + apart / 2,
    y: under,
    width: z.press,
    height: z.tall,
  });
  const now = (state: State): Cut => cutOf(options, state) ?? { cuts: 0, pieces: [[length, 1]] };

  /** The pieces, each a bar of its squares, the longest at the base, in columns where they are many. */
  const pile = (cut: Cut): readonly Fitted[] => {
    const bars = cut.pieces.flatMap(([size, count]) => Array.from({ length: count }, () => size));
    const unit = Math.min(z.square, room / length);
    const high = Math.min(unit, z.pile / Math.min(bars.length, COLUMN));
    const left = (width - unit * length) / 2;
    const base = area.y + area.height;
    const step = longest(cut) * unit + Math.max(4, unit / 2);
    return [
      path("alone-base", `M${left - 2} ${base}H${left + unit * length + 2}`),
      ...bars.flatMap((size, i): readonly Fitted[] => {
        const x = left + Math.floor(i / COLUMN) * step;
        const y = base - ((i % COLUMN) + 1) * high;
        const marks = Array.from(
          { length: size - 1 },
          (_, k) => `M${x + (k + 1) * unit} ${y}V${y + high}`,
        );
        return [
          rect("alone-piece", x, y, size * unit, high, Math.min(3, high / 4)),
          ...(marks.length === 0 ? [] : [path("alone-squares", marks.join(""))]),
        ];
      }),
    ];
  };

  /** The numbers, ten to a line, those left after the questions lit. */
  const numbers = (cut: Cut): readonly Fitted[] => {
    const wide = Math.min(room / IN_LINE, z.cell * 1.5);
    const left = (width - wide * Math.min(length, IN_LINE)) / 2;
    return Array.from({ length }, (_, i) => i).flatMap((i): readonly Fitted[] => {
      const look = i < longest(cut) ? "" : " out";
      const b: Box = {
        x: left + (i % IN_LINE) * wide + 1,
        y: area.y + Math.floor(i / IN_LINE) * z.cell + 1,
        width: wide - 2,
        height: z.cell - 2,
      };
      return [
        rect(`alone-card${look}`, b.x, b.y, b.width, b.height, 3),
        said(`alone-number${look}`, b, z.type, String(i + 1)),
      ];
    });
  };

  const counted = (cut: Cut, lang: Language): string => {
    const t = aloneWords(lang).stack;
    return ask ? t.left(cut.cuts, longest(cut)) : t.counts(cut.cuts, pieceCount(cut));
  };
  const grown = (cut: Cut, lang: Language): string | undefined => {
    if (!write) return undefined;
    const t = aloneWords(lang).stack;
    const all = Array.from({ length: Math.min(cut.cuts, GROWS) }, (_, i) => mostAfter(i + 1));
    const from = all.length === 0 ? [1] : all;
    return ask ? t.enough(from) : t.most(from);
  };

  return {
    bottom: one?.bottom ?? under + z.tall,

    shown(state, lang) {
      const t = aloneWords(lang).stack;
      const cut = now(state);
      const single = longest(cut) === 1;
      const grows = grown(cut, lang);
      return [
        ...(ask ? numbers(cut) : pile(cut)),
        said("alone-line", counts, z.text, counted(cut, lang)),
        ...(grows === undefined ? [] : [said("alone-line grows", most, z.text, grows)]),
        ...(one === undefined
          ? [
              said("alone-tick", head, z.text, t.after),
              ...Array.from({ length: cuts }, (_, i) => i + 1).flatMap((at) =>
                button(
                  placeBox(at),
                  z.text,
                  String(at),
                  single || at > mostPlace(cut) ? "off" : "",
                ),
              ),
            ]
          : button(one.boxes[0] as Box, one.type, ask ? t.ask : t.cut, single ? "off" : "")),
      ];
    },

    parts(state, lang) {
      const t = aloneWords(lang).stack;
      const cut = now(state);
      return [
        {
          id: "strip",
          label: t.strip(ask),
          look: ask ? "" : cut.pieces.map((piece) => t.pieces(...piece)).join(", "),
          box: area,
        },
        {
          id: "counts",
          label: t.countsPart,
          look: [counted(cut, lang), grown(cut, lang) ?? ""].filter((w) => w !== "").join(", "),
          box: write ? { ...counts, height: 2 * z.line } : counts,
        },
        ...(one === undefined
          ? Array.from(
              { length: cuts },
              (_, i): StagePart => ({
                id: cutPart(i + 1),
                label: t.cutAt(i + 1),
                look: "",
                box: placeBox(i + 1),
              }),
            )
          : [
              {
                id: ask ? "ask" : "cut",
                label: ask ? t.ask : t.cut,
                look: "",
                box: one.boxes[0] as Box,
              },
            ]),
      ];
    },

    targets: () =>
      one === undefined
        ? Array.from(
            { length: cuts },
            (_, i): AloneTarget => ({
              id: cutPart(i + 1),
              box: placeBox(i + 1),
              plays: { [STACK]: { at: i + 1 } },
            }),
          )
        : [
            {
              id: ask ? "ask" : "cut",
              box: one.boxes[0] as Box,
              plays: { [STACK]: { cut: "halves" } },
            },
          ],
  };
}

/** The parts a cut acts on: the button of its place; a cut of every piece, the strip itself. */
export const stackMoveParts = (move: Readonly<Record<string, unknown>>): readonly string[] =>
  typeof move.at === "number" ? [cutPart(move.at)] : move.cut === "halves" ? ["strip"] : [];
