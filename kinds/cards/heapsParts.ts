// The parts of a scene of heaps, each with its ID: a card where it stands at the start, "card-18";
// the place under it, "under-18", and each prime there, "prime-18-3", the same prime again
// "prime-18-3-2"; a heap, "heap-1", and what it makes, "made-1". They follow the scene alone. What
// comes with the state is the panel's alone: a card laid in a heap, "laid-18", and, where a fork
// supposes the card that goes, a prime no heap shares, "lone-3", or the sum of the rest, "total". A
// step may hide the heaps, with all that lies in them.
import { type HeapsScene, heapCard, primesOf } from "./heaps.js";
import { type ModePart, without } from "./modeForms.js";

export type HeapsPart = ModePart & {
  readonly of: "card" | "under" | "prime" | "heap" | "made";
};

export const underPart = (card: number): string => `under-${card}`;
/** The parts of the primes under a card, from the least, one prime's told apart by their places. */
export const primeParts = (card: number): readonly string[] =>
  primesOf(card).map((prime, i, all) => {
    const before = i - all.indexOf(prime);
    return `prime-${card}-${prime}${before === 0 ? "" : `-${before + 1}`}`;
  });
/** The part of a heap by its place from 1, and of what it makes. */
export const heapPart = (n: number): string => `heap-${n}`;
export const madePart = (n: number): string => `made-${n}`;
export const laidPart = (card: number): string => `laid-${card}`;
export const lonePart = (prime: number): string => `lone-${prime}`;
export const TOTAL_PART = "total";

const heapParts = ({ shares }: Pick<HeapsScene, "shares">): readonly string[] =>
  shares.map((_, i) => heapPart(i + 1));

/** Whether a step hides the heaps: every one or none, for a card may be laid in any. */
export const hidesHeaps = (scene: Pick<HeapsScene, "shares">, hidden: readonly string[]): boolean =>
  heapParts(scene).every((id) => hidden.includes(id));

/** Every part of a scene of heaps, in the order the panel reports them, less what a step hides. */
export function heapsParts(scene: HeapsScene, hidden: readonly string[]): HeapsPart[] {
  const { numbers, by, shares, under } = scene;
  const all: HeapsPart[] = [
    ...numbers.map((n) => ({ id: heapCard(n), of: "card" }) as const),
    ...(under
      ? numbers.flatMap((n): HeapsPart[] => [
          { id: underPart(n), of: "under" },
          ...(by === "product" ? primeParts(n).map((id) => ({ id, of: "prime" }) as const) : []),
        ])
      : []),
    ...shares.flatMap((_, i): HeapsPart[] => [
      { id: heapPart(i + 1), of: "heap" },
      { id: madePart(i + 1), of: "made" },
    ]),
  ];
  if (!hidesHeaps(scene, hidden)) return all;
  const named = heapParts(scene);
  return without(all, hidden, named, ({ of }) => (of === "made" ? (named[0] ?? null) : null));
}
