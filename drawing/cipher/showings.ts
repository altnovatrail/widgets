// The solver's showings on the panel of cipher, worked out with no DOM from what the layer reads off
// the scene: the lookup, each code of the note and each letter of the word ringed in the solver's
// green with the lines of the key it stands in, a badge of the pair's number on each, one pair or
// all; and the answer, under each code its line's letter and under each letter its line's code,
// faded in the green, the word or strip of the row of options that answers framed, and the count of signs
// said on the word. A showing reads the scene, never the state, so it covers what the learner put
// in a slot. The parts under a showing say it.

import { constraintsLimit } from "../../cores/constraints.js";
import type { Scene } from "../../kinds/cipher/scene.js";
import { answer, type Lookup, lookups } from "../../kinds/cipher/showings.js";
import { BADGE, badgeOf } from "../badge.js";
import type { Box } from "../frame.js";
import type { Drawn } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import type { Mark } from "../solver.js";
import type { LaidLine, Layout } from "./layout.js";
import { type Language, said } from "./text.js";

/** A pair of the lookup: a code or a letter, the lines it is, and its number from 1. */
export interface Pair extends Lookup {
  readonly n: number;
}

/**
 * What the tutor shows: the pairs of the lookup, in order; the line laid under each code or letter,
 * by their parts; the things among the options framed; and the count of signs, or null. Each is empty
 * where a showing lays none.
 */
export interface Showing {
  readonly pairs: readonly Pair[];
  readonly laid: ReadonlyMap<string, string>;
  readonly framed: readonly string[];
  readonly count: number | null;
}

const NOTHING: Showing = { pairs: [], laid: new Map(), framed: [], count: null };

/**
 * The lookup: every pair, or the one of the code or letter named. Refused on a scene with neither a
 * note nor a word, `no-message`; where the solver reads no pair, `no-lookup`; on a part no pair has,
 * `no-pair`. The core is held to its one limit of work, or to the one given.
 */
export function lookupShown(
  scene: Scene,
  at?: string,
  workLimit = constraintsLimit,
): Showing | string {
  const found = lookups(scene, workLimit);
  if (found === null) return "no-message";
  if (found.length === 0) return "no-lookup";
  const pairs = found.map((pair, i) => ({ ...pair, n: i + 1 }));
  const shown = at === undefined ? pairs : pairs.filter((pair) => pair.at === at);
  if (shown.length === 0) return "no-pair";
  return { ...NOTHING, pairs: shown };
}

/**
 * The answer: each line one code or letter is, laid under it; the thing that answers framed; the
 * count of `length`. Refused on a scene with neither a note nor a word, `no-message`; where it
 * settles nothing to show, `no-answer`. The core is held to its one limit of work, or to the one
 * given.
 */
export function answerShown(scene: Scene, workLimit = constraintsLimit): Showing | string {
  const shown = answer(scene, workLimit);
  if (shown === null) return "no-message";
  if (shown.laid.length === 0 && shown.framed === null && shown.count === null) return "no-answer";
  return {
    ...NOTHING,
    laid: new Map(shown.laid.map(({ at, line }) => [at, line] as const)),
    framed: shown.framed === null ? [] : [shown.framed],
    count: shown.count,
  };
}

/**
 * Two showings of one version together: the pairs of both by their numbers, the later's in place of
 * the same one before; the lines laid by both; each thing framed once; the later's count, or the
 * earlier's.
 */
export function joined(before: Showing, showing: Showing): Showing {
  const pairs = new Map([...before.pairs, ...showing.pairs].map((pair) => [pair.n, pair]));
  return {
    pairs: [...pairs.values()].sort((a, b) => a.n - b.n),
    laid: new Map([...before.laid, ...showing.laid]),
    framed: [...new Set([...before.framed, ...showing.framed])],
    count: showing.count ?? before.count,
  };
}

/**
 * Whether a showing's answer lays a letter under a code of the note: there it covers a fork's
 * supposition, whose faded codes and ring the panel then lays no more.
 */
export const covers = (showing: Showing | undefined): boolean =>
  showing !== undefined && [...showing.laid.keys()].some((at) => at.startsWith("note-"));

/**
 * A line of the key up to its value's cell — its code and its "=" —, where a badge leaves the
 * value the child reads in sight.
 */
const codeSide = (line: LaidLine): Box => ({ ...line.box, width: line.cell.x - line.box.x });

/** The numbers of the pairs each line stands in, by the line's part, in order. */
function linesOf(pairs: readonly Pair[]): ReadonlyMap<string, readonly number[]> {
  const lines = new Map<string, number[]>();
  for (const pair of pairs) {
    for (const line of pair.lines) lines.set(line, [...(lines.get(line) ?? []), pair.n]);
  }
  return lines;
}

/**
 * What a showing lays over the state's figures: a badge with each pair's number at the top right of
 * its code or letter, and of each line it stands in, left of the line's value — a line in several
 * pairs gets their numbers together —; and its marks, each part of a pair ringed once, then each thing framed. The lines laid
 * under codes and letters are `shownFigures`', in place of what the state lays there.
 */
export function shownLaid(
  l: Layout,
  showing: Showing | undefined,
): { readonly figures: readonly Drawn[]; readonly marks: readonly Mark[] } {
  if (showing === undefined) return { figures: [], marks: [] };
  const boxes = new Map<string, Box>([
    ...l.codes.map((code) => [code.id, code.box] as const),
    ...l.letters.map((letter) => [letter.id, letter.box] as const),
    ...l.lines.map((line) => [line.id, codeSide(line)] as const),
  ]);
  const size = BADGE[l.device];
  const badge = (id: string, text: string): Drawn[] => {
    const box = boxes.get(id);
    return box === undefined ? [] : badgeOf(box, text, size);
  };
  const lines = linesOf(showing.pairs);
  const ringed = [...showing.pairs.map((pair) => pair.at), ...lines.keys()];
  return {
    figures: [
      ...showing.pairs.flatMap((pair) => badge(pair.at, String(pair.n))),
      ...[...lines].flatMap(([line, ns]) => badge(line, ns.join(","))),
    ],
    marks: [
      ...ringed.map((id) => ({ id, kind: "step" })),
      ...showing.framed.map((id) => ({ id, kind: "answer" })),
    ],
  };
}

/** The lines the answer lays, by the part of the code or letter, as the key's indexes. */
export function laidLines(showing: Showing | undefined): ReadonlyMap<string, number> {
  if (showing === undefined) return new Map();
  return new Map(
    [...showing.laid].map(([at, line]) => [at, Number(line.slice("key-".length)) - 1] as const),
  );
}

/**
 * The parts with what a showing says of each, after what the state says: a code or a letter its
 * pair and the lines it is, a line the pairs it stands in, a code or a letter what the answer lays
 * under it, a thing framed the answer, and the word the count. `under` names what a line lays
 * under a code or a letter: its value, or its code.
 */
export function shownSaid(
  parts: readonly StagePart[],
  showing: Showing | undefined,
  lang: Language,
  under: (at: string, line: number) => string,
): readonly StagePart[] {
  if (showing === undefined) return parts;
  const w = said(lang);
  const pairs = new Map(showing.pairs.map((pair) => [pair.at, pair] as const));
  const lines = linesOf(showing.pairs);
  const laid = laidLines(showing);
  const framed = new Set(showing.framed);
  const lineNumber = (line: string) => Number(line.slice("key-".length));
  return parts.map((part) => {
    const pair = pairs.get(part.id);
    const ns = lines.get(part.id);
    const line = laid.get(part.id);
    const says = [
      ...(pair === undefined ? [] : [w.pair(pair.n, pair.lines.map(lineNumber))]),
      ...(ns === undefined ? [] : [w.inPairs(ns)]),
      ...(line === undefined ? [] : [w.shown(under(part.id, line))]),
      ...(framed.has(part.id) ? [w.answer] : []),
      ...(part.id === "word" && showing.count !== null ? [w.count(showing.count)] : []),
    ].join(", ");
    if (says === "") return part;
    return { ...part, look: part.look === "" ? says : `${part.look}, ${says}` };
  });
}
