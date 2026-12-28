// The short sides of a plane figure drawn to scale as a learner says them: a side of the figure's
// part, or of the figure where the scene names none, and how many of the short ones it is, a number
// of the box. A side is a whole count of the shortest, as the reading of a scene that plays measure
// holds, so each side has one number that is right, and their sum goes all round.
import { isObject } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import type { Plane } from "./plane.js";
import { measuredSides, namedSides, shortsOf } from "./scaled.js";
import type { Scene } from "./scene.js";

/** How many short sides a side is, one for each side measured in order; null where none is said. */
export type Measures = readonly (number | null)[];

type Ground = Pick<Scene, "plane" | "box" | "plays" | "sideNumbers">;

/** The numbers of the box said of sides: those the operation lists, or every one. */
export const numbersOf = (scene: Pick<Scene, "box" | "sideNumbers">): readonly number[] =>
  scene.sideNumbers ?? scene.box;

/**
 * What the sides round the part, or the figure, are in short ones; null where one is no whole
 * count.
 */
export const roundShorts = (plane: Plane): readonly number[] | null =>
  shortsOf(measuredSides(plane));

/**
 * The numbers a state holds said, one for each side; from outside the kind what is no number of the
 * box counts as none.
 */
export function measuresOf(scene: Ground, value: unknown): Measures {
  if (scene.plane === null || !scene.plays.has("measure")) return [];
  return measuredSides(scene.plane).map((_, i) => {
    const shorts: unknown = Array.isArray(value) ? value[i] : null;
    return numbersOf(scene).includes(shorts as number) ? (shorts as number) : null;
  });
}

/**
 * The numbers after a side is said, `{side, shorts}`, by its part: in place of the one said there,
 * and the very number said there let go. Or the code of its refusal: a move of another form,
 * not-a-move, what is no side of the figure, no-side, a side the part has not, not-in-part, and a
 * number the box lacks, not-in-box, or one it holds as an answer alone, an-answer.
 */
export function measure(scene: Ground, held: Measures, value: unknown): Measures | string {
  if (!isObject(value) || Object.keys(value).length !== 2) return "not-a-move";
  if (!Object.hasOwn(value, "side") || !Object.hasOwn(value, "shorts")) return "not-a-move";
  const { side, shorts } = value;
  // A scene plays measure on a plane figure alone, as it is read.
  const plane = scene.plane as Plane;
  const at = measuredSides(plane).findIndex((one) => one.id === side);
  if (at === -1) return isSide(plane, side) ? "not-in-part" : "no-side";
  if (!numbersOf(scene).includes(shorts as number)) {
    return scene.box.includes(shorts as number) ? "an-answer" : "not-in-box";
  }
  return held.map((one, i) => (i !== at ? one : one === shorts ? null : (shorts as number)));
}

/** Whether a value names a side of the figure by its part, on its edge or inside it. */
const isSide = (plane: Plane, value: unknown): boolean =>
  namedSides(plane).some((side) => side.id === value);

/** Whether every side is said by the short ones it is. */
export function allMeasured(scene: Ground, held: Measures): boolean {
  const shorts = scene.plane === null ? null : roundShorts(scene.plane);
  return shorts !== null && held.length > 0 && held.every((one, i) => one === shorts[i]);
}

/**
 * The first side in order not said by the short ones it is, with its number, which the solver says.
 */
export function nextMeasure(
  scene: Ground,
  held: Measures,
): { readonly side: string; readonly shorts: number } | undefined {
  const shorts = scene.plane === null ? null : roundShorts(scene.plane);
  const at = held.findIndex((one, i) => one !== shorts?.[i]);
  if (at === -1 || shorts === null) return undefined;
  const side = measuredSides(scene.plane as Plane)[at] as { readonly id: string };
  return { side: side.id, shorts: shorts[at] as number };
}

/**
 * Why a scene that plays measure could never have every side said: its box lacks a number one is.
 */
export function unmeasuredOf(scene: Ground): SceneError | undefined {
  if (scene.plane === null || !scene.plays.has("measure")) return undefined;
  const stray = scene.sideNumbers?.find((number) => !scene.box.includes(number));
  if (stray !== undefined) {
    return {
      path: "/operations/measure/shorts",
      message: `numbers of the box: it holds no ${stray}`,
    };
  }
  const numbers = numbersOf(scene);
  const lacking = roundShorts(scene.plane)?.find((shorts) => !numbers.includes(shorts));
  return lacking === undefined
    ? undefined
    : {
        path: "/box",
        message: `a box that holds how many short sides each side is: one is ${lacking}`,
      };
}
