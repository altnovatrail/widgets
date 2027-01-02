// The rules of beads of three colours: a move takes one bead of each of two colours and puts so many
// of the third in their place, one or two. So a gap between two colours stays as it was, or changes
// by the three that one goes down and the other up where two come, by two where one does; and its
// rest by that number tells which colour can ever be alone. What a state says is how many there are
// of each colour, in the scene's order.
import type { Color } from "../line/things.js";

/** How many of the third colour a move puts for the two it takes. */
export const gifts = [1, 2] as const;
export type Gift = (typeof gifts)[number];

/** How many beads there are of each of the three colours. */
export type Counts = readonly number[];

/** Two of the three colours, by their places in the scene. */
export type Two = readonly [number, number];

/** The gaps between the colours, by the two each stands between: the parts gap-1, gap-2 and gap-3. */
export const gaps: readonly Two[] = [
  [0, 1],
  [1, 2],
  [0, 2],
];

export interface Counters {
  /** The colours from the left, each once, with how many beads it has at first. */
  readonly colors: readonly { readonly color: Color; readonly count: number }[];
  readonly gives: Gift;
}

/** How many of one colour there are more than of another. */
export const gapOf = (counts: Counts, [a, b]: Two): number =>
  Math.abs((counts[a] as number) - (counts[b] as number));

/** By what a move changes a gap, if it changes it at all: what a gap is shared by for its rest. */
export const stepOf = (gives: Gift): number => gives + 1;

/** What is left over of a gap shared by what a move changes it by. */
export const restOf = (counts: Counts, two: Two, gives: Gift): number =>
  gapOf(counts, two) % stepOf(gives);

/**
 * The beads after a move, or why it is none: same-color, two of one colour; none-left, a colour with
 * no bead.
 */
export function change(counts: Counts, [a, b]: Two, gives: Gift): Counts | string {
  if (a === b) return "same-color";
  if (counts[a] === 0 || counts[b] === 0) return "none-left";
  return counts.map((n, i) => (i === a || i === b ? n - 1 : n + gives));
}

/** The colour alone among the beads, by its place; undefined while two or more are there. */
export function aloneIn(counts: Counts): number | undefined {
  const there = counts.flatMap((n, i) => (n > 0 ? [i] : []));
  return there.length === 1 ? there[0] : undefined;
}

/** The colours that can be alone, by their places, each with the shortest way of moves to it. */
export function alones(from: Counts, gives: Gift): ReadonlyMap<number, readonly Two[]> {
  const found = new Map<number, readonly Two[]>();
  const seen = new Set([from.join(" ")]);
  let now: readonly { readonly at: Counts; readonly way: readonly Two[] }[] = [
    { at: from, way: [] },
  ];
  while (now.length > 0) {
    const next: { at: Counts; way: readonly Two[] }[] = [];
    for (const { at, way } of now) {
      const alone = aloneIn(at);
      if (alone !== undefined && !found.has(alone)) found.set(alone, way);
      for (const two of gaps) {
        const after = change(at, two, gives);
        if (typeof after === "string" || seen.has(after.join(" "))) continue;
        seen.add(after.join(" "));
        next.push({ at: after, way: [...way, two] });
      }
    }
    now = next;
  }
  return found;
}
