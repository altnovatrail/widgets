// The way a jumper has gone round a ring, where the scene draws it, "trail": an arc outside the ring
// for each jump made, its number at its middle, as the state's place tells them; the mark of the
// place a jumper started from, round the thing there and never over its face; and the hops a new
// state shows one after another, as an option of a lesson's fork that counts five jumps shows five.
// Nothing here names the DOM.
import { jumpsMade } from "../../kinds/line/jump.js";
import type { Move } from "../../kinds/line/kind.js";
import { placeOn } from "../../kinds/line/line.js";
import { HOP_MS, hopAt, hopCurve, type Layout, type Point, type Spot } from "./layout.js";
import { indexOf, type Picture } from "./picture.js";
import { startRing } from "./round.js";

/** A jump made: its arc, as an SVG path's data, and its number, from 1, at the arc's middle. */
export interface Made {
  readonly path: string;
  readonly at: Point;
  readonly text: string;
}

/** The radius of the mark of a jumper's start on a bare place. */
const BARE = 7;

/** The places a jumper whose jumps are drawn has landed on, in order; none where they are not drawn. */
export const madeBy = ({ line, jumper }: Picture): readonly number[] =>
  jumper?.trail === true ? jumpsMade(line, jumper, jumper.at) : [];

/** A hop's arc as an SVG path's data. */
export function arc(l: Layout, from: number, to: number): string {
  const curve = hopCurve(l, from, to);
  return `M ${curve.from.x} ${curve.from.y} Q ${curve.control.x} ${curve.control.y} ${curve.to.x} ${curve.to.y}`;
}

/** The arcs of the jumps made, but the last `toCome` of them, which the jumper has yet to land. */
export function trailLaid(shown: Picture, l: Layout, toCome = 0): readonly Made[] {
  const { line, jumper } = shown;
  const landed = madeBy(shown);
  return landed.slice(0, Math.max(0, landed.length - toCome)).map((place, i) => {
    const from = indexOf(line, i === 0 ? (jumper?.from as number) : (landed[i - 1] as number));
    const to = indexOf(line, place);
    return { path: arc(l, from, to), at: hopAt(hopCurve(l, from, to), 0.5), text: String(i + 1) };
  });
}

/** The mark of the jumper's start: round the thing on the place, or a small ring on a bare one. */
export function startMark(shown: Picture, l: Layout): { readonly at: Point; readonly r: number } {
  const i = indexOf(shown.line, shown.jumper?.from as number);
  const spot = l.spots[i] as Spot;
  return (shown.held?.[i] ?? null) === null ? { at: spot.at, r: BARE } : startRing(l, spot);
}

/**
 * The places a new state's hops go by, by their indices, from where the jumper leaves to where it
 * stands; fewer than two where it hops nowhere. A move hops its own jumps; an option of a lesson's
 * fork as it is picked, laid from the step's position with no move, hops every jump the scene draws;
 * an undo or a reset, which have no move too, none.
 */
export function hopsOf(
  shown: Picture,
  before: number | undefined,
  move: Move | undefined,
  picked: boolean,
): readonly number[] {
  const { line, jumper } = shown;
  if (jumper === undefined) return [];
  const on = (places: readonly number[]) => places.map((place) => indexOf(line, place));
  if (move === undefined) return picked ? on([jumper.from, ...madeBy(shown)]) : [];
  const jump = move.jump;
  if (jump === "forward" || jump === "back") {
    return before === undefined || before === jumper.at ? [] : on([before, jumper.at]);
  }
  const times = Number((jump as { readonly times?: unknown } | undefined)?.times ?? 0);
  return times === 0
    ? []
    : on(
        Array.from({ length: times + 1 }, (_, i) =>
          placeOn(line, jumper.at, -jumper.step * (times - i)),
        ),
      );
}

/** Where a row of hops is at a time since it began: the hop in the air, from 0, and its share. */
export function hopNow(
  path: readonly number[],
  elapsed: number,
): { readonly hop: number; readonly share: number } | undefined {
  const hop = Math.max(0, Math.floor(elapsed / HOP_MS));
  return hop >= path.length - 1 ? undefined : { hop, share: elapsed / HOP_MS - hop };
}
