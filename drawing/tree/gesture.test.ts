// What a tap means on the panel of tree: the targets in the keys' order, each with its one move, the
// parts a lesson's next tap marks, and the words after a tap; and the marks over the panel.
import { describe, expect, test } from "vitest";
import { tree } from "../../kinds/tree/index.ts";
import type { Move, State } from "../../kinds/tree/kind.ts";
import coinsKey from "../../kinds/tree/vectors/tree-coins-key.json" with { type: "json" };
import type { Lesson } from "../../shell/widget.ts";
import { movedParts, tapSaid, targets } from "./gesture.ts";
import { layout, unlaid } from "./layout.ts";
import { panelMarks } from "./marks.ts";
import { partsOf } from "./shown.ts";
import { named, PANEL, sceneOf } from "./vectors.fixture.ts";

const key = named("tree-lesson-key");
const riddle = named("tree-lesson-riddle");
const stickers = named("enumeration-two-of-five-stickers");

describe("the targets", () => {
  test("the key's rides each grow by a tap, top down; a ride grown takes none, its toys none", () => {
    const l = layout(key, PANEL);
    expect(targets(l, key, { grown: ["root"] }).map((t) => [t.id, t.move])).toEqual([
      ["bus", { grow: "bus" }],
      ["ship", { grow: "ship" }],
      ["car", { grow: "car" }],
    ]);
    expect(targets(l, key, { grown: ["bus", "root"] }).map((t) => t.id)).toEqual(["ship", "car"]);
  });

  test("the riddle's numbers each choose by a tap, by the option's ID", () => {
    const l = layout(riddle, PANEL);
    expect(targets(l, riddle, { grown: [], chosen: null }).map((t) => [t.id, t.move])).toEqual([
      ["option-2", { choose: "2" }],
      ["option-4", { choose: "4" }],
      ["option-6", { choose: "6" }],
      ["option-8", { choose: "8" }],
    ]);
  });

  test("the stickers' friends grow, then the options choose, each a target of 24 at the least", () => {
    const l = layout(stickers, PANEL);
    const reach = targets(l, stickers, { grown: ["root"], chosen: null });
    expect(reach.map((t) => t.id)).toEqual([
      "star",
      "heart",
      "moon",
      "sun",
      "cloud",
      "option-4",
      "option-5",
      "option-9",
      "option-10",
      "option-20",
    ]);
    for (const t of reach) {
      expect(t.box.width, t.id).toBeGreaterThanOrEqual(24);
      expect(t.box.height, t.id).toBeGreaterThanOrEqual(24);
    }
    // Every target's move is one the rules take.
    for (const t of reach) {
      expect(
        tree.play(stickers, { grown: ["root"], chosen: null }, t.move, { version: 1, seed: "0" })
          .ok,
        t.id,
      ).toBe(true);
    }
  });

  test("a scene of coins lays a bare panel, with nothing to tap and no part", () => {
    const coins = sceneOf(coinsKey.scene);
    const l = unlaid(PANEL, coins.order);
    expect(l).toMatchObject({ width: PANEL, height: 16, nodes: new Map(), options: [] });
    expect(targets(l, coins, {})).toEqual([]);
    expect(partsOf(l, coins, {}, "en")).toEqual([]);
  });
});

describe("the parts a move acts on", () => {
  test("a grow its node, a choice its option, a fork's grow-all and a move of coins none", () => {
    expect(movedParts({ move: { grow: "bus.kite" } })).toEqual(["bus.kite"]);
    expect(movedParts({ move: { choose: "6" } })).toEqual(["option-6"]);
    expect(movedParts({ move: { "grow-all": { order: "after" } } })).toEqual([]);
    expect(movedParts({ move: { take: "purse.1" } } as { move: Move })).toEqual([]);
  });
});

describe("the words after a tap", () => {
  test("say the part it acted on as it stands: a node grown, an option chosen or let go", () => {
    const l = layout(key, PANEL);
    const [bus] = targets(l, key, { grown: ["root"] });
    if (bus === undefined) throw new Error("no target");
    const grown: State = { grown: ["bus", "root"] };
    expect(tapSaid(bus, partsOf(l, key, grown, "en"))).toBe("bus, grown");
    expect(tapSaid(bus, partsOf(l, key, grown, "ru"))).toBe("автобус, раскрыт");
    const r = layout(riddle, PANEL);
    const [two] = targets(r, riddle, { grown: [], chosen: null });
    if (two === undefined) throw new Error("no target");
    expect(tapSaid(two, partsOf(r, riddle, { grown: [], chosen: "2" }, "en"))).toBe("2, chosen");
    expect(tapSaid(two, partsOf(r, riddle, { grown: [], chosen: null }, "en"))).toBe("2");
    expect(tapSaid(two, [])).toBe("");
  });
});

describe("the marks", () => {
  test("lay a lesson's parts, its next tap, the highlights and the cursor, the last over all", () => {
    const lesson = {
      step: 1,
      parts: ["level-1"],
      solver: { shows: ["best_path"], best: [{ move: { grow: "ship" }, state: {} }] },
    } as unknown as Lesson<State, Move>;
    expect(panelMarks(lesson, ["option-6"], "bus")).toEqual([
      { id: "level-1", kind: "lesson" },
      { id: "ship", kind: "hint" },
      { id: "option-6", kind: "highlight" },
      { id: "bus", kind: "cursor" },
    ]);
    expect(panelMarks(undefined, [], undefined)).toEqual([]);
  });
});
