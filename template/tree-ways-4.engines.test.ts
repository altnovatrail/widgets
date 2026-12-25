// The fourth year's lesson of ways on the panel of tree, in the engines, as the platform's host plays
// it at a phone's width, in Russian: its stages laid by view — the riddle's four friends, the key's
// tree of five players for its five steps, each on the scene of its own numbers, the fork's branch
// grown by the right option or a wrong one, each from the step's own position, Шкатулка's two
// branches grown by taps in the other order —, each hint of its data a call of highlight; a tap on
// a branch that stays closed making no move; no part moved as a branch grows or a number comes; and
// every part a tap means a finger's. Then the four tasks of Сам, the first column alone laid, the
// rest the pen's, and no tap a move.
// Every state is held to what the kind's rules give in Node, and every message the widget sends to
// the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { tree } from "../kinds/tree/index.ts";
import type { Move } from "../kinds/tree/kind.ts";
import { type Box, engines, parts, quiet } from "./harness.ts";
import {
  longest,
  reports,
  scenarios,
  sceneOf,
  slow,
  statesOf,
  vectorScene,
} from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("tree", "enumeration-4-riddle"),
  key: vectorScene("tree", "enumeration-4-key"),
  twice: vectorScene("tree", "enumeration-4-key-twice"),
  all: vectorScene("tree", "enumeration-4-key-all"),
  left: vectorScene("tree", "enumeration-4-key-left"),
  fork: vectorScene("tree", "enumeration-4-fork"),
  box: vectorScene("tree", "enumeration-4-box"),
};
type Name = keyof typeof given;
const read = (name: Name) => sceneOf(tree, given[name]);
const numbers = (name: Name) => (read(name).options ?? []).map((option) => `option-${option.id}`);

const grow = (node: string): Move => ({ grow: node });
const cat = grow("cat");
const owl = grow("owl");
const both = [cat, owl];
const ends = (first: string, ...others: readonly string[]) => others.map((id) => `${first}.${id}`);
const matches = ends("cat", "fox", "owl", "penguin", "bear");

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    { scene: "key", moves: [], hidden: numbers("key") },
    { scene: "key", moves: [cat] },
    { scene: "twice", moves: [cat, grow("fox")] },
    { scene: "all", moves: [cat] },
    { scene: "left", moves: [cat] },
    {
      scene: "fork",
      moves: [],
      hidden: numbers("fork"),
      fork: [
        { option: 0, move: owl },
        { option: 1, move: cat },
      ],
    },
    { scene: "fork", moves: both },
    { scene: "box", moves: [], hidden: numbers("box") },
    { scene: "box", moves: both },
    { scene: "box", moves: both, hidden: numbers("box") },
  ],
};

/** The tasks of Сам, each with the first column its panel lays. */
const tasks = [
  ["two-stamps-tickets", ["two", "seven"]],
  ["toy-train-wagons", ["zero", "four", "six", "seven"]],
  ["red-toy-car-plates", ["zero", "three", "four", "seven"]],
  ["teapot-table-plants", ["rose", "tulip", "sunflower", "cactus"]],
] as const;

describe.each(engines())("the fourth year's lesson of ways on tree in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn } = scenarios("tree", engine, "keys");
  const laid = async () => parts(tab());
  // The panel of a phone, 298 CSS px wide.
  const narrowed = async () => {
    await frameWidth(tab(), "298px");
    await quiet(tab());
  };
  let batch = 0;
  /** A hint at a version: each part it names is there, and the hint lays its ring. */
  const hinted = async (version: number, ...ids: readonly string[]) => {
    batch += 1;
    expect(await hint(ids, version, batch), ids.join()).toEqual({ outcome: "done", version });
    expect(await drawn("rect.mark.highlight"), ids.join()).toBeGreaterThan(0);
  };
  /** Every part of a step stands where it stood before it. */
  const kept = (before: ReadonlyMap<string, Box>, now: ReadonlyMap<string, Box>) => {
    for (const [id, box] of before) expect(now.get(id), id).toEqual(box);
  };
  const numbersIn = (now: ReadonlyMap<string, Box>) =>
    [...now.keys()].filter((id) => id.startsWith("option-"));
  /** That each part named is there, a finger wide and high. */
  const fingers = (now: ReadonlyMap<string, Box>, ids: readonly string[]) => {
    for (const id of ids) {
      expect(now.get(id)?.width, id).toBeGreaterThanOrEqual(24);
      expect(now.get(id)?.height, id).toBeGreaterThanOrEqual(24);
    }
  };

  test(
    "lays the stages by view, its hints as highlights, the branches of the key and of the box grown by taps, and the fork's by its options",
    longest,
    async () => {
      batch = 0;
      await open({ language: "ru", mode: "child", segment });
      await narrowed();

      // Загадка: the four friends alone; a guess by a tap.
      const riddle = await laid();
      expect([...riddle.keys()].filter((id) => /^(cat|owl|penguin|giraffe)\./.test(id))).toEqual(
        [],
      );
      fingers(riddle, numbers("riddle"));
      await hinted(0, "cat");
      await tapOn("option-12");

      // Ключ, step 1: a tap on another player plays nothing, the cat's grows its branch.
      await view({ step: 1 });
      const start = await laid();
      expect(numbersIn(start)).toEqual([]);
      fingers(start, ["cat"]);
      await hinted(2, "cat");
      await tapOn("fox", "bear", "cat");
      const grown = await laid();
      kept(start, grown);
      for (const id of matches) expect(grown.has(id), id).toBe(true);

      // Step 2: its four numbers under the same tree.
      await view({ step: 2 });
      const counted = await laid();
      kept(grown, counted);
      fingers(counted, numbers("key"));
      await hinted(3, "fox", "owl", "penguin", "bear");

      // Step 3: the fox's branch beside the cat's, its four ends to tap, and no number.
      await view({ step: 3 });
      const twice = await laid();
      expect(numbersIn(twice)).toEqual([]);
      fingers(twice, ["cat.fox", ...ends("fox", "cat", "owl", "penguin", "bear")]);
      await hinted(4, "fox");

      // Steps 4 and 5: the tree of step 2, each with numbers of its own.
      await view({ step: 4 });
      const half = await laid();
      for (const id of [...matches, "bear"]) expect(half.get(id), id).toEqual(counted.get(id));
      fingers(half, numbers("all"));
      await hinted(5, ...matches);
      await view({ step: 5 });
      const left = await laid();
      for (const id of [...matches, "bear"]) expect(left.get(id), id).toEqual(counted.get(id));
      fingers(left, numbers("left"));
      await hinted(6, "option-ten");

      // Развилка: a branch by each option that moves, from the step's own position; then both.
      await view({ step: 6 });
      const cards = await laid();
      expect(numbersIn(cards)).toEqual([]);
      await hinted(7, "cat", "owl");
      await view({ step: 6, option: 0 });
      const wrong = await laid();
      kept(cards, wrong);
      for (const id of ends("owl", "cat", "penguin", "giraffe")) expect(wrong.has(id)).toBe(true);
      await view({ step: 6, option: 1 });
      const right = await laid();
      kept(cards, right);
      for (const id of ends("cat", "owl", "penguin", "giraffe")) expect(right.has(id)).toBe(true);
      expect(right.has("owl.cat")).toBe(false);
      await view({ step: 7 });
      const sent = await laid();
      kept(right, sent);
      fingers(sent, numbers("fork"));
      await hinted(10, "cat.owl", "owl.cat");

      // Шкатулка: the owl's branch first and then the cat's, the hug on both laid twice.
      await view({ step: 8 });
      const box = await laid();
      expect(numbersIn(box)).toEqual([]);
      await hinted(11, "cat", "owl");
      await tapOn("penguin", "owl", "cat");
      const hugs = await laid();
      kept(box, hugs);
      await view({ step: 9 });
      const asked = await laid();
      kept(hugs, asked);
      fingers(asked, numbers("box"));
      await hinted(13, "cat.owl", "owl.cat");
      await view({ step: 10 });
      kept(hugs, await laid());
      expect(numbersIn(await laid())).toEqual([]);

      const walk = (step: number) => ({ by: "walkthrough", step });
      const viewed = (version: number, name: Name, moves: readonly Move[], event: object) => {
        const on = read(name);
        return { version, state: statesOf(tree, on, moves).at(-1) ?? tree.start(on), event };
      };
      expect((await states()).map((m) => m.params)).toEqual([
        ...reports(tree, read("riddle"), tree.start(read("riddle")), 0, [{ choose: "12" }]),
        viewed(2, "key", [], walk(1)),
        ...reports(tree, read("key"), tree.start(read("key")), 2, [cat]),
        viewed(4, "twice", [cat, grow("fox")], walk(3)),
        viewed(5, "all", [cat], walk(4)),
        viewed(6, "left", [cat], walk(5)),
        viewed(7, "fork", [], walk(6)),
        viewed(8, "fork", [owl], { ...walk(6), option: 0 }),
        viewed(9, "fork", [cat], { ...walk(6), option: 1 }),
        viewed(10, "fork", both, walk(7)),
        viewed(11, "box", [], walk(8)),
        ...reports(tree, read("box"), tree.start(read("box")), 11, [owl, cat]),
      ]);
    },
  );

  test(
    "lays the first column of each task of Сам on a phone's panel, where a tap makes no move",
    slow,
    async () => {
      for (const [name, first] of tasks) {
        await open({ scene: vectorScene("tree", `enumeration-4-${name}`), mode: "child" });
        await narrowed();
        const now = [...(await laid()).keys()];
        // The things at the top, the first column, and no node after it nor any number.
        const top = now.filter((id) => id === "group" || /^(group|level)[-.]/.test(id));
        expect(now.filter((id) => !top.includes(id)).sort(), name).toEqual(
          ["root", ...first].sort(),
        );
        await tapOn(...first);
        expect(await states(), name).toEqual([]);
      }
    },
  );
});
