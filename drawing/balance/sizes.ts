// The sizes of the panel of balance on a phone and on an iPad, and the width a pan and a beam take by
// how many things a line of a pan holds. Nothing here names the DOM.
import type { Device } from "../cards/picture.js";

/** The sizes of the panel on a phone and on an iPad, in CSS px. */
export interface Sizes {
  /** A thing's side on a pan, the gap between two things, and a pan's room beside them. */
  readonly thing: number;
  readonly gap: number;
  readonly pad: number;
  /** A thing, its gap and the beam where a scene of moves lays many things or balances. */
  readonly small: { readonly thing: number; readonly gap: number; readonly beam: number };
  /** The beam from end to end, and the column a balance stands in where balances stand side by side. */
  readonly beam: number;
  readonly column: number;
  /** The least room beside a beam within its column, and between two columns. */
  readonly margin: number;
  readonly between: number;
  /** How far the lower pan hangs below the higher. */
  readonly drop: number;
  /** Between a pan's things and the beam above them, and the depth of a pan's dish. */
  readonly clear: number;
  readonly dish: number;
  /** The widths of the beam, of the post and of a string. */
  readonly beamWidth: number;
  readonly post: number;
  readonly string: number;
  /** The stand's foot under the pans, its number's type, and its room above the foot. */
  readonly foot: { readonly width: number; readonly height: number; readonly gap: number };
  readonly number: number;
  /** The panel's room above, beside and below, and between its sections. */
  readonly top: number;
  readonly side: number;
  readonly bottom: number;
  readonly section: number;
  readonly option: {
    readonly height: number;
    /** Beside a pill's content, and above and below its lines where they wrap. */
    readonly pad: number;
    readonly vpad: number;
    readonly picture: number;
    /** Between a pill's picture and its words, between two pills, and between two lines of pills. */
    readonly inner: number;
    readonly gap: number;
    readonly line: number;
    readonly size: number;
    /** The narrowest pill. */
    readonly least: number;
  };
  /** A place of the row, and the room of the ">" between two. */
  readonly place: number;
  readonly sign: number;
}

/**
 * The sizes of the lesson's brief for a phone of 390 CSS px, whose sheet is 306 wide: two balances
 * side by side at 149 each, a beam of 130, the lower pan 12 below the higher, a pan 56 wide holding
 * two things of 26 in a line, options 36 high, three things' pills of 80 in a line, places 36 square
 * with a ">" of 16 between them; on an iPad a thing of 40 and a pan of 90, the rest grown alike.
 */
export const SIZES: Readonly<Record<Device, Sizes>> = {
  phone: {
    thing: 26,
    gap: 2,
    pad: 1,
    small: { thing: 26, gap: 2, beam: 130 },
    beam: 130,
    column: 149,
    margin: 4,
    between: 8,
    drop: 12,
    clear: 5,
    dish: 5,
    beamWidth: 4,
    post: 4,
    string: 1.5,
    foot: { width: 44, height: 16, gap: 4 },
    number: 11,
    top: 6,
    side: 0,
    bottom: 8,
    section: 8,
    option: {
      height: 36,
      pad: 7,
      vpad: 4,
      picture: 26,
      inner: 5,
      gap: 5,
      line: 6,
      size: 12,
      least: 80,
    },
    place: 36,
    sign: 16,
  },
  ipad: {
    thing: 40,
    gap: 6,
    pad: 2,
    small: { thing: 32, gap: 4, beam: 172 },
    beam: 208,
    column: 232,
    margin: 8,
    between: 16,
    drop: 18,
    clear: 8,
    dish: 8,
    beamWidth: 6,
    post: 6,
    string: 2,
    foot: { width: 64, height: 22, gap: 6 },
    number: 15,
    top: 12,
    side: 16,
    bottom: 14,
    section: 14,
    option: {
      height: 48,
      pad: 14,
      vpad: 6,
      picture: 34,
      inner: 8,
      gap: 10,
      line: 10,
      size: 15,
      least: 110,
    },
    place: 48,
    sign: 22,
  },
};

/** The things in a line of a pan where balances stand side by side at their usual width. */
export const BESIDE_LINE = 2;

/** A pan's width that holds so many things in a line. */
export const panWidth = (s: Sizes, perLine: number): number =>
  perLine * s.thing + (perLine - 1) * s.gap + 2 * s.pad;

// The room between the post and a pan's inner edge, as the brief's phone has it: a beam of 130
// with pans of 56 at its ends.
const inside = (s: Sizes): number => s.beam / 2 - panWidth(s, BESIDE_LINE);

/** The beam a balance takes whose pans hold so many things in a line. */
export const beamFor = (s: Sizes, perLine: number): number =>
  Math.max(s.beam, 2 * (panWidth(s, perLine) + inside(s)));
