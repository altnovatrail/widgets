// A place of a figure of a scene of dots, [x, y] on the scene's whole numbers: read from a scene,
// and held to another. A plane figure, a rectangle inside it and a figure on squared paper take
// their corners by it.
import { array, integer, pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { maxCoordinate, type Place } from "./pieces.js";

/** Whether two corners stand at one place. */
export const samePlace = (a: Place, b: Place): boolean => a.x === b.x && a.y === b.y;

/** The greatest place a corner may stand at. */
const farthest = { x: maxCoordinate, y: maxCoordinate } as const;

/** A corner's place, [x, y], each no more than the greatest given. */
export function readPlace(
  value: unknown,
  at: string,
  errors: SceneError[],
  most: { readonly x: number; readonly y: number } = farthest,
): Place | undefined {
  const pair = array(value, at, errors, 2, 2);
  if (pair === undefined) return undefined;
  const x = integer(pair[0], pointer(at, 0), errors, 0, most.x);
  const y = integer(pair[1], pointer(at, 1), errors, 0, most.y);
  return x === undefined || y === undefined ? undefined : { x, y };
}

/** The part of a side of a plane figure by its number, and of one inside it by its own. */
export const edgePart = (side: number): string => `side-${side}`;
export const innerPart = (side: number): string => `inner-${side}`;
