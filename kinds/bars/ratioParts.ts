// The parts of a scene of a ratio, each with its ID: a row, "before", with its ratio; the strip of
// one of the two in a row, "before-red"; what came, went or passed over, "change"; the place of the
// number the goal asks, "asked"; a button that cuts every part of a row, "split-before-2"; an option,
// "option-80". They follow the scene alone. A step may hide a button, every one of a row once each
// is named, an option, the change and the place of the number asked.
import { hiddenSection } from "../hidden.js";
import { type RatioScene, type Row, rows, splitsOf } from "./ratio.js";

export type RatioPart =
  | { readonly id: string; readonly of: "ratio-row"; readonly row: Row }
  | { readonly id: string; readonly of: "ratio-strip"; readonly row: Row; readonly side: 0 | 1 }
  | { readonly id: string; readonly of: "number" }
  | { readonly id: string; readonly of: "button" }
  | { readonly id: string; readonly of: "option"; readonly option: string };

/** The part of the strip of one of the two in a row, by its ID. */
export const sidePart = (row: Row, side: string): string => `${row}-${side}`;
export const splitPart = (row: Row, into: number): string => `split-${row}-${into}`;
export const CHANGE_PART = "change";
/** The place of the number a goal asks, on a scene of a ratio and on one of percents. */
export const ASKED_PART = "asked";

/** The buttons of a row that a step hides, by their parts: every one where each is named. */
export const hiddenSplits = (
  scene: RatioScene,
  row: Row,
  hidden: readonly string[],
): ReadonlySet<string> =>
  hiddenSection(
    null,
    splitsOf(scene, row).map((into) => splitPart(row, into)),
    hidden,
  ).members;

/** Every part of a scene of a ratio, in the order the panel reports them, less what a step hides. */
export function ratioParts(scene: RatioScene, hidden: readonly string[]): RatioPart[] {
  const options = (scene.options ?? []).map((o) => ({ id: `option-${o.id}`, option: o.id }));
  const gone = hiddenSection(
    null,
    options.map(({ id }) => id),
    hidden,
  ).members;
  const numbers = [CHANGE_PART, ...(scene.goal === null ? [] : [ASKED_PART])];
  return [
    ...rows.flatMap((row): RatioPart[] => [
      { id: row, of: "ratio-row", row },
      ...scene.sides.map(
        ({ id }, i): RatioPart => ({
          id: sidePart(row, id),
          of: "ratio-strip",
          row,
          side: i as 0 | 1,
        }),
      ),
    ]),
    ...numbers.filter((id) => !hidden.includes(id)).map((id): RatioPart => ({ id, of: "number" })),
    ...rows.flatMap((row): RatioPart[] => {
      if (!scene.cuts) return [];
      const none = hiddenSplits(scene, row, hidden);
      return splitsOf(scene, row)
        .map((into) => splitPart(row, into))
        .filter((id) => !none.has(id))
        .map((id) => ({ id, of: "button" }));
    }),
    ...options
      .filter(({ id }) => !gone.has(id))
      .map(({ id, option }): RatioPart => ({ id, of: "option", option })),
  ];
}
