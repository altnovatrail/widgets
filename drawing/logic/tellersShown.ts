// What a case of the tellers lays over the panel of logic, worked out with no DOM: a tick or a cross
// for each sentence, by the sentence and in the case's row of the table, the prize in the teller the
// case puts it in, and a ring round the first thing that breaks — the rule, or a sentence. A fork's
// supposition lays its case faded, in the ink; the solver's showings lay theirs in its green: a
// step one case, and the answer every case, the head of each that breaks struck out, with what every
// world that fits agrees on.
import {
  type Break,
  casesTried,
  type Tried,
  truthsIn,
  tryCase,
  worldsOf,
} from "../../kinds/logic/cases.js";
import { RULE_PART, saysPart } from "../../kinds/logic/parts.js";
import { casesOf, sentencesOf, type Truth } from "../../kinds/logic/truth.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import { circle, type Drawn } from "../line/shapes.js";
import type { Mark } from "../solver.js";
import type { Layout } from "./layout.js";
import { cross, strike, tick } from "./picture.js";
import { prizeStamp } from "./tellers.js";

/** What the solver shows of the tellers: the cases tried, and what it says of each teller. */
export interface TruthShown {
  readonly cases: readonly Tried[];
  /** Each sentence, true, false or null where it is not told. */
  readonly truths: readonly (boolean | null)[];
  /** The teller the prize is in, by its ID, or null. */
  readonly prize: string | null;
  /** The step's number, where one case is shown as a step. */
  readonly n?: number;
}

/** The answer: every case tried, and what every world that fits the sentences and the rule agrees on. */
export function truthShown(truth: Truth): TruthShown {
  const worlds = worldsOf(truth);
  const truths = worlds.map((world) => truthsIn(truth, world));
  const [first] = worlds;
  const agreed = first !== undefined && worlds.every((world) => world[0] === first[0]);
  return {
    cases: casesTried(truth),
    truths: sentencesOf(truth).map((_, i) => {
      const is = truths[0]?.[i] as boolean;
      return truths.every((t) => t[i] === is) ? is : null;
    }),
    prize:
      truth.prize !== null && agreed
        ? (truth.tellers[first[0] as number] as { id: string }).id
        : null,
  };
}

/** Step n, from 1: the n-th case of the table tried, or undefined where there is none. */
export function caseShown(truth: Truth, n: number): TruthShown | undefined {
  const tried = casesOf(truth)[n - 1];
  if (tried === undefined) return undefined;
  return { ...supposedShown(tryCase(truth, tried)), n };
}

/** A case supposed, as what it lays. */
export const supposedShown = (tried: Tried): TruthShown => ({
  cases: [tried],
  truths: tried.truths,
  prize: tried.case.is === "in" ? tried.case.teller : null,
});

/**
 * The part a break rings: the rule, or the sentence of a teller, or its two together; none where the
 * sentences make another count of liars than the one supposed, which no one of them breaks.
 */
export function breakPart(breaks: Break): string | null {
  if ("count" in breaks) return null;
  if ("rule" in breaks) return RULE_PART;
  return saysPart("pair" in breaks ? breaks.pair : breaks.teller);
}

/** What cases lay on the panel by a look, "supposed" or "shown", with the part a case breaks ringed. */
export function truthLaid(
  truth: Truth,
  l: Layout,
  shown: TruthShown,
  look: "supposed" | "shown",
): { readonly figures: Drawn[]; readonly stamps: Stamp[]; readonly marks: Mark[] } {
  const figures: Drawn[] = [];
  const stamps: Stamp[] = [];
  const sign = (is: boolean, box: Box): Drawn =>
    is ? tick(`tick ${look}`, box) : cross(`cross ${look}`, box);
  for (const { case: tried, truths, breaks } of shown.cases) {
    sentencesOf(truth).forEach(({ key }, i) => {
      const is = truths[i];
      const cell = l.table?.cells.find((c) => c.name === tried.id && c.thing === key);
      if (typeof is === "boolean" && cell !== undefined) figures.push(sign(is, cell.box));
    });
    const head = l.table?.names.find((m) => m.id === tried.id);
    if (look === "shown" && breaks !== null && head !== undefined) {
      figures.push(strike("cross shown", head.box));
    }
  }
  for (const [i, { box }] of (l.tellers?.signs ?? []).entries()) {
    const is = shown.truths[i];
    if (typeof is !== "boolean") continue;
    const r = box.width / 2;
    figures.push(circle("badge", box.x + r, box.y + r, r), sign(is, box));
  }
  for (const { id, prize } of l.tellers?.tellers ?? []) {
    if (shown.prize === id) {
      const laid = prizeStamp(truth, prize);
      if (laid !== undefined) stamps.push(laid);
    }
  }
  const [one, more] = shown.cases;
  const breaks = more === undefined ? (one?.breaks ?? null) : null;
  const part = breaks === null ? null : breakPart(breaks);
  return { figures, stamps, marks: part === null ? [] : [{ id: part, kind: "break" }] };
}
