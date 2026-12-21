// What a lesson's step hides on the flat panel of cells: the row of options of things or of arrows, whole or a
// thing of it, an option and a piece. The kind's parts without them, the box whole once every thing
// is; on every scene vector seen flat, every part shown where it lies with nothing hidden; a
// section hidden at the panel's bottom, or its last lines, taking no room, and one above a section
// shown keeping its room; and no hairline, stamp, letter or tap of a part hidden.
import { describe, expect, test } from "vitest";
import { cells as kind } from "../../kinds/cells/index.ts";
import type { Scene } from "../../kinds/cells/kind.ts";
import { parts } from "../../kinds/cells/parts.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { flatVectors, middle, named, PANEL } from "./flat.fixture.ts";
import { type FlatLayout, flatLayout, flatParts } from "./flat.ts";
import { hit, targets } from "./flatGesture.ts";

// The lines the paper folds along, which follow the state.
const drawingOwn = /^[vh]\d+$/;

const ids = (scene: Scene, hidden: readonly string[] = []) => parts(scene, hidden).map((p) => p.id);
const hairs = (l: FlatLayout) => l.figures.filter((f) => f.look === "flat-hair").length;
const reported = (scene: Scene, l: FlatLayout) =>
  flatParts(scene, kind.start(scene), l, "en").filter((p) => !drawingOwn.test(p.id));

/** Every part the panel lays with the step's hidden parts, against its box with none hidden. */
function expectStill(scene: Scene, width: number, hidden: readonly string[]): string[] {
  const all = new Map(reported(scene, flatLayout(scene, width)).map((p) => [p.id, p.box]));
  const shown = reported(scene, flatLayout(scene, width, hidden));
  for (const part of shown) {
    if (part.id === "box") continue;
    expect(part.box, `${part.id} at ${width}`).toEqual(all.get(part.id));
  }
  return shown.map((p) => p.id);
}

/** The ways a step may hide each section of a scene: whole, a member alone, the last two. */
function hidings(scene: Scene): readonly (readonly string[])[] {
  const all = parts(scene);
  const of = (kind: string) => all.filter((p) => p.of === kind).map((p) => p.id);
  const things = of("box").filter((id) => id !== "box");
  return [
    of("box").slice(0, 1),
    things.slice(0, 1),
    ...[of("option"), of("piece")].flatMap((members) => [
      members,
      members.slice(0, 1),
      members.slice(-2),
    ]),
  ].filter((hidden) => hidden.length > 0);
}

describe("the parts a step hides", () => {
  test("are the row of options whole, each thing alone, and the box once every thing is; rows and columns stay", () => {
    const fork = named("rows-and-columns-fork");
    const all = ids(fork);
    const box = ["box", "box-bell", "box-drum", "box-kite", "box-balloon"];
    const without = (...gone: string[]) => all.filter((id) => !gone.includes(id));
    expect(ids(fork, ["box"])).toEqual(without(...box));
    expect(ids(fork, ["box-kite"])).toEqual(without("box-kite"));
    expect(ids(fork, box.slice(1))).toEqual(without(...box));
    expect(ids(fork, ["row-A", "column-1", "A1"])).toEqual(all);
  });

  test("are an option and a piece, and never a walker", () => {
    const key = named("cutting-key");
    expect(ids(key, ["option-b"])).toEqual(ids(key).filter((id) => id !== "option-b"));
    const pieces = named("pieces-key");
    expect(ids(pieces, ["figure-a", "figure-c"])).toEqual(
      ids(pieces).filter((id) => id !== "figure-a" && id !== "figure-c"),
    );
    const strip = named("paths-key-strip");
    expect(ids(strip, ["figure", "strip-play"])).toEqual(ids(strip));
  });

  test("are those the panel leaves out on every scene vector seen flat, every other part where it stood", {
    timeout: 60_000,
  }, () => {
    let hid = 0;
    for (const { file, scene } of flatVectors) {
      for (const hidden of hidings(scene)) {
        hid += 1;
        for (const width of [PANEL, PAGE_WIDTH]) {
          expect(expectStill(scene, width, hidden), `${file} ${hidden}`).toEqual(
            ids(scene, hidden),
          );
        }
      }
    }
    expect(hid).toBeGreaterThan(20);
  });
});

describe("the room of what a step hides", () => {
  test("of the row of options of things hidden whole is none, its rows and columns staying parts", () => {
    const fork = named("rows-and-columns-fork");
    for (const width of [PANEL, PAGE_WIDTH]) {
      const full = flatLayout(fork, width);
      const gone = flatLayout(fork, width, ["box"]);
      expect(gone.fillBox).toBeNull();
      expect(hairs(gone)).toBe(0);
      expect(gone.height).toBeLessThan(full.fillBox?.box.y ?? 0);
      expect(gone.stamps.length).toBeLessThan(full.stamps.length);
      expect(reported(fork, gone).map((p) => p.id)).toContain("row-A");
    }
  });

  test("of a thing among the options is its cell, empty, with no hairline or stamp of its own", () => {
    const fork = named("rows-and-columns-fork");
    const full = flatLayout(fork, PANEL);
    const one = flatLayout(fork, PANEL, ["box-kite"]);
    expect(one.fillBox).toEqual(full.fillBox);
    expect(one.height).toBe(full.height);
    expect(one.stamps).toHaveLength(full.stamps.length - 1);
    expect(hairs(full) - hairs(one)).toBe(2);
    const cell = full.fillBox?.cells[2];
    if (cell === undefined) throw new Error("no cell of the kite");
    expect(targets(fork, one).map((t) => t.id)).not.toContain("box-kite");
    expect(hit(fork, one, middle(cell))).toBeUndefined();
  });

  test("of the strip's box of arrows hidden whole is none: the panel ends under the strip", () => {
    const strip = named("positions-key");
    const full = flatLayout(strip, PANEL);
    const gone = flatLayout(strip, PANEL, ["box"]);
    expect(gone.strip?.box).toBeNull();
    expect(gone.height).toBeLessThan(full.strip?.box?.box.y ?? 0);
    expect(gone.strip?.items).toEqual(full.strip?.items);
    expect(targets(strip, gone).filter((t) => t.id.startsWith("box-"))).toEqual([]);
    // An arrow hidden leaves its cell empty, the box where it stood.
    const one = flatLayout(strip, PANEL, ["box-left"]);
    expect(one.strip?.box).toEqual(full.strip?.box);
    expect(one.stamps).toHaveLength(full.stamps.length - 1);
    expect(targets(strip, one).map((t) => t.id)).not.toContain("box-left");
  });

  test("of the pieces hidden whole is none; of one it is its slot, empty, and no tap", () => {
    const key = named("pieces-key");
    const pieces = ["figure-a", "figure-b", "figure-c", "figure-d"];
    for (const width of [PANEL, PAGE_WIDTH]) {
      const full = flatLayout(key, width);
      const gone = flatLayout(key, width, pieces);
      const top = Math.min(...(full.pieces?.slots ?? []).map((slot) => slot.box.y));
      expect(gone.height).toBeLessThanOrEqual(top);
      expect(gone.height).toBeLessThan(full.height);
      expect(gone.figures.filter((f) => f.look === "flat-piece-name")).toEqual([]);
      expect(targets(key, gone).filter((t) => pieces.includes(t.id))).toEqual([]);
      const one = flatLayout(key, width, ["figure-b"]);
      expect(one.height).toBe(full.height);
      const slot = full.pieces?.slots[1]?.box;
      if (slot === undefined) throw new Error("no slot of b");
      expect(hit(key, one, middle(slot))).toBeUndefined();
    }
  });

  test("of the options hidden whole at the bottom is none; of one it is its copy's, empty", () => {
    const key = named("cutting-key");
    const options = ids(key).filter((id) => id.startsWith("option-"));
    const full = flatLayout(key, PANEL);
    const gone = flatLayout(key, PANEL, options);
    expect(gone.copies?.copies).toEqual([]);
    const top = Math.min(...(full.copies?.copies ?? []).map((copy) => copy.box.y));
    expect(gone.height).toBeLessThan(top);
    const one = flatLayout(key, PANEL, ["option-a"]);
    expect(one.copies?.copies.map(({ cut }) => cut.id)).not.toContain("a");
    expect(one.height).toBe(full.height);
    expect(targets(key, one).map((t) => t.id)).not.toContain("option-a");
  });
});
