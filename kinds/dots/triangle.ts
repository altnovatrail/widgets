// A triangle on the base of a rectangle, its top on the side across, a scene of dots: the height
// drawn from the top, by a button or from the start, cuts the rectangle in two and each of them in halves, so the triangle is half
// the rectangle wherever along its side the top stands. Two of one base and one height stand side by
// side, each in a rectangle of its own. Every area is told by the lengths, and one that is no whole
// number is refused where a goal asks it.
import { array, integer, object, pointer, string } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import { type FigureColor, readFigureColor } from "./bands.js";
import { sheetUnit } from "./sheet.js";

/** The greatest base or height, and the greatest area of the rectangle, which a box may hold. */
export const maxTriangle = 1_000;
export const maxTriangleArea = 10_000;

/** The most triangles side by side, and the longest base along which a top slides. */
export const maxTops = 2;
export const maxSlide = 24;

/** The areas of the picture a goal may ask, but the triangle's own, which it names by nothing. */
export const triangleParts = ["rectangle", "left", "right", "left-half", "right-half"] as const;
export type TrianglePart = (typeof triangleParts)[number];

export interface Triangle {
  readonly base: number;
  readonly height: number;
  /** Where each triangle's top stands along its side, from the left. */
  readonly tops: readonly number[];
  readonly unit: string | null;
  /** The colour the triangles are painted in; null where the scene names none. */
  readonly color: FigureColor | null;
  /** Whether each height stands from the start, dashed, as a line the statement speaks of. */
  readonly dashed: boolean;
}

/** The part of a triangle by its number, of its rectangle, of the height drawn from its top and of the button that draws it. */
export const trianglePart = (number: number): string => `triangle-${number}`;
export const rectanglePart = (number: number): string => `rectangle-${number}`;
/** A place of a side across at which the top that slides may stop, by how far it is from the left. */
export const topPart = (at: number): string => `top:${at}`;
export const HEIGHT_PART = "height";
export const HEIGHT_BUTTON = "button-height";

/**
 * A triangle read from a scene; undefined with its errors added where the schema refuses it, and
 * where a top stands off its side, two tops at one place, the rectangle is too tall or too long to
 * be read on a phone, or its area is past a box.
 */
export function readTriangle(value: unknown, errors: SceneError[]): Triangle | undefined {
  const members = object(
    value,
    "/triangle",
    errors,
    ["base", "height", "tops"],
    ["unit", "color", "dashed"],
  );
  if (members === undefined) return undefined;
  const base = integer(members.base, "/triangle/base", errors, 1, maxTriangle);
  const height = integer(members.height, "/triangle/height", errors, 1, maxTriangle);
  const items = array(members.tops, "/triangle/tops", errors, 1, maxTops);
  const unit = Object.hasOwn(members, "unit")
    ? string(
        members.unit,
        "/triangle/unit",
        errors,
        new RegExp(sheetUnit),
        "a unit of 1 to 4 letters",
      )
    : null;
  const color = readFigureColor(members, "/triangle", errors);
  const dashed = Object.hasOwn(members, "dashed");
  if (dashed && members.dashed !== true) {
    errors.push({ path: "/triangle/dashed", message: "true, or left out" });
    return undefined;
  }
  if (
    base === undefined ||
    height === undefined ||
    items === undefined ||
    unit === undefined ||
    color === undefined
  ) {
    return undefined;
  }
  const tops: number[] = [];
  for (const [i, item] of items.entries()) {
    const top = integer(item, pointer("/triangle/tops", i), errors, 0, base);
    if (top === undefined) return undefined;
    if (tops.includes(top)) {
      errors.push({ path: pointer("/triangle/tops", i), message: "a top at a place of its own" });
      return undefined;
    }
    tops.push(top);
  }
  const message =
    2 * height > 3 * base || base > 4 * height
      ? "a height from a quarter of the base to one and a half of it"
      : base * height > maxTriangleArea
        ? `a rectangle of at most ${maxTriangleArea}`
        : undefined;
  if (message === undefined) return { base, height, tops, unit, color, dashed };
  errors.push({ path: "/triangle", message });
  return undefined;
}

/** The area asked: of the triangle, by no member, or of what `of` names. */
export function readTriangleArea(
  value: unknown,
  errors: SceneError[],
): TrianglePart | "triangle" | undefined {
  const members = object(value, "/goal/area", errors, [], ["of"]);
  if (members === undefined) return undefined;
  if (!Object.hasOwn(members, "of")) return "triangle";
  const of = triangleParts.find((one) => one === members.of);
  if (of === undefined) {
    const names = triangleParts.map((one) => `"${one}"`).join(", ");
    errors.push({ path: "/goal/area/of", message: `one of ${names}, or none of the triangle` });
  }
  return of;
}

/** Twice the area of a part of the picture, whose top stands at a place: always a whole number. */
export function twiceOf(
  { base, height }: Pick<Triangle, "base" | "height">,
  top: number,
  of: TrianglePart | "triangle",
): number {
  if (of === "triangle") return base * height;
  if (of === "rectangle") return 2 * base * height;
  const wide = of.startsWith("left") ? top : base - top;
  return (of.endsWith("half") ? 1 : 2) * wide * height;
}

/**
 * The area asked with its witness; undefined with its error added where it is asked of one side of
 * two triangles or of a top that slides, is nothing, or is no whole number.
 */
export function triangleAnswer(
  triangle: Triangle,
  of: TrianglePart | "triangle",
  slides: boolean,
  errors: SceneError[],
): { readonly value: number; readonly witness: { readonly [member: string]: Json } } | undefined {
  const refused = (message: string) => {
    errors.push({ path: "/goal/area", message });
    return undefined;
  };
  const sided = of !== "triangle" && of !== "rectangle";
  if (sided && triangle.tops.length > 1)
    return refused("one triangle, whose left and right it asks");
  if (sided && slides) return refused("a top that stays: slid, it changes the left and the right");
  const [top] = triangle.tops as [number];
  const twice = twiceOf(triangle, top, of);
  if (twice === 0) return refused("a side of the height with an area: the top stands at its end");
  if (twice % 2 === 1) return refused(`a whole number: it comes to ${(twice - 1) / 2} and a half`);
  const { base, height } = triangle;
  const sides = ["left", "right"].map((side) => twiceOf(triangle, top, side as TrianglePart) / 2);
  return {
    value: twice / 2,
    witness: {
      rectangle: base * height,
      ...(triangle.tops.length === 1 && !slides ? { sides } : {}),
    },
  };
}

/** Where the top of a state stands: the state's where it is a place of the base, else the scene's. */
export const topAt = (triangle: Triangle, value: unknown): number =>
  typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= triangle.base
    ? value
    : (triangle.tops[0] as number);
