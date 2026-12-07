// What every kind that lays its panel as one SVG works out alike, with no DOM: a part as the panel
// reports it, the target a touch taps, the keys' cursor over the parts a tap acts on and what a
// screen reader is told of the part it reaches, the lesson's step that lets a part chosen go, the
// showings a kind reads off its scene kept by the version they were made at, a motion's share
// eased, and a mark's rectangle round a part's box kept within the panel. The module with the document,
// panelDrawing.ts, plays them.
import type { Box, Point } from "./frame.js";

/** A part as a panel reports it, on the stage, before the camera puts it on the screen. */
export interface StagePart {
  readonly id: string;
  /** Its name for a screen reader, in the interface language. */
  readonly label: string;
  /** What it shows of the state, as text. */
  readonly look: string;
  readonly box: Box;
  /** Its faces in sight, where it is drawn in depth: polygons within its box. */
  readonly outline?: readonly (readonly Point[])[];
}

/**
 * Where the keys' cursor goes from a place among a count of parts: the arrows step and stop at the
 * ends, Home and End go to them; undefined for any other key, and where there is no part.
 */
export function cursorStep(count: number, focus: number, key: string): number | undefined {
  if (count === 0) return undefined;
  if (key === "ArrowRight" || key === "ArrowDown") return Math.min(count - 1, focus + 1);
  if (key === "ArrowLeft" || key === "ArrowUp") return Math.max(0, focus - 1);
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return undefined;
}

/** Whether a point of the stage lies in a box, its edges too. */
export const inBox = (p: Point, b: Box): boolean =>
  p.x >= b.x && p.x <= b.x + b.width && p.y >= b.y && p.y <= b.y + b.height;

/**
 * The target a touch taps, pressed at one point of the stage and lifted at another: the first that
 * holds both, so a touch lifted on the edge two targets share taps the one it began on; none where
 * no target holds both, as a drag across the panel taps nothing.
 */
export function tappedOn<T>(
  targets: readonly T[],
  from: Point,
  to: Point,
  holds: (target: T, p: Point) => boolean,
): T | undefined {
  return targets.find((t) => holds(t, to) && holds(t, from));
}

/** A part a tap acts on, by its ID, with its box on the stage. */
export interface Aimed {
  readonly id: string;
  readonly box: Box;
}

/** Whether a point of the stage lies on a target by its box. */
export const inAimed = (target: Aimed, p: Point): boolean => inBox(p, target.box);

/** The target under a point of the stage by their boxes, the first in their order where two overlap. */
export const hitIn = <T extends Aimed>(targets: readonly T[], p: Point): T | undefined =>
  targets.find((t) => inAimed(t, p));

/** The target a touch taps by their boxes, as `tappedOn` reads it. */
export const tapIn = <T extends Aimed>(
  targets: readonly T[],
  from: Point,
  to: Point,
): T | undefined => tappedOn(targets, from, to, inAimed);

/**
 * A lesson's step as a panel tells one from another: its place with the fork's option its view
 * played; empty outside a lesson. A step may lay the state that stood, with no new version, so a
 * part chosen goes when this changes too.
 */
export function lessonStep(
  lesson: { readonly step: number; readonly option?: number } | undefined,
): string {
  return lesson === undefined ? "" : `${lesson.step}:${lesson.option ?? ""}`;
}

/** What a screen reader is told of the part the keys' cursor reaches: its label, and its look. */
export function cursorSaid(part: Pick<StagePart, "label" | "look"> | undefined): string {
  return part === undefined ? "" : [part.label, part.look].filter((w) => w !== "").join(", ");
}

/** The showings a kind's handles laid, with the version of the state they were made at. */
export interface Kept<Showing> {
  readonly shown: Showing;
  readonly version: number;
}

/**
 * What is kept once a showing is laid at a version: joined to the showings of that version, by the
 * kind's own joining, and alone where those kept were made at another.
 */
export function keptWith<Showing>(
  before: Kept<Showing> | undefined,
  showing: Showing,
  version: number,
  joined: (before: Showing, showing: Showing) => Showing,
): Kept<Showing> {
  return {
    shown: before?.version === version ? joined(before.shown, showing) : showing,
    version,
  };
}

/**
 * The showings to lay at a version: none where those kept were made at another, since they show
 * nothing of the state on screen.
 */
export function keptAt<Showing>(
  kept: Kept<Showing> | undefined,
  version: number | undefined,
): Showing | undefined {
  return kept?.version === version ? kept?.shown : undefined;
}

/** A share of a motion's time, 0 to 1, eased at both ends, as `line`'s jumper hops. */
export function eased(share: number): number {
  const s = Math.min(1, Math.max(0, share));
  return s * s * (3 - 2 * s);
}

/** Half the widest stroke of a mark, which keeps it inside the panel's edge. */
const HALF_STROKE = 1.5;

/**
 * A mark's rectangle kept within the panel, half its stroke inside each edge: a panel fills a
 * phone's sheet to a few CSS px of its sides, so a ring round a part at its edge, drawn farther
 * out, would else lose the side past the edge.
 */
export function inPanel<M extends Box>(
  m: M,
  panel: { readonly width: number; readonly height: number },
): M {
  const x = Math.max(m.x, HALF_STROKE);
  const y = Math.max(m.y, HALF_STROKE);
  const right = Math.min(m.x + m.width, panel.width - HALF_STROKE);
  const bottom = Math.min(m.y + m.height, panel.height - HALF_STROKE);
  return { ...m, x, y, width: right - x, height: bottom - y };
}

/** How far out of a part's box a mark is drawn: the keys' cursor on its edge, any other 2 round it. */
const markOut = (kind: string): number => (kind === "cursor" ? 0 : 2);

/** The radius of a part's corners under a mark: an option's pill round at its ends, any other a little. */
const MARK_CORNER = 4;

/**
 * The rectangle of a mark round its part's box, within a panel of a size, on a panel whose parts
 * are boxes: round an option's pill, `option-…`, as a pill, round any other part with its corners a
 * little round; what points at a part 2 out of it, the cursor on its edge.
 */
export function markBox(
  mark: { readonly id: string; readonly kind: string },
  box: Box,
  panel: { readonly width: number; readonly height: number },
): Box & { readonly r: number } {
  const out = markOut(mark.kind);
  const m = inPanel(
    { x: box.x - out, y: box.y - out, width: box.width + 2 * out, height: box.height + 2 * out },
    panel,
  );
  const pill = mark.id.startsWith("option-");
  return { ...m, r: (pill ? box.height / 2 : MARK_CORNER) + out };
}
