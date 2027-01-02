// A rectangle with a strip along two of its sides on the flat panel of cells: "a bed and the path
// along two of its sides cover 76". The rectangle stands at the top left with a strip at its right
// and one at its bottom, and the little square they leave out at their corner, dashed until it is
// put on. The sides of the whole stand outside it, at the bottom and the right, those of the
// rectangle inside at the top and the left, each a ? until the learner has come to it. Nothing is
// drawn to scale, as the picture says: its shape would tell the sides. Every size and place holds
// whatever the state, so no move of the learner's moves the picture.
import { pairPart, pairsShown } from "../../kinds/cells/aloneParts.js";
import type { Move } from "../../kinds/cells/kind.js";
import type { State } from "../../kinds/cells/sheet.js";
import {
  coveredBy,
  insideOf,
  type Pair,
  STRIPS,
  type Strips,
  type StripsOptions,
  stripsOf,
  wholeOf,
} from "../../kinds/cells/strips.js";
import type { Device } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { rect } from "../line/shapes.js";
import {
  type AlonePicture,
  button,
  buttonRow,
  type Fitted,
  type Margins,
  type PictureTarget,
  said,
} from "./alonePicture.js";
import { aloneWords, inEach, sum } from "./aloneText.js";

/** The sizes of the picture in CSS px: the whole with its strips, its labels and the lines under it. */
const SIZES = {
  phone: {
    ...{ wide: 168, tall: 116, strip: 34, side: 50, row: 20, line: 18, scale: 14 },
    ...{ type: 16, text: 14, small: 11 },
  },
  ipad: {
    ...{ wide: 320, tall: 186, strip: 54, side: 76, row: 30, line: 26, scale: 20 },
    ...{ type: 22, text: 18, small: 14 },
  },
} as const;

/** How many pairs of factors stand in a row of buttons. */
const PAIRS_A_ROW = 4;

const plays = (move: { readonly [name: string]: string | number[] }): Move => ({ [STRIPS]: move });

/** The line of a rectangle supposed: itself, its two strips and what they cover together. */
export function supposedSum(width: number, [a, b]: Pair): string {
  const strip = (side: number): string => (width === 1 ? `${side}` : `${width} × ${side}`);
  return sum(`${a} × ${b} + ${strip(a)} + ${strip(b)}`, coveredBy(width, [a, b]));
}

export function stripsPicture(
  options: StripsOptions,
  width: number,
  on: Device,
  s: Margins,
): AlonePicture {
  const z = SIZES[on];
  const { width: thick, covers } = options;
  const left = Math.round((width - z.wide) / 2);
  const top = s.top + z.row;
  const inner = { width: z.wide - z.strip, height: z.tall - z.strip };
  const inside: Box = { x: left, y: top, ...inner };
  const right: Box = { x: left + inner.width, y: top, width: z.strip, height: inner.height };
  const bottom: Box = { x: left, y: top + inner.height, width: inner.width, height: z.strip };
  const corner: Box = { x: right.x, y: bottom.y, width: z.strip, height: z.strip };
  const whole: Box = { x: left, y: top, width: z.wide, height: z.tall };
  const under = top + z.tall;
  // The sides of the whole, outside it; the sides of the rectangle inside, and how wide a strip is.
  const across: Box = { x: left, y: under, width: z.wide, height: z.row };
  const up: Box = { x: left + z.wide, y: top, width: z.side, height: z.tall };
  const over = (b: Box): Box => ({ ...b, y: s.top, height: z.row });
  const beside = (b: Box): Box => ({ ...b, x: left - z.side, width: z.side });
  const line = (i: number): Box => ({
    x: s.edge,
    y: under + z.row + i * z.line,
    width: width - 2 * s.edge,
    height: z.line,
  });
  const scale: Box = { ...line(2), height: z.scale };
  const row = buttonRow(
    [
      inEach((w) => [w.strips.corner(true), w.strips.corner(false)]),
      inEach((w) => [w.strips.strip(true), w.strips.strip(false)]),
    ],
    width,
    scale.y + scale.height + s.gap,
    on,
    s.edge,
  );
  const [turnCorner, turnStrip] = row.boxes as readonly [Box, Box];
  const pairs = pairsShown(options);
  const pairSaid = ([a, b]: Pair): string => `${a} × ${b}`;
  const longest = pairs.map(pairSaid);
  const rows = Array.from({ length: Math.ceil(pairs.length / PAIRS_A_ROW) }, (_, i) =>
    buttonRow(
      pairs.slice(i * PAIRS_A_ROW, (i + 1) * PAIRS_A_ROW).map(() => longest),
      width,
      row.bottom + 8 + i * (turnCorner.height + 8),
      on,
      s.edge,
    ),
  );
  const pairBoxes = rows.flatMap(({ boxes }) => boxes);

  /** The sides of the whole and of the rectangle inside, as far as a state knows them. */
  const known = (shown: Strips) => ({
    whole: shown.sides,
    inside: shown.suppose ?? (shown.off && shown.sides ? insideOf(thick, shown.sides) : undefined),
  });
  const at = (state: State): Strips => stripsOf(options, state) ?? { corner: false, off: false };

  /** What the picture makes of what is told: the whole with its corner, or a rectangle supposed. */
  function counted(shown: Strips, withCorner: (covers: number) => string): string | undefined {
    if (shown.suppose !== undefined) return supposedSum(thick, shown.suppose);
    if (!shown.corner) return undefined;
    return options.count === true
      ? sum(`${covers} + ${thick * thick}`, wholeOf(options))
      : withCorner(covers);
  }

  return {
    bottom: (rows[rows.length - 1] ?? row).bottom,

    shown(state, lang) {
      const w = aloneWords(lang);
      const shown = at(state);
      const { whole: sides, inside: rest } = known(shown);
      const leaves = sides !== undefined && insideOf(thick, sides) !== undefined;
      const gone = shown.off ? " off" : "";
      const label = (b: Box, text: string | number, look = ""): Fitted =>
        said(`pic-label${look}`, b, z.type, String(text));
      const supposed = shown.suppose === undefined ? "" : " supposed";
      const makes = counted(shown, w.strips.withCorner);
      const box = (look: string, b: Box): Fitted => rect(look, b.x, b.y, b.width, b.height);
      return [
        box("pic-face", inside),
        box(`pic-strip${gone}`, right),
        box(`pic-strip${gone}`, bottom),
        box(`pic-corner${shown.corner && !shown.off ? "" : " off"}`, corner),
        ...(shown.corner && !shown.off ? [box("pic-frame", whole)] : []),
        label(over(inside), rest?.[1] ?? "?", supposed),
        label(beside(inside), rest?.[0] ?? "?", supposed),
        ...(shown.off ? [] : [label(over(right), thick), label(beside(bottom), thick)]),
        // The sides of the whole are asked once it is a rectangle.
        ...(shown.corner ? [label(across, sides?.[1] ?? "?"), label(up, sides?.[0] ?? "?")] : []),
        said("pic-line", line(0), z.text, w.strips.covers(covers)),
        ...(makes === undefined ? [] : [said("pic-line", line(1), z.text, makes)]),
        said("pic-scale", scale, z.small, w.notToScale),
        ...button(turnCorner, row.type, w.strips.corner(shown.corner), shown.off ? "off" : ""),
        ...button(turnStrip, row.type, w.strips.strip(shown.off), leaves ? "" : "off"),
        ...pairs.flatMap((pair, i) =>
          button(
            pairBoxes[i] as Box,
            row.type,
            pairSaid(pair),
            sides?.[0] === pair[0] ? "chosen" : !shown.corner || shown.off ? "off" : "",
          ),
        ),
      ];
    },

    parts(state, lang) {
      const w = aloneWords(lang).strips;
      const shown = at(state);
      const { whole: sides, inside: rest } = known(shown);
      const turned = (there: boolean): string => (there ? w.on : w.off);
      const sideSaid = (i: 0 | 1): string =>
        w.sidesOf(
          sides === undefined ? undefined : String(sides[i]),
          rest === undefined ? undefined : String(rest[i]),
        ) || w.asked;
      const strip = turned(!shown.off);
      return [
        { id: "inside", label: w.parts.inside, look: "", box: inside },
        { id: "strip-right", label: w.parts["strip-right"], look: strip, box: right },
        { id: "strip-bottom", label: w.parts["strip-bottom"], look: strip, box: bottom },
        {
          id: "corner",
          label: w.parts.corner,
          look: turned(shown.corner && !shown.off),
          box: corner,
        },
        { id: "across", label: w.sides.across, look: sideSaid(1), box: across },
        { id: "up", label: w.sides.up, look: sideSaid(0), box: up },
        { id: "turn-corner", label: w.corner(shown.corner), look: "", box: turnCorner },
        { id: "turn-strip", label: w.strip(shown.off), look: "", box: turnStrip },
        ...pairs.map((pair, i) => ({
          id: pairPart(pair),
          label: w.pair(...pair),
          look: sides?.[0] === pair[0] ? w.chosen : "",
          box: pairBoxes[i] as Box,
        })),
      ];
    },

    targets(state) {
      const shown = state === undefined ? { corner: false, off: false } : at(state);
      const turn = plays({ corner: shown.corner ? "off" : "on" });
      return [
        { id: "corner", box: corner, plays: turn },
        { id: "turn-corner", box: turnCorner, plays: turn },
        { id: "turn-strip", box: turnStrip, plays: plays({ strip: shown.off ? "on" : "off" }) },
        ...pairs.map(
          (pair, i): PictureTarget => ({
            id: pairPart(pair),
            box: pairBoxes[i] as Box,
            plays: plays({ sides: [...pair] }),
          }),
        ),
      ];
    },
  };
}

/** The parts a move of the strips acts on: the corner, the strips, or the sides of the whole. */
export function stripsMoveParts(move: Readonly<Record<string, unknown>>): readonly string[] {
  if (move.corner !== undefined) return ["corner"];
  if (move.strip !== undefined) return ["strip-right", "strip-bottom"];
  return move.sides === undefined ? [] : ["across", "up"];
}
