// The parts of a scene of balance as the kind gives them from the scene alone: each named by what it
// is, balances and rows alike, and the row of the chain hidden whole by a lesson's step that names a
// place or a gap of it, and by nothing else.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { balance } from "./index.ts";
import type { Scene } from "./kind.ts";
import { parts, rowHidden } from "./parts.ts";

const named = (file: string): Scene => {
  const url = new URL(`vectors/${file}.json`, import.meta.url);
  const r = balance.read((JSON.parse(readFileSync(url, "utf8")) as { scene: unknown }).scene);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

describe("the parts of the kind", () => {
  test("lose the whole row of the chain where a step names a place or a gap of it", () => {
    const key = named("balance-lesson-key");
    const all = parts(key).map((p) => p.id);
    expect(all.filter((id) => id.startsWith("order-"))).toEqual([
      "order-1",
      "order-1-2",
      "order-2",
      "order-2-3",
      "order-3",
    ]);
    for (const id of ["order-1", "order-2", "order-3", "order-1-2", "order-2-3"]) {
      expect(
        parts(key, [id]).map((p) => p.id),
        id,
      ).toEqual(all.filter((part) => !part.startsWith("order-")));
    }
    // A name the row lacks hides nothing, as does any other part of the kind.
    expect(parts(key, ["order-4", "order-3-4", "b1"])).toEqual(parts(key));
  });

  test("name each part by what it is", () => {
    const of = new Map(parts(named("balance-lesson-own")).map((p) => [p.id, p.of]));
    expect(
      ["b2", "b2-right", "b2-right-basketball-2", "option-untold", "order-2", "order-2-3"].map(
        (id) => of.get(id),
      ),
    ).toEqual(["balance", "pan", "thing", "option", "place", "gap"]);
    const rows = new Map(parts(named("shape-sums-lesson-key")).map((p) => [p.id, p.of]));
    expect(
      ["row-1", "row-1-left", "row-1-left-1", "row-1-eq", "row-1-right"].map((id) => rows.get(id)),
    ).toEqual(["row", "side", "item", "eq", "side"]);
    expect([...rows.values()]).toContain("number");
  });

  test("hide no row on a scene with none, or on rows of shapes and numbers", () => {
    expect(rowHidden(named("balance-lesson-riddle"), ["order-1"])).toBe(false);
    expect(rowHidden(named("shape-sums-lesson-key"), ["order-1"])).toBe(false);
    expect(rowHidden(named("balance-lesson-key"), [])).toBe(false);
    expect(rowHidden(named("balance-lesson-key"), ["order-2"])).toBe(true);
  });
});

describe("the parts a step hides of the options and of the row of options", () => {
  const ids = (scene: Scene, hidden: readonly string[] = []) =>
    parts(scene, hidden).map((p) => p.id);

  test("lose an option named, every option once each is, the rest in their order", () => {
    const own = named("balance-lesson-own");
    const all = ids(own);
    expect(ids(own, ["option-basketball"])).toEqual(all.filter((id) => id !== "option-basketball"));
    const options = all.filter((id) => id.startsWith("option-"));
    expect(options).toHaveLength(5);
    expect(ids(own, options)).toEqual(all.filter((id) => !id.startsWith("option-")));
    // An ID of no option, or the row of options on balances, hides nothing.
    expect(ids(own, ["option-kite", "box", "number-3"])).toEqual(all);
  });

  test("lose a number of the box named, and the box whole once each is; the box has no part of its own", () => {
    const sums = named("shape-sums-lesson-key");
    const all = ids(sums);
    expect(ids(sums, ["number-7"])).toEqual(all.filter((id) => id !== "number-7"));
    const numbers = all.filter((id) => id.startsWith("number-"));
    expect(numbers).toHaveLength(6);
    expect(ids(sums, numbers)).toEqual(all.filter((id) => !id.startsWith("number-")));
    expect(ids(sums, ["box", "number-5", "option-same"])).toEqual(all);
  });
});
