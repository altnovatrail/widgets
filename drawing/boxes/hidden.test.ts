// What a lesson's step hides of the panel of boxes, by the IDs of the kind's parts: an option, and
// the options whole. An option hidden is not drawn and takes no tap; every part shown lies where it
// lies with nothing hidden; and the options' last lines hidden whole take no room, since nothing
// lies under them, so the panel ends above them, under the table or the button.
import { describe, expect, test } from "vitest";
import type { Scene } from "../../kinds/boxes/kind.ts";
import { parts } from "../../kinds/boxes/parts.ts";
import type { Box } from "../frame.ts";
import { tapIn } from "../panel.ts";
import { targets } from "./gesture.ts";
import { type Layout, layout, SIZES } from "./layout.ts";
import { partsOf } from "./shown.ts";
import { named, WIDTHS } from "./vectors.fixture.ts";

const centre = (b: Box) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
const optionsOf = (scene: Scene) => (scene.options ?? []).map((o) => `option-${o.id}`);

/** Every part shown lies where it lies with nothing hidden, and the panel reports the kind's parts. */
function unmoved(scene: Scene, width: number, hidden: readonly string[]): Layout {
  const all = new Map(partsOf(layout(scene, width), scene, {}, "en").map((p) => [p.id, p.box]));
  const l = layout(scene, width, hidden);
  const shown = partsOf(l, scene, {}, "en");
  for (const part of shown) expect(part.box, part.id).toEqual(all.get(part.id));
  expect(shown.map((p) => p.id)).toEqual(parts(scene, hidden).map((p) => p.id));
  return l;
}

// The riddle chooses an option; the key draws by its button, laid over the options.
const riddle = named("boxes-sure-riddle");
const key = named("boxes-sure-key");

describe("the parts of the kind a step hides", () => {
  test("lose an option named, and every option once each is", () => {
    const ids = parts(riddle).map((p) => p.id);
    const all = optionsOf(riddle);
    expect(parts(riddle, ["option-2"]).map((p) => p.id)).toEqual(
      ids.filter((id) => id !== "option-2"),
    );
    expect(parts(riddle, all).map((p) => p.id)).toEqual(
      ids.filter((id) => !id.startsWith("option-")),
    );
    // An ID of no option, or of a part of the kind no step hides, hides nothing.
    expect(parts(riddle, ["option-99", "box", "bag", "draw", "box-red"])).toEqual(parts(riddle));
  });
});

describe("an option a step hides", () => {
  test("is not drawn and takes no tap, its room empty", () => {
    for (const width of WIDTHS) {
      const full = layout(riddle, width);
      const pill = full.options.find((o) => o.option.id === "5")?.box as Box;
      expect(targets(full, riddle, {}).map((t) => t.id)).toContain("option-5");
      const l = unmoved(riddle, width, ["option-5"]);
      expect(l.height).toBe(full.height);
      const count = (look: string) => l.figures.filter((f) => f.look === look).length;
      expect(count("option")).toBe(full.options.length - 1);
      expect(count("option-face")).toBe(full.options.length - 1);
      expect(l.figures.some((f) => f.look === "option" && "x" in f && f.x === pill.x)).toBe(false);
      expect(targets(l, riddle, {}).map((t) => t.id)).not.toContain("option-5");
      expect(tapIn(targets(l, riddle, {}), centre(pill), centre(pill))).toBeUndefined();
    }
  });

  test.each([
    ["the table", riddle],
    ["the button", key],
  ] as const)("every one, takes no room: the panel ends under %s", (_under, scene) => {
    for (const width of WIDTHS) {
      const full = layout(scene, width);
      const l = unmoved(scene, width, optionsOf(scene));
      expect(l.options).toEqual([]);
      expect(l.figures.some((f) => f.look === "option" || f.look === "option-face")).toBe(false);
      expect(targets(l, scene, {}).some((t) => t.id.startsWith("option-"))).toBe(false);
      const s = SIZES[full.device];
      const top = Math.min(...full.options.map((o) => o.box.y)) - s.option.above;
      expect(l.height).toBe(top + s.top);
      expect(l.height).toBeLessThan(full.height);
    }
  });

  test("on the last line, every one of it, takes no room, where the options run to two lines", () => {
    const narrow = layout(riddle, 150);
    const ys = [...new Set(narrow.options.map((o) => o.box.y))];
    expect(ys.length).toBeGreaterThan(1);
    const last = narrow.options
      .filter((o) => o.box.y === ys.at(-1))
      .map((o) => `option-${o.option.id}`);
    const l = unmoved(riddle, 150, last);
    expect(l.height).toBe(narrow.height - ((ys.at(-1) as number) - (ys.at(-2) as number)));
  });
});
