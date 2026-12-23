// What every kind that lays its panel as one SVG works out alike, with no DOM: a part as the panel
// reports it, the target a touch taps, the keys' cursor over the parts a tap acts on and what a
// screen reader is told of the part it reaches, the lesson's step that lets a part chosen go, the
// showings a kind reads off its scene kept by the version they were made at, a motion's share
// eased, a mark's rectangle round a part's box kept within the panel, and a scene's options as pills
// under what the panel lays, with the ring round the one chosen. The module with the document,
// panelDrawing.ts, plays them.
import { reckon } from "./cards/picture.js";
import { type Box, boxAround, type Fit, type Point } from "./frame.js";
import { type Drawn, rect, words } from "./line/shapes.js";

/** A part as a panel reports it, on the stage, before the camera puts it on the screen. */
export interface StagePart {
  readonly id: string;
  /** Its name for a screen reader, in the text language. */
  readonly label: string;
  /** What it shows of the state, as text. */
  readonly look: string;
  readonly box: Box;
  /** Its faces in sight, where it is drawn in depth: polygons within its box. */
  readonly outline?: readonly (readonly Point[])[];
}

/**
 * The parts on the screen, the stage under a camera's fit and the panel's corner at an origin of
 * the page: a box goes by its two corners as each corner of an outline goes, so an outline within
 * its box on the stage, as a host compares them, stays within it on the screen — the move is the
 * same arithmetic, which never turns one point past another, and a box reported by its size,
 * scaled apart from its corner, could lose a far corner of the outline to the rounding.
 */
export function partsOnScreen(
  parts: readonly StagePart[],
  fit: Fit,
  origin: Point,
): (Omit<StagePart, "outline"> & { readonly outline?: Point[][] })[] {
  const point = (p: Point): Point => ({
    x: p.x * fit.scale + fit.x + origin.x,
    y: p.y * fit.scale + fit.y + origin.y,
  });
  return parts.map(({ id, label, look, box, outline }) => {
    const corners = [box, { x: box.x + box.width, y: box.y + box.height }];
    const part = { id, label, look, box: boxAround(corners.map(point), 0) };
    return outline === undefined
      ? part
      : { ...part, outline: outline.map((polygon) => polygon.map(point)) };
  });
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

/**
 * The parts a view hides, by their IDs: those the lesson's step names, or outside a lesson the options
 * the host's own buttons say.
 */
export function hiddenOf(view: {
  readonly hidden?: readonly string[] | undefined;
  readonly lesson?: { readonly hidden?: readonly string[] } | undefined;
}): readonly string[] {
  return view.lesson?.hidden ?? view.hidden ?? [];
}

/** What a view leaves out of the panel, as a panel tells one from another by it. */
export const leftOut = (view: {
  readonly hidden?: readonly string[] | undefined;
  readonly hosted?: true | undefined;
  readonly lesson?: { readonly hidden?: readonly string[] } | undefined;
}): string => [...(view.hosted === true ? [" "] : []), ...hiddenOf(view)].join(" ");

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

/** A corner of a mark drawn as a polygon, kept within the panel as a rectangle's mark is. */
export function pointInPanel(
  p: Point,
  panel: { readonly width: number; readonly height: number },
): Point {
  return {
    x: Math.min(Math.max(p.x, HALF_STROKE), panel.width - HALF_STROKE),
    y: Math.min(Math.max(p.y, HALF_STROKE), panel.height - HALF_STROKE),
  };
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

/** An option's pill: its room above, its height, its least width, its type, the room inside and between two. */
export interface PillSizes {
  readonly above: number;
  readonly height: number;
  readonly least: number;
  readonly pad: number;
  readonly size: number;
  readonly gap: number;
}

/** An option laid as a pill: the option, its box and its label's type. */
export interface LaidPill<O> {
  readonly option: O;
  readonly box: Box;
  readonly size: number;
}

/**
 * A scene's options as pills under a top, in centred lines within the room a panel keeps from its
 * sides: each as wide as its label, at least the least, its type smaller where it would pass the
 * room; their figures, and the foot of what they take — the top itself where the scene lays none.
 * An option a lesson's step hides, by `shown`, is laid for its room alone and left out: no pill
 * shown moves for it, and the foot is that of the last pill shown, the top where none is.
 */
export function pillsUnder<O extends { readonly label: string }>(
  options: readonly O[] | null,
  width: number,
  edge: number,
  top: number,
  o: PillSizes,
  shown: (option: O) => boolean = () => true,
): { laid: LaidPill<O>[]; figures: Drawn[]; bottom: number } {
  if (options === null) return { laid: [], figures: [], bottom: top };
  const room = width - 2 * edge;
  const pills = options.map((option) => {
    const size = Math.min(o.size, (room - 2 * o.pad) / Math.max(1, reckon(option.label)));
    return {
      option,
      size,
      width: Math.min(room, Math.max(o.least, reckon(option.label) * size + 2 * o.pad)),
    };
  });
  const lines: (typeof pills)[] = [];
  let used = 0;
  for (const pill of pills) {
    const line = lines.at(-1);
    if (line !== undefined && used + o.gap + pill.width <= room) {
      line.push(pill);
      used += o.gap + pill.width;
    } else {
      lines.push([pill]);
      used = pill.width;
    }
  }
  const first = top + o.above;
  const laid: LaidPill<O>[] = [];
  lines.forEach((line, i) => {
    const total = line.reduce((sum, pill) => sum + pill.width, 0) + (line.length - 1) * o.gap;
    let x = (width - total) / 2;
    const y = first + i * (o.height + o.gap);
    for (const pill of line) {
      laid.push({
        option: pill.option,
        box: { x, y, width: pill.width, height: o.height },
        size: pill.size,
      });
      x += pill.width + o.gap;
    }
  });
  const kept = laid.filter((pill) => shown(pill.option));
  const figures = kept.flatMap(({ option, box, size }) => [
    rect("option", box.x, box.y, box.width, box.height, box.height / 2),
    words("option-face", box.x + box.width / 2, box.y + box.height / 2, size, option.label),
  ]);
  return { laid: kept, figures, bottom: Math.max(top, ...kept.map((p) => p.box.y + p.box.height)) };
}

/**
 * The letter an option of a panel is called by, as the answers beside the panel name it: its ID
 * upper-cased, where the ID is one letter; null for any other, which has no letter to show. Never
 * the letter of its place in the row, since the answers may stand in another order.
 */
export const optionLetter = (id: string): string | null =>
  /^[a-z]$/.test(id) ? id.toUpperCase() : null;

/** How far the ring round a part chosen lies out from its box. */
const CHOSEN_OUT = 3;

/** The ring round a part chosen, out from its box, its corners a radius round the box's. */
export function chosenRing(box: Box, radius: number): Drawn {
  const { x, y, width, height } = box;
  return rect(
    "option-chosen",
    x - CHOSEN_OUT,
    y - CHOSEN_OUT,
    width + 2 * CHOSEN_OUT,
    height + 2 * CHOSEN_OUT,
    radius + CHOSEN_OUT,
  );
}
