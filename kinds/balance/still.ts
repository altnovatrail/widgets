// What a log of weighings leaves of things alike, one of them of another weight: which of them can
// still be the one and lighter than the rest, and which can still be the one and heavier. Where the
// scene says which way the one differs a thing has that one answer; where nobody knows, each thing has
// two of its own, and a weighing may take one of them and leave the other: a tilt leaves the things of
// the lower pan heavier alone and those of the higher lighter alone, and a level balance clears both.
import type { Alike, Weighing } from "./alike.js";

/** The things that can still be the one, by their places from 1: lighter than the rest, or heavier. */
export interface Still {
  readonly light: readonly number[];
  readonly heavy: readonly number[];
}

/** What a weighing leaves of what could be before it. */
function after({ light, heavy }: Still, w: Weighing): Still {
  if (w.tilt === "level") {
    const beside = (n: number) => !w.left.includes(n) && !w.right.includes(n);
    return { light: light.filter(beside), heavy: heavy.filter(beside) };
  }
  const [lower, higher] = w.tilt === "left" ? [w.left, w.right] : [w.right, w.left];
  return {
    light: light.filter((n) => higher.includes(n)),
    heavy: heavy.filter((n) => lower.includes(n)),
  };
}

/** What can still be after the weighings of a log. */
export function stillOf(
  { letters, odd }: Pick<Alike, "letters" | "odd">,
  log: readonly Weighing[],
): Still {
  const all = letters.map((_, i) => i + 1);
  const start: Still = {
    light: odd === "heavier" ? [] : all,
    heavy: odd === "lighter" ? [] : all,
  };
  return log.reduce((still, weighing) => after(still, weighing), start);
}

/** The things that can still be the one, whichever way it differs, in order. */
export const possibleIn = ({ light, heavy }: Still): readonly number[] =>
  [...new Set([...light, ...heavy])].sort((a, b) => a - b);

/** Whether the weighings tell that the one is lighter, or that it is heavier. */
export const kindTold = ({ light, heavy }: Still): boolean =>
  light.length === 0 || heavy.length === 0;

/** Whether the weighings tell both: which thing is the one, and that it is lighter, or heavier. */
export const bothTold = ({ light, heavy }: Still): boolean => light.length + heavy.length === 1;

/** The things by what each can still be: lighter alone, heavier alone, either, or cleared of both. */
export interface Classes {
  readonly light: readonly number[];
  readonly heavy: readonly number[];
  readonly both: readonly number[];
  readonly cleared: readonly number[];
}

/** Every thing in its class, each class in the order of the letters. */
export function classesOf(alike: Pick<Alike, "letters" | "odd">, log: readonly Weighing[]) {
  const { light, heavy } = stillOf(alike, log);
  const all = alike.letters.map((_, i) => i + 1);
  const pick = (isLight: boolean, isHeavy: boolean) =>
    all.filter((n) => light.includes(n) === isLight && heavy.includes(n) === isHeavy);
  const classes: Classes = {
    light: pick(true, false),
    heavy: pick(false, true),
    both: pick(true, true),
    cleared: pick(false, false),
  };
  return classes;
}
