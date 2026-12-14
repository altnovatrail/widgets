// The parts of a scene of expr as the kind gives them from the scene alone: each named by what it is,
// Pip's numbers before its operations, and a turned box or a card hidden by a lesson's step that
// names it, and nothing else.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { expr } from "./index.ts";
import type { Scene } from "./kind.ts";
import { boxCards, parts } from "./parts.ts";

const named = (file: string): Scene => {
  const url = new URL(`vectors/${file}.json`, import.meta.url);
  const r = expr.read((JSON.parse(readFileSync(url, "utf8")) as { scene: unknown }).scene);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const ids = (scene: Scene, hidden?: readonly string[]) => parts(scene, hidden).map((p) => p.id);

describe("the parts of the kind", () => {
  const key = named("expr-lesson-key");

  test("are the chain, the turned boxes, Pip's box and its cards, numbers first", () => {
    expect(ids(key)).toEqual([
      "tile-1",
      "op-1",
      "tile-2",
      "op-2",
      "tile-3",
      "turn-op-1",
      "turn-op-2",
      "box",
      "box-9",
      "box-10",
      "box-15",
      "box-20",
      "box-add-3",
      "box-take-3",
      "box-take-5",
    ]);
    expect(boxCards([9, "-6", 16])).toEqual([9, 16, "-6"]);
    expect(ids(named("expr-cases")).slice(-4)).toEqual(["box-9", "box-16", "box-12", "box-take-6"]);
  });

  test("name each part by what it is", () => {
    const of = new Map(parts(key).map((p) => [p.id, p.of]));
    expect(["tile-2", "op-1", "turn-op-2", "box", "box-take-3"].map((id) => of.get(id))).toEqual([
      "tile",
      "op",
      "turned",
      "box",
      "card",
    ]);
  });

  test("lose each turned box and card a step names, and nothing else", () => {
    const hidden = ["turn-op-1", "turn-op-2", "box-add-3", "box-take-3", "box-take-5"];
    expect(ids(key, hidden)).toEqual(ids(key).filter((id) => !hidden.includes(id)));
    for (const id of hidden) {
      expect(ids(key, [id]), id).toEqual(ids(key).filter((part) => part !== id));
    }
    // A tile, a box of the chain, Pip's box and a name of no part hide nothing.
    expect(parts(key, ["tile-1", "op-2", "box", "box-12", "turn-op-3"])).toEqual(parts(key));
  });

  test("are none on a scene of rule cards or a walk, none of the turned row where the scene turns no machine, and no box where it has none", () => {
    expect(parts(named("rules-two-cards-two-steps"))).toEqual([]);
    expect(parts(named("rules-mouse-eight-runs"))).toEqual([]);
    expect(ids(named("expr-lesson-riddle"))).not.toContain("turn-op-1");
    expect(ids(named("expr-lesson-fork"))).toEqual(["tile-1", "op-1", "tile-2", "op-2", "tile-3"]);
  });
});
