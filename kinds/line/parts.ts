// The parts of a scene of line that every state of it lays on the stage, each with its ID, which
// the widget's parts carry and a handle, a mark and a lesson's step name: a place by its number,
// "3"; a gap between two neighbouring places of a line of things, "3-4", round a ring "8-1"; a
// place of a ring drawn again after its turn, "after-5"; a square of a figure on a place, by its
// row and column, "square-2-1-3", where the scene makes them parts; a brace over a run of gaps,
// "brace-1-5"; the row of a notebook's letters, "letters"; a line of a row laid in lines,
// "line-25-27"; the jumper; the row of options, "box", and each of its things, "box-<id>"; the
// panel of ways under a line of gears and each of its ways. A row laid in lines that leaves lines
// out has no part of a place left out, nor of a gap beside one, nor of a line left out; an unseen
// ring has none of a place it does not show. They follow the scene alone, never the layout. What
// comes and goes with the state — a gap between posts that stand apart, the counters, the buttons
// of the jumps and of leaving a queue — is the drawing's alone. A line drawn as a log has its
// places, the lines to saw at and its two ends, and no gaps; one drawn as a pole its two ends
// alone, since its other places are not drawn. Lists of numbers have their places, a card or the room
// for one each, and each list whole, "list-2", its words with its cards, and no gaps. The arc over a
// pair of cards joined comes with the state, so it is the drawing's alone too.
//
// A lesson's step may hide the end of an open row of things that a learner fills, chooses from or
// supposes on, so that the row grows on one scene: a place hides with every place after it and
// the gaps between them, a gap with the place after it, never the first place; and the row of a
// notebook's letters hides by itself, since the bars between its copies tell the part that repeats.
// It may hide the row of options, "box", with its things, or a thing by its own name; and the panel
// of ways, "ways", with its ways, or a way by its own name: a thing or a way hidden keeps its cell,
// and the box or the panel goes whole, its own part with it, where every member of it is hidden.
// And it may hide a brace, by its own name or with a place its run goes to; its room stays.
// Nothing else of the kind hides. Of an operation whose picture takes the whole panel: aloneParts.ts.
import { type HiddenSection, hiddenSection } from "../hidden.js";
import { aloneParts } from "./aloneParts.js";
import { type Brace, bracePart } from "./braces.js";
import { squarePart, squaresOf } from "./figure.js";
import { type Way, wayPart, ways } from "./gears.js";
import type { Scene } from "./kind.js";
import { type Line, lastPlace } from "./line.js";
import { linePart, linesOf, omitted } from "./lines.js";
import { listPart } from "./lists.js";
import { afterPart, unseenAt } from "./ring.js";

export type Part =
  | { readonly id: string; readonly of: "place"; readonly place: number }
  | { readonly id: string; readonly of: "gap"; readonly places: readonly [number, number] }
  | { readonly id: string; readonly of: "after"; readonly place: number }
  | { readonly id: string; readonly of: "square"; readonly place: number }
  | { readonly id: string; readonly of: "brace"; readonly brace: Brace }
  | { readonly id: string; readonly of: "letters" }
  | { readonly id: string; readonly of: "line"; readonly places: readonly [number, number] }
  | { readonly id: string; readonly of: "list"; readonly list: number }
  | { readonly id: string; readonly of: "jumper" }
  | { readonly id: string; readonly of: "box" }
  | { readonly id: string; readonly of: "thing"; readonly thing: string }
  | { readonly id: string; readonly of: "ways" }
  | { readonly id: string; readonly of: "way"; readonly way: string }
  | { readonly id: string; readonly of: "picture" }
  | { readonly id: string; readonly of: "button" };

/** The row of a notebook's letters, as a part. */
export const LETTERS = "letters";

/** The part of a thing among the options, by the thing's ID. */
export const boxPart = (thing: string): string => `box-${thing}`;

/** The gap from one place to another, forward, by their numbers. */
export const gapId = (gap: readonly [number, number]): string => `${gap[0]}-${gap[1]}`;

/**
 * Whether a line's places hold things: it names things, or what its places hold; never lists of
 * numbers, whose places are cards of their own and whose things are the row of options' alone.
 */
export const holdsThings = (line: Line): boolean =>
  line.lists === null && (line.things.size > 0 || line.holds !== null);

/**
 * Whether a scene's line of things is drawn as posts — a fence, a row of flags —, not as a row of
 * things: it gives posts and no thing on its places, its things those of the row of options alone,
 * and the scene puts none on a place. Its gaps between neighbouring places are parts all the same,
 * as a line of things has them. A log's things are the row of options alone too, and it is laid as no
 * row of things either.
 */
export const drawnAsPosts = (scene: Scene): boolean =>
  scene.line.body !== null ||
  (scene.line.holds === null &&
    scene.line.posts.length > 0 &&
    !scene.operations.some(({ op }) => op.name === "fill"));

/**
 * Whether a line's gaps between neighbouring places are parts: a line of things', but on a log, and
 * those a learner hops over.
 */
export const gapsAreParts = (line: Line): boolean =>
  line.hops || (holdsThings(line) && line.body === null);

/** Whether a place of a pole is one the drawing leaves out: every one but its two ends. */
export const poleInner = (line: Line, place: number): boolean =>
  line.body === "pole" && place > line.first && place < lastPlace(line);

/** Whether a thing of the line has a letter a notebook writes it by. */
export const lettered = (line: Line): boolean =>
  [...line.things.values()].some((thing) => thing.letter !== undefined);

/**
 * Whether the line is drawn as a row of things side by side: open, not upright, with no gears, and
 * not drawn as posts.
 */
const rowOfThings = (scene: Scene): boolean => {
  const line = scene.line;
  return (
    !line.closed &&
    !line.vertical &&
    line.gears === null &&
    holdsThings(line) &&
    !drawnAsPosts(scene)
  );
};

/** Whether a row of things writes a notebook's letters under its numbers. */
const hasLetters = (scene: Scene): boolean =>
  rowOfThings(scene) && (scene.line.notebook || lettered(scene.line));

/** The operations a row may play and still hide its end: a place filled, a thing chosen, a part supposed. */
const growing = new Set(["fill", "choose", "suppose"]);

/**
 * Whether a lesson's step may hide the end of the scene's row: an open row of things with no posts,
 * clues or story, joined in no pairs and with no steps written, whose operations only fill, choose and suppose, so that no
 * post, jumper or name stands on a place hidden, and no pair loses a card.
 */
function hidesEnd(scene: Scene): boolean {
  const line = scene.line;
  return (
    rowOfThings(scene) &&
    !line.pairs &&
    line.steps === null &&
    line.posts.length === 0 &&
    line.clues.length === 0 &&
    line.story.length === 0 &&
    scene.operations.every(({ op }) => growing.has(op.name))
  );
}

/**
 * The first place a step's hidden parts hide, by its number: the least of each place named past
 * the first, and of each place after a gap named between neighbours; null where they hide none, or
 * the row hides no end.
 */
export function hiddenFrom(scene: Scene, hidden: readonly string[]): number | null {
  if (hidden.length === 0 || !hidesEnd(scene)) return null;
  const line = scene.line;
  const last = line.first + line.places - 1;
  let from: number | null = null;
  const take = (place: number) => {
    if (place > line.first && place <= last && (from === null || place < from)) from = place;
  };
  for (const id of hidden) {
    const gap = /^([0-9]+)-([0-9]+)$/.exec(id);
    if (gap !== null) {
      const [a, b] = [Number(gap[1]), Number(gap[2])];
      if (b === a + 1 && gapId([a, b]) === id) take(b);
    } else if (/^[0-9]+$/.test(id) && String(Number(id)) === id) {
      take(Number(id));
    }
  }
  return from;
}

/** Whether a step's hidden parts hide the row of a notebook's letters, where the scene writes one. */
export function lettersHidden(scene: Scene, hidden: readonly string[]): boolean {
  return hasLetters(scene) && hidden.includes(LETTERS);
}

/** What a step's hidden parts hide of the row of options: the box whole, or which of its things by their parts. */
export const boxHidden = (line: Line, hidden: readonly string[]): HiddenSection =>
  hiddenSection("box", line.box.map(boxPart), hidden);

/** The things of a line's the row of options a step shows, by their IDs, in the box's order. */
export const boxShown = (line: Line, hidden: readonly string[]): readonly string[] => {
  const off = boxHidden(line, hidden);
  return line.box.filter((thing) => !off.members.has(boxPart(thing)));
};

/** The ways of the panel under a line of gears a step shows, in the panel's order. */
export const waysShown = (hidden: readonly string[]): readonly Way[] => {
  const off = hiddenSection("ways", ways.map(wayPart), hidden);
  return ways.filter((way) => !off.members.has(wayPart(way)));
};

/** The braces of a line a step shows: those it does not name, over places it shows. */
function bracesShown(line: Line, hidden: readonly string[], places: number): Line["braces"] {
  const braces = line.braces;
  if (braces === null) return null;
  const last = line.first + places - 1;
  const runs = braces.runs.filter(
    (run) => run.from <= last && run.to <= last && !hidden.includes(bracePart(run)),
  );
  return { ...braces, runs };
}

/**
 * The line a step shows: the scene's, less the braces the step hides, or where the step hides the
 * end of its row, the row up to the first place hidden, laid for the room of the whole, so that
 * each place shown stands where it would with nothing hidden. It changes no rule: the state and the
 * moves are the scene's.
 */
export function shownLine(scene: Scene, hidden: readonly string[]): Line {
  const line = scene.line;
  // A row numbered from the back counts from its last place, which a step therefore never hides.
  const from = line.numbers === "back" ? null : hiddenFrom(scene, hidden);
  if (from === null) {
    return line.braces === null || hidden.length === 0
      ? line
      : { ...line, braces: bracesShown(line, hidden, line.places) };
  }
  const places = from - line.first;
  return {
    ...line,
    braces: bracesShown(line, hidden, places),
    places,
    holds: line.holds?.slice(0, places) ?? null,
    room: Math.max(line.room, line.places),
  };
}

/**
 * Every part of the scene a step shows, in the order the drawing reports them: the places; the
 * squares of the figures the scene gives on them, where they are parts; the panel of ways and its
 * ways, under a line of gears; the gaps between neighbouring places of a line of things, round a
 * ring the last to the first; the braces; the places of the ring after its turn; the row of
 * letters; the lines of a row laid in lines, each whose first place shows; the lists of numbers; the
 * jumper; the row of options and its things. `hidden` is the step's hidden parts, by their IDs, as `hiddenFrom`,
 * `lettersHidden`, `boxShown` and `waysShown` read them; an ID of any other part, or of none, is
 * left out of the reckoning, and that part stays. With nothing hidden it is every part of the
 * scene.
 */
export function parts(scene: Scene, hidden: readonly string[] = []): Part[] {
  const alone = aloneParts(scene);
  if (alone !== undefined) return [...alone];
  const line = scene.line;
  const shown = shownLine(scene, hidden);
  const all: Part[] = [];
  const lines = line.lines;
  for (let i = 0; i < shown.places; i++) {
    const place = line.first + i;
    if (!omitted(lines, place) && !unseenAt(line, place) && !poleInner(line, place)) {
      all.push({ id: String(place), of: "place", place });
    }
  }
  if (line.squares) {
    shown.holds?.forEach((held, i) => {
      const thing = line.things.get(held ?? "");
      if (thing === undefined || !("figure" in thing)) return;
      const place = line.first + i;
      for (const square of squaresOf(thing)) {
        all.push({ id: squarePart(place, square), of: "square", place });
      }
    });
  }
  const gears = line.gears !== null && !line.closed;
  const panel = waysShown(hidden);
  if (gears && panel.length > 0) {
    all.push({ id: "ways", of: "ways" });
    for (const way of panel) all.push({ id: wayPart(way), of: "way", way });
  }
  if (gapsAreParts(line)) {
    const pairs = line.closed ? shown.places : shown.places - 1;
    for (let i = 0; i < pairs; i++) {
      const a = line.first + i;
      const b = line.first + ((i + 1) % shown.places);
      if (omitted(lines, a) || omitted(lines, b)) continue;
      if (unseenAt(line, a) || unseenAt(line, b)) continue;
      all.push({ id: gapId([a, b]), of: "gap", places: [a, b] });
    }
  }
  for (const brace of shown.braces?.runs ?? []) {
    all.push({ id: bracePart(brace), of: "brace", brace });
  }
  line.after?.forEach((_, i) => {
    const place = line.first + i;
    all.push({ id: afterPart(place), of: "after", place });
  });
  if (hasLetters(scene) && !lettersHidden(scene, hidden)) all.push({ id: LETTERS, of: "letters" });
  for (const [from, to] of lines === null ? [] : linesOf(line, lines)) {
    if (from - line.first < shown.places && !omitted(lines, from)) {
      all.push({ id: linePart(from, to), of: "line", places: [from, to] });
    }
  }
  line.lists?.forEach((_, i) => {
    all.push({ id: listPart(i + 1), of: "list", list: i + 1 });
  });
  if (scene.operations.some(({ op }) => op.name === "jump"))
    all.push({ id: "jumper", of: "jumper" });
  const box = boxShown(line, hidden);
  if (box.length > 0 && !gears) {
    all.push({ id: "box", of: "box" });
    for (const thing of box) all.push({ id: boxPart(thing), of: "thing", thing });
  }
  return all;
}

/**
 * The row of options and the panel of ways, that a task's own buttons say already, by their parts: a thing of
 * the row is one that a word names.
 */
export const offered = (scene: Scene): readonly string[] =>
  parts(scene).flatMap((part) => (part.of === "box" || part.of === "ways" ? [part.id] : []));
