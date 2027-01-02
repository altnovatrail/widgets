// The solver's showings on the panel of sums, worked out with no DOM from what the layer reads off
// the scene: on a wall or a magic figure, the steps, each place to fill with its number faded in the
// solver's green and a badge with its step, the line or the pair of bricks of each step ringed; and
// the answer, every place's number faded and the "?" framed. A showing reads the scene, never the
// state, so it covers what the learner put in a place. On the board the darts are thrown at, the
// totals they can score, each with one line of darts, in rows under all the panel lays, which take
// room of their own. The parts under a showing say it.

import type { Scene } from "../../kinds/sums/scene.js";
import { answer, type DartTotal, dartTotals, solvingSteps } from "../../kinds/sums/showings.js";
import { boardPart } from "../../kinds/sums/targets.js";
import { BADGE, badgeOf } from "../badge.js";
import type { Box } from "../frame.js";
import type { Drawn } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import type { Mark } from "../solver.js";
import type { Layout } from "./layout.js";
import { totalRows, totalText } from "./targetLayout.js";
import { type Language, said } from "./text.js";

/**
 * What the tutor shows: the numbers laid faded, by their places' parts; the places numbered by
 * their steps, the first step first; the parts the steps ring — a line, or each brick of a pair —;
 * the parts framed, the "?"; and the totals the darts can score, by the part of the board they are
 * thrown at. Each is empty, or null, where a showing lays none.
 */
export interface Showing {
  readonly numbers: ReadonlyMap<string, number>;
  readonly steps: readonly string[];
  readonly ringed: readonly string[];
  readonly framed: readonly string[];
  readonly totals: { readonly board: string; readonly rows: readonly DartTotal[] } | null;
}

const NOTHING: Showing = { numbers: new Map(), steps: [], ringed: [], framed: [], totals: null };

/**
 * The steps of the figure, as the solver fills it: each place's number and its step, and the line
 * or the pair of bricks of each step ringed. Refused on a target, `no-figure`; where the figure
 * settles no place, `no-steps`.
 */
export function stepsShown(scene: Scene): Showing | string {
  const steps = solvingSteps(scene);
  if (steps === null) return "no-figure";
  if (steps.length === 0) return "no-steps";
  return {
    ...NOTHING,
    numbers: new Map(steps.map((step) => [step.at, step.number] as const)),
    steps: steps.map((step) => step.at),
    ringed: [...new Set(steps.flatMap((step) => step.ring))],
  };
}

/**
 * The answer: every place's number the figure settles and the "?" framed. Refused on a target,
 * `no-figure`; where the figure settles no place, `no-answer`.
 */
export function answerShown(scene: Scene): Showing | string {
  const shown = answer(scene);
  if (shown === null) return "no-figure";
  const numbers = new Map(Object.entries(shown.numbers));
  if (numbers.size === 0) return "no-answer";
  return { ...NOTHING, numbers, framed: shown.asked === null ? [] : [shown.asked] };
}

/**
 * The totals the darts thrown at the scene's one board can score together, two in one ring
 * allowed, each with one line of darts, small ones first. Refused where the scene throws no darts,
 * `no-darts`; where the core finds none within its limit of work, `no-totals`.
 */
export function totalsShown(scene: Scene): Showing | string {
  const rows = dartTotals(scene);
  const board = scene.targets?.[0];
  if (rows === null || board === undefined) return "no-darts";
  if (rows.length === 0) return "no-totals";
  return { ...NOTHING, totals: { board: boardPart(board.id), rows } };
}

/** The members of two lists, each once, in the order they first come. */
const both = (a: readonly string[], b: readonly string[]): string[] => [...new Set([...a, ...b])];

/**
 * Two showings of one version together: the numbers of both, the steps and the totals of the later
 * where it lays them, and each part ringed or framed once.
 */
export const joined = (before: Showing, showing: Showing): Showing => ({
  numbers: new Map([...before.numbers, ...showing.numbers]),
  steps: showing.steps.length > 0 ? showing.steps : before.steps,
  ringed: both(before.ringed, showing.ringed),
  framed: both(before.framed, showing.framed),
  totals: showing.totals ?? before.totals,
});

/**
 * The layout with the rows of the totals a showing lays under all of a target's panel, the panel
 * that much taller and nothing above them moved; the layout as it is where the showing lays none.
 */
export function totalsLaid(l: Layout, showing: Showing | undefined): Layout {
  const t = l.target;
  const totals = showing?.totals ?? null;
  if (t === null || totals === null) return l;
  const { figures, height } = totalRows(t, totals.rows);
  return {
    ...l,
    height,
    figure: { ...l.figure, height },
    target: { ...t, height, figures: [...t.figures, ...figures] },
  };
}

/**
 * What a showing lays over the state's figures: a badge with each step at the top right of its
 * place, and its marks — each part a step rings, then the "?" framed. Its numbers are laid in the
 * places by `shownFigures`, in place of what the state lays there. A picture of its own, which lays
 * no place of a figure, gives the boxes of its parts.
 */
export function shownLaid(
  l: Layout,
  showing: Showing | undefined,
  boxes?: ReadonlyMap<string, Box>,
): { readonly figures: readonly Drawn[]; readonly marks: readonly Mark[] } {
  if (showing === undefined) return { figures: [], marks: [] };
  const places = new Map(boxes ?? l.places.map((place) => [place.id, place.box] as const));
  const size = BADGE[l.device];
  const figures = showing.steps.flatMap((id, i) => {
    const place = places.get(id);
    return place === undefined ? [] : badgeOf(place, i + 1, size);
  });
  return {
    figures,
    marks: [
      ...showing.ringed.map((id) => ({ id, kind: "step" })),
      ...showing.framed.map((id) => ({ id, kind: "answer" })),
    ],
  };
}

/** The parts with what a showing says of each, after what the state says. */
export function shownSaid(
  parts: readonly StagePart[],
  showing: Showing | undefined,
  lang: Language,
): readonly StagePart[] {
  if (showing === undefined) return parts;
  const words = said(lang);
  const step = new Map(showing.steps.map((id, i) => [id, i + 1] as const));
  const ringed = new Set(showing.ringed);
  const framed = new Set(showing.framed);
  const totals = showing.totals;
  return parts.map((part) => {
    const number = showing.numbers.get(part.id);
    const n = step.get(part.id);
    const says = [
      ...(number === undefined
        ? []
        : [n === undefined ? words.shown(number) : words.step(n, number)]),
      ...(ringed.has(part.id) ? [words.ringed] : []),
      ...(framed.has(part.id) ? [words.answer] : []),
      ...(totals?.board === part.id ? [words.totals(totals.rows.map(totalText))] : []),
    ].join(", ");
    if (says === "") return part;
    return { ...part, look: part.look === "" ? says : `${part.look}, ${says}` };
  });
}
