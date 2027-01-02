// The solver's showings on the panel of tree in the mode of ways, worked out with no DOM from the
// scene as the kind reads it, with no search. The ways: the whole tree laid, faded where the state
// has not grown it; each way numbered from 1 at its leaf in a green badge, in the tree's order;
// each branch whose every end a rule takes away cut off, struck out in green at its first node,
// with nothing more laid from it, as the lesson cuts it before it grows; and each other leaf that
// is no way — one a rule takes away, a walk that ends short or misses the place to pass — struck
// out so. The answer: of the count, the ways and the option of the count ringed; of the way
// missing, its leaf and the option that shows it ringed, the tree laid whole; of the tree grown,
// each node still to grow that the scene lets grow ringed, the tree laid whole. A showing reads the
// tree in the order the state lays it, and is refused where that tree lacks a leaf it would mark.
// The parts laid under a showing say it.

import { grownOf, orderOf, type Scene, type State, wholeIn } from "../../kinds/tree/kind.js";
import type { Results } from "../../kinds/tree/matches.js";
import { optionPart, waysOf } from "../../kinds/tree/scene.js";
import type { Line } from "../../kinds/tree/table.js";
import { BADGE, badgeOf } from "../badge.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import { type Drawn, path, words } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import type { Mark } from "../solver.js";
import type { Layout } from "./layout.js";
import { branchOf, grownIn, laidAt } from "./shown.js";
import { type Language, shownLook } from "./text.js";

/**
 * What the tutor shows: whether the whole tree is laid, faded where the state has not grown it; the
 * ways numbered from 1, by their leaves, in the tree's order; the nodes struck out, leaves and the
 * branches cut off; and the parts ringed — a leaf, a node to grow, an option, a holder, a coin, a
 * row of coins. Of coins besides: the holders whose counting on is laid, by their IDs; the value
 * laid on the hidden coins; the coins laid faded in the tray's slots past those taken, and whether
 * the slots count the money on; the ways to pay, a row of coins each; and the ways the table lacks,
 * in its lines under those kept. Of places and of matches: whether the count of every place is laid;
 * the working of the answer at the panel's foot; and the table that answers. Of equal cases, whether
 * the answer is laid, which their picture draws of itself. Each is empty where a
 * mode lays none.
 */
export interface Showing {
  readonly whole: boolean;
  readonly numbered: readonly string[];
  readonly struck: readonly string[];
  readonly framed: readonly string[];
  readonly counted: readonly string[];
  readonly value: number | null;
  readonly faded: readonly number[];
  readonly tally: boolean;
  readonly rows: readonly (readonly number[])[];
  readonly lines: readonly Line[];
  readonly counts: boolean;
  readonly line: string | null;
  readonly results: Results | null;
  readonly answered: boolean;
}

/** A showing that lays nothing, which each showing fills in. */
export const NOTHING: Showing = {
  whole: false,
  numbered: [],
  struck: [],
  framed: [],
  counted: [],
  value: null,
  faded: [],
  tally: false,
  rows: [],
  lines: [],
  counts: false,
  line: null,
  results: null,
  answered: false,
};

/** Whether the tree the state lays has every node named. */
const inOrder = (scene: Scene, state: State, ids: readonly string[]): boolean => {
  const tree = scene.trees[orderOf(scene, state)];
  return ids.every((id) => tree.has(id));
};

/**
 * The nodes cut off, of the tree a state lays: each, but the root, that has children and whose every
 * end is out, taken away by a rule; a leaf that repeats a way or ends short of one is no such end.
 */
function cutOf(scene: Scene, state: State, out: readonly string[]): string[] {
  const cut = new Set(out);
  const nodes = [...scene.trees[orderOf(scene, state)].values()].reverse();
  for (const { id, parent, children } of nodes) {
    if (parent !== null && children.length > 0 && children.every((child) => cut.has(child))) {
      cut.add(id);
    }
  }
  return nodes.filter((n) => n.children.length > 0 && cut.has(n.id)).map((n) => n.id);
}

/**
 * The ways the scene counts, read off it whatever its goal: the tree laid whole, each way numbered,
 * each branch cut off and each leaf a rule takes away or a walk that misses struck out. Refused on
 * a scene of coins, `no-ways`; where the tree the state lays lacks a leaf of them — the order
 * "after" of lists —, `other-order`.
 */
export function waysShown(scene: Scene, state: State): Showing | string {
  if (scene.coins !== null) return "no-ways";
  const { ways, joined: repeats, taken, missed } = waysOf(scene);
  if (!inOrder(scene, state, [...ways, ...taken.keys(), ...missed.keys()])) return "other-order";
  // A leaf that repeats one a rule takes away breaks the rule as well, and is no way either; the
  // order "after" lays none.
  const tree = scene.trees[orderOf(scene, state)];
  const broken = [...repeats].filter(([id, first]) => taken.has(first) && tree.has(id));
  const out = [...taken.keys(), ...broken.map(([id]) => id)];
  const struck = [...out, ...missed.keys()];
  struck.unshift(...cutOf(scene, state, out));
  // Numbered top to bottom in the tree the state lays, whichever order the kind reads them in.
  const rows = [...tree.keys()];
  const numbered = [...ways].sort((a, b) => rows.indexOf(a) - rows.indexOf(b));
  return { ...NOTHING, whole: true, numbered, struck };
}

/**
 * The goal's answer at a state: of `count`, the ways as `waysShown` lays them and the option of the
 * count ringed; of `missing`, the leaf of the way missing and the option that shows it ringed; of
 * `grown`, each node still to grow, of those the scene lets grow, in the order the state lays the
 * tree ringed. The tree is laid
 * whole in each. Refused with no goal, `no-goal`; on a scene of coins, `no-ways`; where the tree
 * the state lays lacks the leaf, `other-order`; on a tree grown already, `no-answer`.
 */
export function answerShown(scene: Scene, state: State): Showing | string {
  if (scene.coins !== null) return "no-ways";
  const { goal } = scene;
  if (goal === null) return "no-goal";
  const option = scene.answering === null ? [] : [optionPart(scene.answering)];
  if (goal.ways === "count") {
    const shown = waysShown(scene, state);
    return typeof shown === "string" ? shown : { ...shown, framed: option };
  }
  if (goal.ways === "missing") {
    const leaf = scene.missing as string;
    if (!inOrder(scene, state, [leaf])) return "other-order";
    return { ...NOTHING, whole: true, framed: [leaf, ...option] };
  }
  const grown = grownOf(scene, state);
  const still = wholeIn(scene, orderOf(scene, state)).filter((id) => !grown.has(id));
  if (still.length === 0) return "no-answer";
  return { ...NOTHING, whole: true, framed: still };
}

/** The members of two lists, each once, in the order they first come. */
const both = (a: readonly string[], b: readonly string[]): string[] => [...new Set([...a, ...b])];

/** A list the later showing lays, else the one before. */
const later = <T>(before: readonly T[], showing: readonly T[]): readonly T[] =>
  showing.length > 0 ? showing : before;

/**
 * Two showings of one version together: the tree whole where either lays it, each part once; of
 * coins, every holder counted, and the later's value, faded coins, rows and lines where it lays
 * them; and the later's working and table.
 */
export const joined = (before: Showing, showing: Showing): Showing => ({
  whole: before.whole || showing.whole,
  numbered: both(before.numbered, showing.numbered),
  struck: both(before.struck, showing.struck),
  framed: both(before.framed, showing.framed),
  counted: both(before.counted, showing.counted),
  value: showing.value ?? before.value,
  faded: later(before.faded, showing.faded),
  tally: before.tally || showing.tally,
  rows: later(before.rows, showing.rows),
  lines: later(before.lines, showing.lines),
  counts: before.counts || showing.counts,
  line: showing.line ?? before.line,
  results: showing.results ?? before.results,
  answered: before.answered || showing.answered,
});

/** How far a stroke lies out past its thing. */
const PAD = 2;

/** A stroke across a leaf's thing, from its bottom left to its top right, within its cell. */
function strokeOf(cell: Box, seen: Box): Drawn {
  const x0 = Math.max(cell.x, seen.x - PAD);
  const x1 = Math.min(cell.x + cell.width, seen.x + seen.width + PAD);
  const y0 = Math.max(cell.y, seen.y - PAD);
  const y1 = Math.min(cell.y + cell.height, seen.y + seen.height + PAD);
  return path("shown-strike", `M${x0} ${y1}L${x1} ${y0}`);
}

/**
 * What a showing lays over the state's figures: where the tree is laid whole, the branches of each
 * node not grown and each node not laid, faded, a leaf joined with its "=", but nothing past a node
 * cut off that the state has not laid; a badge with each way's number at its leaf; a stroke across
 * each node struck out; and its marks, each part ringed.
 */
export function shownLaid(
  l: Layout,
  scene: Scene,
  state: State,
  showing: Showing,
): { figures: Drawn[]; stamps: Stamp[]; marks: Mark[] } {
  const figures: Drawn[] = [];
  const stamps: Stamp[] = [];
  const struck = new Set(showing.struck);
  // The branch ends where it is cut, unless a node past the cut is ringed; and the nodes past its
  // end that the state has not laid.
  const ends = new Set(
    showing.struck.filter((id) => !showing.framed.some((ring) => ring.startsWith(`${id}.`))),
  );
  const past = new Set<string>();
  if (showing.whole) {
    const grown = grownIn(l, scene, state);
    const laid = new Set(laidAt(l, grown).map(({ node }) => node.id));
    for (const n of l.nodes.values()) {
      const { id, parent, children } = n.node;
      if (parent !== null && !laid.has(id) && (ends.has(parent) || past.has(parent))) {
        past.add(id);
        continue;
      }
      if (children.length > 0 && !grown.has(id) && !ends.has(id)) {
        figures.push(branchOf(l, n, "branch faded"));
      }
      if (laid.has(id) || n.stamp === null) continue;
      stamps.push({ ...n.stamp, look: "thing faded" });
      if (l.joined.has(id) && n.tick !== null) {
        const { x, y, width, height } = n.tick;
        figures.push(words("same faded", x + width / 2, y + height / 2, height * 0.8, "="));
      }
    }
  }
  const size = BADGE[l.device];
  for (const [i, id] of showing.numbered.entries()) {
    const n = l.nodes.get(id);
    if (n !== undefined) figures.push(...badgeOf(n.box, i + 1, size));
  }
  for (const id of struck) {
    const n = past.has(id) ? undefined : l.nodes.get(id);
    if (n !== undefined) figures.push(strokeOf(n.box, n.seen));
  }
  return { figures, stamps, marks: showing.framed.map((id) => ({ id, kind: "answer" })) };
}

/**
 * The boxes the marks are laid round: each part's, and the cell of each node a showing rings that
 * the state does not lay, which the showing lays faded; no other mark points at an empty cell.
 */
export function markBoxes(
  l: Layout,
  parts: readonly StagePart[],
  showing: Showing | undefined,
): Map<string, Box> {
  const boxes = new Map(parts.map((part) => [part.id, part.box] as const));
  for (const id of showing?.framed ?? []) {
    const n = l.nodes.get(id);
    if (n !== undefined && !boxes.has(id)) boxes.set(id, n.box);
  }
  return boxes;
}

/** The parts with what a showing says of each, after what the state says. */
export function shownSaid(
  parts: readonly StagePart[],
  showing: Showing,
  lang: Language,
): StagePart[] {
  const way = new Map(showing.numbered.map((id, i) => [id, i + 1] as const));
  const struck = new Set(showing.struck);
  const framed = new Set(showing.framed);
  return parts.map((part) => {
    const said = shownLook(
      { way: way.get(part.id), struck: struck.has(part.id), answer: framed.has(part.id) },
      lang,
    );
    if (said === "") return part;
    return { ...part, look: part.look === "" ? said : `${part.look}, ${said}` };
  });
}
