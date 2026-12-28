// The parts of a scene of percents, each with its ID: a strip by its place from the first,
// "strip-1", and a part of its cut from the left, "strip-1-2"; the number of a strip, "number-1",
// told, found or asked; a change with its percent, "change-1"; the place of the number the goal asks
// of a change or of a part, "asked"; the buttons that cut the strip of now, "divide-5", move a part
// of it, "shift", and take the last move back, "undo"; an option, "option-648". They follow the
// scene alone: a strip no move has laid yet, its parts and the parts of a cut not made are parts the
// panel lays none of then. A step may hide a button, "undo" once every other one is, a number, the
// place of the number asked and an option.
import { hiddenSection } from "../hidden.js";
import { intos, type PercentScene } from "./percent.js";
import { ASKED_PART } from "./ratioParts.js";

export type PercentPart =
  | { readonly id: string; readonly of: "strip"; readonly strip: string }
  | { readonly id: string; readonly of: "piece"; readonly strip: string }
  | { readonly id: string; readonly of: "change"; readonly change: number }
  | { readonly id: string; readonly of: "number" }
  | { readonly id: string; readonly of: "button" }
  | { readonly id: string; readonly of: "option"; readonly option: string };

/** The part of a strip, of its number and of a change by their places from 1. */
export const wholePart = (strip: number): string => `strip-${strip}`;
export const wholePiece = (strip: number, n: number): string => `strip-${strip}-${n}`;
export const countPart = (strip: number): string => `number-${strip}`;
export const turnPart = (change: number): string => `change-${change}`;
export const dividePart = (into: number): string => `divide-${into}`;
export const SHIFT_PART = "shift";
export const UNDO_SHIFT = "undo";

const buttons = [...intos.map(dividePart), SHIFT_PART];

/** The buttons a step hides, by their parts, "undo" among them where every one goes. */
export function hiddenDivides(hidden: readonly string[]): ReadonlySet<string> {
  const { whole, members } = hiddenSection(null, buttons, hidden);
  return whole ? new Set([...members, UNDO_SHIFT]) : members;
}

/** The strips whose number the panel writes, by their places: told, found or asked. */
export const numbered = ({ told, found, goal }: PercentScene): number[] =>
  [told, ...found, ...(goal?.of === "strip" ? [goal.at] : [])].sort((a, b) => a - b);

/** Whether the goal asks a number that stands under a strip: a change's, or one part's. */
export const asksUnder = ({ goal }: PercentScene): boolean => goal !== null && goal.of !== "strip";

/** Every part of a scene of percents, in the order the panel reports them, less what a step hides. */
export function percentParts(scene: PercentScene, hidden: readonly string[]): PercentPart[] {
  const strips = scene.numbers.map((_, i) => i + 1);
  const options = (scene.options ?? []).map((o) => ({ id: `option-${o.id}`, option: o.id }));
  const gone = new Set([
    ...hiddenDivides(hidden),
    ...hidden.filter((id) => id === ASKED_PART || id.startsWith("number-")),
    ...hiddenSection(
      null,
      options.map(({ id }) => id),
      hidden,
    ).members,
  ]);
  const all: PercentPart[] = [
    ...strips.flatMap((strip): PercentPart[] => [
      { id: wholePart(strip), of: "strip", strip: wholePart(strip) },
      ...(strip <= scene.changes.length
        ? Array.from(
            { length: Math.max(...intos) },
            (_, i): PercentPart => ({
              id: wholePiece(strip, i + 1),
              of: "piece",
              strip: wholePart(strip),
            }),
          )
        : []),
    ]),
    ...scene.changes.map(
      (_, i): PercentPart => ({ id: turnPart(i + 1), of: "change", change: i + 1 }),
    ),
    ...numbered(scene).map((strip): PercentPart => ({ id: countPart(strip), of: "number" })),
    ...(asksUnder(scene) ? [{ id: ASKED_PART, of: "number" } as const] : []),
    ...(scene.divides ? [...buttons, UNDO_SHIFT] : []).map(
      (id): PercentPart => ({ id, of: "button" }),
    ),
    ...options.map(({ id, option }): PercentPart => ({ id, of: "option", option })),
  ];
  return all.filter(({ id }) => !gone.has(id));
}
