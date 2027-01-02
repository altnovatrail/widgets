// Digits with their weights on the panel of sums: the numbers added in a line of tiles, each letter's
// digit in its place once it is laid; under them a column for each letter — its digit, how many
// times it counts and what that makes, or the place for its weight where the learner writes it —;
// what the digits come to so far; and the tray. The letter chosen lights its every tile.
import type { Move } from "../../kinds/sums/kind.js";
import {
  comesTo,
  letterPart,
  madePart,
  numberMade,
  WEIGHTS,
  type WeightsOptions,
  weighedOf,
  weighs,
  worthPart,
} from "../../kinds/sums/weights.js";
import { type Fitted, reckoned, said } from "../cells/alonePicture.js";
import type { Box } from "../frame.js";
import { rect } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import {
  type AlonePicture,
  type NumberLook,
  type PictureRoom,
  type PictureTap,
  type PictureView,
  placeShown,
  trayAt,
  trayParts,
  trayShown,
  trayTargets,
} from "./alonePicture.js";
import { aloneWords } from "./aloneText.js";

const SIZES = {
  phone: {
    tile: 30,
    tall: 34,
    type: 20,
    sign: 14,
    letter: 18,
    place: 38,
    line: 20,
    text: 14,
    wide: 72,
    gap: 6,
  },
  ipad: {
    tile: 46,
    tall: 52,
    type: 30,
    sign: 26,
    letter: 26,
    place: 58,
    line: 30,
    text: 20,
    wide: 116,
    gap: 12,
  },
} as const;

/** A number in a letter's place, and how it came there. */
interface Put {
  readonly number: number | undefined;
  readonly look: NumberLook;
}

export function weightsPicture(options: WeightsOptions, at: PictureRoom): AlonePicture {
  const { width, on, margins: s } = at;
  const z = SIZES[on];
  const { letters, numbers, weights, sum, worth, cards } = options;
  const writes = weighs(options);
  const room = width - 2 * s.edge;

  // The numbers in one line, its tiles as wide as the line leaves them.
  const tiles = numbers.join("").length;
  const ending = reckoned(String(sum ?? 1000), z.type) + 6;
  const signs = numbers.length * z.sign;
  const tile = Math.min(z.tile, (room - signs - ending) / tiles);
  const type = Math.min(z.type, tile * 0.72);
  let x = (width - tiles * tile - signs - ending) / 2;
  const rows = numbers.map((number): Box => {
    const box = { x, y: s.top, width: number.length * tile, height: z.tall };
    x += box.width + z.sign;
    return box;
  });
  const signAt = (i: number): Box => {
    const row = rows[i] as Box;
    return { x: row.x + row.width, y: s.top, width: z.sign, height: z.tall };
  };
  const total: Box = { x, y: s.top, width: ending, height: z.tall };

  // A column for each letter.
  const top = s.top + z.tall + s.gap;
  const wide = Math.min(z.wide, (room - (letters.length - 1) * z.gap) / letters.length);
  const left = (width - letters.length * wide - (letters.length - 1) * z.gap) / 2;
  const column = (i: number, y: number, height: number): Box => ({
    x: left + i * (wide + z.gap),
    y,
    width: wide,
    height,
  });
  const names = (i: number): Box => column(i, top, z.letter);
  const placeWide = Math.min(wide, writes ? wide : z.place * 1.1);
  const places = letters.map((_, i): Box => {
    const box = column(i, top + z.letter, z.place);
    return { ...box, x: box.x + (wide - placeWide) / 2, width: placeWide };
  });
  const told = worth === "told";
  const under = top + z.letter + z.place + 2;
  const timesAt = (i: number): Box => column(i, under, z.line);
  const makesAt = (i: number): Box => column(i, under + z.line, z.line);
  const end = told ? under + 2 * z.line : under;
  const line: Box = {
    x: s.edge,
    y: end + 4,
    width: room,
    height: sum === null || writes ? 0 : z.line + 2,
  };
  const tray = trayAt(
    Array.isArray(worth) ? worth : (cards ?? Array.from({ length: 10 }, (_, n) => n)),
    line.y + line.height + s.gap,
    at,
  );

  const puts = ({ state, shows }: PictureView): readonly Put[] => {
    const now = weighedOf(options, state.weights ?? null);
    return letters.map((letter, i): Put => {
      const shown = shows?.get(writes ? worthPart(letter) : letterPart(letter));
      if (shown !== undefined) return { number: shown, look: " shown" };
      if (writes) return { number: now.worth[i], look: " laid" };
      return now.supposed === null
        ? { number: now.laid[i], look: " laid" }
        : { number: now.supposed[i], look: " supposed" };
    });
  };
  const digitsOf = (view: PictureView): readonly (number | undefined)[] =>
    writes ? letters.map(() => undefined) : puts(view).map(({ number }) => number);
  const partOf = (letter: string): string => (writes ? worthPart(letter) : letterPart(letter));

  /** What stands after "=": the sum told, or what the digits make once each letter has one. */
  const result = (view: PictureView): string => {
    if (sum !== null) return String(sum);
    const digits = digitsOf(view);
    return digits.every((digit) => digit !== undefined) ? String(comesTo(options, digits)) : "?";
  };
  /** The line under the columns: the numbers a fork supposes added up, or what there is so far. */
  const reads = (view: PictureView): { readonly text: string; readonly look: string } => {
    const digits = digitsOf(view);
    const supposed = puts(view).some(({ look }) => look === " supposed");
    if (supposed) {
      const makes = comesTo(options, digits);
      const all = numbers.map((_, n) => String(numberMade(options, digits, n)));
      return { text: `${all.join(" + ")} = ${makes}`, look: makes === sum ? " holds" : " breaks" };
    }
    return {
      text:
        told && sum !== null ? aloneWords(view.lang).weights.soFar(comesTo(options, digits)) : "",
      look: "",
    };
  };

  return {
    bottom: tray.bottom,

    shown(view) {
      const put = puts(view);
      const digits = digitsOf(view);
      const { text, look } = reads(view);
      const now = weighedOf(options, view.state.weights ?? null);
      const spent = cards === null ? [] : now.laid.flatMap((digit) => digit ?? []);
      return [
        ...numbers.flatMap((number, n): readonly Fitted[] => [
          ...[...number].flatMap((letter, i): readonly Fitted[] => {
            const own = letters.indexOf(letter);
            const box = { ...(rows[n] as Box), x: (rows[n] as Box).x + i * tile, width: tile };
            const lit = view.chosen === partOf(letter) ? " chosen" : "";
            const digit = digits[own];
            const inked = digit === undefined ? " letter" : (put[own] as Put).look;
            return [
              rect(`pic-tile${lit}`, box.x + 1, box.y, box.width - 2, box.height, 5),
              said(`pic-number${inked}`, box, type, digit === undefined ? letter : String(digit)),
            ];
          }),
          said("pic-sign", signAt(n), type, n === numbers.length - 1 ? "=" : "+"),
        ]),
        said("pic-number", total, type, result(view)),
        ...letters.flatMap((letter, i): readonly Fitted[] => {
          const { number, look: own } = put[i] as Put;
          const chosen = view.chosen === partOf(letter);
          return [
            said("pic-name", names(i), z.text, letter),
            ...placeShown(places[i] as Box, writes ? z.text + 3 : z.type, number, own, chosen),
            ...(told
              ? [
                  said("pic-line", timesAt(i), z.text, `× ${weights[i]}`),
                  ...(number === undefined
                    ? []
                    : [
                        said(
                          "pic-line makes",
                          makesAt(i),
                          z.text,
                          `= ${number * (weights[i] as number)}`,
                        ),
                      ]),
                ]
              : []),
          ];
        }),
        ...(line.height === 0 || text === "" ? [] : [said(`pic-line${look}`, line, z.text, text)]),
        ...trayShown(tray, spent),
      ];
    },

    parts(view) {
      const w = aloneWords(view.lang);
      const t = w.weights;
      const put = puts(view);
      const digits = digitsOf(view);
      const { text } = reads(view);
      const looks = (i: number): string => {
        const { number, look } = put[i] as Put;
        if (number === undefined) return w.empty;
        return look === " supposed" ? w.supposed(number) : String(number);
      };
      const chosen = (id: string): readonly string[] => (view.chosen === id ? [w.chosen] : []);
      return [
        ...numbers.map((number, n): StagePart => {
          const made = numberMade(options, digits, n);
          return {
            id: madePart(n + 1),
            label: t.number(n + 1),
            look: made === undefined ? number : `${number}, ${made}`,
            box: rows[n] as Box,
          };
        }),
        {
          id: "sum",
          label: t.sum,
          look: [result(view), text].filter((one) => one !== "").join(", "),
          box: total,
        },
        ...(told
          ? letters.map(
              (letter, i): StagePart => ({
                id: worthPart(letter),
                label: t.worth(letter),
                look: t.times(weights[i] as number),
                box: timesAt(i),
              }),
            )
          : []),
        ...letters.map((letter, i): StagePart => {
          const id = partOf(letter);
          const { number } = put[i] as Put;
          const makes =
            told && number !== undefined ? [t.makes(number * (weights[i] as number))] : [];
          return {
            id,
            label: writes ? t.worth(letter) : t.letter(letter),
            look: [looks(i), ...makes, ...chosen(id)].join(", "),
            box: places[i] as Box,
          };
        }),
        ...trayParts(tray, w),
      ];
    },

    targets(view) {
      const now = weighedOf(options, view.state.weights ?? null);
      const held = writes ? now.worth : now.laid;
      const letterOf = (id: string): string => id.slice(id.indexOf("-") + 1);
      const take = (letter: string): PictureTap => ({ plays: { [WEIGHTS]: { take: letter } } });
      const put = (place: string, number: number): PictureTap => {
        const letter = letterOf(place);
        if (held[letters.indexOf(letter)] === number) return take(letter);
        return {
          plays: {
            [WEIGHTS]: writes
              ? { weigh: { letter, worth: number } }
              : { lay: { letter, digit: number } },
          },
        };
      };
      return [
        ...letters.map((letter, i) => {
          const id = partOf(letter);
          const again = view.chosen === id && held[i] !== undefined;
          return { id, box: places[i] as Box, tap: again ? take(letter) : { chooses: id } };
        }),
        ...trayTargets(tray, view.chosen, put),
      ];
    },
  };
}

/** The parts a tap makes a move of weights on, in turn. */
export function weightsMoveParts(options: WeightsOptions, move: Move): readonly string[] {
  const held = (move as { weights?: Readonly<Record<string, unknown>> }).weights ?? {};
  const of = weighs(options) ? worthPart : letterPart;
  if (typeof held.take === "string") return [of(held.take), of(held.take)];
  const put = (held.lay ?? held.weigh) as Readonly<Record<string, unknown>> | undefined;
  return put === undefined ? [] : [of(String(put.letter)), `box-${put.digit ?? put.worth}`];
}
