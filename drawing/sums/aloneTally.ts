// A tally of sums on the panel: numbers nobody tells, in a ring with a sum on each side between two
// neighbours, or on cards under a tag for each sum, the dots of the tag telling which of the cards
// it adds. A sum counted is lit, and puts a mark under every number it adds; under them the line of
// what is counted so far, or of all the sums shared as a fork supposes; then the two answers, or the
// tray.
import type { Move } from "../../kinds/sums/kind.js";
import {
  countedOf,
  countedSum,
  marksOf,
  placePart,
  sumPart,
  TALLY,
  type TallyGoal,
  type TallyOptions,
} from "../../kinds/sums/tally.js";
import { button, buttonRow, type Fitted, said } from "../cells/alonePicture.js";
import type { Box, Point } from "../frame.js";
import { circle, path, rect } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import {
  type AlonePicture,
  type NumberLook,
  type PictureRoom,
  type PictureTap,
  type PictureTarget,
  type PictureView,
  trayAt,
  trayParts,
  trayShown,
  trayTargets,
} from "./alonePicture.js";
import { aloneWords } from "./aloneText.js";
import { divisionText } from "./text.js";

const SIZES = {
  phone: {
    ring: 196,
    place: 40,
    tag: { wide: 40, tall: 26 },
    dots: 42,
    card: { wide: 44, tall: 58 },
    gap: 6,
    type: 18,
    text: 14,
    line: 22,
    mark: 9,
    inLine: 5,
  },
  ipad: {
    ring: 270,
    place: 50,
    tag: { wide: 62, tall: 38 },
    dots: 58,
    card: { wide: 64, tall: 82 },
    gap: 10,
    type: 24,
    text: 20,
    line: 32,
    mark: 13,
    inLine: 10,
  },
} as const;

/** The answers, by the parts of their buttons. */
const ANSWERS = ["can", "never"] as const;

interface Figure {
  readonly places: readonly Box[];
  readonly sums: readonly Box[];
  readonly bottom: number;
  /** What no state changes, under all. */
  readonly under: readonly Fitted[];
  /** What a sum's tag holds beside its number. */
  readonly dots: readonly (readonly Fitted[])[];
}

const middle = (b: Box) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
const about = (x: number, y: number, width: number, height: number): Box => ({
  x: x - width / 2,
  y: y - height / 2,
  width,
  height,
});

/** A straight side between two circles of a radius, from the edge of one to the edge of the other. */
function side(a: Point, b: Point, r: number): string {
  const share = r / Math.hypot(b.x - a.x, b.y - a.y);
  const at = (from: number, to: number): string => (from + (to - from) * share).toFixed(1);
  return `M${at(a.x, b.x)} ${at(a.y, b.y)}L${at(b.x, a.x)} ${at(b.y, a.y)}`;
}

/** How many of its radii a ring's corners stand deep: of three and of five, less than the circle. */
const DEEP: Readonly<Record<number, number>> = { 3: 1.5, 5: 1.81 };

/** The numbers at the corners of a ring, the first at the top, a sum's tag on each side. */
function ringOf(options: TallyOptions, { width, on, margins }: PictureRoom): Figure {
  const z = SIZES[on];
  const { places: count, lines } = options;
  const radius = (z.ring - z.place) / (DEEP[count] ?? 2);
  const centre = { x: width / 2, y: margins.top + z.place / 2 + radius };
  const places = Array.from({ length: count }, (_, i) => {
    const angle = (2 * Math.PI * i) / count;
    return about(
      centre.x + radius * Math.sin(angle),
      centre.y - radius * Math.cos(angle),
      z.place,
      z.place,
    );
  });
  const ends = lines.map(([a, b]) => [
    middle(places[a as number] as Box),
    middle(places[b as number] as Box),
  ]);
  return {
    places,
    sums: ends.map(([a, b]) =>
      about(
        ((a as { x: number }).x + (b as { x: number }).x) / 2,
        ((a as { y: number }).y + (b as { y: number }).y) / 2,
        z.tag.wide,
        z.tag.tall,
      ),
    ),
    bottom: Math.max(...places.map((b) => b.y + b.height)) + margins.gap / 2,
    under: ends.map(([a, b]) => path("pic-side", side(a as Point, b as Point, z.place / 2))),
    dots: lines.map(() => []),
  };
}

/** The cards in a row under the sums' tags, a dot of a tag for each card, full where it adds it. */
function cardsOf(options: TallyOptions, { width, on, margins }: PictureRoom): Figure {
  const z = SIZES[on];
  const { places: count, lines } = options;
  const room = width - 2 * margins.edge;
  const rows = Math.ceil(lines.length / z.inLine);
  const inRow = Math.ceil(lines.length / rows);
  const wide = Math.min(z.tag.wide * 1.5, (room - (inRow - 1) * z.gap) / inRow);
  const left = (width - inRow * wide - (inRow - 1) * z.gap) / 2;
  const sums = lines.map(
    (_, i): Box => ({
      x: left + (i % inRow) * (wide + z.gap),
      y: margins.top + Math.floor(i / inRow) * (z.dots + z.gap),
      width: wide,
      height: z.dots,
    }),
  );
  const top = margins.top + rows * (z.dots + z.gap) + margins.gap;
  const start = (width - count * z.card.wide - (count - 1) * 2 * z.gap) / 2;
  const step = Math.min(z.type / 2, wide / (count + 1));
  return {
    sums,
    places: Array.from(
      { length: count },
      (_, i): Box => ({
        x: start + i * (z.card.wide + 2 * z.gap),
        y: top,
        width: z.card.wide,
        height: z.card.tall,
      }),
    ),
    bottom: top + z.card.tall + margins.gap / 2,
    under: [],
    dots: lines.map((of, i) => {
      const box = sums[i] as Box;
      return Array.from({ length: count }, (_, card) =>
        circle(
          `pic-dot${of.includes(card) ? " full" : ""}`,
          box.x + box.width / 2 + (card - (count - 1) / 2) * step,
          box.y + box.height - z.mark,
          step * 0.36,
        ),
      );
    }),
  };
}

export function tallyPicture(
  options: TallyOptions,
  goal: TallyGoal | null,
  at: PictureRoom,
): AlonePicture {
  const { width, on, margins: s, hidden } = at;
  const z = SIZES[on];
  const { places: count, by, lines, sums, total, told, write, numbers } = options;
  const ring = by === "ring";
  const figure = ring ? ringOf(options, at) : cardsOf(options, at);
  const line: Box = { x: s.edge, y: figure.bottom, width: width - 2 * s.edge, height: z.line };
  const both = [aloneWords("en").tally, aloneWords("ru").tally];
  const answers = goal?.asks === "possible" && !ANSWERS.every((id) => hidden.includes(id));
  const row = answers
    ? buttonRow(
        ANSWERS.map((id) => both.map((w) => w[id])),
        width,
        line.y + line.height + 4,
        on,
        s.edge,
      )
    : undefined;
  const buttons = ANSWERS.flatMap((id, i) => {
    const box = row?.boxes[i];
    return box === undefined || hidden.includes(id) ? [] : [{ id, box }];
  });
  const tray = trayAt(numbers, line.y + line.height + s.gap, at);
  const asked = goal?.asks === "card" ? (goal.of as number) : null;
  const now = (view: PictureView) => countedOf(options, view.state.tally ?? null);

  const numberAt = (view: PictureView, i: number): readonly [number | undefined, NumberLook] => {
    const shown = view.shows?.get(placePart(i + 1));
    return shown === undefined ? [now(view).laid[i], " laid"] : [shown, " shown"];
  };
  /** The line under the numbers: what is counted, or how the sums share. */
  const reads = (view: PictureView): { readonly text: string; readonly look: string } => {
    const w = aloneWords(view.lang).tally;
    const { counted, shared } = now(view);
    if (shared !== null) {
      const rest = total % shared;
      const each = (total - rest) / shared;
      return {
        text: divisionText({ whole: total, by: shared, each, rest }, view.lang),
        look: rest === 0 ? "" : " breaks",
      };
    }
    if (told) return { text: w.all(total), look: "" };
    const made = countedSum(options, counted);
    return { text: write && made !== undefined ? w.soFar(made) : "", look: "" };
  };

  /** The marks under a number, a stroke for each sum counted that adds it. */
  const marked = (box: Box, marks: number): readonly Fitted[] => {
    if (marks === 0) return [];
    const foot = box.y + box.height - (ring ? z.mark * 0.8 : z.mark * 0.7);
    const strokes = Array.from({ length: marks }, (_, i) => {
      const x = box.x + box.width / 2 + (i - (marks - 1) / 2) * z.mark * 0.7;
      return `M${x.toFixed(1)} ${foot.toFixed(1)}V${(foot - z.mark).toFixed(1)}`;
    });
    return [path("pic-tick", strokes.join(""))];
  };

  return {
    bottom: Math.max(row?.bottom ?? line.y + line.height, tray.bottom),

    shown(view) {
      const w = aloneWords(view.lang).tally;
      const { counted, said: answer } = now(view);
      const marks = marksOf(options, { counted });
      const { text, look } = reads(view);
      return [
        ...figure.under,
        // A sum counted lights its own side of the ring, under the numbers it joins.
        ...(ring
          ? counted.map((sum) => ({ ...(figure.under[sum - 1] as Fitted), look: "pic-side lit" }))
          : []),
        ...figure.places.flatMap((box, i): readonly Fitted[] => {
          const [number, own] = numberAt(view, i);
          const open = number === undefined && asked === i + 1;
          const empty = number === undefined ? " empty" : own;
          const chosen = view.chosen === placePart(i + 1) ? " chosen" : "";
          const upper = { ...box, height: box.height - z.mark - 2, y: box.y + 2 };
          return [
            rect(
              `pic-place${empty}${chosen}`,
              box.x,
              box.y,
              box.width,
              box.height,
              ring ? box.width / 2 : 8,
            ),
            ...(open ? [said("pic-number asked", upper, z.type, "?")] : []),
            ...(number === undefined
              ? []
              : [said(`pic-number${own}`, upper, z.type, String(number))]),
            ...marked(box, marks[i] as number),
          ];
        }),
        ...figure.sums.flatMap((box, i): readonly Fitted[] => {
          const lit = counted.includes(i + 1) ? " lit" : "";
          const upper = ring ? box : { ...box, height: box.height - z.mark - 4, y: box.y + 2 };
          return [
            rect(`pic-sum${lit}`, box.x, box.y, box.width, box.height, ring ? box.height / 2 : 8),
            said(
              `pic-sum-number${lit}`,
              upper,
              z.text + 2,
              sums[i] === null ? "?" : String(sums[i]),
            ),
            ...(figure.dots[i] as readonly Fitted[]).map((dot) => ({
              ...dot,
              look: `${dot.look}${lit}`,
            })),
          ];
        }),
        ...(text === "" ? [] : [said(`pic-line${look}`, line, z.text, text)]),
        ...buttons.flatMap(({ id, box }) =>
          button(box, row?.type ?? z.text, w[id], answer === id ? "chosen" : ""),
        ),
        ...trayShown(tray),
      ];
    },

    parts(view) {
      const all = aloneWords(view.lang);
      const w = all.tally;
      const { counted, said: answer } = now(view);
      const marks = marksOf(options, { counted });
      return [
        ...figure.sums.map((box, i): StagePart => {
          const of = (lines[i] as readonly number[]).map((place) => place + 1).join(", ");
          const look = [
            sums[i] === null ? w.untold : String(sums[i]),
            ...(counted.includes(i + 1) ? [w.counted] : []),
          ];
          return { id: sumPart(i + 1), label: w.sum(i + 1, of), look: look.join(", "), box };
        }),
        ...Array.from({ length: count }, (_, i): StagePart => {
          const id = placePart(i + 1);
          const [number] = numberAt(view, i);
          const look = [
            number === undefined ? all.empty : String(number),
            ...((marks[i] as number) > 0 ? [w.marks(marks[i] as number)] : []),
            ...(view.chosen === id ? [all.chosen] : []),
          ];
          return { id, label: w.place(i + 1), look: look.join(", "), box: figure.places[i] as Box };
        }),
        ...(write || told
          ? [{ id: "total", label: w.total, look: reads(view).text, box: line }]
          : []),
        ...buttons.map(
          ({ id, box }): StagePart => ({
            id,
            label: w[id],
            look: answer === id ? all.chosen : "",
            box,
          }),
        ),
        ...trayParts(tray, all),
      ];
    },

    targets(view) {
      const { laid } = now(view);
      const placeOf = (id: string): number => Number(id.slice("card-".length));
      const take = (place: number): PictureTap => ({ plays: { [TALLY]: { take: place } } });
      const put = (place: string, number: number): PictureTap =>
        laid[placeOf(place) - 1] === number
          ? take(placeOf(place))
          : { plays: { [TALLY]: { lay: { at: placeOf(place), number } } } };
      return [
        ...figure.sums.map(
          (box, i): PictureTarget => ({
            id: sumPart(i + 1),
            box,
            tap: { plays: { [TALLY]: { count: i + 1 } } },
          }),
        ),
        ...(tray.box === null
          ? []
          : figure.places.map((box, i): PictureTarget => {
              const id = placePart(i + 1);
              const again = view.chosen === id && laid[i] !== undefined;
              return { id, box, tap: again ? take(i + 1) : { chooses: id } };
            })),
        ...buttons.map(
          ({ id, box }): PictureTarget => ({
            id,
            box,
            tap: { plays: { [TALLY]: { say: id } } },
          }),
        ),
        ...trayTargets(tray, view.chosen, put),
      ];
    },
  };
}

/** The parts a tap makes a move of a tally on, in turn. */
export function tallyMoveParts(move: Move): readonly string[] {
  const held = (move as { tally?: Readonly<Record<string, unknown>> }).tally ?? {};
  if (typeof held.count === "number") return [sumPart(held.count)];
  if (typeof held.say === "string") return [held.say];
  if (typeof held.take === "number") return [placePart(held.take), placePart(held.take)];
  const put = held.lay as Readonly<Record<string, number>> | undefined;
  return put === undefined ? [] : [placePart(put.at as number), `box-${put.number}`];
}
