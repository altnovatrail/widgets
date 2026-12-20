// What a lesson's step hides of the row of options on the panel of dots: the kind's parts without the box or
// its things named, the box whole once every thing is; every part shown where it lies with nothing
// hidden; a box hidden at the panel's bottom taking no room, and one above the line of copies
// keeping its room with the copies where they stood; and no hairline, number or tap of a thing
// hidden.
import { describe, expect, test } from "vitest";
import type { Scene } from "../../kinds/dots/kind.ts";
import { parts } from "../../kinds/dots/parts.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { hit, targets } from "./gesture.ts";
import { layout, panelParts } from "./layout.ts";
import { allVectors, keyChoosing, PANEL, WIDTHS } from "./vectors.fixture.ts";

const any = (file: string): Scene =>
  allVectors.find((v) => v.file === `${file}.json`)?.scene as Scene;
const ids = (scene: Scene, hidden: readonly string[] = []) => parts(scene, hidden).map((p) => p.id);
const hairs = (l: ReturnType<typeof layout>) => l.figures.filter((f) => f.look === "hair").length;

/** Every part the panel lays with the step's hidden parts, against its box with none hidden. */
function expectStill(scene: Scene, width: number, hidden: readonly string[]) {
  const all = new Map(panelParts(layout(scene, width), "en").map((p) => [p.id, p.box]));
  const shown = panelParts(layout(scene, width, hidden), "en");
  for (const part of shown) {
    if (part.id === "box") continue;
    expect(part.box, `${part.id} at ${width}`).toEqual(all.get(part.id));
  }
  return shown.map((p) => p.id);
}

describe("the parts a step hides of the row of options", () => {
  test("are the box whole, each thing alone, and the box once every thing is", () => {
    const all = ids(keyChoosing);
    expect(all.filter((id) => id.startsWith("box"))).toEqual([
      "box",
      "box-3",
      "box-5",
      "box-6",
      "box-7",
    ]);
    const without = (...gone: string[]) => all.filter((id) => !gone.includes(id));
    expect(ids(keyChoosing, ["box"])).toEqual(without("box", "box-3", "box-5", "box-6", "box-7"));
    expect(ids(keyChoosing, ["box-5"])).toEqual(without("box-5"));
    expect(ids(keyChoosing, ["box-3", "box-5", "box-6", "box-7"])).toEqual(
      without("box", "box-3", "box-5", "box-6", "box-7"),
    );
    // A sum hides by its ID, as the box names it.
    expect(ids(any("matchsticks-two-plus-five-fix"), ["box-s1"])).toEqual(
      ids(any("matchsticks-two-plus-five-fix")).filter((id) => id !== "box-s1"),
    );
  });

  test("are none for any other name", () => {
    expect(ids(keyChoosing, ["piece-1", "copies", "box-9", "point:T"])).toEqual(ids(keyChoosing));
  });

  test("are those the panel leaves out, every other part where it lies with nothing hidden", () => {
    for (const hidden of [
      ["box"],
      ["box-5"],
      ["box-3", "box-7"],
      ["box-6", "box-3", "box-5", "box-7"],
    ]) {
      for (const width of [...WIDTHS, PAGE_WIDTH]) {
        // The line of copies is copies.ts's to lay, after the box.
        expect(expectStill(keyChoosing, width, hidden), hidden.join(" ")).toEqual(
          ids(keyChoosing, hidden).filter((id) => !id.startsWith("cop")),
        );
      }
    }
    const sums = any("matchsticks-two-plus-five-fix");
    for (const width of WIDTHS) {
      expect(expectStill(sums, width, ["box-s2", "box-s5"])).toEqual(
        ids(sums, ["box-s2", "box-s5"]),
      );
      expect(layout(sums, width, ["box-s2"]).sums).toHaveLength(4);
    }
  });
});

describe("the room of a box a step hides", () => {
  test("is kept above the line of copies, which stays where it stood under its own hairline", () => {
    for (const width of [PANEL, PAGE_WIDTH]) {
      const full = layout(keyChoosing, width);
      const gone = layout(keyChoosing, width, ["box"]);
      expect(gone.box).toBeNull();
      expect(gone.copies).toEqual(full.copies);
      expect(gone.height).toBe(full.height);
      expect(gone.stamps).toEqual([]);
      expect(gone.items).toEqual([]);
      // The copies' hairline lies where the box's rule did, and no hairline between cells.
      const rule = full.figures.find((f) => f.look === "hair");
      expect(gone.figures.filter((f) => f.look === "hair")).toEqual([rule]);
    }
  });

  test("leaves a thing's cell empty: no number and no hairline beside it", () => {
    const full = layout(keyChoosing, PANEL);
    const one = layout(keyChoosing, PANEL, ["box-5"]);
    expect(one.box).toEqual(full.box);
    expect(one.stamps).toHaveLength(3);
    expect(one.items.map((item) => item.thing)).toEqual([3, 6, 7]);
    // The rule and three hairlines between four cells; the second cell's two go.
    expect(hairs(full)).toBe(4);
    expect(hairs(one)).toBe(2);
    expect(one.height).toBe(full.height);
  });

  test("is none at the panel's bottom: the panel ends above the box, or above its last line", () => {
    const riddle = any("dots-lesson-riddle");
    const full = layout(riddle, PANEL);
    const gone = layout(riddle, PANEL, ["box"]);
    expect(gone.box).toBeNull();
    expect(hairs(gone)).toBe(0);
    expect(gone.height).toBeLessThan(full.box?.box.y ?? 0);
    expectStill(riddle, PANEL, ["box"]);
    // Five numbers on a narrow panel lie on two lines; the second hidden goes with its room.
    const bands = any("figure-counting-band-triangles");
    const narrow = 120;
    const two = layout(bands, narrow);
    expect(new Set(two.box?.cells.map((cell) => cell.y)).size).toBe(2);
    const cut = layout(bands, narrow, ["box-4", "box-5"]);
    expect(cut.height).toBe(two.height - ((two.box?.cells[3]?.height as number) ?? 0));
    expect(cut.box?.cells).toHaveLength(3);
    expect(expectStill(bands, narrow, ["box-4", "box-5"])).toEqual(ids(bands, ["box-4", "box-5"]));
    // A first line hidden keeps its room over the second.
    const first = layout(bands, narrow, ["box-1", "box-2", "box-3"]);
    expect(first.height).toBe(two.height);
    expectStill(bands, narrow, ["box-1", "box-2", "box-3"]);
  });

  test("takes no tap: a touch on a hidden thing's cell lands on nothing", () => {
    const l = layout(keyChoosing, PANEL, ["box-5"]);
    const list = targets(keyChoosing, l, null);
    expect(list.map((t) => t.id)).not.toContain("box-5");
    const cell = layout(keyChoosing, PANEL).items.find((item) => item.thing === 5)?.box;
    if (cell === undefined) throw new Error("no cell of 5");
    expect(hit(list, { x: cell.x + cell.width / 2, y: cell.y + cell.height / 2 })).toBeUndefined();
    expect(
      targets(keyChoosing, layout(keyChoosing, PANEL, ["box"]), null).map((t) => t.id),
    ).toEqual(expect.not.arrayContaining(["box-3", "box-5", "box-6", "box-7"]));
  });
});
