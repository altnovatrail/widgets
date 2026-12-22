// The parts of a scene of bars as the kind gives them from the scene alone, which a module's gate
// holds a step's names to, against those the panel reports at the phone's panel, a phone's width
// and the test host's, at the start and at every state the vector's sequences reach: the panel's
// IDs, but for the cells past the bar's end, are the kind's, less the places no thing stands in at
// that state, in the kind's order but for the things, which rows by kind lay kind by kind.
import { describe, expect, test } from "vitest";
import { countsOf } from "../../kinds/bars/counts.ts";
import { chosenOf } from "../../kinds/bars/kind.ts";
import { parts } from "../../kinds/bars/parts.ts";
import { panelLayout } from "./rows.ts";
import { partsOf } from "./shown.ts";
import { named, namedRows, rowVectors, vectors, WIDTHS } from "./vectors.fixture.ts";

describe("the parts of the kind", () => {
  test.each(
    [...vectors, ...rowVectors].map(({ file, scene, states }) => [file, scene, states] as const),
  )("are those the panel reports at every state of %s", (_file, scene, states) => {
    const all = parts(scene);
    const ids = new Set(all.map((p) => p.id));
    const places = new Set(
      all.filter((p) => ["thing", "pack", "box"].includes(p.of)).map((p) => p.id),
    );
    const past = (id: string) =>
      scene.whole !== null && /^\d+$/.test(id) && Number(id) > scene.whole;
    for (const width of WIDTHS) {
      for (const state of states) {
        const l = panelLayout(scene, width, countsOf(scene, state));
        const panel = partsOf(l, scene, chosenOf(scene, state), "en")
          .map((p) => p.id)
          .filter((id) => !past(id));
        for (const id of panel) expect(ids, `${id} at ${width}`).toContain(id);
        const standing = new Set(panel.filter((id) => places.has(id)));
        const kind = all.map((p) => p.id).filter((id) => !places.has(id) || standing.has(id));
        const things = (ids: readonly string[]) => ids.filter((id) => places.has(id));
        const others = (ids: readonly string[]) => ids.filter((id) => !places.has(id));
        expect(others(panel), String(width)).toEqual(others(kind));
        expect([...things(panel)].sort(), String(width)).toEqual([...things(kind)].sort());
        if (scene.by === "group") expect(panel, String(width)).toEqual(kind);
      }
    }
  });

  test("name in parts the groups, the places a group may fill, the bar, its cells and gaps, the buttons and the options", () => {
    const notebook = parts(named("bars-lesson-notebook"));
    expect(new Set(notebook.map((p) => p.of))).toEqual(
      new Set(["group", "thing", "bar", "cell", "gap", "button", "option"]),
    );
    expect(notebook.map((p) => p.id)).toEqual(
      expect.arrayContaining(["whole", "1", "1-2", "add-fence-duck"]),
    );
    // The fence's places are its room of eight, past the five ducks its button puts at most,
    // and no more, where the most a group lays would give it twenty-four.
    const ids = notebook.map((p) => p.id);
    expect(ids).toContain("fence-8");
    expect(ids).not.toContain("fence-9");
  });

  test("name in rows each row of groups, the places, the buttons and the options, and hide no row or thing a step names", () => {
    const key = namedRows("bars-compare-key");
    expect(parts(key).map((p) => [p.id, p.of])).toEqual([
      ["guests", "row"],
      ["cupcakes", "row"],
      ...Array.from({ length: 7 }, (_, i) => [`guests-${i + 1}`, "thing"]),
      ...Array.from({ length: 7 }, (_, i) => [`cupcakes-${i + 1}`, "thing"]),
      ["option-3", "option"],
      ["option-4", "option"],
      ["option-7", "option"],
      ["option-11", "option"],
    ]);
    expect(parts(key, ["guests-1", "guests"])).toEqual(parts(key));
    const notebook = parts(namedRows("bars-compare-notebook")).map((p) => p.id);
    expect(notebook).toContain("add-cupcakes-cupcake");
    expect(notebook).toContain("cupcakes-24");
    expect(notebook).not.toContain("cupcakes-25");
  });

  test("name in rows by kind each kind's row before the groups, which are no rows", () => {
    const kinds = rowVectors.find(({ scene }) => scene.by === "kind");
    if (kinds === undefined) throw new Error("no vector of rows by kind");
    const all = parts(kinds.scene);
    const rows = all.filter((p) => p.of === "row");
    expect(rows.length).toBeGreaterThan(0);
    expect(all.slice(0, rows.length)).toEqual(rows);
    expect(all.filter((p) => p.of === "group").map((p) => p.id)).toEqual(
      kinds.scene.groups.map((g) => g.id),
    );
  });
});
