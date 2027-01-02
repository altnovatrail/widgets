// Number cards with a rule for two neighbours on the panel of line: the cards stand round, so that
// a line between two passes by every other, each with the number of its lines; two taps draw a line,
// or all those of a card at once. Where the row is laid, its places stand under the cards, and a
// card of the round that is laid fades. Two cards a fork's option stands at the ends are ringed, and
// a card left inside that fits beside one alone is ringed red with its only line.
import { cardPart, joinPart, slotPart } from "../../kinds/line/aloneParts.js";
import {
  BESIDE,
  type BesideOptions,
  besideOf,
  type Cards,
  cardsOf,
  laidOn,
  type Pair,
  pairsOf,
  stuckBetween,
} from "../../kinds/line/beside.js";
import type { State } from "../../kinds/line/line.js";
import type { Device } from "../cards/picture.js";
import { button, buttonRow, type Fitted, type Margins, said } from "../cells/alonePicture.js";
import type { Box } from "../frame.js";
import type { StagePart } from "../panel.js";
import type { AlonePicture, AloneTarget } from "./alonePicture.js";
import { aloneWords } from "./aloneText.js";
import { bar, circle, rect } from "./shapes.js";

/** The sizes of the picture in CSS px: a card, the round they stand on, a badge, a place of the row. */
const SIZES = {
  phone: {
    wide: 38,
    tall: 32,
    across: 110,
    up: 74,
    type: 17,
    badge: 8,
    small: 11,
    slot: 34,
    gap: 3,
    line: 2.5,
  },
  ipad: {
    wide: 60,
    tall: 48,
    across: 220,
    up: 116,
    type: 24,
    badge: 11,
    small: 15,
    slot: 62,
    gap: 8,
    line: 3.5,
  },
} as const;

/** Where the cards stand round, the first at the top, by the share of the round's two halves. */
const roundAt = (i: number, count: number): readonly [number, number] => {
  const turn = (2 * Math.PI * i) / count - Math.PI / 2;
  return [Math.cos(turn), Math.sin(turn)];
};

export function besidePicture(
  options: BesideOptions,
  width: number,
  on: Device,
  s: Margins,
): AlonePicture {
  const z = SIZES[on];
  const { cards, play } = options;
  const lay = play === "lay";
  const count = cards.length;
  const places = cards.map((_, i) => roundAt(i, count));
  const lowest = Math.max(...places.map(([, y]) => y));
  const across = Math.min(z.across, width / 2 - s.edge - z.wide / 2 - z.badge);
  const middle = { x: width / 2, y: s.top + z.badge / 2 + z.tall / 2 + z.up };
  const boxes = new Map(
    cards.map((card, i): readonly [number, Box] => {
      const [x, y] = places[i] as readonly [number, number];
      return [
        card,
        {
          x: middle.x + x * across - z.wide / 2,
          y: middle.y + y * z.up - z.tall / 2,
          width: z.wide,
          height: z.tall,
        },
      ];
    }),
  );
  const foot = middle.y + lowest * z.up + z.tall / 2;
  const both = [aloneWords("en").beside, aloneWords("ru").beside];
  const slotWide = Math.min(z.slot, (width - 2 * s.edge - (count - 1) * z.gap) / count);
  const slotsLeft = (width - count * slotWide - (count - 1) * z.gap) / 2;
  const slotBox = (i: number): Box => ({
    x: slotsLeft + i * (slotWide + z.gap),
    y: foot + s.gap + 2,
    width: slotWide,
    height: z.tall,
  });
  const all = options.all
    ? buttonRow([both.map((w) => w.all)], width, foot + s.gap + 2, on, s.edge)
    : undefined;
  const bottom = all?.bottom ?? (lay ? foot + s.gap + 2 + z.tall : foot);

  const now = (state: State): Cards => cardsOf(options, state) ?? { lines: [], row: [] };
  const centre = (card: number): { x: number; y: number } => {
    const b = boxes.get(card) as Box;
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  };
  const line = (look: string, [a, b]: Pair): Fitted => {
    const [from, to] = [centre(a), centre(b)];
    return bar(look, from.x, from.y, to.x, to.y, z.line);
  };
  const linesOf = ({ lines }: Cards, card: number): number =>
    lines.filter((pair) => pair.includes(card)).length;
  /** Whether a card has a line left to draw at a state. */
  const more = (held: Cards, card: number): boolean =>
    linesOf(held, card) < besideOf(options, card).length;
  const stuck = ({ ends }: Cards): readonly number[] =>
    ends === undefined ? [] : stuckBetween(options, ends);

  return {
    bottom,

    shown(state, lang, chosen) {
      const t = aloneWords(lang).beside;
      const held = now(state);
      const caught = stuck(held);
      const beside = held.row.slice(1).map((card, i): Pair => [held.row[i] as number, card]);
      const isBeside = (pair: Pair): boolean =>
        beside.some((two) => two.includes(pair[0]) && two.includes(pair[1]));
      return [
        ...held.lines.filter((pair) => !isBeside(pair)).map((pair) => line("alone-join", pair)),
        ...beside.map((pair) => line("alone-join laid", pair)),
        ...caught.flatMap((card) =>
          besideOf(options, card).map((other) => line("alone-join only", [card, other])),
        ),
        ...cards.flatMap((card): readonly Fitted[] => {
          const b = boxes.get(card) as Box;
          const look = held.ends?.includes(card)
            ? " end"
            : caught.includes(card)
              ? " stuck"
              : card === chosen
                ? " picked"
                : held.row.includes(card)
                  ? " laid"
                  : "";
          return [
            rect(`alone-card${look}`, b.x, b.y, b.width, b.height, 7),
            said(`alone-number${look}`, b, z.type, String(card)),
            ...(lay
              ? []
              : [
                  circle("alone-badge", b.x + b.width - 1, b.y + 1, z.badge),
                  said(
                    "alone-badge-number",
                    {
                      x: b.x + b.width - 1 - z.badge,
                      y: b.y + 1 - z.badge,
                      width: 2 * z.badge,
                      height: 2 * z.badge,
                    },
                    z.small,
                    String(linesOf(held, card)),
                  ),
                ]),
          ];
        }),
        ...(lay
          ? cards.flatMap((_, i): readonly Fitted[] => {
              const b = slotBox(i);
              const card = held.row[i];
              return card === undefined
                ? [rect("alone-slot", b.x, b.y, b.width, b.height, 7)]
                : [
                    rect("alone-card", b.x, b.y, b.width, b.height, 7),
                    said("alone-number", b, z.type, String(card)),
                  ];
            })
          : []),
        ...(all === undefined
          ? []
          : button(
              all.boxes[0] as Box,
              all.type,
              t.all,
              chosen !== undefined && more(held, chosen) ? "" : "off",
            )),
      ];
    },

    parts(state, lang, chosen) {
      const t = aloneWords(lang).beside;
      const held = now(state);
      const caught = stuck(held);
      const shown = lay && !options.drawn ? [] : pairsOf(options);
      const isDrawn = (pair: Pair): boolean =>
        held.lines.some((one) => one[0] === pair[0] && one[1] === pair[1]);
      return [
        ...cards.map(
          (card): StagePart => ({
            id: cardPart(card),
            label: t.card(card),
            look: [
              ...(card === chosen ? [t.chosen] : []),
              ...(lay ? [] : [t.lines(linesOf(held, card))]),
              ...(held.row.includes(card) ? [t.laid] : []),
              ...(held.ends?.includes(card) ? [t.end] : []),
              ...(caught.includes(card) ? [t.stuck] : []),
            ].join(", "),
            box: boxes.get(card) as Box,
          }),
        ),
        // A line not drawn is no part: naming it would tell which cards fit.
        ...shown.filter(isDrawn).map((pair): StagePart => {
          const [a, b] = [centre(pair[0]), centre(pair[1])];
          return {
            id: joinPart(pair),
            label: t.line(...pair),
            look: t.drawn,
            box: {
              x: Math.min(a.x, b.x) - z.line,
              y: Math.min(a.y, b.y) - z.line,
              width: Math.abs(a.x - b.x) + 2 * z.line,
              height: Math.abs(a.y - b.y) + 2 * z.line,
            },
          };
        }),
        ...(lay
          ? cards.map(
              (_, i): StagePart => ({
                id: slotPart(i + 1),
                label: t.place(i + 1),
                look: held.row[i] === undefined ? t.empty : t.card(held.row[i]),
                box: slotBox(i),
              }),
            )
          : []),
        ...(all === undefined
          ? []
          : [{ id: "all", label: t.all, look: "", box: all.boxes[0] as Box }]),
      ];
    },

    targets(state, chosen) {
      const held = now(state);
      const at = (card: number): Pick<AloneTarget, "id" | "box"> => ({
        id: cardPart(card),
        box: boxes.get(card) as Box,
      });
      if (lay) {
        return [
          ...cards.map((card): AloneTarget => {
            if (held.row.includes(card))
              return { ...at(card), plays: { [BESIDE]: { take: card } } };
            return laidOn(options, held.row, card) === undefined
              ? { ...at(card), refused: "no-fit-row" }
              : { ...at(card), plays: { [BESIDE]: { lay: card } } };
          }),
          ...held.row.map(
            (card, i): AloneTarget => ({
              id: slotPart(i + 1),
              box: slotBox(i),
              plays: { [BESIDE]: { take: card } },
            }),
          ),
        ];
      }
      return [
        ...cards.map(
          (card): AloneTarget =>
            chosen === undefined || chosen === card
              ? { ...at(card), card }
              : { ...at(card), plays: { [BESIDE]: { link: [chosen, card] } } },
        ),
        ...(all === undefined
          ? []
          : [
              chosen === undefined
                ? { id: "all", box: all.boxes[0] as Box, refused: "choose-first" }
                : { id: "all", box: all.boxes[0] as Box, plays: { [BESIDE]: { all: chosen } } },
            ]),
      ];
    },
  };
}

/** The parts a move on the cards acts on: the two a line joins, or the one laid, taken or joined with all. */
export function besideMoveParts(move: Readonly<Record<string, unknown>>): readonly string[] {
  const one = move.lay ?? move.take ?? move.all;
  if (typeof one === "number") return [cardPart(one)];
  return Array.isArray(move.link) ? (move.link as readonly number[]).map(cardPart) : [];
}
