// The marks of the panel of cycle, worked out with no DOM: which parts are marked — a lesson's
// parts and its next tap, the tutor's highlights, the keys' cursor — and the figure each mark is
// drawn as. On a dial a clock is marked by a ring, round its rim, or for the keys' cursor within
// it; on a wheel a day by a pill round its own, clear of the ring round the day chosen, or for the
// cursor within it, and the peg by a ring round it, on a page as on a wheel. A gap and a hand are
// marked along their outline; an hour, a button, a sheet, a cell of the strip, a date, a heading
// and a row of weeks by a rectangle round its box, the cursor on its edge. Every mark keeps within
// the panel.

import type { Move, State } from "../../kinds/cycle/kind.js";
import { placePart } from "../../kinds/cycle/ring.js";
import { pegPart } from "../../kinds/cycle/wheel.js";
import type { Lesson } from "../../shell/widget.js";
import { pathOf } from "../dots/layout.js";
import type { Box } from "../frame.js";
import { circle, type Drawn, path, rect } from "../line/shapes.js";
import { inPanel, type StagePart } from "../panel.js";
import { allMarks, type Mark } from "../solver.js";
import { movedParts } from "./gesture.js";
import type { Layout } from "./layout.js";
import type { RingLayout } from "./ring.js";
import type { WheelLayout } from "./wheel.js";

/**
 * Every mark on the panel, in the order it lays them, the last over the others: a lesson's parts
 * and its next tap where the step shows the best path, the tutor's highlights and the keys' cursor.
 * The clock or the day chosen is the state's, ringed with it. A wheel's next tap of a week is «+7»
 * where its scene has it.
 */
export function panelMarks(
  lesson: Lesson<State, Move> | undefined,
  highlights: readonly string[],
  cursor: string | undefined,
  week = false,
): readonly Mark[] {
  return allMarks((stage) => movedParts(stage, week), lesson, undefined, highlights, cursor);
}

/**
 * How far out of a part a mark is drawn: the keys' cursor on a clock within its rim, clear of the
 * ring round the clock chosen, and on the edge of any other part; what points at the part — a
 * lesson's mark, its next tap, the tutor's highlight — round it.
 */
const distance = (kind: string, clock: boolean): number => {
  if (kind === "cursor") return clock ? -3 : 0;
  return clock ? 5 : 2;
};

/**
 * How far out of a day's pill a mark is drawn on the brief's wheel: what points at it past the
 * ring round the day chosen, 3 out, and its stroke; the cursor within the pill, clear of its name.
 */
const DAY_OUT = { cursor: -2, pointing: 6 } as const;

/** Half the widest stroke of a mark, which keeps a ring inside the panel's edge. */
const HALF_STROKE = 1.5;

/** A part's outline as a path, or a rectangle round its box, a mark's way out of it, in the panel. */
function aroundPart(look: string, part: StagePart, out: number, panel: Box): Drawn {
  if (part.outline !== undefined) {
    return path(look, part.outline.map((polygon) => pathOf(polygon, true)).join(" "));
  }
  const b = part.box;
  const m = inPanel(
    { x: b.x - out, y: b.y - out, width: b.width + 2 * out, height: b.height + 2 * out },
    panel,
  );
  return rect(look, m.x, m.y, m.width, m.height, 6 + out);
}

/**
 * The figures of the marks on the parts given of a dial, each of the class `mark` and its kind,
 * within the panel; a mark on a part the panel lacks lays nothing.
 */
export function markFigures(
  marks: readonly Mark[],
  parts: readonly StagePart[],
  l: Layout,
): Drawn[] {
  const byId = new Map(parts.map((part) => [part.id, part] as const));
  const clocks = new Map(l.clocks.map((c) => [c.clock.id, c] as const));
  const panel = { x: 0, y: 0, width: l.width, height: l.height };
  return marks.flatMap((mark): Drawn[] => {
    const look = `mark ${mark.kind}`;
    const c = clocks.get(mark.id);
    if (c !== undefined) {
      const { x, y } = c.centre;
      const room = Math.min(x, l.width - x, y, l.height - y) - HALF_STROKE;
      return [circle(look, x, y, Math.min(c.size / 2 + distance(mark.kind, true), room))];
    }
    const part = byId.get(mark.id);
    return part === undefined ? [] : [aroundPart(look, part, distance(mark.kind, false), panel)];
  });
}

/**
 * The figures of the marks on the parts given of a wheel, each of the class `mark` and its kind,
 * within the panel: a day by a pill, the peg by a ring, any other part as on a dial; a mark on a
 * part the panel lacks lays nothing.
 */
export function wheelMarkFigures(
  marks: readonly Mark[],
  parts: readonly StagePart[],
  l: WheelLayout,
): Drawn[] {
  const byId = new Map(parts.map((part) => [part.id, part] as const));
  const days = new Set(l.days.map((d) => d.day.id));
  const panel = { x: 0, y: 0, width: l.width, height: l.height };
  return marks.flatMap((mark): Drawn[] => {
    const look = `mark ${mark.kind}`;
    const part = byId.get(mark.id);
    if (part === undefined) return [];
    const cursor = mark.kind === "cursor";
    const b = part.box;
    if (days.has(mark.id)) {
      const out = (cursor ? DAY_OUT.cursor : DAY_OUT.pointing) * l.scale;
      const m = inPanel(
        { x: b.x - out, y: b.y - out, width: b.width + 2 * out, height: b.height + 2 * out },
        panel,
      );
      return [rect(look, m.x, m.y, m.width, m.height, m.height / 2)];
    }
    return [pegOrPart(look, mark, part, panel)];
  });
}

/** The peg ringed round its disc; any other part as on a dial. */
function pegOrPart(look: string, mark: Mark, part: StagePart, panel: Box): Drawn {
  const out = distance(mark.kind, false);
  if (mark.id !== pegPart) return aroundPart(look, part, out, panel);
  const b = part.box;
  return circle(look, b.x + b.width / 2, b.y + b.height / 2, b.width / 2 + out + 1);
}

/**
 * The figures of the marks on the parts given of a ring of places, within the panel: a place by a
 * ring round it, or for the cursor within it, any other part as on a dial.
 */
export function ringMarkFigures(
  marks: readonly Mark[],
  parts: readonly StagePart[],
  l: RingLayout,
): Drawn[] {
  const byId = new Map(parts.map((part) => [part.id, part] as const));
  const places = new Set(l.places.map(({ place }) => placePart(place)));
  const panel = { x: 0, y: 0, width: l.width, height: l.height };
  return marks.flatMap((mark): Drawn[] => {
    const part = byId.get(mark.id);
    if (part === undefined) return [];
    const look = `mark ${mark.kind}`;
    const out = distance(mark.kind, false);
    if (!places.has(mark.id)) return [aroundPart(look, part, out, panel)];
    const b = part.box;
    return [circle(look, b.x + b.width / 2, b.y + b.height / 2, b.width / 2 + out)];
  });
}

/**
 * The figures of the marks on the parts given of a month's page or a strip of dates, each of the
 * class `mark` and its kind, within the panel: the peg by a ring, a date, a heading, a row of weeks
 * and a button by a rectangle round its box; a mark on a part the panel lacks lays nothing.
 */
export function pageMarkFigures(
  marks: readonly Mark[],
  parts: readonly StagePart[],
  l: Pick<WheelLayout, "width" | "height">,
): Drawn[] {
  const byId = new Map(parts.map((part) => [part.id, part] as const));
  const panel = { x: 0, y: 0, width: l.width, height: l.height };
  return marks.flatMap((mark): Drawn[] => {
    const part = byId.get(mark.id);
    return part === undefined ? [] : [pegOrPart(`mark ${mark.kind}`, mark, part, panel)];
  });
}
