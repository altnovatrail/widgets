// What a wall, a magic figure and a column share: places that hold a number, nothing or the "?" —
// in a column also a star or a letter, each a digit hidden —, in the order of their parts, and
// rules, each some places' numbers, each times its factor, adding up to a total — a brick less the
// two under it to 0, a line's circles to its sum, a column's digits with the tens carried to 0, one
// line less another where the scene has them equal to 0 —, or, in a product, some places' numbers a
// row of a table of times. The goals and the supposition read a figure by these alone.

/**
 * What a place holds: a number given, nothing — null —, or the "?"; in a column also "*", a star,
 * or a letter, each a digit to find.
 */
export type Holds = number | null | string;

/** A place of a figure: a brick, a circle, a cell or a carry, by its part, and what it holds. */
export interface Spot {
  readonly id: string;
  readonly holds: Holds;
  /**
   * The numbers it may hold, ascending, where not every number a figure's place holds: a digit of
   * a column, from 1 where it starts a row of two cells or more, or the tens a column carries.
   */
  readonly values?: readonly number[];
  /** Whether it is a carry place of a column, where no ten carried is written as nothing. */
  readonly carry?: boolean;
}

/**
 * A rule of a figure: its places' numbers, each times its factor, add up to its total; or, where it
 * has rows, they are, in the order of its terms, one of them.
 */
export interface Rule {
  /** The clue a step names it by: the brick above, the line, the column or a letter's cell. */
  readonly clue: string;
  /** Its places, by their index, each with its factor. */
  readonly terms: readonly { readonly at: number; readonly factor: number }[];
  readonly total: number;
  /** The brick above, whose rule a try keeps only where it is to fill; null for any other. */
  readonly head: number | null;
  /**
   * The other line, by its part, of a rule that holds two lines equal: the places both hold are
   * crossed out of it.
   */
  readonly against?: string;
  /** The numbers its places may hold together, each row in the order of the terms. */
  readonly rows?: readonly (readonly number[])[];
}

/** Whether a place is one to fill: empty, the "?", a star or a letter. */
export const toFill = (spot: { readonly holds: Holds }): boolean => typeof spot.holds !== "number";
