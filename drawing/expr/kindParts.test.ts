// The parts of a scene of expr as the kind gives them from the scene alone, which a module's gate
// holds a step's names to, against those the panel reports on a phone's sheet, the test host and an
// iPad: the same IDs in the same order on every scene vector, and with the turned boxes and the
// cards a step hides.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { expr } from "../../kinds/expr/index.ts";
import type { Scene } from "../../kinds/expr/kind.ts";
import { offered, parts } from "../../kinds/expr/parts.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { layout, panelParts } from "./layout.ts";
import { letterLayout } from "./letterLayout.ts";
import { letterPartsOf } from "./letterShown.ts";

const folder = new URL("../../kinds/expr/vectors/", import.meta.url);
const vectors = readdirSync(folder)
  .filter((file) => file.endsWith(".json"))
  .sort()
  .flatMap((file) => {
    const vector = JSON.parse(readFileSync(new URL(file, folder), "utf8")) as { scene: unknown };
    const r = expr.read(vector.scene);
    return r.ok ? [[file, r.scene] as const] : [];
  });
const named = (file: string) => vectors.find(([f]) => f === `${file}.json`)?.[1] as Scene;
const widths = [306, PAGE_WIDTH, 1024];

const panel = (scene: Scene, width: number, hidden: readonly string[] = []) =>
  (scene.mode === "letter"
    ? letterPartsOf({ scene, state: expr.start(scene) }, letterLayout(scene, width, hidden), {
        lang: "en",
        chosen: undefined,
        showing: null,
        moves: true,
        refusal: "",
      })
    : panelParts(scene, layout(scene, width, hidden), "en")
  ).map((p) => p.id);

describe("the parts of the kind", () => {
  test.each(vectors)("are those the panel reports on %s", (_file, scene) => {
    const ids = parts(scene).map((p) => p.id);
    for (const width of widths) expect(ids).toEqual(panel(scene, width));
  });

  test("are those the panel reports with turned boxes and cards hidden", () => {
    const key = named("expr-lesson-key");
    for (const hidden of [
      ["turn-op-1", "turn-op-2", "box-add-3", "box-take-3", "box-take-5"],
      ["turn-op-2", "box-10"],
      ["tile-1", "box"],
    ]) {
      const ids = parts(key, hidden).map((p) => p.id);
      for (const width of widths) expect(ids, hidden.join(" ")).toEqual(panel(key, width, hidden));
    }
  });

  test("are those the panel reports with the cards of a letter hidden", () => {
    const riddle = named("name-the-unknown-6-riddle");
    for (const hidden of [["box"], ["box-4", "box-10"], ["tile-1", "box-4"]]) {
      const ids = parts(riddle, hidden).map((p) => p.id);
      for (const width of widths) expect(ids).toEqual(panel(riddle, width, hidden));
    }
    expect(parts(riddle, ["box"]).some(({ id }) => id.startsWith("box"))).toBe(false);
  });

  test("leave the row of options out of a task's buttons, but where a box's number is asked", () => {
    expect(offered(named("expr-lesson-key"))).toEqual(["box"]);
    expect(offered(named("name-the-unknown-6-riddle"))).toEqual(["box"]);
    expect(offered(named("letter-wall-cases"))).toEqual([]);
    expect(offered(named("name-the-unknown-6-fork"))).toEqual([]);
  });
});
