// A square of a hundred whose sides are pulled by percents on the flat panel of cells: "one side
// 50 % longer, the other 40 % shorter: what does it cover now?". The square stands on the left end of
// the room a side twice as long would take, its first outline dashed, and grows to the right and up.
// Each side carries its length in percents, and under the picture stand, for each side, how far it
// is pulled, a button for a step shorter and one for a step longer. Drawn to scale, and every place
// holds whatever the state.
import { pullPart } from "../../kinds/cells/aloneParts.js";
import {
  coveredHundredths,
  leastPull,
  mostPull,
  PULL,
  type Pulled,
  type PullOptions,
  type PullSide,
  pulledOf,
  pullSides,
} from "../../kinds/cells/pull.js";
import type { State } from "../../kinds/cells/sheet.js";
import type { Device } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { path, rect, words } from "../line/shapes.js";
import { eased, type StagePart } from "../panel.js";
import { type AlonePicture, type Fitted, type Margins, said } from "./alonePicture.js";
import { aloneWords, hundredths, percents, signed } from "./aloneText.js";

/** The sizes of the picture in CSS px: the square of 100, its labels, and the buttons of a side. */
const SIZES = {
  phone: {
    ...{ hundred: 112, side: 50, row: 20, line: 22, type: 15, text: 14 },
    ...{ press: 34, tall: 38, by: 60, apart: 10, sign: 20 },
  },
  ipad: {
    ...{ hundred: 150, side: 66, row: 28, line: 30, type: 20, text: 18 },
    ...{ press: 48, tall: 46, by: 76, apart: 40, sign: 24 },
  },
} as const;

/** How long a side takes to be pulled, in milliseconds. */
export const PULL_MS = 260;

/** A double arrow along a side, its middle given: across, or up. */
function arrows(look: string, x: number, y: number, half: number, upright: boolean): Fitted {
  const at = (along: number, off: number): string =>
    upright ? `${x + off} ${y + along}` : `${x + along} ${y + off}`;
  const tip = half - 4;
  return path(
    look,
    `M${at(-half, 0)}L${at(half, 0)}M${at(-tip, -4)}L${at(-half, 0)}L${at(-tip, 4)}M${at(tip, -4)}L${at(half, 0)}L${at(tip, 4)}`,
  );
}

export function pullPicture(
  options: PullOptions,
  width: number,
  on: Device,
  s: Margins,
): AlonePicture {
  const z = SIZES[on];
  const reach = (z.hundred * (100 + mostPull)) / 100;
  const left = Math.round((width - z.side - reach) / 2 + z.side);
  const base = s.top + reach;
  const square = ([across, up]: Pulled): Box => {
    const [wide, tall] = [across, up].map((by) => (z.hundred * (100 + by)) / 100) as [
      number,
      number,
    ];
    return { x: left, y: base - tall, width: wide, height: tall };
  };
  /** The room of the number of the side up, clear of the side itself. */
  const beside = (b: Box): Box => ({ ...b, x: left - z.side, width: z.side - 6 });
  const first = square([0, 0]);
  const line: Box = { x: s.edge, y: base + z.row, width: width - 2 * s.edge, height: z.line };
  const group = 2 * z.press + z.by;
  const start = Math.round((width - 2 * group - z.apart) / 2);
  const under = line.y + line.height + s.gap;
  const controls = pullSides.map((side, i) => {
    const x = start + i * (group + z.apart);
    const box = (from: number, wide: number): Box => ({
      x: from,
      y: under,
      width: wide,
      height: z.tall,
    });
    return {
      side,
      less: box(x, z.press),
      by: box(x + z.press, z.by),
      more: box(x + z.press + z.by, z.press),
    };
  });
  const at = (state: State): Pulled => pulledOf(options, state) ?? [0, 0];

  return {
    bottom: under + z.tall,

    shown(state, lang, from) {
      const now = at(state);
      const was = from === undefined ? now : at(from.state);
      const share = from === undefined ? 1 : eased(from.share);
      const between = now.map((by, i) => {
        const before = was[i as 0 | 1];
        return before + (by - before) * share;
      }) as unknown as Pulled;
      const b = square(between);
      const covers = options.count === true ? hundredths(coveredHundredths(now), lang) : "?";
      return [
        rect("pic-pulled", b.x, b.y, b.width, b.height),
        rect("pic-outline", first.x, first.y, first.width, first.height),
        said("pic-label", { ...b, y: base, height: z.row }, z.type, percents(100 + now[0])),
        said("pic-label", beside(b), z.type, percents(100 + now[1])),
        said("pic-line", line, z.text, aloneWords(lang).pull.covers(covers)),
        ...controls.flatMap(({ side, less, by, more }, i): readonly Fitted[] => {
          const pulled = now[i as 0 | 1];
          const press = (box: Box, sign: string, ends: boolean): readonly Fitted[] => {
            const look = ends ? " off" : "";
            return [
              rect(`pic-button${look}`, box.x, box.y, box.width, box.height, 10),
              words(
                `pic-button-words${look}`,
                box.x + box.width / 2,
                box.y + box.height / 2,
                z.sign,
                sign,
              ),
            ];
          };
          const half = by.height / 2;
          return [
            ...press(less, "−", pulled - options.step < leastPull),
            arrows("pic-arrows", by.x + by.width / 2, by.y + half * 0.5, 9, side === "up"),
            said(
              "pic-pulled-by",
              { ...by, x: by.x + 2, width: by.width - 4, y: by.y + half, height: half },
              z.text,
              signed(pulled),
            ),
            ...press(more, "+", pulled + options.step > mostPull),
          ];
        }),
      ];
    },

    parts(state, lang) {
      const w = aloneWords(lang).pull;
      const now = at(state);
      const b = square(now);
      const covers =
        options.count === true ? w.covers(hundredths(coveredHundredths(now), lang)) : "";
      const sides: Readonly<Record<PullSide, Box>> = {
        across: { ...b, y: base, height: z.row },
        up: beside(b),
      };
      return [
        { id: "rectangle", label: w.rectangle, look: covers, box: b },
        { id: "outline", label: w.outline, look: "", box: first },
        ...pullSides.map((side, i) => ({
          id: side,
          label: w.sides[side],
          look: percents(100 + now[i as 0 | 1]),
          box: sides[side],
        })),
        ...controls.flatMap(({ side, less, more }): readonly StagePart[] =>
          [false, true].map((longer) => ({
            id: pullPart(side, longer),
            label: w.pull(side, signed(longer ? options.step : -options.step)),
            look: "",
            box: longer ? more : less,
          })),
        ),
      ];
    },

    targets: () =>
      controls.flatMap(({ side, less, more }) =>
        [false, true].map((longer) => ({
          id: pullPart(side, longer),
          box: longer ? more : less,
          plays: { [PULL]: { side, by: longer ? options.step : -options.step } },
        })),
      ),
  };
}

/** The part a pull acts on, the side; none of both sides pulled at once. */
export const pullMoveParts = (move: Readonly<Record<string, unknown>>): readonly string[] =>
  typeof move.side === "string" ? [move.side] : [];
