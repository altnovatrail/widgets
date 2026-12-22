// The words that name the ends of a row of things, "front" under its first place and "back" under
// its last, worked out with no DOM: what each says, where it stands under its thing as a name does,
// and at what size. A word is longer than a child's name on a phone's narrow slot, so it reaches
// past the slot over a neighbour with no name, never past the stage, and both words are written at
// the smaller size of the two.
import type { Line } from "../../kinds/line/line.js";
import { type Layout, named, nameOf, type Point } from "./layout.js";
import { type Language, text } from "./text.js";
import { nameSize } from "./words.js";

/** A word under an end of the row: its middle, its size, and the width it may take. */
export interface EndWord {
  readonly at: Point;
  readonly text: string;
  readonly size: number;
  readonly room: number;
}

/** How many slots a word may take, where its neighbour has no name to keep clear of. */
const REACH = 1.8;

/** Whether the row's own last place shows: a step that hides it lays the rest in the whole's room. */
const backShows = (line: Line): boolean => line.room <= line.places;

/** The words under the ends of a row, front first; none where the scene names none. */
export function endWordsLaid(line: Line, l: Layout, lang: Language): readonly EndWord[] {
  const names = l.names;
  if (!line.endWords || names === undefined) return [];
  const said = text(lang);
  const last = l.spots.length - 1;
  const words = [
    { index: 0, beside: 1, text: said.front },
    ...(backShows(line) ? [{ index: last, beside: last - 1, text: said.back }] : []),
  ].flatMap(({ index, beside, text }) => {
    const spot = l.spots[index];
    if (spot === undefined) return [];
    // A place given no thing may come to hold a name, where the line has things with names.
    const held = line.things.get(line.holds?.[beside] ?? "");
    const bare = held === undefined ? !named(line) : nameOf(held) === undefined;
    const free = bare ? REACH * l.pitch : names.room;
    const room = Math.min(free, 2 * spot.at.x, 2 * (l.width - spot.at.x));
    return [{ at: { x: spot.at.x, y: spot.at.y + names.off }, text, room }];
  });
  const size = Math.min(...words.map(({ text, room }) => nameSize(text, room)));
  return words.map((word) => ({ ...word, size }));
}

/** What a place's label says of the end it is, where the row names its ends. */
export function endSaid(line: Line, place: number, lang: Language): readonly string[] {
  if (!line.endWords) return [];
  if (place === line.first) return [text(lang).frontOf];
  return backShows(line) && place === line.first + line.places - 1 ? [text(lang).backOf] : [];
}
