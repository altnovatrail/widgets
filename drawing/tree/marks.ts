// The marks of the panel of tree, worked out with no DOM: which parts are marked — the solver's
// answer, a lesson's parts and its next tap, the tutor's highlights, the keys' cursor —, each drawn
// as the rectangle round its part's box that `markBox` of the shared panel gives: a node's cell, the
// root's target, a tick cell, a group of the choices or a thing of it, an option's pill as a pill.
// A run of nodes a lesson or a highlight names together, cells one under another in a column, is
// one outline round them all, as the brief's hint names a run of leaves. The option chosen is the
// state's, ringed with it.

import type { Move, Scene, State } from "../../kinds/tree/kind.js";
import type { Lesson } from "../../shell/widget.js";
import type { Box } from "../frame.js";
import { allMarks, type Mark } from "../solver.js";
import { movedParts } from "./gesture.js";

/**
 * Every mark on the panel, in the order it lays them, the last over the others: the solver's
 * answer, a lesson's parts and its next tap where the step shows the best path, the tutor's
 * highlights and the keys' cursor. A next take of a holder's coin marks the first of its value.
 */
export function panelMarks(
  lesson: Lesson<State, Move> | undefined,
  highlights: readonly string[],
  cursor: string | undefined,
  answer: readonly Mark[] = [],
  scene?: Scene,
): readonly Mark[] {
  const moved = (stage: { readonly move: Move }) => movedParts(stage, scene);
  return [...answer, ...allMarks(moved, lesson, undefined, highlights, cursor)];
}

/** The kinds of mark that a run of cells one under another takes as one outline round them all. */
const GROUPED: readonly string[] = ["highlight", "lesson"];

/** Two lengths closer than the screen tells apart. */
const near = (a: number, b: number): boolean => Math.abs(a - b) < 0.01;

/** Whether a box lies right under another, in its column, their edges touching. */
const under = (above: Box, box: Box): boolean =>
  near(above.x, box.x) && near(above.width, box.width) && near(above.y + above.height, box.y);

/**
 * The marks with each run of a grouped kind joined: two or more of its nodes, by the IDs given,
 * whose cells stand one under another in a column, their edges touching, become one mark, by the
 * run's IDs joined by "+", round the box that holds them all; a part that is no node, as an option's
 * pill, stays alone. Gives the marks and their boxes, those of the runs added.
 */
export function outlined(
  marks: readonly Mark[],
  boxes: ReadonlyMap<string, Box>,
  nodes: ReadonlySet<string>,
): { readonly marks: readonly Mark[]; readonly boxes: ReadonlyMap<string, Box> } {
  const all = new Map(boxes);
  const out: Mark[] = [];
  const done = new Set<Mark>();
  for (const mark of marks) {
    if (done.has(mark)) continue;
    const box = boxes.get(mark.id);
    if (!GROUPED.includes(mark.kind) || box === undefined || !nodes.has(mark.id)) {
      out.push(mark);
      continue;
    }
    const kin = marks.filter(
      (m) => m.kind === mark.kind && boxes.has(m.id) && nodes.has(m.id) && !done.has(m),
    );
    const run = [mark];
    let [top, bottom] = [box, box];
    for (let grew = true; grew; ) {
      grew = false;
      for (const m of kin) {
        const b = boxes.get(m.id) as Box;
        if (run.includes(m)) continue;
        if (under(bottom, b)) bottom = b;
        else if (under(b, top)) top = b;
        else continue;
        run.push(m);
        grew = true;
      }
    }
    for (const m of run) done.add(m);
    if (run.length === 1) {
      out.push(mark);
      continue;
    }
    const id = run.map((m) => m.id).join("+");
    all.set(id, { ...top, height: bottom.y + bottom.height - top.y });
    out.push({ id, kind: mark.kind });
  }
  return { marks: out, boxes: all };
}
