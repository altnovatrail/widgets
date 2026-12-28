// The parts of a scene of strips, each with its ID: a strip, "mia"; its units from the left,
// "mia-1", and the part beside them, of its own number or the same in every strip, "mia-more"; of a whole cut into parts, those
// of each cut from the left, "beads-1-2" the second part of the first cut; of a strip cut by a size
// its pieces, "buns-7", and what is left over, "buns-rest"; a brace by its place in the scene,
// "brace-1"; the button that cuts a strip, "cut-buns", and the one that takes the last move back,
// "undo"; a number to write, "number-9"; an option, "option-36". They follow the scene alone. The
// parts of a cut not made yet, the parts cut again since and a brace over what no cut shows yet are
// parts the panel lays none of at that state. A step may hide an option or a number to write, every
// one of either once each is named, a brace, and the button that cuts a strip, "undo" once each
// strip's is.
import { hiddenSection } from "../hidden.js";
import type { Strip } from "./strips.js";
import { piecesIn, type StripsScene } from "./stripsKind.js";

export type StripsPart =
  | { readonly id: string; readonly of: "strip"; readonly strip: string }
  | { readonly id: string; readonly of: "piece"; readonly strip: string }
  | { readonly id: string; readonly of: "brace"; readonly brace: number }
  | { readonly id: string; readonly of: "button" }
  | { readonly id: string; readonly of: "number"; readonly number: number }
  | { readonly id: string; readonly of: "option"; readonly option: string };

/** The part of a unit or of a piece of a strip by its place from 1. */
export const piecePart = (strip: string, n: number): string => `${strip}-${n}`;
/** The part of a number of its own beside a strip's units, and of what a size leaves over. */
export const morePart = (strip: string): string => `${strip}-more`;
export const restPart = (strip: string): string => `${strip}-rest`;
/** The part of a whole that a cut makes, both from 1. */
export const cutPiece = (strip: string, cut: number, n: number): string => `${strip}-${cut}-${n}`;
/** The part of a brace by its place among the scene's, from 0. */
export const bracePart = (i: number): string => `brace-${i + 1}`;
export const cutButton = (strip: string): string => `cut-${strip}`;
export const UNDO_CUT = "undo";
export const numberPart = (n: number): string => `number-${n}`;

/** The strips the learner cuts, whose buttons the scene lays. */
export const cutStrips = (scene: StripsScene): readonly string[] =>
  scene.cut ? scene.strips.flatMap((strip) => (strip.form === "units" ? [] : [strip.id])) : [];

/** The numbers to write that a step hides, by their parts: each one named, every one where all are. */
export const hiddenNumbers = (
  scene: Pick<StripsScene, "numbers">,
  hidden: readonly string[],
): ReadonlySet<string> =>
  hiddenSection(null, (scene.numbers ?? []).map(numberPart), hidden).members;

/** The braces a step hides, by their parts: a brace over what the learner is to find tells it. */
export const hiddenBraces = (
  scene: Pick<StripsScene, "braces">,
  hidden: readonly string[],
): ReadonlySet<string> =>
  hiddenSection(
    null,
    scene.braces.map((_, i) => bracePart(i)),
    hidden,
  ).members;

/** The buttons of cuts a step hides, by their parts, "undo" among them where every one goes. */
export function hiddenCuts(scene: StripsScene, hidden: readonly string[]): ReadonlySet<string> {
  const { whole, members } = hiddenSection(null, cutStrips(scene).map(cutButton), hidden);
  return whole ? new Set([...members, UNDO_CUT]) : members;
}

const count = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);

/** The IDs of the parts a strip may show, whatever is cut. */
function piecesOf(scene: StripsScene, strip: Strip): string[] {
  if (strip.form === "units") {
    const units = count(strip.units).map((n) => piecePart(strip.id, n));
    return strip.more > 0 || strip.same ? [...units, morePart(strip.id)] : units;
  }
  if (strip.form === "into") {
    return strip.cuts.flatMap((cut, k) =>
      count(cut.parts).map((n) => cutPiece(strip.id, k + 1, n)),
    );
  }
  const { full, rest } = piecesIn(scene, strip);
  const pieces = count(full).map((n) => piecePart(strip.id, n));
  return rest > 0 ? [...pieces, restPart(strip.id)] : pieces;
}

/** Every part of a scene of strips, in the order the panel reports them, less what a step hides. */
export function stripsParts(scene: StripsScene, hidden: readonly string[]): StripsPart[] {
  const cuts = cutStrips(scene).map(cutButton);
  const buttons = cuts.length > 0 ? [...cuts, UNDO_CUT] : [];
  const options = (scene.options ?? []).map((o) => ({ id: `option-${o.id}`, option: o.id }));
  const gone = new Set([
    ...hiddenCuts(scene, hidden),
    ...hiddenNumbers(scene, hidden),
    ...hiddenBraces(scene, hidden),
    ...hiddenSection(
      null,
      options.map(({ id }) => id),
      hidden,
    ).members,
  ]);
  const all: StripsPart[] = [
    ...scene.strips.flatMap((strip): StripsPart[] => [
      { id: strip.id, of: "strip", strip: strip.id },
      ...piecesOf(scene, strip).map((id): StripsPart => ({ id, of: "piece", strip: strip.id })),
    ]),
    ...scene.braces.map((_, i): StripsPart => ({ id: bracePart(i), of: "brace", brace: i })),
    ...buttons.map((id): StripsPart => ({ id, of: "button" })),
    ...(scene.numbers ?? []).map(
      (n): StripsPart => ({ id: numberPart(n), of: "number", number: n }),
    ),
    ...options.map(({ id, option }): StripsPart => ({ id, of: "option", option })),
  ];
  return all.filter(({ id }) => !gone.has(id));
}
