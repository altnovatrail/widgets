// The parts of a scene of solids as the kind gives them from the scene alone, which a module's gate
// holds a step's names to, against those the panel reports at the scene's start on a phone's
// sheet, the test host and an iPad: the same IDs in the same order on every scene vector.
import { describe, expect, test } from "vitest";
import { solids } from "../../kinds/solids/index.ts";
import { parts } from "../../kinds/solids/parts.ts";
import { rollBackPart, rollPart } from "../../kinds/solids/track.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { layout } from "./layout.ts";
import { shown } from "./showing.ts";
import { SHEET, vectors } from "./vectors.fixture.ts";

describe("the parts of the kind", () => {
  test.each(vectors.map(({ file, scene }) => [file, scene] as const))(
    "are those the panel reports at the start of %s",
    (_file, scene) => {
      const ids = parts(scene).map((p) => p.id);
      for (const width of [SHEET, PAGE_WIDTH, 1024]) {
        const l = layout(scene, width, "en");
        const panel = shown(scene, solids.start(scene), l, "en", null).parts.map((p) => p.id);
        expect(ids, String(width)).toEqual(panel);
      }
    },
  );

  test.each(
    vectors
      .filter(({ scene }) => scene.box.length > 1)
      .map(({ file, scene }) => [file, scene] as const),
  )(
    "are those the panel reports with the row of options or a thing of it hidden, on %s",
    (_file, scene) => {
      const first = `box-${scene.box[0]?.id ?? ""}`;
      for (const hidden of [["box"], [first], scene.box.map((t) => `box-${t.id}`)]) {
        const ids = parts(scene, hidden).map((p) => p.id);
        const l = layout(scene, PAGE_WIDTH, "en", hidden);
        const panel = shown(scene, solids.start(scene), l, "en", null).parts.map((p) => p.id);
        expect(ids, hidden.join(" ")).toEqual(panel);
      }
    },
  );

  test("are those the panel reports with a button of it hidden, nothing else moved", {
    timeout: 60_000,
  }, () => {
    let seen = 0;
    for (const { file, scene } of vectors) {
      const buttons = parts(scene).flatMap((p) => (p.of === "button" ? [p.id] : []));
      if (buttons.length === 0) continue;
      seen++;
      for (const hidden of [buttons, buttons.slice(0, 1)]) {
        for (const width of [SHEET, PAGE_WIDTH]) {
          const all = layout(scene, width, "ru");
          const l = layout(scene, width, "ru", hidden);
          const panel = shown(scene, solids.start(scene), l, "ru", null).parts;
          const still = shown(scene, solids.start(scene), all, "ru", null).parts;
          expect(
            parts(scene, hidden).map((p) => p.id),
            file,
          ).toEqual(panel.map((p) => p.id));
          expect(panel, file).toEqual(still.filter((p) => !hidden.includes(p.id)));
          expect(l.height, file).toBe(all.height);
        }
      }
    }
    expect(seen).toBeGreaterThan(5);
    expect(parts(vectors[0]?.scene as never, [rollPart, rollBackPart, "saw"])).toEqual(
      parts(vectors[0]?.scene as never),
    );
  });
});
