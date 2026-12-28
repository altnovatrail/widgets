// The parts of a scene of points, each with its ID: a kind of heads, "hit", its name with what one
// brings and the row of its heads; a head of it by its place from the left, "hit-1", those of the
// second kind the ones swapped; a covered head, "head-1"; the points of all the heads now, "sum",
// and the total told, "total"; where the scene tells by how many the points of one kind pass the
// other's, the points of each kind now, "sum-hen", and that number, "total"; an option, "option-9". They follow the scene alone: a head of a kind
// the state does not hold is a part the panel lays none of then. A step may hide an option, every
// one once each is named, the points now and the total.
import { hiddenSection } from "../hidden.js";
import { mostSwapped, type PointsScene } from "./points.js";

export type PointsPart =
  | { readonly id: string; readonly of: "kind"; readonly kind: string }
  | { readonly id: string; readonly of: "head"; readonly kind: string | null }
  | { readonly id: string; readonly of: "number" }
  | { readonly id: string; readonly of: "option"; readonly option: string };

/** The part of a head of a kind by its place from 1, and of a covered one. */
export const headPart = (kind: string, n: number): string => `${kind}-${n}`;
export const COVERED = "head";
export const SUM_PART = "sum";
export const TOTAL_PART = "total";
/** The part of the points now of the heads of one kind. */
export const kindSum = (kind: string): string => `${SUM_PART}-${kind}`;

/** Every part of a scene of points, in the order the panel reports them, less what a step hides. */
export function pointsParts(scene: PointsScene, hidden: readonly string[]): PointsPart[] {
  const { kinds, kept, free, covered } = scene;
  const most = covered ? [0, 0] : [free, scene.swap ? mostSwapped(scene) : 0];
  const heads = (kind: string | null, count: number): PointsPart[] =>
    Array.from({ length: count }, (_, i) => ({
      id: headPart(kind ?? COVERED, i + 1),
      of: "head",
      kind,
    }));
  const options = (scene.options ?? []).map((o) => ({ id: `option-${o.id}`, option: o.id }));
  const gone = hiddenSection(
    null,
    options.map(({ id }) => id),
    hidden,
  ).members;
  const sums = scene.apart === null ? [SUM_PART] : kinds.map(({ id }) => kindSum(id));
  const told = scene.total !== null || scene.apart !== null;
  const numbers = [...(scene.sum ? sums : []), ...(told ? [TOTAL_PART] : [])];
  return [
    ...kinds.flatMap(({ id }, i): PointsPart[] => [
      { id, of: "kind", kind: id },
      ...heads(id, most[i] as number),
    ]),
    ...(covered ? heads(null, free) : []),
    ...(kept === null
      ? []
      : [{ id: kept.id, of: "kind", kind: kept.id } as const, ...heads(kept.id, kept.count)]),
    ...numbers.filter((id) => !hidden.includes(id)).map((id): PointsPart => ({ id, of: "number" })),
    ...options
      .filter(({ id }) => !gone.has(id))
      .map(({ id, option }): PointsPart => ({ id, of: "option", option })),
  ];
}
