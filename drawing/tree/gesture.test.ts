// What a tap means on the panel of tree: the targets in the keys' order, each with its one move, in
// the mode of ways and in the mode of coins, every move of a vector of coins a tap, the parts a
// lesson's next tap marks, and the words after a tap; and the marks over the panel.
import { describe, expect, test } from "vitest";
import { tree } from "../../kinds/tree/index.ts";
import type { Move, Scene, State } from "../../kinds/tree/kind.ts";
import type { Lesson } from "../../shell/widget.ts";
import { vectorsWithStart } from "../handles.fixture.ts";
import { movedParts, reachOf, tapSaid, targets } from "./gesture.ts";
import { type Layout, layout } from "./layout.ts";
import { panelMarks } from "./marks.ts";
import { isCoins, laidFor, partsAt } from "./modes.ts";
import { partsOf } from "./shown.ts";
import { folder, named, namedCoins, PANEL, sceneOf } from "./vectors.fixture.ts";

const coinsKey = namedCoins("tree-coins-key");

/** Each sequence of a vector of coins with a start: its scene, its start, the steps it plays. */
const coinSteps = () =>
  vectorsWithStart<unknown, State, Move>(folder).flatMap(({ name, vector }) => {
    const read = tree.read(vector.scene);
    if (!read.ok || read.scene.coins === null) return [];
    const start = (vector.start as { state: State }).state;
    return vector.sequences.map((sequence) => ({
      file: name,
      scene: read.scene,
      start,
      steps: sequence.flatMap((step) =>
        step.state === undefined ? [] : [{ move: step.move, state: step.state }],
      ),
    }));
  });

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

  test("a scene of ways laid by the mode's layout, a scene of coins by its own", () => {
    expect(isCoins(laidFor(coinsKey, PANEL, {}))).toBe(true);
    expect(isCoins(laidFor(key, PANEL, {}))).toBe(false);
    const l = laidFor(key, PANEL, { grown: ["root"] });
    expect(reachOf(l, key, { grown: ["root"] })).toEqual(
      targets(l as Layout, key, { grown: ["root"] }),
    );
  });
});

describe("the targets of coins", () => {
  const at = (scene: Scene, state: State) =>
    reachOf(laidFor(scene, PANEL, state), scene, state).map((t) => [t.id, t.move, t.said]);

  test("the key's coins each take by a tap, the tray said after; a coin taken takes none", () => {
    expect(at(coinsKey, {})).toEqual(
      [1, 2, 3, 4, 5, 6].map((n) => [`purse.${n}`, { take: `purse.${n}` }, "tray"]),
    );
    expect(at(coinsKey, { taken: { purse: [5, 2, 1] } }).map(([id]) => id)).toEqual([
      "purse.1",
      "purse.4",
      "purse.5",
    ]);
  });

  test("a tray full takes no coin; the strip's kinds take or guess, as the scene plays", () => {
    const strip = namedCoins("tree-strip-cases");
    expect(at(strip, {})).toEqual([
      ["A.1", { take: "A.1" }, "tray"],
      ["A.3", { take: "A.3" }, "tray"],
      ["strip-10", { take: "strip-10" }, "tray"],
      ["strip-2", { take: "strip-2" }, "tray"],
      ["strip-1", { take: "strip-1" }, "tray"],
    ]);
    expect(at(strip, { taken: { strip: [2, 2, 1] } })).toEqual([]);
    const guess = namedCoins("tree-guess-cases");
    expect(at(guess, { guess: null, chosen: null })).toEqual([
      ["strip-5", { guess: 5 }, "A.2"],
      ["strip-2", { guess: 2 }, "A.2"],
      ["strip-1", { guess: 1 }, "A.2"],
      ["option-1", { choose: "1" }, undefined],
      ["option-2", { choose: "2" }, undefined],
      ["option-5", { choose: "5" }, undefined],
    ]);
  });

  test("a holder an option names chooses it, after its coins; with no tray the coin taken is said", () => {
    const purses = namedCoins("coins-four-purses-most");
    expect(at(purses, { chosen: null }).map(([id, move]) => [id, move])).toEqual([
      ["holder-A", { choose: "A" }],
      ["holder-B", { choose: "B" }],
      ["holder-C", { choose: "C" }],
      ["holder-D", { choose: "D" }],
      ...["A", "B", "C", "D", "same"].map((id) => [`option-${id}`, { choose: id }]),
    ]);
    const both = sceneOf({
      coins: { holders: [{ id: "A", look: "purse", coins: [5, 5, 2] }] },
      options: [
        { id: "A", label: "A" },
        { id: "none", label: "None" },
      ],
      moves: ["take", "choose"],
    });
    expect(at(both, { taken: { A: [5] }, chosen: null })).toEqual([
      ["A.1", { take: "A.1" }, "A.1"],
      ["A.3", { take: "A.3" }, "A.3"],
      ["holder-A", { choose: "A" }, undefined],
      ["option-A", { choose: "A" }, undefined],
      ["option-none", { choose: "none" }, undefined],
    ]);
  });

  test("every move of every vector of coins is a tap on the part a lesson's next tap marks, 24 at the least", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene, start, steps } of coinSteps()) {
      let state = start;
      for (const step of steps) {
        const reach = reachOf(laidFor(scene, PANEL, state), scene, state);
        const [id] = movedParts(step, scene);
        const target = reach.find((t) => t.id === id);
        expect(target, `${file}: ${JSON.stringify(step.move)}`).toBeDefined();
        expect(target?.box.width, id).toBeGreaterThanOrEqual(24);
        expect(target?.box.height, id).toBeGreaterThanOrEqual(24);
        const played = tree.play(scene, state, target?.move as Move, { version: 1, seed: "0" });
        expect(played.ok && played.state, `${file}: ${id}`).toEqual(step.state);
        state = step.state;
      }
    }
  });
});

describe("the parts a move acts on", () => {
  test("a grow its node, a choice its option, a fork's grow-all none, a take its coin or kind, a guess its kind", () => {
    expect(movedParts({ move: { grow: "bus.kite" } })).toEqual(["bus.kite"]);
    expect(movedParts({ move: { choose: "6" } })).toEqual(["option-6"]);
    expect(movedParts({ move: { "grow-all": { order: "after" } } })).toEqual([]);
    expect(movedParts({ move: { take: "purse.2" } })).toEqual(["purse.2"]);
    expect(movedParts({ move: { take: "purse.2" } }, coinsKey)).toEqual(["purse.1"]);
    expect(movedParts({ move: { take: "purse.6" } }, coinsKey)).toEqual(["purse.4"]);
    expect(movedParts({ move: { take: "strip-2" } }, coinsKey)).toEqual(["strip-2"]);
    expect(movedParts({ move: { guess: 2 } })).toEqual(["strip-2"]);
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

  test("say the tray a take fills, the hidden coins a guess tries, a holder chosen", () => {
    const said = (scene: Scene, before: State, after: State, id: string, lang: "en" | "ru") => {
      const l = laidFor(scene, PANEL, before);
      const target = reachOf(l, scene, before).find((t) => t.id === id);
      if (target === undefined) throw new Error(`no target ${id}`);
      return tapSaid(target, partsAt(l, scene, after, lang));
    };
    const paid = { taken: { purse: [5, 2] } };
    expect(said(coinsKey, { taken: { purse: [5] } }, paid, "purse.3", "en")).toBe("tray, 5, 2");
    expect(said(coinsKey, { taken: { purse: [5] } }, paid, "purse.3", "ru")).toBe("лоток, 5, 2");
    const guess = namedCoins("tree-guess-cases");
    const none = { guess: null, chosen: null };
    expect(said(guess, none, { guess: 2, chosen: null }, "strip-2", "en")).toBe("hidden, guess 2");
    expect(said(guess, none, none, "strip-2", "en")).toBe("hidden");
    const purses = namedCoins("coins-four-purses-most");
    expect(said(purses, { chosen: null }, { chosen: "B" }, "holder-B", "en")).toBe("B, chosen");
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
