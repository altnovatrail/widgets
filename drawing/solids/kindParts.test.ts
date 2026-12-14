// The parts of a scene of solids as the kind gives them from the scene alone, which a module's gate
// holds a step's names to, against those the panel reports at the scene's start on a phone's
// sheet, the test host and an iPad: the same IDs in the same order on every scene vector.
import { describe, expect, test } from "vitest";
import { solids } from "../../kinds/solids/index.ts";
import { parts } from "../../kinds/solids/parts.ts";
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
});
