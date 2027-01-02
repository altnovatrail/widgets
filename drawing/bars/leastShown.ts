// What the panel of the least there can be of bars draws and says at a state, worked out with no DOM:
// the figures back to front — each strip's name and rule, its units, what it lacks dashed, the one
// before it laid as many times under it, and the flag of the least it can be —, the counts and their
// buttons, how many are laid and left, the number asked and the options; every part it reports with
// its label and its look; and the panel the drawing plays.
import type { LeastMove, LeastScene, LeastState } from "../../kinds/bars/least.js";
import {
  LEFT_PART,
  leastPart,
  leastParts,
  lengthPart,
  longerPart,
  rowPart,
  SUM_PART,
  shorterPart,
} from "../../kinds/bars/leastParts.js";
import { optionPart } from "../../kinds/bars/parts.js";
import { ASKED_PART } from "../../kinds/bars/ratioParts.js";
import { circle, type Drawn, path } from "../line/shapes.js";
import type { Language } from "../line/text.js";
import type { StagePart } from "../panel.js";
import { askFigures, askPart, counterFigures } from "./counter.js";
import { counterParts } from "./laidNumbers.js";
import { type LaidLine, type LeastLayout, leastLayout, leastTargets } from "./least.js";
import {
  leastLabel,
  leastRefusal,
  leastRefusals,
  leastSaid,
  leftLabel,
  lengthLabel,
  longerLabel,
  rowLook,
  shorterLabel,
  sumLabel,
} from "./leastText.js";
import {
  boxed,
  type Figure,
  lineFigure,
  type ModePanel,
  type ModeShowing,
  pillFigures,
  pillParts,
  placeFigure,
  plain,
} from "./modePanel.js";
import { PERCENT_SIZES } from "./percent.js";
import { optionLooks } from "./percentText.js";

/** The looks of the strips by their places. */
const LOOKS = ["strip-unit first", "strip-unit second", "strip-unit yellow"] as const;

/** A strip in its units, each by a hairline where it is wide enough to tell apart. */
function unitFigures({ at, strip, unit, length }: LaidLine): Drawn[] {
  const own = boxed(LOOKS[at - 1] ?? LOOKS[0], strip);
  if (unit < 3) return [own, boxed("strip-edge", strip)];
  const lines = Array.from({ length: length - 1 }, (_, i) => {
    return `M${strip.x + (i + 1) * unit} ${strip.y} v${strip.height}`;
  });
  return [own, path("unit-line", lines.join(" ")), boxed("strip-edge", strip)];
}

/** What a strip's rule asks: what it lacks, the one before it laid in turn, the flag of its least. */
function ruleFigures(line: LaidLine, face: number): Drawn[] {
  const { lacks, copies, flag, strip, at } = line;
  const before = LOOKS[at - 2] ?? LOOKS[0];
  return [
    ...(lacks === null ? [] : [boxed("strip-gone", lacks)]),
    ...copies.map((copy) => boxed(before, copy)),
    ...(flag === null
      ? []
      : [
          path("least-flag", `M${flag.x} ${strip.y - 2} V${flag.box.y + 2}`),
          placeFigure(
            { x: flag.box.x + flag.box.width / 2, y: flag.y, size: face, room: flag.box.width },
            "told",
            String(flag.n),
          ),
        ]),
  ];
}

/** The whole panel's figures, back to front, with the answer the tutor shows. */
export function leastFigures(l: LeastLayout, showing: ModeShowing | undefined): Figure[] {
  const s = PERCENT_SIZES[l.device];
  const { sum, left, asked } = l;
  return [
    ...l.rows.flatMap((row) => [
      lineFigure("row-words", row.name),
      lineFigure("row-words quiet", row.rule),
      ...unitFigures(row).map(plain),
      ...ruleFigures(row, s.face).map(plain),
      ...row.open.map(([x, y]) => plain(circle("run", x, y, 1.75))),
      ...(row.counter === null ? [] : counterFigures(row.counter, s)),
    ]),
    ...(sum === null ? [] : [lineFigure("row-words", sum.words)]),
    ...(left === null
      ? []
      : [lineFigure(left.over ? "row-words end plan-apart" : "row-words end", left.words)]),
    ...(asked === null ? [] : askFigures(asked, showing)),
    ...pillFigures(l.options, l.chosen).map(plain),
  ];
}

/** Every part the panel shows, in the kind's order, with its label and what it shows. */
export function leastReported(
  l: LeastLayout,
  scene: LeastScene,
  showing: ModeShowing | undefined,
  lang: Language,
): StagePart[] {
  const { sum, left, asked } = l;
  return [
    ...l.rows.flatMap((row): StagePart[] => {
      const { at, name, rule, counter, flag, lacks, box } = row;
      const i = at - 1;
      const says = {
        count: lengthLabel(scene, i, lang),
        less: shorterLabel(scene, i, lang),
        more: longerLabel(scene, i, lang),
      };
      return [
        {
          id: rowPart(at),
          label: `${name.text}, ${rule.text}`,
          look: rowLook(counter === null ? null : lacks === null, lang),
          box,
        },
        ...(counter === null ? [] : counterParts(counter, says, lengthPart(at))),
        ...(flag === null
          ? []
          : [
              {
                id: leastPart(at),
                label: leastLabel(scene, i, lang),
                look: String(flag.n),
                box: flag.box,
              },
            ]),
      ];
    }),
    ...(sum === null
      ? []
      : [{ id: SUM_PART, label: sumLabel(lang), look: sum.words.text, box: sum.box }]),
    ...(left === null
      ? []
      : [{ id: LEFT_PART, label: leftLabel(lang), look: left.words.text, box: left.box }]),
    ...(asked === null ? [] : [askPart(ASKED_PART, asked, showing, lang)]),
    ...pillParts(l.options, l.chosen, showing, optionLooks(lang)),
  ];
}

/** The parts a move's tap lands on; none, for every strip laid at once, which no tap makes. */
function tapped(move: LeastMove): readonly string[] {
  if ("lengthen" in move) {
    const { row, count } = move.lengthen;
    return [count > 0 ? longerPart(row) : shorterPart(row)];
  }
  return "choose" in move ? [optionPart(move.choose)] : [];
}

/** The panel of a scene of the least there can be, as the drawing of a mode plays it. */
export const leastPanel: ModePanel<LeastScene, LeastState, LeastMove, LeastLayout> = {
  layout: leastLayout,
  reported: leastReported,
  targets: leastTargets,
  figures: leastFigures,
  tapped,
  // A strip longer or shorter says how long it is, or, where the step hides that, what it lacks.
  echoed: ({ id, move }, l) => {
    if (move === null || !("lengthen" in move)) return id;
    const { row } = move.lengthen;
    return l.rows[row - 1]?.counter?.count == null ? rowPart(row) : lengthPart(row);
  },
  buttons: (scene) => leastParts(scene, []).flatMap(({ of, id }) => (of === "button" ? [id] : [])),
  said: leastSaid,
  refusals: leastRefusals,
  refusal: leastRefusal,
};
