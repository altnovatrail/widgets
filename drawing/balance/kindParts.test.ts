// The parts of a scene of balance as the kind gives them from the scene alone, which a module's gate
// holds a step's names to, against those the panel reports on a phone's sheet, the test host and an
// iPad: the same IDs in the same order on every scene vector, balances and rows alike, and with the
// row of the chain hidden by a step.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { balance } from "../../kinds/balance/index.ts";
import type { Scene } from "../../kinds/balance/kind.ts";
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

const panel = (scene: Scene, width: number, hidden: readonly string[] = []) =>
  panelParts(scene, layout(scene, width, "en", hidden), "en").map((p) => p.id);

describe("the parts of the kind", () => {
  test.each(vectors)("are those the panel reports on %s", (_file, scene) => {
    const ids = parts(scene).map((p) => p.id);
    for (const width of widths) expect(ids).toEqual(panel(scene, width));
  });

  test("are those the panel reports with the row of the chain hidden", () => {
    const key = named("balance-lesson-key");
    for (const id of ["order-1", "order-2-3", "b1"]) {
      const ids = parts(key, [id]).map((p) => p.id);
      for (const width of widths) expect(ids, id).toEqual(panel(key, width, [id]));
    }
  });
});
