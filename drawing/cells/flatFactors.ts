// A number split into primes on the flat panel of cells, worked out with no DOM: "two numbers below
// 30 make 546, which are they?". The number stands at the top of the panel, and each split draws a
// level under the leaf it splits: on the left the prime split off, in its frame, on the right what
// is left. Under the tree's room, which is as tall as the whole tree, stands the row of primes to
// split by, and under it the trays, each with the number its primes make and the primes under it.
// A tap on a prime of the row splits the leaf left; once every leaf is prime, a tap on a leaf
// chooses it and a tap on a tray puts it there, and a tap on a leaf in a tray, drawn faint, takes it
// back. A tray whose number breaks the scene's rule is crossed in its corner.
//
// The state is sets: neither the order of the splits nor the place of a tray is in it. The panel
// keeps both for the eye, so that a number the learner wrote stays where it stands: what it keeps
// follows from what it kept and the state alone, the taps only telling two equal ways apart.
import {
  brokenTrays,
  FACTORS,
  type FactorsOptions,
  grownOf,
  openLeaf,
  productOf,
  splitPrimes,
} from "../../kinds/cells/factors.js";
import type { Move, Scene } from "../../kinds/cells/kind.js";
import { factorPart, NUMBER_PART, REST_PART, splitPart } from "../../kinds/cells/parts.js";
import { cellName, type Sheet, type State } from "../../kinds/cells/sheet.js";
import type { Device } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { bar, type Drawn, rect, words } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { flatWords, type Language } from "./text.js";

/** The scene's tree, where it allows one. */
export const treeOf = (scene: Scene): FactorsOptions | undefined =>
  scene.operations.find(({ op }) => op.name === FACTORS)?.options as FactorsOptions | undefined;

/** The sizes of the tree, of the row of primes and of the trays, in CSS px, on one device. */
interface FactorsSizes {
  /** A node's height, the room between two levels, and how far a level's two nodes stand apart. */
  readonly node: number;
  readonly level: number;
  readonly apart: number;
  /** The width of a prime's frame, and of what is left beside it. */
  readonly prime: number;
  readonly rest: number;
  /** The height and the most width of a button of the row of primes, and the gap between two. */
  readonly button: number;
  readonly wide: number;
  readonly between: number;
  /** A tray's height and its most width. */
  readonly tray: number;
  readonly trayWide: number;
  /** The type of a number of the tree and of the row, of a tray's number, and of its primes. */
  readonly type: number;
  readonly product: number;
  readonly small: number;
}

/**
 * On a phone a tree of seven primes stands 230 tall, so that the tree, the row of primes and the
 * trays stay within the 380 a riddle's panel may take beside its words; every frame a tap lands on
 * is 26 tall at least.
 */
export const FACTORS_SIZES: Readonly<Record<Device, FactorsSizes>> = {
  phone: {
    ...{ node: 26, level: 8, apart: 30, prime: 30, rest: 50 },
    ...{ button: 36, wide: 40, between: 8, tray: 54, trayWide: 128 },
    ...{ type: 16, product: 18, small: 11 },
  },
  ipad: {
    ...{ node: 34, level: 10, apart: 44, prime: 42, rest: 68 },
    ...{ button: 44, wide: 64, between: 12, tray: 72, trayWide: 180 },
    ...{ type: 20, product: 24, small: 14 },
  },
};

/** A level of the tree: the prime split off, and what is left beside it. */
export interface LevelLaid {
  readonly prime: Box;
  readonly rest: Box;
}

/** Where the tree, the row of primes and the trays lie on the panel. */
export interface FactorsLaid {
  readonly sizes: FactorsSizes;
  /** The number at the top. */
  readonly root: Box;
  /** The levels a whole tree takes, from the top: one less than its primes. */
  readonly levels: readonly LevelLaid[];
  /** The buttons of the primes, in the row's order. */
  readonly row: readonly Box[];
  /** The trays, in their places. */
  readonly trays: readonly Box[];
  readonly bottom: number;
}

/** The boxes of a row of so many, as wide as the room allows and no wider than the most, centred. */
function rowed(
  n: number,
  width: number,
  y: number,
  room: number,
  one: Omit<Box, "x" | "y">,
  gap: number,
): Box[] {
  const wide = Math.min(one.width, Math.floor((room - (n - 1) * gap) / n));
  const left = Math.floor((width - (n * wide + (n - 1) * gap)) / 2);
  return Array.from({ length: n }, (_, i) => ({
    x: left + i * (wide + gap),
    y,
    width: wide,
    height: one.height,
  }));
}

/** The tree, the row of primes and the trays laid from the panel's top down. */
export function factorsLayout(
  tree: FactorsOptions,
  width: number,
  on: Device,
  s: { readonly top: number; readonly edge: number; readonly gap: number },
): FactorsLaid {
  const sizes = FACTORS_SIZES[on];
  const { node, level, apart, prime, rest } = sizes;
  const deep = tree.primes.length - 1;
  // The tree leans right, a step a level: the whole of it is centred, so no split moves it.
  const wide = prime / 2 + deep * apart + rest / 2;
  const first = Math.floor((width - wide) / 2 + prime / 2 + apart);
  const at = (x: number, down: number, w: number): Box => ({
    x: Math.round(x - w / 2),
    y: s.top + down * (node + level),
    width: w,
    height: node,
  });
  const levels = Array.from({ length: deep }, (_, i) => ({
    prime: at(first + (i - 1) * apart, i + 1, prime),
    rest: at(first + (i + 1) * apart, i + 1, rest),
  }));
  const room = width - 2 * s.edge;
  const under = s.top + (deep + 1) * node + deep * level + s.gap;
  const button = { width: sizes.wide, height: sizes.button };
  const row = rowed(splitPrimes.length, width, under, room, button, sizes.between);
  const foot = under + sizes.button;
  const tray = { width: sizes.trayWide, height: sizes.tray };
  const trays =
    tree.trays === 0 ? [] : rowed(tree.trays, width, foot + s.gap, room, tray, sizes.between);
  return {
    sizes,
    root: at(first, 0, rest),
    levels,
    row,
    trays,
    bottom: tree.trays === 0 ? foot : foot + s.gap + sizes.tray,
  };
}

/**
 * What a tap told of the move it plays that the state after it does not: the prime split off, where
 * what is left is prime too; the tray the prime was put in, by its place, and the leaf it was.
 */
export interface TreeAim {
  readonly split?: number;
  readonly tray?: number;
  readonly leaf?: number;
}

/** What the panel keeps of a tree and its trays that no state does. */
export interface TreeHeld {
  /** The state's member it was worked out for, as text. */
  readonly of: string;
  /** The leaves from the top down: the primes in the order they were split off, then what is left. */
  readonly leaves: readonly number[];
  /** The primes in each tray, by its place. */
  readonly trays: readonly (readonly number[])[];
  /** The tray each leaf lies in, by its place; null for a leaf on the tree alone. */
  readonly lies: readonly (number | null)[];
}

const equal = (a: readonly number[], b: readonly number[]): boolean => a.join() === b.join();

/** Whether one list of primes is the other with a prime more, or a prime less. */
function near(a: readonly number[], b: readonly number[]): boolean {
  const [less, more] = a.length < b.length ? [a, b] : [b, a];
  if (more.length !== less.length + 1) return false;
  const left = [...more];
  for (const prime of less) {
    const at = left.indexOf(prime);
    if (at === -1) return false;
    left.splice(at, 1);
  }
  return true;
}

/** The leaves in the order they stand: those kept while the state still has them, then the new. */
function leavesHeld(
  leaves: readonly number[],
  open: number | undefined,
  before: readonly number[],
  split: number | undefined,
): readonly number[] {
  const left = [...leaves];
  const take = (leaf: number): boolean => {
    const at = left.indexOf(leaf);
    if (at !== -1) left.splice(at, 1);
    return at !== -1;
  };
  if (open !== undefined) take(open);
  const order: number[] = [];
  // The leaf left was split where it is no prime, and stands last where it is one.
  const settled = leaves.length === before.length ? before : before.slice(0, -1);
  for (const leaf of settled) {
    if (leaf === open || !take(leaf)) break;
    order.push(leaf);
  }
  if (split !== undefined && take(split)) order.push(split);
  return [...order, ...left, ...(open === undefined ? [] : [open])];
}

/** The trays in their places: one the state still has stays, one a tap changed changes in place. */
function traysHeld(
  tree: FactorsOptions,
  trays: readonly (readonly number[])[],
  before: readonly (readonly number[])[],
  aim: number | undefined,
): readonly (readonly number[])[] {
  const places: (readonly number[] | undefined)[] = Array.from(
    { length: tree.trays },
    () => undefined,
  );
  const free = (i: number) => places[i] === undefined;
  // The tray tapped is looked at last, so that another of the same primes keeps its place.
  const kept = [...places.keys()].sort((a, b) => Number(a === aim) - Number(b === aim));
  const changed = trays.filter((tray) => {
    const at = kept.find((i) => free(i) && equal(before[i] ?? [], tray));
    if (at !== undefined) places[at] = tray;
    return at === undefined;
  });
  for (const tray of changed) {
    const at =
      (aim !== undefined && free(aim) ? aim : undefined) ??
      kept.find((i) => free(i) && (before[i]?.length ?? 0) > 0 && near(before[i] ?? [], tray)) ??
      places.findIndex((_, i) => free(i));
    places[at] = tray;
  }
  return places.map((tray) => tray ?? []);
}

/** The tray each leaf lies in: a leaf stays where it lay while the state allows it. */
function liesHeld(
  leaves: readonly number[],
  trays: readonly (readonly number[])[],
  before: TreeHeld | undefined,
  tapped: number | undefined,
): readonly (number | null)[] {
  const due = trays.map((tray) => [...tray]);
  const lies: (number | null)[] = leaves.map(() => null);
  const lay = (leaf: number, tray: number | null | undefined): void => {
    const need = tray === null || tray === undefined ? undefined : due[tray];
    const at = need?.indexOf(leaves[leaf] as number) ?? -1;
    if (lies[leaf] !== null || need === undefined || at === -1) return;
    need.splice(at, 1);
    lies[leaf] = tray as number;
  };
  const same = before !== undefined && equal(before.leaves, leaves);
  if (same) for (const i of leaves.keys()) lay(i, before.lies[i]);
  if (tapped !== undefined) for (const tray of trays.keys()) lay(tapped, tray);
  for (const tray of trays.keys()) for (const i of leaves.keys()) lay(i, tray);
  return lies;
}

/**
 * What the panel keeps of the tree and the trays at a state, by what it kept before and what the
 * tap told: with nothing kept, the primes from the least, and the trays as the state has them.
 * Undefined where the state holds no tree of the scene.
 */
export function treeHeld(
  tree: FactorsOptions,
  state: State,
  before?: TreeHeld,
  aim: TreeAim = {},
): TreeHeld | undefined {
  const of = JSON.stringify(state[FACTORS] ?? null);
  if (before?.of === of) return before;
  const grown = grownOf(tree, state);
  if (grown === undefined) return undefined;
  const open = openLeaf(tree, grown);
  const leaves = leavesHeld(grown.leaves, open, before?.leaves ?? [], aim.split);
  const trays = traysHeld(tree, grown.trays, before?.trays ?? [], aim.tray);
  return { of, leaves, trays, lies: liesHeld(leaves, trays, before, aim.leaf) };
}

/** A leaf of the tree as it stands: its number, its part, its box and the tray it lies in. */
interface LeafLaid {
  readonly leaf: number;
  readonly id: string;
  readonly box: Box;
  /** Whether it is prime, and so framed. */
  readonly prime: boolean;
  readonly tray: number | null;
}

/** The leaves as they stand on the panel, from the top down; the number at the top is no leaf's part. */
function leavesLaid(tree: FactorsOptions, laid: FactorsLaid, held: TreeHeld): readonly LeafLaid[] {
  const last = held.leaves.length - 1;
  if (last === 0) return [];
  const done = held.leaves.length === tree.primes.length;
  return held.leaves.flatMap((leaf, i): LeafLaid[] => {
    const level = laid.levels[Math.min(i, last - 1)];
    if (level === undefined) return [];
    const prime = done || i < last;
    const copy = held.leaves.slice(0, i).filter((other) => other === leaf).length + 1;
    const id = prime ? factorPart(leaf, copy) : REST_PART;
    // What is left is framed as a prime is once it is one.
    const box =
      i < last ? level.prime : prime ? narrowed(level.rest, level.prime, leaf) : level.rest;
    return [{ leaf, id, box, prime, tray: held.lies[i] ?? null }];
  });
}

/** The frame of a prime left at the end: as wide as any prime's, but one of three digits or more. */
const narrowed = (rest: Box, prime: Box, leaf: number): Box =>
  leaf > 99 ? rest : { ...rest, x: rest.x + (rest.width - prime.width) / 2, width: prime.width };

const middle = (look: string, b: Box, size: number, said: string | number): Drawn =>
  words(look, b.x + b.width / 2, b.y + b.height / 2, size, String(said));

const framed = (look: string, b: Box, r: number): Drawn =>
  rect(look, b.x, b.y, b.width, b.height, r);

/** The primes of a tray as they are written under its number, in two lines where one is too long. */
function primesSaid(primes: readonly number[], holds: number): readonly string[] {
  const lines = [""];
  primes.forEach((prime, i) => {
    const said = `${prime}${i === primes.length - 1 ? "" : " × "}`;
    const line = lines[lines.length - 1] as string;
    if (line !== "" && line.length + said.trimEnd().length > holds) lines.push(said);
    else lines[lines.length - 1] = line + said;
  });
  return lines.map((line) => line.trim());
}

/** A tray's number and its primes, with the cross of a number that breaks the rule. */
function trayFigures(
  { sizes }: FactorsLaid,
  b: Box,
  primes: readonly number[],
  broken: boolean,
): readonly Drawn[] {
  if (primes.length === 0) return [];
  // A prime alone is the tray's number, written once. A digit is a little over half its type wide.
  const lines =
    primes.length === 1 ? [] : primesSaid(primes, Math.floor((b.width - 6) / (sizes.small * 0.52)));
  const line = sizes.small + 1;
  const tall = sizes.product + lines.length * line;
  const top = b.y + (b.height - tall) / 2;
  const x = b.x + b.width / 2;
  const [far, near] = [b.x + b.width - 5, b.x + b.width - 13];
  return [
    ...(broken
      ? [
          framed("flat-tray-broken", b, 8),
          bar("flat-tray-cross", near, b.y + 5, far, b.y + 13, 2),
          bar("flat-tray-cross", far, b.y + 5, near, b.y + 13, 2),
        ]
      : []),
    words("flat-tray-number", x, top + sizes.product / 2, sizes.product, String(productOf(primes))),
    ...lines.map((said, i) =>
      words("flat-tray-primes", x, top + sizes.product + (i + 0.5) * line, sizes.small, said),
    ),
  ];
}

/** Which of the trays, by their places, hold a number that breaks the scene's rule. */
function broken(tree: FactorsOptions, state: State, held: TreeHeld): readonly boolean[] {
  const grown = grownOf(tree, state);
  const bad = grown === undefined ? new Set<number>() : brokenTrays(tree, grown);
  const lists = [...bad].map((i) => grown?.trays[i] ?? []);
  return held.trays.map((tray) => tray.length > 0 && lists.some((list) => equal(list, tray)));
}

/** The frames no state changes: each tray's. */
export const factorsFigures = (laid: FactorsLaid): readonly Drawn[] =>
  laid.trays.map((b) => framed("flat-tray", b, 8));

/** What a state lays: the tree's branches and numbers, the row of primes, the trays' numbers. */
export function factorsShown(
  tree: FactorsOptions,
  laid: FactorsLaid,
  state: State,
  kept?: TreeHeld,
): readonly Drawn[] {
  const held = treeHeld(tree, state, kept);
  if (held === undefined) return [];
  const { sizes, root, levels } = laid;
  const splits = levels.slice(0, held.leaves.length - 1);
  const under = (b: Box) => [b.x + b.width / 2, b.y + b.height] as const;
  const over = (b: Box) => [b.x + b.width / 2, b.y] as const;
  const branches = splits.flatMap((level, i) => {
    const from = under(levels[i - 1]?.rest ?? root);
    return [level.prime, level.rest].map((to) => bar("flat-branch", ...from, ...over(to), 1.5));
  });
  // What was left at each level but the last, which a split went on from.
  const inner = splits.slice(0, -1).map((level, i) => {
    const left = tree.number / productOf(held.leaves.slice(0, i + 1));
    return middle("flat-factor", level.rest, sizes.type, left);
  });
  const leaves = leavesLaid(tree, laid, held).flatMap(({ leaf, box, prime, tray }) => {
    const faint = tray === null ? "" : " gathered";
    return [
      ...(prime ? [framed(`flat-prime${faint}`, box, box.height / 2)] : []),
      middle(`flat-factor${prime ? " of-prime" : ""}${faint}`, box, sizes.type, leaf),
    ];
  });
  const done = held.leaves.length === tree.primes.length ? " done" : "";
  const row = splitPrimes.flatMap((prime, i) => {
    const b = laid.row[i];
    return b === undefined
      ? []
      : [
          framed(`flat-split${done}`, b, 8),
          middle(`flat-split-number${done}`, b, sizes.type, prime),
        ];
  });
  const bad = broken(tree, state, held);
  const trays = laid.trays.flatMap((b, i) =>
    trayFigures(laid, b, held.trays[i] ?? [], bad[i] === true),
  );
  return [
    ...branches,
    middle("flat-factor root", root, sizes.type + 2, tree.number),
    ...inner,
    ...leaves,
    ...row,
    ...trays,
  ];
}

/** What a tap on the tree lands on: a move at once, a leaf to put in a tray, or a tray to put it in. */
export type FactorsTarget = { readonly id: string; readonly box: Box } & (
  | { readonly plays: Move; readonly aims?: TreeAim }
  | { readonly leaf: { readonly prime: number; readonly at: number } }
  | { readonly tray: { readonly primes: readonly number[]; readonly at: number } }
);

const gathers = (gather: { readonly [name: string]: number | number[] }): Move => ({
  [FACTORS]: { gather },
});

/**
 * What a tap may land on at a state, or at the start where none is given: once every leaf is prime
 * each leaf, chosen or, where it lies in a tray, taken back; the primes of the row; and the trays,
 * which before that say by the rules' own refusal that the tree comes first.
 */
export function factorsTargets(
  scene: Scene,
  tree: FactorsOptions,
  laid: FactorsLaid,
  state: State | undefined,
  kept?: TreeHeld,
): readonly FactorsTarget[] {
  const held = state === undefined ? undefined : treeHeld(tree, state, kept);
  const done = held?.leaves.length === tree.primes.length;
  const leaves = (held === undefined || !done ? [] : leavesLaid(tree, laid, held)).flatMap(
    ({ leaf, id, box, tray }, at): FactorsTarget[] => {
      if (tray !== null) {
        const from = [...(held?.trays[tray] ?? [])];
        return [{ id, box, plays: gathers({ prime: leaf, from }), aims: { tray } }];
      }
      return tree.trays === 0 ? [] : [{ id, box, leaf: { prime: leaf, at } }];
    },
  );
  const row = splitPrimes.flatMap((split, i): FactorsTarget[] => {
    const box = laid.row[i];
    const plays: Move = { [FACTORS]: { split } };
    return box === undefined ? [] : [{ id: splitPart(split), box, plays, aims: { split } }];
  });
  const trays = laid.trays.map((box, at): FactorsTarget => {
    const id = cellName(scene.sheet, at);
    return done
      ? { id, box, tray: { primes: held?.trays[at] ?? [], at } }
      : { id, box, plays: gathers({ prime: tree.primes[0] as number, to: [] }) };
  });
  // The leaves come and go with the splits: last, so that the keys' cursor stays on what it is on.
  return [...row, ...trays, ...leaves];
}

/** The move that puts the leaf chosen, by its part, into a tray that holds the primes given. */
export const gatherInto = (leaf: string, primes: readonly number[]): Move =>
  gathers({ prime: Number(leaf.split("-")[1]), to: [...primes] });

/** What a tap on a target tells of its move, with the leaf chosen before it, by its part. */
export function aimOf(
  target: FactorsTarget,
  chosen: string | null,
  held: TreeHeld | undefined,
): TreeAim {
  if ("plays" in target) return target.aims ?? {};
  if ("leaf" in target || chosen === null) return {};
  const [, prime, copy = "1"] = chosen.split("-");
  const all = (held?.leaves ?? []).flatMap((leaf, i) => (String(leaf) === prime ? [i] : []));
  const leaf = all[Number(copy) - 1];
  return { tray: target.tray.at, ...(leaf === undefined ? {} : { leaf }) };
}

/**
 * The tree's parts in their order: the number at the top, its leaves from the top down, a prime's
 * label the number it lies in too; the primes to split by; and the trays, each by its cell's name, its
 * label the number it holds and its primes, its look that it breaks the rule.
 */
export function factorsParts(
  scene: Scene,
  tree: FactorsOptions,
  laid: FactorsLaid,
  state: State,
  lang: Language,
  kept?: TreeHeld,
): readonly StagePart[] {
  const w = flatWords(lang).factors;
  const held = treeHeld(tree, state, kept);
  const number = { id: NUMBER_PART, label: w.number(tree.number), look: "", box: laid.root };
  const bad = held === undefined ? [] : broken(tree, state, held);
  const leaves = (held === undefined ? [] : leavesLaid(tree, laid, held)).map(
    ({ leaf, id, box, prime, tray }): StagePart => ({
      id,
      label: [
        prime ? w.prime(leaf) : w.rest(leaf),
        ...(tray === null ? [] : [w.lies(productOf(held?.trays[tray] ?? []))]),
      ].join(", "),
      look: "",
      box,
    }),
  );
  const row = splitPrimes.flatMap((prime, i): StagePart[] => {
    const box = laid.row[i];
    return box === undefined
      ? []
      : [{ id: splitPart(prime), label: w.split(prime), look: "", box }];
  });
  const trays = laid.trays.map((box, i): StagePart => {
    const primes = held?.trays[i] ?? [];
    return {
      id: cellName(scene.sheet, i),
      label: w.tray(
        i + 1,
        primes.length === 0
          ? flatWords(lang).empty
          : w.holds(productOf(primes), primes.join(" × ")),
      ),
      look: bad[i] === true ? w.broken : "",
      box,
    };
  });
  return [number, ...leaves, ...row, ...trays];
}

/**
 * The parts a move of the tree acts on, as the panel keeps it before the move: a prime of the row;
 * the leaf in no tray that goes into one, with the tray; or the leaf taken back out of its tray. With
 * nothing kept, the first leaf of the prime alone.
 */
export function factorsMoveParts(
  sheet: Sheet,
  move: Readonly<Record<string, unknown>>,
  held?: TreeHeld,
): readonly string[] {
  if (typeof move.split === "number") return [splitPart(move.split)];
  const gather = move.gather as
    | { readonly prime: number; readonly to?: readonly number[]; readonly from?: readonly number[] }
    | undefined;
  if (gather === undefined) return [];
  const { prime, to, from } = gather;
  const tray = held?.trays.findIndex((primes) => equal(primes, to ?? from ?? [])) ?? -1;
  // Copies of a prime are told apart by their order on the tree; the one that moves lies in the
  // tray it is taken from, or in none.
  const copies = (held?.leaves ?? []).flatMap((leaf, i) => (leaf === prime ? [held?.lies[i]] : []));
  const copy = copies.indexOf(to === undefined ? tray : null);
  const leaf = factorPart(prime, copy === -1 ? 1 : copy + 1);
  return to === undefined || tray === -1 ? [leaf] : [leaf, cellName(sheet, tray)];
}
