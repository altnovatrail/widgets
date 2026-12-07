// What a state of the mode of ways lays on the panel of tree, worked out with no DOM over its
// layout: the root's dot; each node laid — the root, and the children of each node grown — its
// thing in its cell, a leaf joined as the same way faded with "=" in place of its tick cell; the
// branches of each node grown, a hairline from its right edge to the spine in the gap and on to
// each child's left edge; a tick cell beside each leaf laid where the scene asks one; the option
// chosen ringed; every part with its label and what it shows; and what a tap acts on — each node
// laid and not grown, top to bottom, then the options.

import { chosenOf, grownOf, type Scene, type State } from "../../kinds/tree/kind.js";
import { optionPart, ROOT, type Thing } from "../../kinds/tree/scene.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import { circle, type Drawn, path, rect, words } from "../line/shapes.js";
import type { Aimed, StagePart } from "../panel.js";
import { type LaidNode, type Layout, TARGET } from "./layout.js";
import {
  branchLabel,
  groupLabel,
  type Language,
  optionLabel,
  said,
  sameLabel,
  tickLabel,
  treeThingName,
} from "./text.js";

/** How far the ring round the option chosen lies out from its pill. */
const CHOSEN_OUT = 3;

/** A tick cell's tick part, by its leaf. */
export const tickPart = (leaf: string): string => `tick:${leaf}`;

/** The nodes a state holds grown that the layout's tree has. */
export const grownIn = (l: Layout, scene: Scene, state: State): ReadonlySet<string> =>
  new Set([...grownOf(scene, state)].filter((id) => l.nodes.has(id)));

/** The nodes laid at a state, top to bottom: the root, and every child of a node grown. */
export function laidAt(l: Layout, grown: ReadonlySet<string>): LaidNode[] {
  return [...l.nodes.values()].filter(({ node }) => node.parent === null || grown.has(node.parent));
}

// A hundredth of a pixel is finer than the screen shows, and keeps a path short.
const r = (value: number): number => Math.round(value * 100) / 100;

/** The branches of a node in a look: to the spine in the gap, along it, and on to each child. */
export function branchOf(l: Layout, from: LaidNode, look = "branch"): Drawn {
  const children = from.node.children.map((id) => l.nodes.get(id) as LaidNode);
  const spine = r((children[0] as LaidNode).box.x - l.gap / 2);
  const ys = [from.y, ...children.map((c) => c.y)];
  const d = [
    `M${r(from.seen.x + from.seen.width)} ${r(from.y)}H${spine}`,
    `M${spine} ${r(Math.min(...ys))}V${r(Math.max(...ys))}`,
    ...children.map((c) => `M${spine} ${r(c.y)}H${r(c.seen.x)}`),
  ];
  return path(look, d.join(""));
}

/**
 * What a state lays over the layout: the branches of each node grown, the root's dot, each node
 * laid, a leaf joined faded with "=", the tick cells, and the ring round the option chosen.
 */
export function shownFigures(
  l: Layout,
  scene: Scene,
  state: State,
): { figures: Drawn[]; stamps: Stamp[] } {
  const grown = grownIn(l, scene, state);
  const figures: Drawn[] = [];
  const stamps: Stamp[] = [];
  const laid = laidAt(l, grown);
  for (const n of laid) if (grown.has(n.node.id)) figures.push(branchOf(l, n));
  for (const n of laid) {
    if (n.stamp === null) {
      const look = grown.has(ROOT) ? "root grown" : "root";
      figures.push(circle(look, n.seen.x + n.seen.width / 2, n.y, n.seen.width / 2));
      continue;
    }
    const joined = l.joined.has(n.node.id);
    stamps.push(joined ? { ...n.stamp, look: "thing faded" } : n.stamp);
    if (n.tick === null) continue;
    const { x, y, width, height } = n.tick;
    if (joined) figures.push(words("same", x + width / 2, y + height / 2, height * 0.8, "="));
    else if (scene.ticks) figures.push(rect("tick", x, y, width, height, 4));
  }
  const o = l.options.find((laidOption) => laidOption.option.id === chosenOf(scene, state));
  if (o !== undefined) figures.push(chosenRing(o.box, o.box.height / 2));
  return { figures, stamps };
}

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

/**
 * Every part the panel reports at a state, in the keys' order: the groups of the choices and their
 * things, the root, each node laid top to bottom with its tick cell after it, and the options.
 */
export function partsOf(l: Layout, scene: Scene, state: State, lang: Language): StagePart[] {
  const grown = grownIn(l, scene, state);
  const chosen = chosenOf(scene, state);
  const words = said(lang);
  const nodeParts = laidAt(l, grown).flatMap(({ node, box, tick }): StagePart[] => {
    const look = grown.has(node.id) ? words.grown : "";
    if (node.id === ROOT) return [{ id: ROOT, label: words.root, look, box }];
    const branch = branchLabel(scene.things, node.branch, lang);
    const repeats = l.joined.get(node.id);
    const label =
      repeats === undefined
        ? branch
        : sameLabel(
            branchLabel(scene.things, scene.trees.any.get(repeats)?.branch ?? [], lang),
            lang,
          );
    const own: StagePart = { id: node.id, label, look, box };
    return tick === null || !scene.ticks || repeats !== undefined
      ? [own]
      : [own, { id: tickPart(node.id), label: tickLabel(branch, lang), look: "", box: tick }];
  });
  return [
    ...l.groups.flatMap((g): StagePart[] => [
      { id: g.id, label: groupLabel(g, lang), look: "", box: g.box },
      ...g.things.map((t) => ({
        id: t.id,
        label: treeThingName(scene.things.get(t.thing) as Thing, lang),
        look: "",
        box: t.box,
      })),
    ]),
    ...nodeParts,
    ...l.options.map((o) => ({
      id: optionPart(o.option.id),
      label: optionLabel(scene.things, o.option, lang),
      look: o.option.id === chosen ? words.chosen : "",
      box: o.box,
    })),
  ];
}

/** A box widened, about its middle, to at least the least side a tap acts on. */
const widened = (b: Box): Box => {
  const width = Math.max(TARGET, b.width);
  const height = Math.max(TARGET, b.height);
  return { x: b.x - (width - b.width) / 2, y: b.y - (height - b.height) / 2, width, height };
};

/**
 * What a tap acts on at a state, in the keys' order: where the scene plays grow, each node laid and
 * not grown with children to grow, top to bottom; where it plays choose, the options.
 */
export function targetsOf(l: Layout, scene: Scene, state: State): Aimed[] {
  const grown = grownIn(l, scene, state);
  const nodes = scene.grow
    ? laidAt(l, grown).filter(({ node }) => node.children.length > 0 && !grown.has(node.id))
    : [];
  return [
    ...nodes.map(({ node, box }) => ({ id: node.id, box: widened(box) })),
    ...(scene.choose ? l.options.map((o) => ({ id: optionPart(o.option.id), box: o.box })) : []),
  ];
}
