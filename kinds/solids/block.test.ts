// A block of cubes: the cubes each form of a cut takes, what stands once cuts are taken, a cube two
// tunnels share gone once; the layers raised and what they bring in sight; the numbers its goals
// ask, against a count by a set of cubes; the states of the search, every cut and layer on its own;
// and what the reading refuses.
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { type Block, liftOf, raised, standing } from "./block.ts";
import { solids } from "./index.ts";
import type { State } from "./kind.ts";
import { parts } from "./parts.ts";
import { sight } from "./sight.ts";

const read = (scene: unknown) => {
  const r = solids.read(scene);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const blockOf = (block: unknown): Block => read({ block }).block as Block;
const errorsOf = (scene: unknown) => {
  const r = solids.read(scene);
  return r.ok ? [] : r.errors.map(({ path, message }) => `${path}: ${message}`);
};
const cards = (...numbers: number[]) => numbers.map((number) => ({ number }));
const at = { version: 0, seed: "0" };

const front = { id: "front", tunnel: "front", at: [2, 2] };
const side = { id: "side", tunnel: "right", at: [2, 2] };
const well = { id: "well", tunnel: "top", at: [3, 2] };

describe("the cuts of a block", () => {
  test("take the four top corners, or all eight, once each on a block one cube thick", () => {
    const taken = (size: number[], corners: string) => {
      const block = blockOf({ size, cuts: [{ id: "c", corners }] });
      return block.cuts[0]?.cubes.length;
    };
    expect(taken([4, 3, 2], "top")).toBe(4);
    expect(taken([4, 3, 2], "all")).toBe(8);
    expect(taken([4, 3, 1], "all")).toBe(4);
    expect(taken([4, 1, 3], "top")).toBe(2);
  });

  test("take a tunnel through the whole block from each side, crossing ones a shared cube once", () => {
    const block = blockOf({ size: [4, 3, 3], cuts: [front, side, well] });
    expect(block.cuts.map((cut) => cut.cubes.length)).toEqual([3, 4, 3]);
    // By a set of the cubes each line runs through, not by the kind's own cuts.
    const gone = new Set<string>();
    for (let y = 0; y < 3; y++) gone.add(`1,${y},1`);
    for (let x = 0; x < 4; x++) gone.add(`${x},1,1`);
    for (let z = 0; z < 3; z++) gone.add(`2,1,${z}`);
    const left = standing(block, ["front", "side", "well"]);
    expect(left).toHaveLength(36 - gone.size);
    expect(left.every((c) => !gone.has(`${c.x},${c.y},${c.z}`))).toBe(true);
    expect(standing(block, ["side"])).toHaveLength(32);
    expect(standing(block, [])).toHaveLength(36);
  });

  test("take no cube gone from the start", () => {
    const block = blockOf({
      size: [3, 3, 2],
      out: [{ cubes: [[3, 3, 2]] }],
      cuts: [
        {
          id: "row",
          cubes: [
            [3, 3, 2],
            [3, 3, 1],
          ],
        },
      ],
    });
    expect(block.cubes).toHaveLength(17);
    expect(block.cuts[0]?.cubes).toEqual([{ x: 2, y: 2, z: 0 }]);
  });
});

describe("the layers of a block", () => {
  test("rise by the block's depth as drawn, those over a lifted one with it", () => {
    const block = blockOf({ size: [4, 3, 3], lift: true });
    expect(block.lifts).toEqual([2, 3]);
    expect(blockOf({ size: [4, 3, 3] }).lifts).toEqual([]);
    expect(blockOf({ size: [4, 3, 3], lift: [3] }).lifts).toEqual([3]);
    expect(liftOf(block)).toBe(2);
    const levels = (lifted: number[]) => [
      ...new Set(raised(block, block.cubes, lifted).map((c) => c.z)),
    ];
    expect(levels([])).toEqual([0, 1, 2]);
    expect(levels([2])).toEqual([0, 3, 4]);
    expect(levels([3])).toEqual([0, 1, 4]);
    expect(levels([2, 3])).toEqual([0, 3, 6]);
  });

  test("bring every top of the layer below in sight, whatever the block's width", () => {
    for (const wide of [1, 2, 3, 4]) {
      const block = blockOf({ size: [3, wide, 3], lift: true });
      const cubes = raised(block, block.cubes, [2]);
      const tops = new Map<number, number>();
      for (const { cube, face } of sight(cubes).values()) {
        if (face === "top") tops.set(cube, (tops.get(cube) ?? 0) + 1);
      }
      // A top whole in sight is four small triangles.
      const lower = cubes.flatMap((c, i) => (c.z === 0 ? [tops.get(i)] : []));
      expect(lower, `${wide}`).toEqual(lower.map(() => 4));
    }
  });
});

describe("the goals of a block", () => {
  const key = {
    block: { size: [4, 3, 2], out: [{ corners: "top" }], lift: true },
    box: cards(16, 20, 24),
    goal: { left: true },
  };
  const fork = {
    block: { size: [4, 3, 3], cuts: [front, side] },
    box: cards(29, 30, 32),
    goal: { left: true },
  };

  test("ask the cubes left, those that stand, and those missing to the full box", () => {
    expect(proofJson(prove(solids, key, "0"))).toEqual({
      key: 20,
      asks: "value",
      witness: { whole: 24, layers: [12, 8] },
    });
    expect(proofJson(prove(solids, fork, "0"))).toMatchObject({
      key: 30,
      witness: { takes: { front: 3, side: 4 }, layers: [12, 6, 12] },
    });
    const holds = [
      [3, 2, 2],
      [2, 1, 1],
    ];
    const size = [3, 2, 3];
    const count = { block: { size, holds }, box: cards(7, 11), goal: { count: true } };
    expect(proofJson(prove(solids, count, "0"))).toMatchObject({ key: 11 });
    const missing = {
      block: { size, holds, glass: true },
      box: cards(7, 11),
      goal: { missing: true },
    };
    expect(proofJson(prove(solids, missing, "0"))).toMatchObject({ key: 7 });
  });

  test("are met by the card alone, whatever is taken or lifted", () => {
    const scene = read(fork);
    const start = solids.start(scene);
    expect(start).toEqual({ painted: {}, chosen: null, eye: null, taken: [] });
    const all = { ...start, taken: ["front", "side"] };
    expect(solids.meets(scene, all)).toBe(false);
    expect(solids.meets(scene, { ...start, chosen: "30" })).toBe(true);
    expect(solids.meets(scene, { ...all, chosen: "29" })).toBe(false);
  });

  test("ask layers lifted, met by those alone whatever is chosen, in the fewest moves", () => {
    const lifted = (levels: number[], block: object = key.block) => ({
      ...key,
      block,
      goal: { lifted: levels },
    });
    expect(proofJson(prove(solids, lifted([2]), "0"))).toMatchObject({ key: 1 });
    const scene = read(lifted([2]));
    const start = solids.start(scene);
    expect(scene.answer).toBeNull();
    expect(solids.meets(scene, start)).toBe(false);
    expect(solids.meets(scene, { ...start, chosen: "20" })).toBe(false);
    expect(solids.meets(scene, { ...start, lifted: [2] })).toBe(true);
    expect(solids.meets(scene, { ...start, chosen: "24", lifted: [2] })).toBe(true);
    const three = { size: [4, 3, 3], lift: true };
    expect(proofJson(prove(solids, lifted([2, 3], three), "0"))).toMatchObject({ key: 2 });
    const both = read(lifted([3], three));
    expect(solids.meets(both, { ...solids.start(both), lifted: [2, 3] })).toBe(false);
    const lacks = ["/goal/lifted: levels of the block that lift"];
    expect(errorsOf(lifted([3]))).toEqual(lacks);
    expect(errorsOf(lifted([2], { ...three, lift: [3] }))).toEqual(lacks);
    expect(errorsOf(lifted([2], { size: [4, 3, 3] }))).toEqual(lacks);
    expect(errorsOf(lifted([]))).toHaveLength(1);
    expect(errorsOf({ building: { rows: [[1]] }, box: key.box, goal: { lifted: [2] } })).toEqual([
      ': the member "block" is missing: the goal lifted asks of it',
    ]);
  });

  test("leave a graph of every cut and every layer beside every card", () => {
    const states = (scene: unknown) => {
      const r = stateGraph(solids, scene, "0");
      return r.ok ? r.graph.nodes.length : r;
    };
    expect(states(key)).toBe(2 * 4);
    expect(states(fork)).toBe(4 * 4);
    const most = {
      block: {
        size: [4, 3, 3],
        lift: true,
        cuts: [front, side, { ...well, at: [4, 1] }, { id: "corner", cubes: [[1, 3, 3]] }],
      },
      box: cards(20, 21, 22, 23, 24, 25),
    };
    expect(states(most)).toBe(16 * 4 * 7);
  });
});

describe("the moves of a block", () => {
  const scene = read({
    block: { size: [4, 3, 3], lift: true, cuts: [front, side] },
    words: { arrow: "Front" },
  });

  test("keep a state's cuts and layers in the scene's order, and refuse one that does not", () => {
    let state = solids.start(scene);
    for (const move of [{ take: "side" }, { lift: 3 }, { take: "front" }, { lift: 2 }] as const) {
      const played = solids.play(scene, state, move, at);
      if (!played.ok) throw new Error(played.reason);
      state = played.state;
    }
    expect(state).toMatchObject({ taken: ["front", "side"], lifted: [2, 3] });
    const wrong: Partial<State>[] = [
      { taken: ["side", "front"] },
      { taken: ["front", "front"] },
      { taken: ["well"] },
      { lifted: [3, 2] },
      { lifted: [1] },
    ];
    for (const part of wrong) {
      const played = solids.play(scene, { ...state, ...part }, { lift: 2 }, at);
      expect(played, JSON.stringify(part)).toEqual({ ok: false, reason: "not-a-state" });
    }
    const { lifted: _, ...without } = state;
    expect(solids.play(scene, without as State, { lift: 2 }, at)).toMatchObject({ ok: false });
  });

  test("lift the levels the scene names alone", () => {
    const top = read({ block: { size: [4, 3, 3], lift: [3] } });
    const lift = (level: number) => solids.play(top, solids.start(top), { lift: level }, at);
    expect(lift(3)).toMatchObject({ ok: true, state: { lifted: [3] } });
    expect(lift(2)).toEqual({ ok: false, reason: "not-to-lift" });
    expect(lift(1)).toEqual({ ok: false, reason: "on-table" });
    expect(lift(4)).toEqual({ ok: false, reason: "no-layer" });
    const r = stateGraph(solids, { block: { size: [4, 3, 3], lift: [3] } }, "0");
    expect(r.ok && r.graph.nodes.length).toBe(2);
  });

  test("refuse a value of another form", () => {
    const start = solids.start(scene);
    for (const move of [{ lift: "2" }, { lift: 2.5 }, { take: 1 }, { fold: 2 }]) {
      expect(solids.play(scene, start, move as never, at)).toEqual({
        ok: false,
        reason: "not-a-move",
      });
    }
  });

  test("name the parts in sight, a layer whose cubes a cut takes all in sight none of them", () => {
    const ids = parts(scene).map((p) => p.id);
    expect(ids.filter((id) => !id.startsWith("cube-"))).toEqual([
      ...["layer-1", "layer-2", "layer-3", "cut-front", "cut-side", "arrow"],
    ]);
    // 36 cubes less the 12 behind the front, under the top and left of the right side.
    expect(ids.filter((id) => id.startsWith("cube-"))).toHaveLength(36 - 3 * 2 * 2);
    const slab = read({ block: { size: [2, 1, 2], cuts: [{ id: "a", corners: "top" }] } });
    expect(parts(slab).map((p) => p.id)).toEqual([
      ...["layer-1", "cube-1-1-1", "cube-2-1-1", "cube-1-1-2", "cube-2-1-2", "cut-a"],
    ]);
  });
});

describe("the reading of a block", () => {
  test("names what is wrong with its size and its members", () => {
    expect(errorsOf({ block: { size: [7, 1, 1] } })).toEqual([
      "/block/size/0: a whole number from 1 to 6",
    ]);
    expect(errorsOf({ block: { size: [6, 4, 2] } })).toEqual(["/block/size: 36 cubes at most"]);
    expect(errorsOf({ block: { size: [2, 2] } })).toEqual([
      "/block/size: an array of exactly 3 items",
    ]);
    expect(errorsOf({ block: { size: [2, 2, 1], lift: true } })).toEqual([
      "/block/lift: a layer above the first",
    ]);
    expect(errorsOf({ block: { size: [2, 2, 1], lift: 1, glass: false } })).toEqual([
      "/block/glass: true",
      "/block/lift: true, or the levels that lift",
    ]);
    const lift = (levels: unknown, high = 3) =>
      errorsOf({ block: { size: [2, 2, high], lift: levels } });
    expect(lift([2])).toEqual([]);
    expect(lift([2, 3])).toEqual([]);
    expect(lift([1])).toEqual(["/block/lift/0: a whole number from 2 to 3"]);
    expect(lift([4])).toEqual(["/block/lift/0: a whole number from 2 to 3"]);
    expect(lift([3, 2])).toEqual(["/block/lift: levels from the table up, each once"]);
    expect(lift([3, 3])).toEqual(["/block/lift: levels from the table up, each once"]);
    expect(lift([])).toHaveLength(1);
    expect(lift([2], 1)).toEqual(["/block/lift: a layer above the first"]);
    // A layer that does not lift may be empty; one to lift, and the one it bares, may not.
    const holds = [
      [2, 2],
      [2, 2],
    ];
    const empty = ["/block/lift: a cube in every layer to lift, and in the one below it"];
    expect(errorsOf({ block: { size: [2, 2, 3], holds, lift: [2] } })).toEqual([]);
    expect(errorsOf({ block: { size: [2, 2, 3], holds, lift: [3] } })).toContain(empty[0]);
    const corners = [{ id: "a", corners: "top" }];
    expect(errorsOf({ block: { size: [2, 2, 3], cuts: corners, lift: [2] } })).toEqual([]);
    const middle = [
      { id: "a", tunnel: "front", at: [1, 2] },
      { id: "b", tunnel: "front", at: [2, 2] },
    ];
    expect(errorsOf({ block: { size: [2, 2, 3], cuts: middle, lift: [3] } })).toEqual(empty);
    expect(errorsOf({ block: { size: [2, 2, 1], glass: true } })).toEqual([
      '/block: the member "holds" is missing: the glass box holds its cubes',
    ]);
    const cuts = [
      {
        id: "a",
        cubes: [
          [2, 1, 2],
          [1, 2, 2],
        ],
      },
    ];
    const out = [{ tunnel: "top", at: [2, 2] }];
    expect(errorsOf({ block: { size: [2, 2, 4], out, cuts } })).toEqual([]);
    expect(errorsOf({ block: { size: [2, 2, 4], out, cuts, lift: true } })).toEqual([
      "/block/lift: a cube in sight, of no cut, in every layer to lift",
    ]);
    expect(errorsOf({ block: 1 })).toHaveLength(1);
    expect(errorsOf({ block: { size: [2, 2, 1], label: " " } })).toHaveLength(1);
  });

  test("names what is wrong with a cut's form", () => {
    const cut = (form: object) =>
      errorsOf({ block: { size: [3, 3, 3], cuts: [{ id: "a", ...form }] } });
    expect(cut({ corners: "left" })).toEqual(["/block/cuts/0/corners: top or all"]);
    expect(cut({ tunnel: "back", at: [1, 1] })).toEqual([
      "/block/cuts/0/tunnel: front, right or top",
    ]);
    expect(cut({ tunnel: "front", at: [1] })).toHaveLength(1);
    expect(cut({ cubes: [[1, 1]] })).toHaveLength(1);
    expect(cut({})).toHaveLength(1);
    // The middle cube of a block of three, which no side shows.
    expect(cut({ cubes: [[2, 2, 2]] })).toEqual(["/block/cuts/0: a cut with a cube in sight"]);
    expect(cut({ tunnel: "top", at: [2, 2] })).toEqual([]);
  });

  test("names cubes given that a learner could not tell, but where the layers lift", () => {
    const size = [2, 2, 3];
    // A cube more on the back left tower of one would stand behind a tower of three.
    const unseen = {
      size: [3, 3, 3],
      holds: [
        [2, 1, 1],
        [3, 3, 3],
        [3, 3, 3],
      ],
    };
    expect(errorsOf({ block: unseen })).not.toEqual([]);
    expect(errorsOf({ block: { ...unseen, lift: true } })).toEqual([]);
    // Tops on the second level, behind the third: bared by the third lifted alone, not the second.
    const back = {
      size: [3, 3, 3],
      holds: [
        [2, 2, 2],
        [3, 3, 3],
        [3, 3, 3],
      ],
    };
    const hidden = ["/block/holds: no tower whose top cube is out of sight"];
    expect(errorsOf({ block: back })).toEqual(hidden);
    expect(errorsOf({ block: { ...back, lift: [2] } })).toEqual(hidden);
    expect(errorsOf({ block: { ...back, lift: [3] } })).toEqual([]);
    expect(
      errorsOf({
        block: {
          size: [3, 3, 3],
          holds: [
            [1, 3, 3],
            [3, 3, 3],
            [3, 3, 3],
          ],
        },
      }),
    ).toEqual(["/block/holds: no tower whose top cube is out of sight"]);
    expect(
      errorsOf({
        block: {
          size,
          holds: [
            [0, 0],
            [0, 0],
          ],
        },
      }),
    ).toEqual(["/block/holds: a cube at least"]);
    expect(errorsOf({ block: { size, holds: [[1, 1]] } })).toHaveLength(1);
  });

  test("names a goal the block does not answer", () => {
    const goal = (block: object, name: string) =>
      errorsOf({ block, box: cards(1, 4), goal: { [name]: true } });
    const size = [2, 2, 1];
    expect(goal({ size }, "left")).toEqual([]);
    expect(goal({ size }, "count")).toEqual(['/block: the member "holds", for the goal count']);
    expect(
      goal(
        {
          size,
          holds: [
            [1, 1],
            [1, 0],
          ],
        },
        "left",
      ),
    ).toEqual(["/block: no cubes given, for the goal left"]);
    expect(
      goal(
        {
          size,
          holds: [
            [1, 1],
            [1, 0],
          ],
        },
        "missing",
      ),
    ).toEqual(['/block: the member "glass", for the goal missing']);
    expect(
      goal(
        {
          size,
          holds: [
            [1, 1],
            [1, 0],
          ],
          glass: true,
        },
        "missing",
      ),
    ).toEqual([]);
    expect(goal({ size }, "building")).toEqual([
      "/goal: a goal of a block of cubes: left, count, missing, lifted, painted, sawn",
    ]);
  });
});
