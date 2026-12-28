// The steps of a row of number cards, worked out with no DOM: over each gap a tile that says how
// much the next card is more or less, "+3", two short legs to the cards it stands between, so that
// the steps read as a row of their own; the next step not written yet a dashed tile with three dots,
// where a tap writes it; "?" where the goal asks the step after a place; and a number a fork holds
// against the row, the row gone on by its rule as far as it, on faded cards with their steps: ringed
// where it stands on a place, or laid in red over the gap it falls in. The row keeps the tiles' room
// from the start, so that no card moves as a step is written.
import type { Scene } from "../../kinds/line/kind.js";
import { type Line, lastPlace, type State } from "../../kinds/line/line.js";
import { cardAt } from "../../kinds/line/pairs.js";
import type { PatternOptions } from "../../kinds/line/pattern.js";
import { type RowTried, stepAfter, stepGaps, stepsWritten } from "../../kinds/line/steps.js";
import { supposedRowOf } from "../../kinds/line/suppose.js";
import type { Box, Point } from "../frame.js";
import type { Tapped } from "./gesture.js";
import type { Layout } from "./layout.js";
import { signedText } from "./pairs.js";
import type { Picture } from "./picture.js";
import { type Language, text } from "./text.js";

/**
 * The tiles over a row: the room over them, their height, how far their legs reach down to the cards
 * and how far they stand from them, the widest tile, the air between two, and the sizes of a step's
 * text, the less where a slot is narrower than `slim`.
 */
export const STEPS = {
  ...{ top: 3, high: 24, legs: 10, foot: 2 },
  ...{ widest: 44, air: 4, size: 13, small: 11, slim: 34 },
} as const;

/** The room the tiles take over the row, from the tops of its cards. */
export const stepsRoom: number = STEPS.top + STEPS.high + STEPS.legs;

/** The steps of a row as a state shows them. */
export interface StepsShown {
  /** The gaps between two cards the scene gives, each by its first place. */
  readonly gaps: readonly number[];
  /** How many of them are written, from the left. */
  readonly written: number;
  /** The place the goal asks the step after, or null where it asks none. */
  readonly asked: number | null;
  /** The number a fork holds against the row, or null where none is. */
  readonly tried: RowTried | null;
}

/** The steps of a line at a state; null where it writes none. */
export function stepsShown(scene: Scene, line: Line, state: State): StepsShown | null {
  if (line.steps === null) return null;
  const goal = scene.goal?.goal.name === "pattern" ? (scene.goal.options as PatternOptions) : null;
  const supposes = scene.operations.some(({ op }) => op.name === "suppose");
  return {
    gaps: stepGaps(line),
    written: stepsWritten(line, state),
    asked: goal?.after ?? null,
    tried: supposes ? supposedRowOf(line, state) : null,
  };
}

/** What a tile over the gap after a place shows. */
export type Tile = { readonly place: number } & (
  | { readonly of: "step"; readonly text: string; readonly supposed: boolean }
  /** Where the learner's tap writes the next step. */
  | { readonly of: "next" }
  | { readonly of: "asked" }
  /** The number held against the row, which falls between the two cards. */
  | { readonly of: "out"; readonly number: number }
);

/** The tiles over a row's gaps, from the left; none over one whose step is still to write. */
export function tiles(shown: Picture): readonly Tile[] {
  const { steps, line } = shown;
  if (steps === null) return [];
  const { gaps, written, asked, tried } = steps;
  const all = new Map<number, Tile>();
  const next = gaps[written];
  if (asked !== null && asked <= lastPlace(line)) all.set(asked, { place: asked, of: "asked" });
  if (shown.step && next !== undefined) all.set(next, { place: next, of: "next" });
  for (const place of gaps.slice(0, written)) {
    all.set(place, {
      place,
      of: "step",
      text: signedText(stepAfter(line, place), true),
      supposed: false,
    });
  }
  if (tried !== null) {
    const laid = new Map(tried.laid.map(({ place, number }) => [place, number]));
    const on = (place: number) => laid.get(place) ?? null;
    const end = tried.at ?? (tried.out as number);
    for (let place = line.first; place < end; place++) {
      if (all.get(place)?.of === "step") continue;
      const [a, b] = [on(place), on(place + 1)];
      const by = (b ?? cardAt(line, place + 1)) - (a ?? cardAt(line, place));
      all.set(place, { place, of: "step", text: signedText(by, true), supposed: true });
    }
    if (tried.out !== null) {
      all.set(tried.out, { place: tried.out, of: "out", number: tried.number });
    }
  }
  return [...all.values()].sort((a, b) => a.place - b.place);
}

/** Where the tile after a place lies on the stage, by the place's index. */
export function tileBox(l: Layout, index: number): Box {
  const at = l.spots[index]?.at ?? l.centre;
  const width = Math.min(STEPS.widest, l.pitch - STEPS.air);
  const bottom = at.y - l.thing / 2 - STEPS.legs;
  return {
    x: at.x + (l.pitch - width) / 2,
    y: bottom - STEPS.high,
    width,
    height: STEPS.high,
  };
}

/** A tile as it is laid: its box, the legs to its two cards, and what it says. */
export interface TileLaid {
  readonly tile: Tile;
  readonly box: Box;
  readonly legs: readonly (readonly [Point, Point])[];
  readonly text: { readonly at: Point; readonly text: string; readonly size: number } | null;
  readonly dots: readonly Point[];
}

/** The tiles of a picture where they lie. */
export function tilesLaid(shown: Picture, l: Layout): readonly TileLaid[] {
  return tiles(shown).map((tile) => {
    const index = tile.place - shown.line.first;
    const box = tileBox(l, index);
    const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    const down = box.y + box.height;
    const reach = l.pitch / 2 - Math.min(5, l.thing / 4);
    const legs = ([-1, 1] as const).map(
      (side) =>
        [
          { x: at.x + side * Math.min(reach, box.width / 2 - 6), y: down },
          { x: at.x + side * reach, y: down + STEPS.legs - STEPS.foot },
        ] as const,
    );
    // Past the last card there is none for the second leg to stand on.
    const last = index >= shown.line.places - 1;
    const words =
      tile.of === "step"
        ? tile.text
        : tile.of === "asked"
          ? "?"
          : tile.of === "out"
            ? String(tile.number)
            : null;
    const size = l.pitch < STEPS.slim ? STEPS.small : STEPS.size;
    const apart = Math.min(6, box.width / 5);
    return {
      tile,
      box,
      legs: last ? legs.slice(0, 1) : legs,
      text: words === null ? null : { at, text: words, size },
      dots: words === null ? [-1, 0, 1].map((k) => ({ x: at.x + k * apart, y: at.y })) : [],
    };
  });
}

/** What the tile over a gap says of it, after the gap's own name. */
export function stepSaid(shown: Picture, tile: Tile | undefined, lang: Language): string[] {
  if (tile === undefined) return [];
  const said = text(lang);
  if (tile.of === "step") return [said.stepWritten(tile.text)];
  if (tile.of === "next") return [said.nextStep];
  if (tile.of === "asked") return [said.stepAsked];
  const on = (place: number): number =>
    shown.steps?.tried?.laid.find((laid) => laid.place === place)?.number ??
    cardAt(shown.line, place);
  return [said.numberOut(tile.number, on(tile.place), on(tile.place + 1))];
}

/** What a tap on a place of the row does: from the next step's gap on it writes that step. */
export function stepOnPlace(shown: Picture, place: number): Tapped {
  const next = shown.step ? shown.steps?.gaps[shown.steps.written] : undefined;
  return next !== undefined && place >= next ? { move: { step: "next" } } : {};
}

/** The gap whose step a state wrote last, by its first place, or undefined where it wrote none. */
export const stepLaid = (line: Line, state: State): number | undefined =>
  stepGaps(line)[stepsWritten(line, state) - 1];
