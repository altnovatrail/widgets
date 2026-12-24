// The parts of a scene of balance as the kind gives them from the scene alone, which a module's gate
// holds a step's names to, against those the panel reports on a phone's sheet, the test host and an
// iPad: the same IDs in the same order on every scene vector, balances and rows alike, and with the
// row of the chain hidden by a step.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { balance } from "../../kinds/balance/index.ts";
import type { Scene, State } from "../../kinds/balance/kind.ts";
import { parts } from "../../kinds/balance/parts.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { layout, panelParts } from "./layout.ts";

const folder = new URL("../../kinds/balance/vectors/", import.meta.url);
const vectors = readdirSync(folder)
  .filter((file) => file.endsWith(".json"))
  .sort()
  .flatMap((file) => {
    const vector = JSON.parse(readFileSync(new URL(file, folder), "utf8")) as { scene: unknown };
    const r = balance.read(vector.scene);
    return r.ok ? [[file, r.scene] as const] : [];
  });
const named = (file: string) => vectors.find(([f]) => f === `${file}.json`)?.[1] as Scene;
const widths = [306, PAGE_WIDTH, 1024];

const panel = (scene: Scene, width: number, hidden: readonly string[] = [], state?: State) =>
  panelParts(scene, layout(scene, width, "en", hidden, state), "en").map((p) => p.id);

describe("the parts of the kind", () => {
  test.each(vectors)("are those the panel reports on %s", (_file, scene) => {
    const ids = parts(scene).map((p) => p.id);
    for (const width of widths) expect(ids).toEqual(panel(scene, width));
  });

  test('are those the panel reports as the moves change the "?", and with it or a number hidden', () => {
    const key = named("balance-2-key");
    const swap = { swap: "watermelon", balance: "?", by: 1 } as const;
    const played = balance.play(key, balance.start(key), swap, { version: 0, seed: "0" });
    if (!played.ok) throw new Error(played.reason);
    for (const state of [balance.start(key), played.state]) {
      for (const id of ["asked", "asked-left", "asked-right", "number-9", "asked-right-orange-1"]) {
        const ids = parts(key, [id], state).map((p) => p.id);
        for (const width of widths) expect(ids, id).toEqual(panel(key, width, [id], state));
        expect(ids.includes("asked-left"), id).toBe(!/^asked(-left|-right)?$/.test(id));
      }
    }
    expect(parts(key, [], played.state).map((p) => p.id)).toContain("asked-right-orange-3");
  });

  test("are those the panel reports as rows are added into the new row and halved, its button hidden too", () => {
    const scene = named("shape-sums-3-key");
    const start = balance.start(scene);
    const moves = [{ join: 1 }, { join: 2 }, { join: 3 }, { halve: true }, { join: 1 }] as const;
    let state = start;
    for (const move of moves) {
      const played = balance.play(scene, state, move, { version: 0, seed: "0" });
      if (!played.ok) throw new Error(played.reason);
      state = played.state;
      for (const hidden of [[], ["halve"], ["number-8"]]) {
        const ids = parts(scene, hidden, state).map((p) => p.id);
        for (const width of widths) expect(ids).toEqual(panel(scene, width, hidden, state));
        expect(ids.includes("halve")).toBe(!hidden.includes("halve"));
      }
    }
    expect(parts(scene, [], state).map((p) => p.id)).toContain("sum-right-1");
    expect(parts(scene, [], start).map((p) => p.id)).not.toContain("sum-left");
  });

  test("are those the panel reports with the row of the chain hidden", () => {
    const key = named("balance-lesson-key");
    for (const id of ["order-1", "order-2-3", "b1"]) {
      const ids = parts(key, [id]).map((p) => p.id);
      for (const width of widths) expect(ids, id).toEqual(panel(key, width, [id]));
    }
  });
});
