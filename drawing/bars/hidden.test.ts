// What a lesson's step hides of the panel of bars, by the IDs of the kind's parts: an option, and
// the options whole, in either mode, and the button that grows heads, its room kept. An option hidden is not drawn and takes no tap; every part shown
// lies where it lies with nothing hidden; and the options' last lines hidden whole take no room,
// since nothing lies under them, so the panel ends above them.
import { describe, expect, test } from "vitest";
import { countsOf } from "../../kinds/bars/counts.ts";
import { chosenOf, type Scene } from "../../kinds/bars/kind.ts";
import { parts } from "../../kinds/bars/parts.ts";
import type { Box } from "../frame.ts";
import { tapIn } from "../panel.ts";
import { targets } from "./gesture.ts";
import { type Layout, SIZES } from "./layout.ts";
import { panelLayout, ROW_SIZES } from "./rows.ts";
import { partsOf } from "./shown.ts";
import { named, namedRows, WIDTHS } from "./vectors.fixture.ts";

const laid = (scene: Scene, width: number, hidden: readonly string[] = []): Layout =>
  panelLayout(scene, width, countsOf(scene, {}), [], [], hidden);
const shown = (scene: Scene, l: Layout) => partsOf(l, scene, chosenOf(scene, {}), "en");
const centre = (b: Box) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });

/** Every part shown lies where it lies with nothing hidden, and the panel reports the kind's parts. */
function unmoved(scene: Scene, width: number, hidden: readonly string[]): Layout {
  const all = new Map(shown(scene, laid(scene, width)).map((p) => [p.id, p.box]));
  const l = laid(scene, width, hidden);
  const ids = shown(scene, l).map((p) => p.id);
  for (const part of shown(scene, l)) expect(part.box, part.id).toEqual(all.get(part.id));
  const things = new Set(
    parts(scene)
      .filter((p) => p.of === "thing")
      .map((p) => p.id),
  );
  expect(ids.filter((id) => !things.has(id))).toEqual(
    parts(scene, hidden)
      .map((p) => p.id)
      .filter((id) => !things.has(id)),
  );
  return l;
}

const modes = [
  ["parts", named("bars-lesson-key"), ["option-3", "option-5", "option-6"]],
  ["rows", namedRows("bars-compare-key"), ["option-3", "option-4", "option-7", "option-11"]],
] as const;

describe("the parts of the kind a step hides", () => {
  test.each(modes)(
    "in %s lose an option named, and every option once each is",
    (_m, scene, all) => {
      const ids = parts(scene).map((p) => p.id);
      const one = all[1];
      expect(parts(scene, [one]).map((p) => p.id)).toEqual(ids.filter((id) => id !== one));
      expect(parts(scene, all).map((p) => p.id)).toEqual(
        ids.filter((id) => !id.startsWith("option-")),
      );
      // An ID of no option, or of a part of the kind no step hides, hides nothing.
      expect(parts(scene, ["option-99", "box", "whole", "yard", "guests-1"])).toEqual(parts(scene));
    },
  );
});

describe("the button of heads a step hides", () => {
  test("is no part, is not drawn and takes no tap, its room kept", () => {
    const scene = named("legs-and-ears-2-key");
    const ids = parts(scene).map((p) => p.id);
    expect(parts(scene, ["grow-fence"]).map((p) => p.id)).toEqual(
      ids.filter((id) => id !== "grow-fence"),
    );
    for (const width of WIDTHS) {
      const l = unmoved(scene, width, ["grow-fence"]);
      expect(l.height).toBe(laid(scene, width).height);
      expect(l.figures.some((f) => f.look === "button")).toBe(false);
      expect(targets(l, scene).map((t) => t.id)).not.toContain("grow-fence");
    }
  });
});

describe("an option a step hides", () => {
  test.each(modes)("in %s is not drawn and takes no tap, its room empty", (_m, scene, all) => {
    const id = all[1];
    for (const width of WIDTHS) {
      const full = laid(scene, width);
      const pill = full.options.find((o) => `option-${o.option.id}` === id)?.box as Box;
      const l = unmoved(scene, width, [id]);
      expect(l.height).toBe(full.height);
      expect(l.options.map((o) => `option-${o.option.id}`)).not.toContain(id);
      expect(l.figures.some((f) => f.look === "option" && "x" in f && f.x === pill.x)).toBe(false);
      expect(l.figures.filter((f) => f.look === "option")).toHaveLength(all.length - 1);
      expect(l.figures.filter((f) => f.look === "option-face")).toHaveLength(all.length - 1);
      expect(targets(l, scene).map((t) => t.id)).not.toContain(id);
      expect(l.targets.map((t) => t.id)).not.toContain(id);
      expect(tapIn(targets(l, scene), centre(pill), centre(pill))).toBeUndefined();
    }
  });

  test.each(modes)(
    "in %s, every one, takes no room: the panel ends above them",
    (mode, scene, all) => {
      for (const width of WIDTHS) {
        const full = laid(scene, width);
        const l = unmoved(scene, width, all);
        expect(l.options).toEqual([]);
        expect(l.figures.some((f) => f.look === "option" || f.look === "option-face")).toBe(false);
        expect(targets(l, scene).some((t) => t.id.startsWith("option-"))).toBe(false);
        // The options lie their room above under what is laid; the panel ends its room below it.
        const top = Math.min(...full.options.map((o) => o.box.y)) - SIZES[full.device].option.above;
        const below = (mode === "rows" ? ROW_SIZES : SIZES)[full.device].top;
        expect(l.height).toBe(top + below);
        expect(l.height).toBeLessThan(full.height);
      }
    },
  );

  test("on the last line, every one of it, takes no room, where the options run to two lines", () => {
    const scene = named("bars-lesson-key");
    const narrow = laid(scene, 120);
    const ys = [...new Set(narrow.options.map((o) => o.box.y))];
    expect(ys.length).toBeGreaterThan(1);
    const last = narrow.options
      .filter((o) => o.box.y === ys.at(-1))
      .map((o) => `option-${o.option.id}`);
    const l = unmoved(scene, 120, last);
    expect(l.height).toBe(narrow.height - ((ys.at(-1) as number) - (ys.at(-2) as number)));
  });
});
