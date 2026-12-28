// A number split into primes on the flat panel of cells: the sizes on a phone and an iPad, a tree
// that no split and no tap moves, what a state draws, the taps from the number at the top to the
// last tray, and what the panel keeps of the order of the splits and the places of the trays.
import { describe, expect, test } from "vitest";
import { type FactorsOptions, primesOf } from "../../kinds/cells/factors.ts";
import type { Move, Scene } from "../../kinds/cells/kind.ts";
import type { State } from "../../kinds/cells/sheet.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import type { Box } from "../frame.ts";
import { named, PANEL, read, stateAfter, within } from "./flat.fixture.ts";
import { flatLayout, flatParts, flatShown } from "./flat.ts";
import { aimOf, factorsMoveParts, type TreeHeld, treeHeld, treeOf } from "./flatFactors.ts";
import { fills, gathers, refusesTap, tapOn, targets } from "./flatGesture.ts";
import { HELD_NONE } from "./flatPieces.ts";
import { moveParts } from "./flatShowing.ts";
import { flatTapRefused, flatTapSaid, flatWords, refusal } from "./text.ts";

const tree = (cols: number, factors: object): Scene =>
  read({
    sheet: { rows: 1, cols },
    view: "flat",
    operations: { factors },
    goal: { factors_done: {} },
  });

const key = named("primes-and-factors-5-key");
const split = (prime: number): Move => ({ factors: { split: prime } });

/** The panel played by taps on parts by their IDs, as the drawing plays them. */
function played(scene: Scene, ...ids: readonly string[]) {
  const l = flatLayout(scene, PANEL);
  const options = treeOf(scene) as FactorsOptions;
  let state = stateAfter(scene);
  let held = treeHeld(options, state);
  let blank: string | null = null;
  for (const id of ids) {
    const target = targets(scene, l, state, { ...HELD_NONE, tree: held }).find((t) => t.id === id);
    if (target === undefined) throw new Error(`no target ${id}`);
    const next = tapOn(target, null, undefined, blank);
    if (next.move !== undefined) {
      const aim = aimOf(target as never, blank, held);
      state = moved(scene, state, next.move);
      held = treeHeld(options, state, held, aim);
    }
    blank = next.blank ?? null;
  }
  const parts = flatParts(scene, state, l, "en", { ...HELD_NONE, tree: held });
  return { state, held: held as TreeHeld, blank, parts };
}

function moved(scene: Scene, state: State, move: Move): State {
  const operation = scene.operations.find(({ op }) => op.name === "factors");
  const next = operation?.op.play(scene.sheet, operation.options, state, move.factors as never);
  if (next?.ok !== true) throw new Error(JSON.stringify(next));
  return next.state;
}

const boxes = (parts: readonly { readonly id: string; readonly box: Box }[]) =>
  new Map(parts.map(({ id, box }) => [id, box]));

describe("the tree laid", () => {
  test("fits the panel of the longest tree with the most trays, every target a finger's size", () => {
    const scene = tree(4, { number: 9240 });
    for (const [width, tall] of [
      [PANEL, 380],
      [PAGE_WIDTH, 510],
    ] as const) {
      const l = flatLayout(scene, width);
      expect(l.height).toBeLessThanOrEqual(tall);
      const state = stateAfter(scene, ...[2, 2, 2, 3, 5, 7].map(split));
      const all = [...flatParts(scene, state, l, "ru")];
      expect(all).toHaveLength(1 + 7 + 6 + 4);
      for (const { id, box } of all) {
        expect(within(box, { x: 0, y: 0, width, height: l.height }), id).toBe(true);
      }
      for (const { id, box } of targets(scene, l, state)) {
        expect(Math.min(box.width, box.height), id).toBeGreaterThanOrEqual(24);
      }
      // No two parts lie on each other.
      for (const [i, a] of all.entries()) {
        for (const b of all.slice(i + 1)) {
          const apart =
            a.box.x + a.box.width <= b.box.x ||
            b.box.x + b.box.width <= a.box.x ||
            a.box.y + a.box.height <= b.box.y ||
            b.box.y + b.box.height <= a.box.y;
          expect(apart, `${a.id} ${b.id}`).toBe(true);
        }
      }
    }
  });

  test("stands within a fork's panel where the lesson supposes its options", () => {
    const fork = named("primes-and-factors-5-fork");
    expect(flatLayout(fork, PANEL).height).toBeLessThanOrEqual(340);
    expect(flatLayout(fork, PAGE_WIDTH).height).toBeLessThanOrEqual(470);
  });

  test("lays no tray on a sheet of one cell, and takes no leaf there", () => {
    const alone = named("primes-and-factors-tree-alone");
    const l = flatLayout(alone, PANEL);
    expect(l.cells).toEqual([]);
    expect(gathers(alone)).toBe(false);
    const done = stateAfter(alone, ...[2, 2, 2, 3, 3].map(split));
    expect(targets(alone, l, done).map(({ id }) => id)).toEqual(
      [2, 3, 5, 7, 11, 13].map((prime) => `split-${prime}`),
    );
    expect(refusesTap(alone, l)).toBe(true);
    expect(fills(alone, l)).toBe(false);
  });
});

describe("the taps", () => {
  test("split the number, choose a leaf and put it in a tray, and take it back", () => {
    const done = played(key, "split-7", "split-2", "split-3");
    expect(done.held.leaves).toEqual([7, 2, 3, 13]);
    const shared = played(
      key,
      ...["split-7", "split-2", "split-3", "factor-3", "A2", "factor-7", "A2"],
      ...["factor-2", "A1", "factor-13", "A1"],
    );
    expect(shared.state.factors).toEqual({
      leaves: [2, 3, 7, 13],
      trays: [
        [3, 7],
        [2, 13],
      ],
    });
    // 21 stands in the tray it was put in, though the state writes the lesser number first.
    expect(shared.held.trays).toEqual([
      [2, 13],
      [3, 7],
    ]);
    const label = (id: string) => shared.parts.find((p) => p.id === id)?.label;
    expect(label("A1")).toBe("number 1: 26 = 2 · 13");
    expect(label("A2")).toBe("number 2: 21 = 3 · 7");
    expect(label("factor-3")).toBe("3, prime, in the number 21");
    const back = played(key, "split-7", "split-2", "split-3", "factor-3", "A2", "factor-3");
    expect(back.held.trays).toEqual([[], []]);
    expect(back.blank).toBeNull();
  });

  test("let a leaf chosen go, and say what to tap first", () => {
    const at = ["split-7", "split-2", "split-3"];
    expect(played(key, ...at, "factor-7").blank).toBe("factor-7");
    expect(played(key, ...at, "factor-7", "factor-7").blank).toBeNull();
    const l = flatLayout(key, PANEL);
    const state = stateAfter(key, split(7), split(2), split(3));
    const tray = targets(key, l, state).find(({ id }) => id === "A1");
    const first = tapOn(tray as never, null);
    expect(first).toEqual({ arrow: null, said: "leaf-first" });
    expect(flatTapRefused(first, undefined)).toBe(true);
    expect(flatTapSaid(first, "", undefined, "ru")).toBe(flatWords("ru").factors.first);
    expect(flatTapSaid({ said: "leaf-picked" }, "7", undefined, "en")).toBe(
      "7: tap the number to put it in.",
    );
  });

  test("on a tray before the tree is done play a move the rules refuse", () => {
    const l = flatLayout(key, PANEL);
    for (const state of [undefined, stateAfter(key), stateAfter(key, split(7))]) {
      const tray = targets(key, l, state).find(({ id }) => id === "A2");
      const { move } = tapOn(tray as never, null);
      expect(() => moved(key, stateAfter(key), move as Move)).toThrow("tree-first");
    }
    expect(refusal("tree-first", "en", "factors")).toBe("Split the tree into primes first.");
  });
});

describe("what the panel keeps", () => {
  const options: FactorsOptions = { number: 180, primes: primesOf(180), trays: 3 };
  const at = (leaves: number[], trays: number[][] = []): State => ({
    marks: {},
    factors: { leaves, trays },
  });

  test("stands with the primes from the least where nothing was kept", () => {
    expect(treeHeld(options, at([2, 5, 18]))?.leaves).toEqual([2, 5, 18]);
    expect(treeHeld(options, at([2, 2, 3, 3, 5]))?.leaves).toEqual([2, 2, 3, 3, 5]);
    expect(treeHeld(options, { marks: {} })).toBeUndefined();
  });

  test("goes back a split at a time by the undo, and keeps the levels above", () => {
    const steps = [at([180]), at([5, 36]), at([3, 5, 12]), at([2, 3, 5, 6]), at([2, 2, 3, 3, 5])];
    const aims = [undefined, 5, 3, 2, 3];
    let held: TreeHeld | undefined;
    const seen = steps.map((state, i) => {
      const split = aims[i];
      held = treeHeld(options, state, held, split === undefined ? {} : { split });
      return held?.leaves;
    });
    expect(seen).toEqual([[180], [5, 36], [5, 3, 12], [5, 3, 2, 6], [5, 3, 2, 3, 2]]);
    for (const [i, state] of [...steps.entries()].reverse()) {
      held = treeHeld(options, state, held);
      expect(held?.leaves).toEqual(seen[i]);
    }
    // Another way from the same start is another tree.
    held = treeHeld(options, at([2, 90]), treeHeld(options, at([5, 36])), { split: 2 });
    expect(held?.leaves).toEqual([2, 90]);
  });

  test("puts a prime in the tray tapped, of two alike too, and the leaf tapped, of two alike", () => {
    const done = at([2, 2, 3, 3, 5]);
    let held = treeHeld(options, done);
    held = treeHeld(options, at([2, 2, 3, 3, 5], [[2]]), held, { tray: 2, leaf: 1 });
    expect(held?.trays).toEqual([[], [], [2]]);
    expect(held?.lies).toEqual([null, 2, null, null, null]);
    held = treeHeld(options, at([2, 2, 3, 3, 5], [[2], [2]]), held, { tray: 0, leaf: 0 });
    held = treeHeld(options, at([2, 2, 3, 3, 5], [[2], [2, 5]]), held, { tray: 0, leaf: 4 });
    expect(held?.trays).toEqual([[2, 5], [], [2]]);
    expect(held?.lies).toEqual([0, 2, null, null, 0]);
    // The undo has no tap to tell: the tray that changed by a prime is the one it changes back.
    held = treeHeld(options, at([2, 2, 3, 3, 5], [[2], [2]]), held);
    expect(held?.trays).toEqual([[2], [], [2]]);
    // One state is asked for once.
    expect(treeHeld(options, at([2, 2, 3, 3, 5], [[2], [2]]), held)).toBe(held);
  });

  test("lays trays that came from nowhere in their order, each leaf in one", () => {
    const supposed = at([2, 2, 3, 3, 5], [[2, 2], [5], [3, 3]]);
    const held = treeHeld(options, supposed);
    expect(held?.trays).toEqual([[2, 2], [5], [3, 3]]);
    expect(held?.lies).toEqual([0, 0, 2, 2, 1]);
  });
});

describe("what a state draws", () => {
  const looks = (scene: Scene, state: State) =>
    flatShown(scene, state, flatLayout(scene, PANEL)).laid.figures;
  test("frames a prime, leaves what is left bare, and fades the leaves in a tray and the row", () => {
    const [half, done] = [stateAfter(key, split(7)), stateAfter(key, ...[7, 2, 3].map(split))];
    const count = (state: State, look: string) =>
      looks(key, state).filter((d) => d.look === look).length;
    expect(count(stateAfter(key), "flat-prime")).toBe(0);
    expect(count(half, "flat-prime")).toBe(1);
    expect(count(half, "flat-split")).toBe(6);
    expect(count(done, "flat-prime")).toBe(4);
    expect(count(done, "flat-split done")).toBe(6);
    const one = stateAfter(key, ...[7, 2, 3].map(split), {
      factors: { gather: { prime: 7, to: [] } },
    });
    expect(count(one, "flat-prime gathered")).toBe(1);
    expect(count(one, "flat-tray-number")).toBe(1);
  });

  test("crosses the numbers that break the rule, and says it of their trays", () => {
    const fork = named("primes-and-factors-5-fork");
    const state = stateAfter(fork, { factors: { suppose: [80, 5] } });
    expect(looks(fork, state).filter((d) => d.look === "flat-tray-cross")).toHaveLength(2);
    const said = flatParts(fork, state, flatLayout(fork, PANEL), "en");
    expect(said.filter(({ look }) => look === "breaks the rule").map(({ label }) => label)).toEqual(
      ["number 2: 80 = 2 · 2 · 2 · 2 · 5"],
    );
  });

  test("writes the primes of a narrow tray in two lines within it", () => {
    const scene = tree(4, { number: 9240 });
    const state = stateAfter(scene, { factors: { suppose: [9240] } });
    const lines = looks(scene, state).flatMap((d) =>
      d.el === "text" && d.look === "flat-tray-primes" ? [d.text] : [],
    );
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join(" ")).toBe("2 · 2 · 2 · 3 · 5 · 7 · 11");
  });

  test("is empty where the state holds no tree", () => {
    expect(looks(key, { marks: {} })).toEqual([]);
    const parts = flatParts(key, { marks: {} }, flatLayout(key, PANEL), "en");
    expect(parts.map(({ id }) => id)).toEqual([
      "number",
      ...[2, 3, 5, 7, 11, 13].map((prime) => `split-${prime}`),
      ...["A1", "A2"],
    ]);
  });
});

test("a prime put in a tray is the copy in none, one taken back the copy in it", () => {
  const fork = named("primes-and-factors-5-fork");
  const tree = treeOf(fork) as FactorsOptions;
  const state = stateAfter(fork, { factors: { suppose: [4] } });
  const held = treeHeld(tree, state);
  const gather = (move: object) =>
    moveParts(fork, { factors: { gather: { prime: 2, ...move } } } as Move, held);
  expect(gather({ to: [2, 2] })).toEqual(["factor-2-3", "A1"]);
  expect(gather({ to: [] })).toEqual(["factor-2-3", "A2"]);
  expect(gather({ from: [2, 2] })).toEqual(["factor-2"]);
});

test("the keys' cursor stays on a prime of the row once the last split brings the leaves", () => {
  const l = flatLayout(key, PANEL);
  const before = targets(key, l, stateAfter(key, split(7), split(2))).map(({ id }) => id);
  const after = targets(key, l, stateAfter(key, split(7), split(2), split(3))).map(({ id }) => id);
  expect(after.slice(0, before.length)).toEqual(before);
  expect(after).toHaveLength(before.length + 4);
});

test("a move of the tree acts on the prime of the row, or on the leaf", () => {
  expect(moveParts(key, split(7))).toEqual(["split-7"]);
  expect(moveParts(key, { factors: { gather: { prime: 3, to: [] } } })).toEqual(["factor-3"]);
  expect(factorsMoveParts(key.sheet, { suppose: [21, 26] })).toEqual([]);
  const at = boxes(played(key, "split-7").parts);
  expect([...at.keys()].slice(0, 3)).toEqual(["number", "factor-7", "factor-rest"]);
});
