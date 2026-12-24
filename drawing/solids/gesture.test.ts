// What a touch means on the panel of solids: the targets in the keys' order — the squares of each
// grid to paint, the plan's ground, a wall's places, the things among the options —; a tap on a square
// paints it, on a place puts a cube on, on a square of the plan chooses it or lets it go, on a card
// with a square chosen writes its number there or says no tower is that high, and with none chooses
// the thing, or, where the goal is the plan, says a square comes first; a touch that ends off its
// start taps nothing; every move a vector plays by a tap is a tap of the panel; and the line under
// the panel that says why a tap wrote nothing, kept where the plan, its room or a wall is laid.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { solids } from "../../kinds/solids/index.ts";
import type { State } from "../../kinds/solids/kind.ts";
import { holds, refusesTap, type Target, tap, tapOn, tapRefused, targets } from "./gesture.ts";
import { layout } from "./layout.ts";
import { named, read, SHEET, vectors } from "./vectors.fixture.ts";

const at = (file: string) => {
  const scene = named(file);
  const l = layout(scene, 640, "en");
  return { scene, l, all: targets(scene, l) };
};
const target = (all: readonly Target[], id: string): Target => {
  const found = all.find((t) => t.id === id);
  if (found === undefined) throw new Error(`no target ${id}`);
  return found;
};
const middle = (t: Target) => ({ x: t.box.x + t.box.width / 2, y: t.box.y + t.box.height / 2 });

describe("the targets", () => {
  test("are the squares of a grid to paint, then the things of the box; no view given or asked", () => {
    const { all } = at("views-tall-one-at-back");
    expect(all.map((t) => t.id)).toEqual([
      ...["1-1", "1-2", "1-3", "2-1", "2-2", "2-3", "3-1", "3-2", "3-3"].map(
        (q) => `view-front-${q}`,
      ),
      ...["a", "b", "c", "d", "e"].map((t) => `box-${t}`),
    ]);
  });

  test("are the squares of the plan's ground, then the cards; no square off the ground", () => {
    const { all } = at("solids-plan-cases");
    expect(all.map((t) => t.id)).toEqual([
      "plan-back-1",
      "plan-back-3",
      "plan-front-1",
      "plan-front-2",
      "plan-front-3",
      "box-2",
      "box-3",
      "box-9",
    ]);
  });

  test("are no square of a plan given, which the pen marks: the grid's squares, then the box", () => {
    const { all } = at("solids-plan-given");
    expect(all.filter((t) => t.id.startsWith("plan-"))).toEqual([]);
    expect(all.map((t) => t.id).slice(-3)).toEqual(["box-a", "box-b", "box-c"]);
    expect(all.filter((t) => "paint" in t)).toHaveLength(15);
  });

  test("are a wall's places, past the row's end too, then the cards; none on dice", () => {
    expect(
      at("cubes-and-dice-wall-one-longer")
        .all.slice(0, 4)
        .map((t) => t.id),
    ).toEqual(["front-1", "front-2", "front-3", "front-4"]);
    expect(at("solids-dice-fork").all.map((t) => t.id)).toEqual(["box-2", "box-3", "box-5"]);
  });
});

describe("a thing a lesson's step hides", () => {
  test("is no target, and a tap at its place taps nothing; the others keep theirs", () => {
    const scene = named("solids-cases");
    const all = targets(scene, layout(scene, 640, "en"));
    const l = layout(scene, 640, "en", ["box-a"]);
    const some = targets(scene, l);
    expect(some.map((t) => t.id)).toEqual(all.map((t) => t.id).filter((id) => id !== "box-a"));
    for (const t of some) expect(t).toEqual(target(all, t.id));
    const a = middle(target(all, "box-a"));
    expect(tap(scene, l, a, a, null)).toBeUndefined();
    const none = layout(scene, 640, "en", ["box"]);
    expect(targets(scene, none).filter((t) => "thing" in t)).toEqual([]);
    expect(tap(scene, none, a, a, null)).toBeUndefined();
  });
});

describe("a tap", () => {
  test("paints a square, puts a cube on a place, chooses a thing", () => {
    const views = at("solids-cases");
    expect(tapOn(views.scene, target(views.all, "view-front-2-1"), null)).toEqual({
      move: { paint: "view-front-2-1" },
      square: null,
    });
    expect(tapOn(views.scene, target(views.all, "box-b"), null)).toEqual({
      move: { choose: "b" },
      square: null,
    });
    const wall = at("cubes-and-dice-wall-one-longer");
    expect(tapOn(wall.scene, target(wall.all, "front-4"), null)).toEqual({
      move: { add: "front-4" },
      square: null,
    });
  });

  test("on a square of the plan chooses it, on the one chosen lets it go; a card then writes there", () => {
    const { scene, all } = at("solids-plan-cases");
    const square = target(all, "plan-front-2");
    expect(tapOn(scene, square, null)).toEqual({ square: "front-2", said: "picked" });
    expect(tapOn(scene, square, "front-2")).toEqual({ square: null });
    expect(tapOn(scene, target(all, "plan-back-1"), "front-2")).toEqual({
      square: "back-1",
      said: "picked",
    });
    expect(tapOn(scene, target(all, "box-3"), "front-2")).toEqual({
      move: { fill: { at: "front-2", number: 3 } },
      square: null,
    });
    expect(tapOn(scene, target(all, "box-9"), "front-2")).toEqual({
      square: "front-2",
      said: "height",
      most: 4,
    });
    // A card of 5 is no height beside grade 1's buildings, and is beside a tower of five.
    const five = { ...target(all, "box-3"), number: 5 };
    expect(tapOn(scene, five, "front-2")).toEqual({ square: "front-2", said: "height", most: 4 });
    const tall = { ...scene, rows: [[5, 0, 1], ...(scene.rows ?? []).slice(1)] };
    expect(tapOn(tall, five, "front-2")).toEqual({
      move: { fill: { at: "front-2", number: 5 } },
      square: null,
    });
    expect(tapOn(scene, target(all, "box-9"), null)).toEqual({
      move: { choose: "9" },
      square: null,
    });
  });

  test("on a card where the goal is the plan and no square is chosen says a square comes first", () => {
    const { scene, all } = at("solids-cubes-plan");
    expect(tapOn(scene, target(all, "box-2"), null)).toEqual({ square: null, said: "first" });
  });

  test("on a thing that is no card of a number, with a square chosen, keeps the square and says so", () => {
    const { scene, all } = at("solids-cases");
    expect(tapOn(scene, target(all, "box-a"), "front-2")).toEqual({
      square: "front-2",
      said: "card",
      most: 4,
    });
  });

  test("is a touch that starts and ends on one target; off a target, or across two, it is none", () => {
    const { scene, l, all } = at("solids-cases");
    const a = target(all, "box-a");
    const b = target(all, "box-b");
    expect(tap(scene, l, middle(a), middle(a), null)?.move).toEqual({ choose: "a" });
    expect(tap(scene, l, middle(a), middle(b), null)).toBeUndefined();
    expect(tap(scene, l, { x: 1, y: 1 }, { x: 1, y: 1 }, null)).toBeUndefined();
  });

  test("makes every paint, choice, fill, add, take, lift and fold a vector plays: the move is a tap of the panel", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of vectors) {
      const l = layout(scene, 640, "en");
      let state = solids.start(scene);
      const vector = JSON.parse(
        readFileSync(new URL(`../../kinds/solids/vectors/${file}`, import.meta.url), "utf8"),
      ) as { sequences?: { move: Record<string, unknown>; state?: State }[][] };
      for (const step of (vector.sequences ?? []).flat()) {
        if (step.state === undefined) continue;
        // The parts of a block a tap lands on are those of the state before the move, the start's
        // where a sequence begins: a cut is there taken or not, and every layer.
        const all = targets(scene, l, state);
        state = step.state;
        const m = step.move;
        let made: unknown;
        if (typeof m.paint === "string") made = tapOn(scene, target(all, m.paint), null).move;
        else if (typeof m.add === "string") made = tapOn(scene, target(all, m.add), null).move;
        else if (typeof m.choose === "string") {
          made = tapOn(scene, target(all, `box-${m.choose}`), null).move;
        } else if (typeof m.take === "string") {
          made = tapOn(scene, target(all, `cut-${m.take}`), null).move;
        } else if (typeof m.lift === "number") {
          made = tapOn(scene, target(all, `layer-${m.lift}`), null).move;
        } else if (typeof m.fold === "string") {
          made = tapOn(scene, target(all, `net-${m.fold}`), null).move;
        } else if (typeof m.fill === "object" && m.fill !== null) {
          const fill = m.fill as { at: string; number: number };
          const picked = tapOn(scene, target(all, `plan-${fill.at}`), null);
          made = tapOn(scene, target(all, `box-${fill.number}`), picked.square).move;
        } else continue;
        expect(made, `${file} ${JSON.stringify(m)}`).toEqual(m);
      }
    }
  });
});

describe("a block's targets", () => {
  const cuts = ["front", "side"];
  const states = [
    { taken: [], lifted: [] },
    { taken: ["front"], lifted: [] },
    { taken: cuts, lifted: [] },
  ];

  test("are its cuts and the layers that lift, and none of the layer on the table", () => {
    const ids = (file: string, state?: Partial<State>) => {
      const { scene, l } = at(file);
      return targets(scene, l, state)
        .map((t) => t.id)
        .filter((id) => !id.startsWith("box-"));
    };
    expect(ids("views-3-key")).toEqual(["layer-2"]);
    for (const state of states)
      expect(ids("views-3-fork", state)).toEqual(["cut-front", "cut-side", "layer-3"]);
    expect(ids("solids-block-cases")).toEqual([
      "cut-gate",
      "cut-steps",
      "cut-well",
      "layer-2",
      "layer-3",
    ]);
  });

  test("take a touch on their faces in sight alone, the hole of a cut taken too", () => {
    const { scene, l } = at("views-3-fork");
    const cube = l.block?.options.cube ?? 0;
    const box = l.block?.laid.box ?? { x: 0, y: 0, width: 0, height: 0 };
    // The second cube from the left, in the middle layer of the front, whose foot lies on the
    // arrow's side of the block; and the cube at its left, of no cut.
    const front = l.block?.laid.cubes.find((c) => c.id === "cube-2-3-2")?.box;
    const beside = l.block?.laid.cubes.find((c) => c.id === "cube-1-3-2")?.box;
    expect(front?.width).toBeCloseTo(cube);
    const middle = (b: typeof box | undefined) => ({
      x: (b?.x ?? 0) + (b?.width ?? 0) / 2,
      y: (b?.y ?? 0) + (b?.height ?? 0) / 2,
    });
    for (const state of states) {
      const now = { ...solids.start(scene), ...state };
      const on = middle(front);
      expect(tap(scene, l, on, on, null, now)?.move).toEqual({ take: "front" });
      const off = middle(beside);
      expect(tap(scene, l, off, off, null, now)).toBeUndefined();
      expect(tap(scene, l, on, off, null, now)).toBeUndefined();
    }
    const key = at("views-3-key");
    const top = middle(key.l.block?.laid.cubes.find((c) => c.id === "cube-2-2-2")?.box);
    expect(tap(key.scene, key.l, top, top, null)?.move).toEqual({ lift: 2 });
  });

  test("reach a finger's width round a face smaller than it", () => {
    const face = [
      { x: 10, y: 10 },
      { x: 20, y: 10 },
      { x: 20, y: 20 },
      { x: 10, y: 20 },
    ];
    const small: Target = {
      id: "cut-a",
      box: { x: 3, y: 3, width: 24, height: 24 },
      faces: [face],
      take: "a",
    };
    expect(holds(small, { x: 15, y: 15 })).toBe(true);
    expect(holds(small, { x: 5, y: 25 })).toBe(true);
    expect(holds(small, { x: 2, y: 15 })).toBe(false);
    // Another target's face beside it takes its own touch.
    const beside = [face.map((p) => ({ x: p.x + 10, y: p.y }))];
    expect(holds({ ...small, beside }, { x: 25, y: 15 })).toBe(false);
    expect(holds({ ...small, beside }, { x: 25, y: 25 })).toBe(true);
  });

  test("take each its own touch, two mouths side by side on a phone", () => {
    const scene = read({
      block: {
        size: [3, 4, 3],
        lift: true,
        cuts: [
          { id: "a", tunnel: "top", at: [2, 2] },
          { id: "b", tunnel: "top", at: [2, 3] },
        ],
      },
    });
    const l = layout(scene, SHEET, "en");
    for (const target of targets(scene, l)) {
      for (const face of target.faces ?? []) {
        const n = face.length;
        const p = {
          x: face.reduce((sum, q) => sum + q.x, 0) / n,
          y: face.reduce((sum, q) => sum + q.y, 0) / n,
        };
        const own =
          "take" in target ? { take: target.take } : { lift: (target as { lift: number }).lift };
        if (n === 4) expect(tap(scene, l, p, p, null)?.move, target.id).toEqual(own);
      }
    }
  });
});

describe("the line under the panel", () => {
  test("is kept where the scene lays the plan or its room, or a wall; not on a riddle or a die", () => {
    expect(refusesTap(named("solids-cubes-plan"))).toBe(true);
    expect(refusesTap(named("solids-cubes-key"))).toBe(true);
    expect(refusesTap(named("cubes-and-dice-wall-one-longer"))).toBe(true);
    expect(refusesTap(named("solids-cubes-riddle"))).toBe(false);
    expect(refusesTap(named("solids-dice-fork"))).toBe(false);
  });

  test("says why a card wrote nothing and why the rules refused a move, never a square chosen", () => {
    const { scene, all } = at("solids-cubes-plan");
    const first = tapOn(scene, target(all, "box-2"), null);
    const picked = tapOn(scene, target(all, "plan-back-2"), null);
    const high = tapOn(scene, target(all, "box-6"), picked.square);
    const written = tapOn(scene, target(all, "box-2"), picked.square);
    expect(tapRefused(first, null)).toBe(true);
    expect(tapRefused(high, null)).toBe(true);
    expect(tapRefused(picked, null)).toBe(false);
    expect(tapRefused(written, null)).toBe(false);
    expect(tapRefused(written, "full")).toBe(true);
    expect(tapRefused({ square: "back-2", said: "card" }, null)).toBe(true);
  });
});
