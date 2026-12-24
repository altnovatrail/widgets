// What a state of the mode of parts shows on the panel of bars, worked out with no DOM over its
// layout: where the scene fills the bar, each thing's cells in its group's tint from the bar's
// left, group by group as the things stand, past the bar's end where they make more; under the last
// cell of each thing a group holds past what the scene gives it, the count in steps of their parts
// — 2, 4, 6, … —, as the child counts on, a finger for each thing added; the option chosen ringed;
// the time the years reach, "in 4 years", in the words of the interface's language, between their
// buttons, and "5 boxes" under a group that stands for as many; and every part with its label and what it shows, the thing a tap chose to move among
// them.

import { boxPart } from "../../kinds/bars/parts.js";
import { pictureOf, type Scene, type Thing } from "../../kinds/bars/scene.js";
import { reckon } from "../cards/picture.js";
import { rect, words } from "../line/shapes.js";
import { chosenRing, type StagePart } from "../panel.js";
import {
  type ButtonMove,
  cellPart,
  type Figure,
  gapPart,
  goesBack,
  inParts,
  type LaidThing,
  type Layout,
  optionPart,
  SIZES,
  WHOLE_PART,
} from "./layout.js";
import {
  addLabel,
  boxLabel,
  cardName,
  cellLabel,
  copiesSaid,
  countedLook,
  dealLabel,
  gapLabel,
  groupLabel,
  growLabel,
  type Language,
  overLabel,
  packLabel,
  pictureName,
  rowLabel,
  said,
  thingLabel,
  timeSaid,
  undoLabel,
  wholeLabel,
  yearLabel,
} from "./text.js";

/** How far inside its cell a cell's tint lies, so that the cell's edge stays seen. */
const TINT_INSET = 2;

/** Each cell of the bar the things fill, by its number, with the thing that fills it. */
export function filling(l: Layout, scene: Scene): ReadonlyMap<number, LaidThing> {
  const filled = new Map<number, LaidThing>();
  if (!scene.fill) return filled;
  for (const t of l.things) {
    const cells = t.standing.cells;
    if (cells === null) continue;
    for (let n = cells[0]; n <= cells[1]; n++) filled.set(n, t);
  }
  return filled;
}

/**
 * The count in steps under the last cell of each thing a group holds past what the scene gives it,
 * each group's counted from its first such thing: by the cell's number, the count written there.
 */
export function stepsOf(l: Layout, scene: Scene): ReadonlyMap<number, number> {
  const steps = new Map<number, number>();
  if (!scene.fill) return steps;
  for (const g of l.groups) {
    const given = new Map(g.group.items);
    const seen = new Map<string, number>();
    let count = 0;
    for (const t of l.things) {
      const { standing: st } = t;
      if (st.group !== g.group.id || st.head || st.cells === null) continue;
      const k = (seen.get(st.thing) ?? 0) + 1;
      seen.set(st.thing, k);
      // A closed fence hides what a state counts past what the scene gives too: no count there.
      if (st.hidden || k <= (given.get(st.thing) ?? 0)) continue;
      count += t.thing.parts ?? 0;
      steps.set(st.cells[1], count);
    }
  }
  return steps;
}

/**
 * What a state lays over the layout: the bar's tints and its counts in steps, the ring chosen.
 * While the bar fills, the cells `unfilled` names are laid as yet empty, and so are their counts in
 * steps.
 */
export function shownFigures(
  l: Layout,
  scene: Scene,
  chosen: string | null,
  unfilled: ReadonlySet<number> = new Set(),
): Figure[] {
  const s = SIZES[l.device];
  const figures: Figure[] = [];
  const cells = new Map((l.bar?.cells ?? []).map((c) => [c.n, c]));
  const groups = new Map(l.groups.map((g) => [g.group.id, g.n]));
  for (const [n, t] of filling(l, scene)) {
    const c = cells.get(n);
    if (c === undefined || unfilled.has(n)) continue;
    const look = `tint tint-${groups.get(t.standing.group) ?? 1}${c.over ? " over" : ""}`;
    figures.push(
      rect(
        look,
        c.box.x + TINT_INSET,
        c.box.y + TINT_INSET,
        c.box.width - 2 * TINT_INSET,
        c.box.height - 2 * TINT_INSET,
        1,
      ),
    );
  }
  for (const [n, count] of stepsOf(l, scene)) {
    const c = cells.get(n);
    if (c !== undefined && !unfilled.has(n))
      figures.push(words("step", c.step.x, c.step.y, s.bar.step, String(count)));
  }
  const o = l.options.find((laid) => laid.option.id === chosen);
  if (o !== undefined) figures.push(chosenRing(o.box, o.box.height / 2));
  return figures;
}

/** The time the years reach, written between the buttons of year; nothing where none is played. */
export function timeFigures(l: Layout, lang: Language): Figure[] {
  if (l.time === null) return [];
  const { years, x, y, size } = l.time;
  return [words("time", x, y, size, timeSaid(years, lang))];
}

/**
 * How many a group stands for, "5 boxes", written under its things, moved right where the words
 * would pass the panel's left side; nothing where each group stands for itself.
 */
export function copiesFigures(l: Layout, lang: Language): Figure[] {
  return l.groups.flatMap(({ group, copies }) => {
    if (copies === null) return [];
    const text = copiesSaid(copies.count, group.holder, lang);
    const x = Math.max(copies.x, (reckon(text) * copies.size) / 2 + 2);
    return [words("copies", x, copies.y, copies.size, text)];
  });
}

/**
 * The part the bar's cells count, where every thing of the scene with parts counts one; null where
 * they count two, or a card's, which have no name.
 */
function countedPart(scene: Scene) {
  const parts = new Set(
    [...scene.things.values()].flatMap((t) => (t.parts === null ? [] : [t.part])),
  );
  return parts.size === 1 ? ([...parts][0] ?? null) : null;
}

/** The picture of a thing of the scene. */
const picture = (scene: Scene, thing: string) => pictureOf(scene.things.get(thing) as Thing);

/**
 * A button's label: what it adds, grows, deals out or packs, the box it takes back, or the year it
 * passes or goes back.
 */
function buttonLabel(scene: Scene, move: ButtonMove, lang: Language): string {
  if ("add" in move) return addLabel(picture(scene, move.add.thing), lang);
  if ("grow" in move) return growLabel(move.grow.more, move.grow.part, lang);
  if ("year" in move) return yearLabel(move.year.count, lang);
  if ("undo" in move) return undoLabel(lang);
  if ("deal" in move) return dealLabel(picture(scene, move.deal.thing), lang);
  return packLabel(move.pack.size, picture(scene, move.pack.thing), lang);
}

/**
 * Every part the panel reports at a state, in the keys' order: the rows of kinds, the groups, their
 * things — the one a tap chose to move or to pair "chosen", one a line joins "paired" —, each
 * group's followed by the places things have left there, "empty place", the boxes
 * packed, each with the things counted up to it, the bar and its cells, those past its end, the
 * gaps, the buttons and the options.
 */
export function partsOf(
  l: Layout,
  scene: Scene,
  chosen: string | null,
  lang: Language,
  picked: string | null = null,
): StagePart[] {
  const filled = filling(l, scene);
  const part = countedPart(scene);
  const ofParts = inParts(scene);
  const filler = (n: number): string => {
    const t = filled.get(n);
    if (t === undefined) return "";
    if (t.standing.hidden) return said(lang).hidden;
    const { picture: own, parts } = t.thing;
    return own === null ? cardName(parts, lang) : pictureName(own, lang);
  };
  const bar = l.bar;
  // The buttons of a year say the time they reach; where a step hides them, every row does.
  const time = l.time === null ? "" : timeSaid(l.time.years, lang);
  const timed = l.groups.some((g) => g.buttons.some((b) => "year" in b.move));
  const paired = new Set(l.pairs.flat());
  const thing = (t: LaidThing): StagePart => ({
    id: t.standing.part,
    // A thing added in the mode of parts keeps the words of its parts, which its strip shows.
    label: thingLabel(
      t.thing,
      t.standing,
      lang,
      ofParts ? null : t.came,
      paired.has(t.standing.part),
      goesBack(l, t),
    ),
    look: t.standing.part === picked ? said(lang).chosen : "",
    box: t.box,
  });
  return [
    ...l.rows.map((r) => ({
      id: r.id,
      label: rowLabel(picture(scene, r.thing), lang),
      look: "",
      box: r.box,
    })),
    ...l.groups.map((g) => ({
      id: g.group.id,
      label: groupLabel(g.group, lang),
      look: timed ? "" : time,
      box: g.box,
    })),
    ...(l.left.length === 0
      ? l.things.map(thing)
      : l.groups.flatMap(({ group }) => [
          ...l.things.filter((t) => t.standing.group === group.id).map(thing),
          ...l.left
            .filter((place) => place.group === group.id)
            .map(({ part: id, box }) => ({ id, label: said(lang).placeLeft, look: "", box })),
        ])),
    ...l.boxes.map((b) => ({
      id: boxPart(b.n),
      label: boxLabel(b.n, picture(scene, scene.pack?.thing ?? ""), b.count, lang),
      look: countedLook(b.sum, lang),
      box: b.box,
    })),
    ...(bar === null
      ? []
      : [
          { id: WHOLE_PART, label: wholeLabel(bar.whole, lang), look: "", box: bar.box },
          ...bar.cells.map((c) => ({
            id: cellPart(c.n),
            label: c.over ? overLabel(lang) : cellLabel(c.n, part, lang),
            look: filler(c.n),
            box: c.box,
          })),
          ...bar.gaps.map((g) => ({
            id: gapPart(g.from),
            label: gapLabel(g.from, lang),
            look: "",
            box: g.box,
          })),
        ]),
    ...l.groups.flatMap((g) =>
      g.buttons.map((b) => ({
        id: b.id,
        label: buttonLabel(scene, b.move, lang),
        look: "year" in b.move ? time : "",
        box: b.box,
      })),
    ),
    ...l.options.map((o) => ({
      id: optionPart(o.option.id),
      label: o.option.label,
      look: o.option.id === chosen ? said(lang).chosen : "",
      box: o.box,
    })),
  ];
}
