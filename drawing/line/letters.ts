// What a notebook's row of letters lays under a row of things, worked out with no DOM: under each
// place that holds a thing with a letter, given or filled, the letter, and a bar between the last
// place of a copy of the row's part and the next copy's first where both have letters — R R B |
// R R B | R R B — as a child writes the row in the notebook. The letters are the scene's, in the
// lesson's language; the widget writes none of its own.
import { ASKED } from "../../kinds/line/things.js";
import { beside, type Layout, type Point } from "./layout.js";
import { indexOf, type Picture } from "./picture.js";
import type { Copy } from "./rule.js";

export interface LettersLaid {
  /** Each letter, centred on a point under its place, at the layout's size of letters. */
  readonly letters: readonly { readonly at: Point; readonly text: string }[];
  /** Each bar between two copies of the part, from its top to its bottom. */
  readonly bars: readonly { readonly from: Point; readonly to: Point }[];
}

/**
 * The letters under a row of things and the bars between copies of its part, by the copies the
 * rule of the row gives, none where it repeats no part: nothing where the layout keeps no row of
 * letters, as on a ring or a line whose things have none.
 */
export function lettersLaid(
  shown: Picture,
  l: Layout,
  copies: readonly Copy[] | null,
): LettersLaid {
  const row = l.letters;
  const held = shown.held;
  if (row === undefined || held === null) return { letters: [], bars: [] };
  const line = shown.line;
  const letterAt = (place: number): string | undefined => {
    const id = held[indexOf(line, place)];
    return id === undefined || id === null || id === ASKED
      ? undefined
      : line.things.get(id)?.letter;
  };
  const letters = l.spots.flatMap((spot) => {
    const text = letterAt(spot.number);
    return text === undefined ? [] : [{ at: beside(spot, -row.off), text }];
  });
  // A copy begins where the one before ends, and past the last whole copy the part begins again.
  const starts = (copies ?? []).map(([from]) => from);
  const last = copies?.at(-1);
  if (last !== undefined) starts.push(last[1] + 1);
  const bars = starts.flatMap((place) => {
    const a = l.spots[indexOf(line, place - 1)];
    const b = l.spots[indexOf(line, place)];
    if (a === undefined || b === undefined) return [];
    if (letterAt(place - 1) === undefined || letterAt(place) === undefined) return [];
    const x = (a.at.x + b.at.x) / 2;
    const y = beside(a, -row.off).y;
    return [{ from: { x, y: y - row.size / 2 }, to: { x, y: y + row.size / 2 } }];
  });
  return { letters, bars };
}
