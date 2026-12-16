// What a lesson's step hides of Pip's box on the panel of logic: the kind's parts without the box or
// its items named, the box whole once every item is; every part shown where it lies with nothing
// hidden; the box, laid last, taking no room once hidden whole, nor its last line once hidden
// whole; and no hairline, picture, name or tap of an item hidden.
import { describe, expect, test } from "vitest";
import type { Scene } from "../../kinds/logic/kind.ts";
import { parts } from "../../kinds/logic/parts.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { hit, targets } from "./gesture.ts";
import { captionOf, layout, panelParts } from "./layout.ts";
import { named, PANEL, vectors } from "./vectors.fixture.ts";

const key = named("logic-lesson-key");
const ids = (scene: Scene, hidden: readonly string[] = []) => parts(scene, hidden).map((p) => p.id);
const hairs = (l: ReturnType<typeof layout>) => l.figures.filter((f) => f.look === "hair").length;

/** Every part the panel lays with the step's hidden parts, against its box with none hidden. */
function expectStill(scene: Scene, width: number, hidden: readonly string[]): string[] {
  const all = new Map(panelParts(scene, layout(scene, width), "en").map((p) => [p.id, p.box]));
  const shown = panelParts(scene, layout(scene, width, hidden), "en");
  for (const part of shown) {
    if (part.id === "box") continue;
    expect(part.box, `${part.id} at ${width}`).toEqual(all.get(part.id));
  }
  return shown.map((p) => p.id);
}

describe("the parts a step hides of Pip's box", () => {
  test("are the box whole, each item alone, and the box once every item is", () => {
    const all = ids(key);
    const without = (...gone: string[]) => all.filter((id) => !gone.includes(id));
    const box = ["box", "box-kit", "box-remy", "box-zuri"];
    expect(ids(key, ["box"])).toEqual(without(...box));
    expect(ids(key, ["box-remy"])).toEqual(without("box-remy"));
    expect(ids(key, ["box-kit", "box-remy", "box-zuri"])).toEqual(without(...box));
    expect(ids(key, ["slot:drum", "head:kit", "box-nobody"])).toEqual(all);
  });

  test("are those the panel leaves out on every scene vector, every other part where it stood", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of vectors) {
      const first = scene.box[0];
      for (const hidden of [["box"], first === undefined ? [] : [`box-${first}`]]) {
        for (const width of [PANEL, PAGE_WIDTH]) {
          expect(expectStill(scene, width, hidden), `${file} ${hidden}`).toEqual(
            ids(scene, hidden),
          );
        }
      }
    }
  });
});

describe("the room of a box a step hides", () => {
  test("is none: the panel ends above the box, with no rule, caption or hairline", () => {
    for (const width of [PANEL, PAGE_WIDTH]) {
      const full = layout(key, width);
      const gone = layout(key, width, ["box"]);
      expect(gone.box).toBeNull();
      expect(captionOf(gone)).toBeNull();
      expect(gone.items).toEqual([]);
      expect(hairs(gone)).toBe(hairs(full) - 3);
      expect(gone.height).toBeLessThanOrEqual(full.box?.box.y ?? 0);
      expect(gone.height).toBeGreaterThan(full.bar === null ? 0 : full.bar.at.y);
    }
  });

  test("leaves an item's cell empty: no name and no hairline beside it", () => {
    const full = layout(key, PANEL);
    const one = layout(key, PANEL, ["box-remy"]);
    expect(one.box).toEqual(full.box);
    expect(one.height).toBe(full.height);
    expect(one.items.map((item) => item.id)).toEqual(["kit", "zuri"]);
    // The key's box names its members in words: Remy's go, and nothing else.
    const remy = full.box?.cells[1]?.y ?? 0;
    const inBox = (l: typeof full) => l.written.filter((w) => w.at.y >= remy);
    expect(inBox(one)).toEqual(inBox(full).filter((_, i) => i !== 1));
    expect(one.stamps).toEqual(full.stamps);
    // The rule and two hairlines between three cells; both of the middle cell's go.
    expect(hairs(full) - hairs(one)).toBe(2);
  });

  test("lets its last line go where the step hides every item of it", () => {
    const narrow = 100;
    const full = layout(key, narrow);
    const lines = [...new Set(full.box?.cells.map((cell) => cell.y))];
    expect(lines.length).toBeGreaterThan(1);
    const last = (full.box?.cells ?? []).flatMap((cell, i) =>
      cell.y === lines.at(-1) ? [`box-${key.box[i]}`] : [],
    );
    const cut = layout(key, narrow, last);
    expect(cut.height).toBeLessThan(full.height);
    expect(cut.box?.cells.length).toBe((full.box?.cells.length ?? 0) - last.length);
    expect(expectStill(key, narrow, last)).toEqual(ids(key, last));
    // The first line hidden keeps its room over the last.
    const first = (full.box?.cells ?? []).flatMap((cell, i) =>
      cell.y === lines[0] ? [`box-${key.box[i]}`] : [],
    );
    expect(layout(key, narrow, first).height).toBe(full.height);
  });

  test("takes no tap: a touch on a hidden item's cell lands on nothing", () => {
    const cell = layout(key, PANEL).items.find((item) => item.id === "remy")?.box;
    if (cell === undefined) throw new Error("no cell of remy");
    const l = layout(key, PANEL, ["box-remy"]);
    expect(targets(key, l).map((t) => t.id)).not.toContain("box-remy");
    expect(
      hit(key, l, { x: cell.x + cell.width / 2, y: cell.y + cell.height / 2 }),
    ).toBeUndefined();
  });
});
