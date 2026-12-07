import { describe, expect, test } from "vitest";
import { orderOf, type State } from "../../kinds/tree/kind.ts";
import { ROOT } from "../../kinds/tree/scene.ts";
import { layout } from "./layout.ts";
import { laidAt, partsOf, shownFigures, targetsOf, tickPart } from "./shown.ts";
import { named, overlap, PANEL, vectors, WIDTHS, within } from "./vectors.fixture.ts";

const key = named("tree-lesson-key");
const fork = named("tree-lesson-fork");
const stickers = named("enumeration-two-of-five-stickers");

const ids = (list: readonly { readonly id: string }[]): string[] => list.map((p) => p.id);

describe("what a state lays", () => {
  test("the key's start: the root grown, the rides laid and none grown, a tap on each ride", () => {
    const l = layout(key, PANEL);
    const state: State = { grown: ["root"] };
    expect(laidAt(l, new Set(["root"])).map((n) => n.node.id)).toEqual([
      "root",
      "bus",
      "ship",
      "car",
    ]);
    const { figures, stamps } = shownFigures(l, key, state);
    expect(stamps).toHaveLength(3);
    const branches = figures.filter((f) => f.look === "branch");
    expect(branches).toHaveLength(1);
    // From the root's right edge to the spine in the gap, along it, and on to each ride.
    const root = l.nodes.get(ROOT);
    const bus = l.nodes.get("bus");
    const spine = (bus?.box.x ?? 0) - l.gap / 2;
    expect(branches[0]).toMatchObject({
      d: expect.stringContaining(
        `M${(root?.seen.x ?? 0) + (root?.seen.width ?? 0)} ${root?.y}H${spine}`,
      ),
    });
    expect(branches[0]).toMatchObject({ d: expect.stringContaining(`H${bus?.seen.x}`) });
    expect(figures.find((f) => f.el === "circle")).toMatchObject({ look: "root grown", r: 4 });
    expect(ids(targetsOf(l, key, state))).toEqual(["bus", "ship", "car"]);
    expect(ids(partsOf(l, key, state, "en"))).toEqual([
      "level-1",
      "level-1.bus",
      "level-1.ship",
      "level-1.car",
      "level-2",
      "level-2.kite",
      "level-2.drum",
      "root",
      "bus",
      "ship",
      "car",
      "option-3",
      "option-5",
      "option-6",
      "option-12",
    ]);
  });

  test("the key grown whole: six leaves laid where the start kept their rows, nothing left to tap", () => {
    const l = layout(key, PANEL);
    const state: State = { grown: ["bus", "car", "root", "ship"] };
    expect(laidAt(l, new Set(state.grown))).toHaveLength(10);
    expect(shownFigures(l, key, state).figures.filter((f) => f.look === "branch")).toHaveLength(4);
    expect(targetsOf(l, key, state)).toEqual([]);
    const parts = partsOf(l, key, state, "en");
    expect(parts.find((p) => p.id === "car.drum")).toMatchObject({ label: "car, drum", look: "" });
    expect(parts.find((p) => p.id === "car")).toMatchObject({ label: "car", look: "grown" });
    expect(parts.find((p) => p.id === "car.drum")?.box).toEqual(l.nodes.get("car.drum")?.box);
  });

  test("the riddle's root alone: a dot not grown, nothing to grow by a tap, the numbers to choose", () => {
    const riddle = named("tree-lesson-riddle");
    const l = layout(riddle, PANEL);
    const state: State = { chosen: null };
    expect(laidAt(l, new Set()).map((n) => n.node.id)).toEqual(["root"]);
    const { figures, stamps } = shownFigures(l, riddle, state);
    expect(stamps).toEqual([]);
    expect(figures.find((f) => f.el === "circle")).toMatchObject({ look: "root" });
    expect(ids(targetsOf(l, riddle, state))).toEqual([
      "option-2",
      "option-4",
      "option-6",
      "option-8",
    ]);
  });

  test("a fork every friend with every other: the six that repeat a handshake faded with '='", () => {
    const l = layout(fork, PANEL, "any");
    const state: State = { grown: ["ada", "bo", "cy", "di", "root"], order: "any" };
    const { figures, stamps } = shownFigures(l, fork, state);
    expect(stamps.filter((s) => s.look === "thing faded")).toHaveLength(6);
    expect(figures.filter((f) => f.el === "text" && f.text === "=")).toHaveLength(6);
    expect(figures.some((f) => f.look === "tick")).toBe(false);
    const parts = partsOf(l, fork, state, "en");
    expect(parts.find((p) => p.id === "bo.ada")?.label).toBe("same as Ada, Bo");
    expect(partsOf(l, fork, state, "ru").find((p) => p.id === "bo.ada")?.label).toBe(
      "то же, что Ada, Bo",
    );
    expect(parts.some((p) => p.id.startsWith("tick:"))).toBe(false);
  });

  test("a fork each friend with those after: six leaves and Di with nobody, none faded", () => {
    const l = layout(fork, PANEL, "after");
    const state: State = { grown: ["ada", "bo", "cy", "root"], order: "after" };
    const { figures, stamps } = shownFigures(l, fork, state);
    expect(stamps.filter((s) => s.look === "thing faded")).toEqual([]);
    expect(figures.some((f) => f.el === "text" && f.text === "=")).toBe(false);
    expect(ids(partsOf(l, fork, state, "en")).filter((id) => id.includes("."))).toEqual([
      "group.ada",
      "group.bo",
      "group.cy",
      "group.di",
      "ada.bo",
      "ada.cy",
      "ada.di",
      "bo.cy",
      "bo.di",
      "cy.di",
    ]);
  });

  test("tick cells beside each leaf laid, after their leaf among the parts", () => {
    const l = layout(stickers, PANEL);
    const state: State = { grown: ["root", "star"], chosen: "10" };
    const parts = partsOf(l, stickers, state, "en");
    const at = ids(parts).indexOf("star.heart");
    expect(parts[at + 1]).toMatchObject({
      id: tickPart("star.heart"),
      label: "tick cell: star, red heart",
    });
    expect(partsOf(l, stickers, state, "ru")[at + 1]?.label).toBe(
      "клетка для отметки: звезда, красное сердце",
    );
    const { figures } = shownFigures(l, stickers, state);
    expect(figures.filter((f) => f.look === "tick")).toHaveLength(4);
    expect(parts.find((p) => p.id === "option-10")).toMatchObject({ look: "chosen" });
    expect(partsOf(l, stickers, state, "ru").find((p) => p.id === "option-10")?.look).toBe(
      "выбран",
    );
    const ring = figures.find((f) => f.look === "option-chosen");
    const pill = l.options.find((o) => o.option.id === "10")?.box;
    expect(ring?.el === "rect" && pill !== undefined && ring.x === pill.x - 3).toBe(true);
  });

  test("the words of groups, the root, a friend and an option that shows a way", () => {
    const look = named("tree-look");
    const l = layout(look, PANEL);
    const parts = partsOf(l, look, {}, "en");
    expect(parts.find((p) => p.id === "level-1")?.label).toBe("Who");
    expect(parts.find((p) => p.id === "level-1.ada")?.label).toBe("Ada");
    expect(parts.find((p) => p.id === "level-1.bo")?.label).toBe("Bo");
    expect(parts.find((p) => p.id === "bo.star")?.label).toBe("Bo, yellow star");
    expect(partsOf(l, look, {}, "ru").find((p) => p.id === "root")?.label).toBe("корень");
    const group = layout(stickers, PANEL);
    expect(partsOf(group, stickers, {}, "en").find((p) => p.id === "group")?.label).toBe(
      "the group",
    );
    expect(partsOf(group, stickers, {}, "ru").find((p) => p.id === "group")?.label).toBe("группа");
    const noLabel = layout(named("enumeration-missing-ride"), PANEL);
    const ride = named("enumeration-missing-ride");
    const parts2 = partsOf(noLabel, ride, {}, "en");
    expect(parts2.find((p) => p.id === "level-2")?.label).toBe("choice 2");
    expect(parts2.find((p) => p.id === "option-e")?.label).toBe("E: bus, dog");
    expect(partsOf(noLabel, ride, {}, "ru").find((p) => p.id === "level-2")?.label).toBe("выбор 2");
  });
});

describe("every vector of the mode of ways at every state its sequences reach", () => {
  test.each(vectors.map((v) => [v.file, v] as const))("%s", (_, v) => {
    const { scene } = v;
    for (const width of WIDTHS) {
      for (const state of v.states) {
        const l = layout(scene, width, orderOf(scene, state));
        const panel = { x: 0, y: 0, width, height: l.height };
        const parts = partsOf(l, scene, state, "en");
        const at = `${v.file} ${width} ${JSON.stringify(state)}`;
        expect(new Set(ids(parts)).size, at).toBe(parts.length);
        for (const p of parts) expect(within(p.box, panel), `${at} ${p.id}`).toBe(true);
        // Each node laid is a part; each part a tap acts on is one of them.
        const partIds = new Set(ids(parts));
        for (const t of targetsOf(l, scene, state)) expect(partIds.has(t.id), at).toBe(true);
        // The nodes laid do not overlap, and each is seen within the panel.
        const { stamps } = shownFigures(l, scene, state);
        expect(stamps.length, at).toBe(laidAt(l, new Set(state.grown ?? scene.grown)).length - 1);
        const seen = laidAt(l, new Set(state.grown ?? scene.grown)).map((n) => n.seen);
        for (const [i, a] of seen.entries()) {
          for (const b of seen.slice(i + 1)) expect(overlap(a, b), at).toBe(false);
        }
        for (const b of seen) expect(within(b, panel), at).toBe(true);
      }
    }
  });
});
