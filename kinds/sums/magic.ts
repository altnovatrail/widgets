// A magic figure: circles on lines, each line's numbers adding up to its sum. A triangle has six
// circles, three on each side, counted clockwise from the top corner, each corner on two sides; a
// cross has five, top, left, middle, right and bottom, its row and its column sharing the middle.
// A circle holds a number, nothing, or the "?", as a brick does, and is the part `slot-<n>`.

/** The figures, each with its count of circles and its lines, each line's circles counted from 1. */
export const shapes = {
  triangle: {
    slots: 6,
    lines: [
      ["right", [1, 2, 3]],
      ["bottom", [3, 4, 5]],
      ["left", [5, 6, 1]],
    ],
  },
  cross: {
    slots: 5,
    lines: [
      ["row", [2, 3, 4]],
      ["column", [1, 3, 5]],
    ],
  },
} as const satisfies Record<
  string,
  { slots: number; lines: readonly (readonly [string, readonly number[]])[] }
>;

export type Shape = keyof typeof shapes;

export const shapeNames = Object.keys(shapes) as Shape[];

/** The most circles of a figure and on a line. */
export const maxSlots = 6;
export const lineSlots = 3;

/** A circle's part, by its place clockwise from the top corner, or on a cross from the top. */
export const slotPart = (slot: number): string => `slot-${slot}`;

/** A line's part, the band along its circles, and its tag's, where the scene gives each its sum. */
export const linePart = (line: string): string => `line-${line}`;
export const tagPart = (line: string): string => `sum-${line}`;

/** A line of a figure as a scene reads it. */
export interface Line {
  readonly name: string;
  readonly id: string;
  /** Its circles, by their index among the figure's, in the line's order. */
  readonly slots: readonly number[];
  readonly sum: number;
  /** Its tag's part where the scene gives each line its own sum, else null. */
  readonly tag: string | null;
}
