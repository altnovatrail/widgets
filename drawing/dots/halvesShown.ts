// A line with half circles at a state on the panel of dots: the half circles over its pieces as its
// dividing points stand, the pieces' lengths by the line, the lengths in π told, written or taken
// by an option past each, and each side's way straightened under them in the colours of its half
// circles, which stays as long wherever the points go. The point chosen is ringed, and two buttons
// move it by one; the tutor's lengths, points and sums are in green.
import type { Fraction } from "../../cores/arith.js";
import { fraction } from "../../cores/arith.js";
import {
  type Arc,
  allArcs,
  arcsOf,
  type Dots,
  dotOf,
  dotPart,
  type HalvesSide,
  halvesSides,
  LINE_PART,
  ordersOf,
  playShift,
  sumPart,
  wayText,
} from "../../kinds/dots/halves.js";
import { piText } from "../../kinds/dots/pi.js";
import { answerText, onWay, supposedText, takenLength, turnsOn } from "../../kinds/dots/rounds.js";
import { boxPart } from "../../kinds/dots/scene.js";
import { type Box, boxAround, boxRound, type Point } from "../frame.js";
import { circle, type Drawn, path, rect, words } from "../line/shapes.js";
import type { Language } from "../line/text.js";
import { nameSize, wordsWidth } from "../line/words.js";
import type { StagePart } from "../panel.js";
import { pathOf } from "./geometry.js";
import type { Target } from "./gesture.js";
import { numbersLaid } from "./halvesLay.js";
import type { LaidItem } from "./layout.js";
import { lengthWords } from "./plane.js";
import {
  arcLaid,
  EASE,
  FINGER,
  type LaidHalves,
  type RoundsHeld,
  wayOf,
  wordsIn,
} from "./roundsForm.js";
import { arcLabel, dotLabel, type RoundRefusal, roundsSaid } from "./roundsText.js";
import { sumWords } from "./under.js";

/**
 * The colours of a side's half circles from the left, in the picture and in its way straightened.
 */
const COLOURS = ["blue", "orange", "purple", "pink", "red"] as const;
/**
 * The colour of a half circle of its side, and of its length in the way straightened: none where
 * the whole line has one, which only the others add up to.
 */
const colourOf = (look: "band" | "way", arcs: readonly Arc[], i: number): string =>
  arcs.length > 1 ? `${look} ${COLOURS[i]}` : look === "band" ? "line" : "way";

/** A dividing point, and how far those of two sides stand off the line, each to its own. */
const DOT = 5;
const OFF = 5;

const placeAt = (laid: LaidHalves, at: number): number => laid.left + at * laid.unit;

const sidesDivided = (dots: Dots): HalvesSide[] =>
  halvesSides.filter((side) => (dots[side] ?? []).length > 0);

/** Where a dividing point is drawn. */
function dotAt(laid: LaidHalves, side: HalvesSide, at: number): Point {
  const off = sidesDivided(laid.halves.dots).length > 1 ? OFF * wayOf(side) : 0;
  return { x: placeAt(laid, at), y: laid.line + off };
}

const line = (look: string, points: readonly Point[]): Drawn => path(look, pathOf(points, false));

/** The dividing point the buttons move: the one chosen, or the only one there is. */
function activeDot(
  { halves, taps }: LaidHalves,
  chosen: string | undefined,
): { readonly side: HalvesSide; readonly number: number } | undefined {
  if (!taps.has("shift")) return undefined;
  const [side, ...more] = sidesDivided(halves.dots);
  const one = side !== undefined && more.length === 0 && halves.dots[side]?.length === 1;
  return dotOf(halves.dots, one ? dotPart(side, 1) : chosen);
}

/** The pieces' lengths by the line, and the line's own. */
function lengthFigures(laid: LaidHalves, dots: Dots): Drawn[] {
  const { halves, type, unit } = laid;
  const { length, unit: of } = halves;
  const own = lengthWords(length, of);
  const sides = sidesDivided(dots);
  const between = type / 2 + 7;
  const pieces = (side: HalvesSide, toward: -1 | 1): Drawn[] =>
    arcsOf(halves, dots, side).map(({ from, to }) => {
      const said = String(to - from);
      const size = nameSize(said, (to - from) * unit - 1, type);
      return words(
        "length",
        placeAt(laid, (from + to) / 2),
        laid.line + toward * between,
        size,
        said,
      );
    });
  const [side, other] = sides;
  if (side === undefined) {
    // No point parts the line: its length is by it, in the half circle below where there is one.
    const toward = dots.below === null ? -1 : 1;
    return [words("length", placeAt(laid, length / 2), laid.line + toward * between, type, own)];
  }
  if (other !== undefined) {
    const x = placeAt(laid, length) + 10 + wordsWidth(own, type) / 2;
    return [
      ...numbersLaid(halves, laid, dots).map(({ at, size, said }) =>
        words("length", at.x, at.y, size, said),
      ),
      words("length", x, laid.line, type, own),
    ];
  }
  // By the line on its bare side stand the pieces, and past them the line's own length.
  const toward = wayOf(side === "above" ? "below" : "above");
  const y = laid.line + toward * (between + type + 5);
  const half = wordsWidth(own, type) / 2 + 5;
  const middle = placeAt(laid, length / 2);
  const [start, end] = [placeAt(laid, 0), placeAt(laid, length)];
  const bare = dots[toward === 1 ? "below" : "above"] === null;
  const run = [
    line("run", [
      { x: start, y: y - 4 },
      { x: start, y: y + 4 },
    ]),
    line("run", [
      { x: start, y },
      { x: middle - half, y },
    ]),
    line("run", [
      { x: middle + half, y },
      { x: end, y },
    ]),
    line("run", [
      { x: end, y: y - 4 },
      { x: end, y: y + 4 },
    ]),
  ];
  return [...pieces(side, toward), ...(bare ? run : []), words("length", middle, y, type, own)];
}

/** What each half circle's length is written as at a state, and in which hand. */
function written(laid: LaidHalves, held: RoundsHeld): Map<string, { pi: Fraction; look: string }> {
  const { halves } = laid;
  const said = new Map<string, { pi: Fraction; look: string }>();
  for (const { part, pi } of allArcs(halves, halves.dots)) {
    if (halves.told.includes(part)) said.set(part, { pi, look: "length" });
  }
  for (const { at, pi } of held.turned.arcs) said.set(at, { pi: fraction(pi), look: "written" });
  if (held.supposed === null || !("taken" in held.supposed)) return said;
  const { taken } = held.supposed;
  for (const side of halvesSides) {
    const arcs = arcsOf(halves, halves.dots, side);
    for (const [i, length] of (taken[side] ?? []).entries()) {
      said.set((arcs[i] as Arc).part, { pi: takenLength(length), look: "written" });
    }
  }
  return said;
}

function labelFigures(laid: LaidHalves, held: RoundsHeld): Drawn[] {
  const said = written(laid, held);
  return laid.labels.flatMap(({ part, box }) => {
    const one = said.get(part);
    const open = laid.taps.has("arc") && !laid.halves.told.includes(part);
    const hand = one?.look === "written" ? " written-in" : "";
    const look = held.chosen === part ? " chosen" : hand;
    return [
      ...(open ? [rect(`place-length${look}`, box.x, box.y, box.width, box.height, 5)] : []),
      ...(one === undefined ? [] : [wordsIn(one.look, box, laid.type, piText(one.pi))]),
    ];
  });
}

/**
 * Each side's way straightened, in the colours of its half circles and as long as they are, with
 * its sum.
 */
function barFigures(laid: LaidHalves, dots: Dots): Drawn[] {
  const { halves } = laid;
  return laid.bars.flatMap(({ side, bar, sum }) => {
    const y = bar.y + bar.height / 2;
    const long = bar.width / halves.length;
    const arcs = arcsOf(halves, dots, side);
    return [
      ...arcs.map(({ from, to }, i) =>
        line(colourOf("way", arcs, i), [
          { x: bar.x + from * long, y },
          { x: bar.x + to * long, y },
        ]),
      ),
      ...[0, ...arcs.map(({ to }) => to)].map((at) => {
        const x = bar.x + at * long;
        return line("run", [
          { x, y: bar.y - 2 },
          { x, y: bar.y + bar.height + 2 },
        ]);
      }),
      sumWords("length", sum, wayText(arcs.map(({ pi }) => pi))),
    ];
  });
}

function dotFigures(laid: LaidHalves, held: RoundsHeld): Drawn[] {
  const active = activeDot(laid, held.chosen);
  return halvesSides.flatMap((side) =>
    (held.turned.dots[side] ?? []).flatMap((place, i) => {
      const { x, y } = dotAt(laid, side, place);
      const chosen = active?.side === side && active.number === i + 1;
      return [
        ...(chosen ? [circle("point-chosen", x, y, DOT + 5)] : []),
        circle(laid.taps.has("shift") ? "top-now" : "side-dot", x, y, DOT),
      ];
    }),
  );
}

/** The two arrows, each the way it moves the point. */
const buttonFigures = ({ buttons }: LaidHalves): Drawn[] =>
  buttons.flatMap(({ box, by }) => {
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    return [
      rect("button", box.x, box.y, box.width, box.height, 10),
      path(
        "button-face",
        pathOf(
          [
            { x: x + 9 * by, y },
            { x: x - 7 * by, y: y - 9 },
            { x: x - 7 * by, y: y + 9 },
          ],
          true,
        ),
      ),
    ];
  });

/** The line and its half circles at a state, with all that stands by them. */
export function halvesFigures(laid: LaidHalves, held: RoundsHeld): Drawn[] {
  const { halves, sum } = laid;
  const { dots } = held.turned;
  const coloured = laid.bars.length > 0;
  const ends = [0, halves.length].map((at) => ({ x: placeAt(laid, at), y: laid.line }));
  return [
    ...halvesSides.flatMap((side) =>
      arcsOf(halves, dots, side).map((arc, i, arcs) =>
        line(
          coloured ? colourOf("band", arcs, i) : held.chosen === arc.part ? "line led" : "line",
          arcLaid(laid, arc),
        ),
      ),
    ),
    line("figure-line", ends),
    ...ends.map(({ x, y }) =>
      line("run", [
        { x, y: y - 6 },
        { x, y: y + 6 },
      ]),
    ),
    ...lengthFigures(laid, dots),
    ...dotFigures(laid, held),
    ...labelFigures(laid, held),
    ...barFigures(laid, dots),
    ...(held.supposed === null || sum === null
      ? []
      : [sumWords("sum-supposed", sum, supposedText(halves, held.supposed))]),
    ...buttonFigures(laid),
  ];
}

/** What the tutor shows of the goal: lengths by their half circles, or the places of points. */
interface Shown {
  readonly arcs: readonly Arc[];
  readonly dots: readonly {
    readonly side: HalvesSide;
    readonly number: number;
    readonly to: number;
  }[];
}

function shownOf({ halves, goal }: LaidHalves, { turned }: RoundsHeld, next: boolean): Shown {
  if (goal === null) return { arcs: [], dots: [] };
  const arcs = allArcs(halves, halves.dots);
  if (next) {
    const [move] = turnsOn(halves, turned, goal);
    if (move === undefined) return { arcs: [], dots: [] };
    if ("arc" in move) return { arcs: arcs.filter(({ part }) => part === move.arc.at), dots: [] };
    const dot = "shift" in move ? dotOf(turned.dots, move.shift.dot) : undefined;
    return {
      arcs: [],
      dots: dot === undefined || !("shift" in move) ? [] : [{ ...dot, to: move.shift.to }],
    };
  }
  if ("written" in goal) {
    return { arcs: arcs.filter(({ part }) => !halves.told.includes(part)), dots: [] };
  }
  if (!("pieces" in goal)) return { arcs: [], dots: [] };
  const { side, pieces } = goal;
  const [places] = ordersOf(pieces) as [number[]];
  return { arcs: [], dots: places.map((to, i) => ({ side, number: i + 1, to })) };
}

/**
 * The tutor's answer, or the next move alone: the way asked in green with its sum, lengths, or
 * places.
 */
export function halvesShown(laid: LaidHalves, held: RoundsHeld, next: boolean): Drawn[] {
  const { halves, goal, sum } = laid;
  const shown = shownOf(laid, held, next);
  const { dots } = held.turned;
  const answer = goal === null || next ? null : answerText(halves, goal, dots);
  // Two ways compared are both shown, as long as each other.
  const way = goal === null || next || !("way" in goal || "compare" in goal) ? undefined : goal;
  const ways = way === undefined ? [] : onWay(halves, "way" in way ? way.way : "both", dots);
  const box = (part: string) => laid.labels.find((one) => one.part === part)?.box as Box;
  return [
    ...ways.map((arc) => line("line shown", arcLaid(laid, arc))),
    ...(answer === null || sum === null ? [] : [sumWords("told", sum, answer)]),
    ...shown.arcs.flatMap(({ part, pi }) => {
      const { x, y, width, height } = box(part);
      return [
        rect("told-room", x, y, width, height, 5),
        wordsIn("told", box(part), laid.type, piText(pi)),
      ];
    }),
    ...shown.dots.map(({ side, to }) => {
      const { x, y } = dotAt(laid, side, to);
      return circle("node-ring", x, y, DOT + 5);
    }),
  ];
}

/** What the tutor's showing says on the parts under it. */
export function halvesTold(
  laid: LaidHalves,
  held: RoundsHeld,
  next: boolean,
  answer: string,
  lang: Language,
): [string, string][] {
  const { halves, goal } = laid;
  const shown = shownOf(laid, held, next);
  const sum = goal === null || next ? null : answerText(halves, goal, held.turned.dots);
  const w = roundsSaid(lang);
  return [
    ...(sum === null ? [] : [[LINE_PART, `${answer}: ${sum}`] as [string, string]]),
    ...shown.arcs.map(({ part, pi }): [string, string] => [part, `${answer}: ${piText(pi)}`]),
    ...shown.dots.map(({ side, number, to }): [string, string] => [
      dotPart(side, number),
      `${answer}: ${w.at} ${to}`,
    ]),
  ];
}

/**
 * The dividing points a finger taps, each by as much of the line as the next one tapped leaves it:
 * the ones with a place to go to first, and none so near to another that a finger would take both;
 * a point left out is free once its neighbour has moved off.
 */
function dotTargets(laid: LaidHalves, { turned, chosen }: RoundsHeld): Target[] {
  const { halves } = laid;
  const active = activeDot(laid, chosen);
  const all = halvesSides.flatMap((side) =>
    (turned.dots[side] ?? []).map((at, i) => {
      const dot = dotPart(side, i + 1);
      const moves = [at - 1, at + 1].some(
        (to) => typeof playShift(halves, turned.dots, { dot, to }) !== "string",
      );
      return { side, id: dot, x: placeAt(laid, at), moves };
    }),
  );
  return halvesSides.flatMap((side) => {
    const own = all.filter((one) => one.side === side);
    const other = all.filter(
      (one) => one.id !== dotPart(active?.side ?? side, active?.number ?? 0),
    );
    const taken: typeof own = [];
    for (const one of [...other.filter(({ moves }) => moves), ...other]) {
      if (own.includes(one) && taken.every(({ x }) => Math.abs(x - one.x) >= FINGER)) {
        taken.push(one);
      }
    }
    return taken
      .sort((a, b) => a.x - b.x)
      .map(({ id, x }, i): Target => {
        const near = [taken[i - 1], taken[i + 1]].map((one) =>
          one === undefined ? 2 * EASE : Math.abs(one.x - x),
        );
        const half = Math.min(EASE / 2 + 4, ...near.map((gap) => gap / 2));
        // Points of both sides part the line's height between them.
        const both = sidesDivided(turned.dots).length > 1;
        const [over, under] = both
          ? wayOf(side) === -1
            ? [EASE, 0]
            : [0, EASE]
          : [EASE / 2 + 2, EASE / 2 + 2];
        const box = { x: x - half, y: laid.line - over, width: 2 * half, height: over + under };
        return { id, box, lift: id };
      });
  });
}

/** A button that moves the point chosen by one, or says why it does not. */
function buttonTargets(laid: LaidHalves, { turned, chosen }: RoundsHeld): Target[] {
  const { halves, buttons } = laid;
  const active = activeDot(laid, chosen);
  return buttons.map(({ id, by, box }): Target => {
    const refused = (code: RoundRefusal): Target => ({ id, box, refused: code });
    if (active === undefined) return refused("dot-first");
    const dot = dotPart(active.side, active.number);
    const to = ((turned.dots[active.side] as readonly number[])[active.number - 1] as number) + by;
    const played = playShift(halves, turned.dots, { dot, to });
    if (played === "no-place") return refused("line-end");
    return typeof played === "string"
      ? refused("past-dot")
      : { id, box, move: { shift: { dot, to } } };
  });
}

const cornersOf = ({ x, y, width, height }: Box): Point[] => [
  { x, y },
  { x: x + width, y },
  { x: x + width, y: y + height },
  { x, y: y + height },
];

/** The half circles a finger taps to write a length, and the numbers that then write it. */
function arcTargets(
  laid: LaidHalves,
  { chosen }: RoundsHeld,
  items: readonly LaidItem[],
): Target[] {
  const { halves, unit } = laid;
  const arcs = allArcs(halves, halves.dots).flatMap((arc): Target[] => {
    const width = (arc.to - arc.from) * unit;
    const points = arcLaid(laid, arc);
    const label = laid.labels.find(({ part }) => part === arc.part)?.box;
    if (width < FINGER) {
      // Too small for a finger, it is tapped in the place of its length, where it has one to write.
      return label === undefined || halves.told.includes(arc.part) || arc.pi.den !== 1
        ? []
        : [{ id: arc.part, box: label, lift: arc.part }];
    }
    const round = boxAround(points, 0);
    const box = {
      ...round,
      y: arc.side === "above" ? laid.line - Math.max(round.height, EASE) : laid.line,
      height: Math.max(round.height, EASE),
    };
    // A finger takes a high one by its own ground, so that its neighbour's place past its corner is
    // free.
    const shape = round.height < EASE ? cornersOf(box) : points;
    const at = { id: arc.part, box, shape, ...(label === undefined ? {} : { also: label }) };
    if (halves.told.includes(arc.part)) return [{ ...at, refused: "known-arc" }];
    return [arc.pi.den === 1 ? { ...at, lift: arc.part } : { ...at, refused: "half-pi" }];
  });
  return [
    ...arcs,
    ...items.map(({ thing, box }): Target => {
      const at = { id: boxPart(thing), box };
      return chosen === undefined
        ? { ...at, refused: "arc-first" }
        : { ...at, move: { arc: { at: chosen, pi: thing as number } } };
    }),
  ];
}

export const halvesTargets = (
  laid: LaidHalves,
  held: RoundsHeld,
  items: readonly LaidItem[],
): Target[] => [
  ...(laid.taps.has("shift") && laid.buttons.length > 0
    ? [...dotTargets(laid, held), ...buttonTargets(laid, held)]
    : []),
  ...(laid.taps.has("arc") ? arcTargets(laid, held, items) : []),
];

/** The parts of the line at a state, in the kind's order. */
export function halvesParts(laid: LaidHalves, held: RoundsHeld, lang: Language): StagePart[] {
  const w = roundsSaid(lang);
  const { halves } = laid;
  const { dots } = held.turned;
  const said = written(laid, held);
  const active = activeDot(laid, held.chosen);
  const [start, end] = [placeAt(laid, 0), placeAt(laid, halves.length)];
  const looks = (...list: readonly (string | false)[]) =>
    list.filter((one) => one !== false).join("; ");
  return [
    {
      id: LINE_PART,
      label: w.line,
      look: lengthWords(halves.length, halves.unit),
      box: { x: start, y: laid.line - 6, width: end - start, height: 12 },
    },
    ...allArcs(halves, dots).map((arc) => {
      const points = arcLaid(laid, arc);
      const label = laid.labels.find(({ part }) => part === arc.part)?.box;
      const round = boxAround(points, 0);
      const length = said.get(arc.part);
      const open = laid.taps.has("arc") && length === undefined && arc.pi.den === 1;
      return {
        id: arc.part,
        label: arcLabel(arc.side, Number(arc.part.split("-")[1]), lang),
        look: looks(
          `${w.over} ${lengthWords(arc.to - arc.from, halves.unit)}`,
          length === undefined ? open && w.asked : piText(length.pi),
          held.chosen === arc.part && w.chosen,
        ),
        box: label === undefined ? round : boxRound(round, label),
      };
    }),
    ...halvesSides.flatMap((side) =>
      (dots[side] ?? []).map((at, i) => {
        const { x, y } = dotAt(laid, side, at);
        return {
          id: dotPart(side, i + 1),
          label: dotLabel(side, i + 1, lang),
          look: looks(
            `${w.at} ${at}`,
            active?.side === side && active.number === i + 1 && w.chosen,
          ),
          box: { x: x - 12, y: y - 12, width: 24, height: 24 },
        };
      }),
    ),
    ...laid.bars.map(({ side, box }) => ({
      id: sumPart(side),
      label: side === "above" ? w.sumAbove : w.sumBelow,
      look: wayText(arcsOf(halves, dots, side).map(({ pi }) => pi)),
      box,
    })),
    ...laid.buttons.map(({ id, by, box }) => ({
      id,
      label: by === -1 ? w.left : w.right,
      look: "",
      box,
    })),
  ];
}
