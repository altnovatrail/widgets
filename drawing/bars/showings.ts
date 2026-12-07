// The solver's showings on the panel of bars, worked out with no DOM from the scene's goal as the
// kind reads it, with no search, over the mode of parts. The count in steps: each thing the goal
// counts with the running count of its parts written in a badge at its picture's corner — every
// thing the goal takes in the order they stand, a group's from its first where the goal compares
// groups, a head at the plain kind's parts, as the technique gives every head those first —, and
// where the goal adds things or grows heads, the count in steps of what they take written under the
// bar's cells from where the things given end. The answer: the things the goal adds laid faded in
// the group's slots past those it holds now, as many as it still lacks; the heads the goal grows
// ringed, from the left, where grown heads stand; the group a goal names ringed; and the option
// that answers ringed. A group keeps slots for its faded things while they stand, which moves what
// lies beside and under it only where its room holds fewer. The parts under a showing say it.

import { countIs, countsOf, standing } from "../../kinds/bars/counts.js";
import type { Scene, State } from "../../kinds/bars/kind.js";
import { thingPart } from "../../kinds/bars/scene.js";
import { reckon } from "../cards/picture.js";
import { rect, words } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import type { Mark } from "../solver.js";
import {
  cellPart,
  type Figure,
  inParts,
  type Layout,
  optionPart,
  pictureFigure,
  placed,
  SIZES,
  type Spare,
  stripFigures,
} from "./layout.js";
import { answerLook, countedLook, type Language, stepLook } from "./text.js";

/** A thing the count in steps reaches, by its part, with the count there. */
export interface Counted {
  readonly part: string;
  readonly count: number;
}

/** A cell of the bar the count in steps is written under, by its number, with the count. */
export interface Stepped {
  readonly cell: number;
  readonly count: number;
}

/**
 * What the tutor shows: the counts in steps at things and under the bar's cells, the things of the
 * answer laid faded in a group, and the parts the answer rings — an option, a group, a head.
 */
export interface Showing {
  readonly counts: readonly Counted[];
  readonly steps: readonly Stepped[];
  readonly faded: (Spare & { readonly thing: string }) | null;
  readonly framed: readonly string[];
}

/** A showing that lays nothing, which each showing fills in. */
export const NOTHING: Showing = { counts: [], steps: [], faded: null, framed: [] };

/** A witness's member as a list of strings or of numbers, as the kind writes it. */
const listOf = <T>(witness: Scene["witness"], member: string): readonly T[] =>
  (witness?.[member] ?? []) as unknown as readonly T[];

/** The running counts of things in turn, by their parts and the parts each has. */
function running(things: readonly string[], each: readonly number[]): Counted[] {
  let count = 0;
  return things.map((part, i) => {
    count += each[i] ?? 0;
    return { part, count };
  });
}

/**
 * The count in steps the goal reads, off the scene whatever the state: of `parts`, `reach` and
 * `heads`, each thing of the witness with the running count of its parts, and of `reach` and
 * `heads` the witness's steps under the cells they reach from the end of the things given; of
 * `most-parts`, each group's things counted from its first. Refused with no goal, `no-goal`; on a
 * scene of rows, or a goal that compares rows, by pairs, `no-steps`.
 */
export function stepsShown(scene: Scene): Showing | string {
  if (!inParts(scene)) return "no-steps";
  const { goal, witness } = scene;
  if (goal === null) return "no-goal";
  if (goal.asks === "most-parts") {
    const counts: Counted[] = [];
    const stood = standing(scene, countsOf(scene, {}));
    for (const group of scene.groups) {
      const things = stood.filter((t) => t.group === group.id);
      const each = things.map((t) => scene.things.get(t.thing)?.parts ?? 0);
      counts.push(
        ...running(
          things.map((t) => t.part),
          each,
        ),
      );
    }
    return { ...NOTHING, counts };
  }
  if (goal.asks !== "parts" && goal.asks !== "reach" && goal.asks !== "heads") return "no-steps";
  const each = listOf<number>(witness, "each");
  const counts = running(listOf<string>(witness, "things"), each);
  const from = each.reduce((sum, n) => sum + n, 0);
  const steps = listOf<number>(witness, "steps").map((step) => ({
    cell: from + step,
    count: step,
  }));
  return { ...NOTHING, counts, steps };
}

/**
 * The goal's answer at a state: of `reach`, the things the group still lacks of the answer's, past
 * those the state added, laid faded; of `heads`, the heads grown at the answer, from the left,
 * ringed; the group a goal names ringed; and the option that answers ringed. Refused with no goal,
 * `no-goal`; on a scene of rows, or where it would lay nothing — no option and nothing to add, ring
 * or name —, `no-answer`.
 */
export function answerShown(scene: Scene, state: State): Showing | string {
  if (!inParts(scene)) return "no-answer";
  const { goal, answer, answering } = scene;
  if (goal === null) return "no-goal";
  const framed = answering === null ? [] : [optionPart(answering)];
  let faded: Showing["faded"] = null;
  if (goal.asks === "reach" && typeof answer === "number") {
    const given = scene.groups.find((g) => g.id === goal.to)?.items ?? [];
    const before = given.find(([id]) => id === goal.thing)?.[1] ?? 0;
    const added = countIs(countsOf(scene, state), goal.to, goal.thing) - before;
    const count = Math.max(0, answer - added);
    if (count > 0) faded = { group: goal.to, thing: goal.thing, count };
  }
  if (goal.asks === "heads" && typeof answer === "number") {
    const heads = scene.groups.find((g) => g.id === goal.in)?.heads;
    if (heads != null) {
      const grown = goal.of === heads.plain ? heads.count - answer : answer;
      for (let n = 1; n <= grown; n++) framed.push(thingPart(goal.in, n));
    }
  }
  if (typeof answer === "string") framed.push(answer);
  if (faded === null && framed.length === 0) return "no-answer";
  return { ...NOTHING, faded, framed };
}

/** The members of two lists, each once by its key, the later's kept where both have one. */
const both = <T>(a: readonly T[], b: readonly T[], key: (one: T) => string): T[] => {
  const later = new Set(b.map(key));
  return [...a.filter((one) => !later.has(key(one))), ...b];
};

/** Two showings of one version together: each thing, cell and part once, the later's faded things. */
export function joined(before: Showing, showing: Showing): Showing {
  return {
    counts: both(before.counts, showing.counts, (c) => c.part),
    steps: both(before.steps, showing.steps, (s) => String(s.cell)),
    faded: showing.faded ?? before.faded,
    framed: both(before.framed, showing.framed, String),
  };
}

/** The room the faded things of a showing ask their group to keep, where they stand. */
export const spareOf = (showing: Showing | undefined): Spare | null =>
  showing?.faded == null ? null : { group: showing.faded.group, count: showing.faded.count };

/** How far a badge's ends lie out from its number. */
const BADGE_PAD = 2;

/**
 * What a showing lays over a layout laid with its spare slots: the faded things in their group's
 * slots past those its things stand in, each picture and strip; a badge at each counted thing's
 * picture, at its top right, within it; the count in steps under each cell, but where the state
 * writes its own, `written`; and its marks, each part framed ringed.
 */
export function shownLaid(
  l: Layout,
  scene: Scene,
  showing: Showing,
  written: ReadonlySet<number>,
): { readonly figures: readonly Figure[]; readonly marks: readonly Mark[] } {
  const s = SIZES[l.device];
  const figures: Figure[] = [];
  const faded = showing.faded;
  const g = faded === null ? undefined : l.groups.find((one) => one.group.id === faded.group);
  const thing = faded === null ? undefined : scene.things.get(faded.thing);
  if (faded !== null && g !== undefined && thing !== undefined) {
    const held = l.things.filter((t) => t.standing.group === faded.group).length;
    for (const slot of g.slots.slice(held, held + faded.count)) {
      const at = { ...placed(slot, thing, l.device), thing, standing: { head: false } };
      figures.push(pictureFigure(at, "thing faded"), ...stripFigures(at, true));
    }
  }
  const things = new Map(l.things.map((t) => [t.standing.part, t] as const));
  const size = s.bar.step;
  for (const { part, count } of showing.counts) {
    const t = things.get(part);
    if (t === undefined) continue;
    const text = String(count);
    const height = 1.4 * size;
    const width = Math.min(t.picture.width, Math.max(height, reckon(text) * size + 2 * BADGE_PAD));
    const x = t.picture.x + t.picture.width - width;
    const y = t.picture.y;
    figures.push(
      rect("shown-badge", x, y, width, height, height / 2),
      words("shown-count", x + width / 2, y + height / 2, size, text),
    );
  }
  const cells = new Map((l.bar?.cells ?? []).map((c) => [c.n, c] as const));
  for (const { cell, count } of showing.steps) {
    const c = cells.get(cell);
    if (c !== undefined && !written.has(cell)) {
      figures.push(words("shown-step", c.step.x, c.step.y, size, String(count)));
    }
  }
  const marks = showing.framed.map((id) => ({ id, kind: "answer" }));
  return { figures, marks };
}

/**
 * The parts with what a showing says of each, after what the state says: a thing counted "counted
 * 6", a cell its step is written under "step 4" — none where the state writes its own, `written` —,
 * a part ringed "answer", the group the answer's things lie faded in "answer, 5 more".
 */
export function shownSaid(
  parts: readonly StagePart[],
  showing: Showing,
  written: ReadonlySet<number>,
  lang: Language,
): StagePart[] {
  const said = new Map<string, string>();
  const add = (id: string, words: string) => {
    const had = said.get(id);
    said.set(id, had === undefined ? words : `${had}, ${words}`);
  };
  for (const { part, count } of showing.counts) add(part, countedLook(count, lang));
  for (const { cell, count } of showing.steps) {
    if (!written.has(cell)) add(cellPart(cell), stepLook(count, lang));
  }
  for (const part of showing.framed) add(part, answerLook(0, lang));
  if (showing.faded !== null) add(showing.faded.group, answerLook(showing.faded.count, lang));
  return parts.map((part) => {
    const words = said.get(part.id);
    if (words === undefined) return part;
    return { ...part, look: part.look === "" ? words : `${part.look}, ${words}` };
  });
}
