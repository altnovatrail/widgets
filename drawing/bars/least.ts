// The panel of the least there can be of bars, worked out with no DOM from the scene, the state and
// the width: for each strip its name and its rule, with how long it is between the buttons that make
// it a unit shorter or longer, and the strip under them, of whole units, all to one scale; under a
// strip the lengths of the one before it laid as many times as its rule says, and a flag at the least
// it can be, what it lacks to there dashed; the line of how many are laid in all and how many are
// left, or are too many; the number asked; and the options. The scale is that of the longest a strip
// can be laid, so nothing moves as the learner plays. Where no strip changes each stands as long as
// its rule begins, its end open.
import { chosenIn } from "../../kinds/bars/choice.js";
import {
  type LeastMove,
  type LeastScene,
  type LeastState,
  leastBeside,
  lengthsOf,
  SLACK,
  sumOf,
} from "../../kinds/bars/least.js";
import {
  LEFT_PART,
  leastPart,
  lengthPart,
  longerPart,
  SUM_PART,
  shorterPart,
} from "../../kinds/bars/leastParts.js";
import { ASKED_PART } from "../../kinds/bars/ratioParts.js";
import type { Option } from "../../kinds/bars/scene.js";
import { type Device, device } from "../cards/picture.js";
import type { Box } from "../frame.js";
import type { LaidPill } from "../panel.js";
import { askLine, counterLine, counterWidth, type LaidAsk, type LaidCounter } from "./counter.js";
import { optionsUnder } from "./laidNumbers.js";
import { boundText, leftText, ruleText, sumText } from "./leastText.js";
import {
  type Line,
  lineBeside,
  lineIn,
  type ModeLook,
  type ModeTarget,
  pillTargets,
} from "./modePanel.js";
import { PERCENT_SIZES } from "./percent.js";

/** A strip laid: its words, its count, its units, and under it what its rule asks. */
export interface LaidLine {
  /** The place, from 1. */
  readonly at: number;
  readonly name: Line;
  readonly rule: Line;
  readonly counter: LaidCounter | null;
  readonly strip: Box;
  /** The width of a unit. */
  readonly unit: number;
  readonly length: number;
  /** What the strip lacks to the least it can be, or null where it is as long. */
  readonly lacks: Box | null;
  /** The strip before this one laid as many times as the rule says, end to end. */
  readonly copies: readonly Box[];
  /** The least it can be, at the end of it; null where the step hides it or no strip changes. */
  readonly flag: {
    readonly n: number;
    readonly x: number;
    readonly y: number;
    readonly box: Box;
  } | null;
  /** The dots of an end that is open, where no strip changes. */
  readonly open: readonly (readonly [number, number])[];
  readonly box: Box;
}

export interface LeastLayout {
  readonly width: number;
  readonly height: number;
  readonly device: Device;
  readonly rows: readonly LaidLine[];
  readonly sum: { readonly words: Line; readonly box: Box } | null;
  readonly left: { readonly words: Line; readonly over: boolean; readonly box: Box } | null;
  readonly asked: LaidAsk | null;
  readonly options: readonly LaidPill<Option>[];
  readonly chosen: string | null;
}

/** What a row of a phone's panel and an iPad's is measured by. */
const ROWS = {
  phone: { strip: 19, copies: 4, flag: 14, face: 12, between: 4 },
  ipad: { strip: 28, copies: 8, flag: 21, face: 16, between: 10 },
} as const;
/** The room of the dots after a strip whose end is open. */
const OPEN = 20;

/** The longest any strip of a scene may be laid, the others at their shortest. */
function longestOf({ begins, total, lengthens }: LeastScene): number {
  if (!lengthens) return Math.max(...begins);
  const shortest = begins.map((n) => Math.max(1, n - 1));
  const most = total + SLACK - sumOf(shortest);
  return Math.max(...shortest.map((n) => n + most));
}

/** A box as far as the panel's end, or null past it. */
const within = (box: Box, to: number): Box | null =>
  box.x >= to ? null : { ...box, width: Math.min(box.width, to - box.x) };

/** The panel of a scene of the least there can be at a state, a width and a language. */
export function leastLayout(
  scene: LeastScene,
  state: LeastState,
  width: number,
  look: ModeLook,
): LeastLayout {
  const { lang, hidden = [], hosted = false } = look;
  const on = device(width);
  const s = PERCENT_SIZES[on];
  const { card, line } = s;
  const own = ROWS[on];
  const ends = { from: s.edge, to: width - s.edge };
  const room = ends.to - ends.from;
  const shown = (id: string) => !hidden.includes(id);
  const lengths = lengthsOf(scene, state);
  const plays = scene.lengthens;
  const unit = (room - (plays ? 0 : OPEN)) / longestOf(scene);

  let y = s.top;
  let foot = y;
  const rows = scene.lines.map(({ label }, i): LaidLine => {
    const top = y;
    const length = lengths[i] as number;
    const words = room - (plays ? counterWidth(s) + card.gap : 0);
    const half = card.height / 2;
    // The rule stands under the name beside the buttons, and on its line where there are none.
    const name = plays
      ? lineIn(label, ends.from, y + half * 0.5, words, line.size)
      : lineBeside(label, ends.from, y + line.room / 2, words * 0.45, line.size);
    const rule = plays
      ? lineIn(ruleText(scene, i, lang), ends.from, y + half * 1.5, words, own.face)
      : lineIn(
          ruleText(scene, i, lang),
          name.x + name.room + card.gap,
          name.y,
          words - name.room - card.gap,
          own.face,
        );
    const counter = plays
      ? counterLine(
          null,
          length,
          { ...ends, y },
          {
            ids: [shorterPart(i + 1), lengthPart(i + 1), longerPart(i + 1)],
            spent: [length <= Math.max(1, (scene.begins[i] as number) - 1), false],
            shown: (id) => shown(id) && (id === lengthPart(i + 1) || !hosted),
          },
          s,
        )
      : null;
    y += plays ? card.height + 3 : line.room;
    const strip = { x: ends.from, y, width: length * unit, height: own.strip };
    y += own.strip;
    const least = leastBeside(scene, lengths, i);
    const lacks =
      plays && length < least
        ? within({ ...strip, x: strip.x + strip.width, width: (least - length) * unit }, ends.to)
        : null;
    const before = lengths[i - 1];
    const copies =
      before === undefined
        ? []
        : Array.from({ length: scene.lines[i]?.n ?? 0 }, (_, k): Box => {
            const wide = before * unit;
            return { x: ends.from + k * wide, y: y + 2, width: wide, height: own.copies };
          }).flatMap((box) => within(box, ends.to) ?? []);
    y += own.copies + 2;
    let flag: LaidLine["flag"] = null;
    if (plays) {
      if (shown(leastPart(i + 1))) {
        const wide = own.face * 1.6;
        // A flag at the panel's very edge stands within it.
        const x = Math.min(ends.to - wide / 2, Math.max(wide / 2 + 1, ends.from + least * unit));
        const box = { x: x - wide / 2, y, width: wide, height: own.flag };
        flag = { n: least, x: ends.from + least * unit, y: y + own.flag / 2 + 1, box };
      }
      y += own.flag;
    }
    const end = strip.x + strip.width;
    const middle = strip.y + own.strip / 2;
    const open = plays ? [] : [5, 11, 17].map((n) => [end + n, middle] as const);
    const box = { x: ends.from, y: top, width: room, height: y - top };
    foot = y;
    y += own.between;
    const told = { at: i + 1, name, rule, counter };
    return { ...told, strip, unit, length, lacks, copies, flag, open, box };
  });

  const sum = sumOf(lengths);
  const left = scene.total - sum;
  const half = room / 2;
  const middle = y + line.room / 2;
  const said = shown(SUM_PART)
    ? lineIn(sumText(plays ? sum : null, scene.total, lang), ends.from, middle, half, line.size)
    : null;
  const rest =
    plays && shown(LEFT_PART)
      ? { ...lineIn(leftText(left, lang), 0, middle, half - card.gap, line.size), x: ends.to }
      : null;
  if (said !== null || rest !== null) foot = y + line.room;
  const sumBox = { x: ends.from, y, width: half, height: line.room };
  const leftBox = { ...sumBox, x: ends.to - half + card.gap, width: half - card.gap };
  y += line.room;

  let asked: LaidAsk | null = null;
  if (scene.goal !== null) {
    if (shown(ASKED_PART)) {
      const at = { x: s.edge, y, width: room };
      asked = askLine(boundText(scene, lang), null, scene.answer, at, s);
      foot = y + line.room;
    }
    y += line.room;
  }
  return {
    width,
    device: on,
    rows,
    sum: said === null ? null : { words: said, box: sumBox },
    left: rest === null ? null : { words: rest, over: left < 0, box: leftBox },
    asked,
    ...optionsUnder(scene, { hidden, width, top: y, foot }, s),
    chosen: chosenIn(scene, state),
  };
}

/** The targets of the panel, in the order the keys walk them. */
export const leastTargets = (l: LeastLayout): ModeTarget<LeastMove>[] => [
  ...l.rows.flatMap(({ at, counter }) =>
    (counter?.steps ?? []).map(({ id, box, by }) => ({
      id,
      box,
      move: { lengthen: { row: at, count: by } },
    })),
  ),
  ...pillTargets(l.options),
];
