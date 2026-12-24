// The solver's showings on the panel of bars, worked out with no DOM from the scene's goal as the
// kind reads it, with no search. Over the mode of parts, the count in steps: each thing the goal
// counts with the running count of its parts written in a badge at its picture's corner — every
// thing the goal takes in the order they stand, a group's from its first where the goal compares
// groups, a head at the plain kind's parts, as the technique gives every head those first —, and
// where the goal adds things or grows heads, the count in steps of what they take written under the
// bar's cells from where the things given end. The answer: the things the goal adds laid faded in
// the group's slots past those it holds now, as many as it still lacks; the heads the goal grows
// ringed, from the left, where grown heads stand; the group a goal names ringed; and the option
// that answers ringed. Over the mode of rows, the pairs of two rows, a line between each thing and
// its pair, the things left over ringed; the answer, the option or the group that answers ringed,
// and of same the things its moves still put into a row faded at its end, those they take ringed;
// and a row's things numbered from 1, which the class show lays. A group keeps slots for its faded
// things while they stand, which moves what lies beside and under it only where its room holds
// fewer. The parts under a showing say it.

import { countIs, countsOf, standing } from "../../kinds/bars/counts.js";
import type { Scene, State } from "../../kinds/bars/kind.js";
import { packOf, thingPart } from "../../kinds/bars/scene.js";
import { reckon } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { path, rect, words } from "../line/shapes.js";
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
import {
  comparedOf,
  type Faded,
  pairsOf,
  rowIds,
  rowNamed,
  sameAnswer,
  thingsOf,
} from "./pairs.js";
import { answerLook, countedLook, type Language, pairLook, stepLook } from "./text.js";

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
 * What the tutor shows: the counts in steps at things and under the bar's cells, or a row's things
 * numbered; the things of the answer laid faded in a group; the parts the answer rings — an option,
 * a group, a head, a thing that leaves —; the pairs of two rows; and the things left over.
 */
export interface Showing {
  readonly counts: readonly Counted[];
  readonly steps: readonly Stepped[];
  readonly faded: readonly Faded[];
  readonly framed: readonly string[];
  readonly pairs: readonly (readonly [string, string])[];
  readonly over: readonly string[];
}

/** A showing that lays nothing, which each showing fills in. */
export const NOTHING: Showing = {
  counts: [],
  steps: [],
  faded: [],
  framed: [],
  pairs: [],
  over: [],
};

/** Whether a part is a pack of ten: its group's ID, "-p" and its place. */
const isPack = (part: string): boolean => /-p\d+$/.test(part);

/** Whether a scene lays a kind in packs of ten. */
const inPacks = (scene: Scene): boolean => [...scene.things.values()].some((thing) => thing.packs);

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
 * ringed; of `same`, the things its fewest moves still put into a row laid faded at its end, and
 * those they still take from another ringed, but for things in packs of ten; the group a goal
 * names ringed; of `paired`, the things left over ringed; and the option that answers ringed. Refused with no goal, `no-goal`; where it would lay nothing — no option and
 * nothing to add, ring or name —, `no-answer`.
 */
export function answerShown(scene: Scene, state: State): Showing | string {
  const { goal, answer, answering } = scene;
  if (goal === null) return "no-goal";
  const framed = answering === null ? [] : [optionPart(answering)];
  let faded: readonly Faded[] = [];
  if (goal.asks === "reach" && typeof answer === "number") {
    const given = scene.groups.find((g) => g.id === goal.to)?.items ?? [];
    const before = given.find(([id]) => id === goal.thing)?.[1] ?? 0;
    const added = countIs(countsOf(scene, state), goal.to, goal.thing) - before;
    const count = Math.max(0, answer - added);
    if (count > 0) faded = [{ group: goal.to, thing: goal.thing, count }];
  }
  // Things in packs of ten move by the ten, which no faded thing or ring of one shows.
  if (goal.asks === "same" && !inPacks(scene)) {
    const still = sameAnswer(scene, countsOf(scene, state));
    faded = still.faded;
    framed.push(...still.leaving);
  }
  if (goal.asks === "heads" && typeof answer === "number") {
    const heads = scene.groups.find((g) => g.id === goal.in)?.heads;
    if (heads != null) {
      const grown = goal.of === heads.plain ? heads.count - answer : answer;
      for (let n = 1; n <= grown; n++) framed.push(thingPart(goal.in, n));
    }
  }
  if (typeof answer === "string") framed.push(answer);
  if (Array.isArray(answer)) framed.push(...answer);
  if (faded.length === 0 && framed.length === 0) return "no-answer";
  return { ...NOTHING, faded, framed };
}

/**
 * The pairs of two rows at a state, a thing of one with the thing of the other in its place in the
 * order they stand, and the things of the longer left over: the rows named, each by its group, or
 * by its kind where the rows are by kind; or else the two the goal compares, or the panel's two.
 * Refused on a scene of parts, `no-rows`; a row the panel does not lay, or none named where it lays
 * one, `no-row`; with none named where it lays three or more, `name-rows`; a row of things in
 * packs of ten, which pair by no one thing, `in-packs`.
 */
export function pairsShown(
  scene: Scene,
  state: State,
  rows: readonly string[] | undefined,
): Showing | string {
  if (inParts(scene)) return "no-rows";
  const two = rows === undefined ? comparedOf(scene) : rows.map((id) => rowNamed(scene, id));
  if (two === null) return rowIds(scene).length > 2 ? "name-rows" : "no-row";
  const [a, b] = two;
  if (a == null || b == null) return "no-row";
  const counts = countsOf(scene, state);
  const [one, other] = [thingsOf(scene, counts, a), thingsOf(scene, counts, b)];
  if ([...one, ...other].some(isPack)) return "in-packs";
  return { ...NOTHING, ...pairsOf(one, other) };
}

/**
 * A row's things numbered from 1 at a state, in the order they stand, a pack of ten by its ten —
 * 10, 20, then the ones on from them —: the row by its group, or by its kind where the rows are by
 * kind. What it shows the row shows already, so it reveals nothing
 * the solver knows. Refused on a scene of parts, `no-rows`; a row the panel does not lay, `no-row`.
 */
export function countShown(scene: Scene, state: State, row: string): Showing | string {
  if (inParts(scene)) return "no-rows";
  const selection = rowNamed(scene, row);
  if (selection === null) return "no-row";
  const things = thingsOf(scene, countsOf(scene, state), selection);
  let count = 0;
  return {
    ...NOTHING,
    counts: things.map((part) => {
      count += isPack(part) ? packOf : 1;
      return { part, count };
    }),
  };
}

/** The members of two lists, each once by its key, the later's kept where both have one. */
const both = <T>(a: readonly T[], b: readonly T[], key: (one: T) => string): T[] => {
  const later = new Set(b.map(key));
  return [...a.filter((one) => !later.has(key(one))), ...b];
};

/**
 * Two showings of one version together: each thing, cell, part and pair once, the later's faded
 * things where it lays any.
 */
export function joined(before: Showing, showing: Showing): Showing {
  return {
    counts: both(before.counts, showing.counts, (c) => c.part),
    steps: both(before.steps, showing.steps, (s) => String(s.cell)),
    faded: showing.faded.length > 0 ? showing.faded : before.faded,
    framed: both(before.framed, showing.framed, String),
    pairs: both(before.pairs, showing.pairs, (p) => p.join(" ")),
    over: both(before.over, showing.over, String),
  };
}

/** The room the faded things of a showing ask their groups to keep, each group once. */
export function spareOf(showing: Showing | undefined): readonly Spare[] {
  const room = new Map<string, number>();
  for (const { group, count } of showing?.faded ?? []) {
    room.set(group, (room.get(group) ?? 0) + count);
  }
  return [...room].map(([group, count]) => ({ group, count }));
}

/** A straight line from the box of one thing to the box of its pair, edge to edge. */
function pairLine(a: Box, b: Box): string {
  const r = (n: number) => Math.round(n * 10) / 10;
  const [up, down] = a.y <= b.y ? [a, b] : [b, a];
  if (up.y + up.height <= down.y) {
    const x1 = up.x + up.width / 2;
    const x2 = down.x + down.width / 2;
    return `M${r(x1)} ${r(up.y + up.height)} L${r(x2)} ${r(down.y)}`;
  }
  const [left, right] = a.x <= b.x ? [a, b] : [b, a];
  const y = left.y + left.height / 2;
  return `M${r(left.x + left.width)} ${r(y)} L${r(right.x)} ${r(right.y + right.height / 2)}`;
}

/**
 * The figures of the things a showing lays faded, in their groups' slots past those the group's
 * things stand in and, in a row, past the places things left it: a picture and its strip of parts,
 * a picture alone in a row, its side the slot's height.
 */
function fadedFigures(l: Layout, scene: Scene, faded: readonly Faded[]): Figure[] {
  const figures: Figure[] = [];
  const laid = new Map<string, number>();
  for (const one of faded) {
    const g = l.groups.find((group) => group.group.id === one.group);
    const thing = scene.things.get(one.thing);
    if (g === undefined || thing === undefined) continue;
    const held =
      l.things.filter((t) => t.standing.group === one.group).length +
      l.left.filter((place) => place.group === g.group.id).length +
      (laid.get(one.group) ?? 0);
    laid.set(one.group, (laid.get(one.group) ?? 0) + one.count);
    for (const slot of g.slots.slice(held, held + one.count)) {
      if (inParts(scene)) {
        const at = { ...placed(slot, thing, l.device), thing, standing: { head: false } };
        figures.push(pictureFigure(at, "thing faded"), ...stripFigures(at, true));
      } else {
        const side = slot.height;
        const picture = {
          x: slot.x + (slot.width - side) / 2,
          y: slot.y,
          width: side,
          height: side,
        };
        figures.push(pictureFigure({ picture, thing, standing: { head: false } }, "thing faded"));
      }
    }
  }
  return figures;
}

/** How far over a card its badge rises, clear of the card's number and under the answer's ring. */
const CARD_RISE = 4;

/** How far a badge's ends lie out from its number. */
const BADGE_PAD = 2;

/**
 * What a showing lays over a layout laid with its spare slots: the faded things in their groups'
 * slots; a line between each thing and its pair; a badge at each counted thing's picture, at its
 * top right, within it, or a little over a card, clear of its number; the count in steps under each cell, but where the state writes its own,
 * `written`; and its marks, each part framed ringed, each thing left over ringed.
 */
export function shownLaid(
  l: Layout,
  scene: Scene,
  showing: Showing,
  written: ReadonlySet<number>,
): { readonly figures: readonly Figure[]; readonly marks: readonly Mark[] } {
  const s = SIZES[l.device];
  const figures = fadedFigures(l, scene, showing.faded);
  const things = new Map(l.things.map((t) => [t.standing.part, t] as const));
  for (const [a, b] of showing.pairs) {
    const one = things.get(a);
    const other = things.get(b);
    if (one !== undefined && other !== undefined) {
      figures.push(path("shown-pair", pairLine(one.picture, other.picture)));
    }
  }
  const size = s.bar.step;
  for (const { part, count } of showing.counts) {
    const t = things.get(part);
    if (t === undefined) continue;
    const text = String(count);
    const height = 1.4 * size;
    const width = Math.min(t.picture.width, Math.max(height, reckon(text) * size + 2 * BADGE_PAD));
    const x = t.picture.x + t.picture.width - width;
    const y = t.picture.y - (t.thing.picture === null ? CARD_RISE : 0);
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
  const marks = [
    ...showing.framed.map((id) => ({ id, kind: "answer" })),
    ...showing.over.map((id) => ({ id, kind: "over" })),
  ];
  return { figures, marks };
}

/**
 * The parts with what a showing says of each, after what the state says: a thing counted "counted
 * 6", a cell its step is written under "step 4" — none where the state writes its own, `written` —,
 * a part ringed "answer", the group the answer's things lie faded in "answer, 5 more", a thing of a
 * pair "paired", one left over "left over".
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
  for (const { group, count } of spareOf(showing)) add(group, answerLook(count, lang));
  for (const [a, b] of showing.pairs) {
    add(a, pairLook(false, lang));
    add(b, pairLook(false, lang));
  }
  for (const part of showing.over) add(part, pairLook(true, lang));
  return parts.map((part) => {
    const words = said.get(part.id);
    if (words === undefined) return part;
    return { ...part, look: part.look === "" ? words : `${part.look}, ${words}` };
  });
}
