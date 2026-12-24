import { describe, expect, test } from "vitest";
import { orderOf } from "../../kinds/tree/kind.ts";
import { drawable, ROOT } from "../../kinds/tree/scene.ts";
import type { Box } from "../frame.ts";
import { bounds } from "../line/shapes.ts";
import { isTag, type Layout, LEAST_ROW, layout, rowOf, SIZES, TARGET } from "./layout.ts";
import { targetsOf } from "./shown.ts";
import {
  NARROW,
  named,
  overlap,
  PANEL,
  sceneOf,
  vectors,
  WIDTHS,
  within,
} from "./vectors.fixture.ts";

const node = (l: Layout, id: string) => {
  const laid = l.nodes.get(id);
  if (laid === undefined) throw new Error(`no node ${id}`);
  return laid;
};

const right = (b: Box): number => b.x + b.width;

/** Three levels of friends with no picture, each of two, a tick cell beside each leaf. */
const friends = sceneOf({
  things: {
    ada: { name: "Ada" },
    bo: { name: "Bo" },
    cy: { name: "Cy" },
    di: { name: "Di" },
    eve: { name: "Eve" },
    fay: { name: "Fay" },
  },
  levels: [{ things: ["ada", "bo"] }, { things: ["cy", "di"] }, { things: ["eve", "fay"] }],
  ticks: true,
  moves: ["grow"],
});

/** A walk of eight places, a road from each to the next and one past the third, with tick cells. */
const walk = sceneOf({
  things: Object.fromEntries(
    ["a", "b", "c", "d", "e", "f", "g", "h"].map((id) => [id, { name: id.toUpperCase() }]),
  ),
  roads: [
    { between: ["a", "b"] },
    { between: ["b", "c"] },
    { between: ["c", "d"] },
    { between: ["d", "e"] },
    { between: ["e", "f"] },
    { between: ["f", "g"] },
    { between: ["g", "h"] },
    { between: ["c", "h"] },
  ],
  start: "a",
  end: "h",
  ticks: true,
  moves: ["grow"],
});

describe("the brief's sizes", () => {
  test("the key on a phone's panel: cells 40 by 32, things 28, the spine's gap 24, rows 32", () => {
    const l = layout(named("tree-lesson-key"), PANEL);
    const s = SIZES.phone;
    expect(l.device).toBe("phone");
    expect(l.row).toBe(32);
    const root = node(l, ROOT);
    expect(root.box.width).toBe(24);
    expect(root.seen.width).toBe(8);
    expect(root.box.x).toBe(s.edge);
    const bus = node(l, "bus");
    expect(bus.box).toMatchObject({ x: s.edge + 24 + 24, width: 40, height: 32 });
    expect(bus.seen.width).toBe(28);
    const kite = node(l, "bus.kite");
    expect(kite.box.x - right(bus.box)).toBe(24);
    // Each leaf a row, 32 apart, top to bottom in the order of the choices.
    const leaves = ["bus.kite", "bus.drum", "ship.kite", "ship.drum", "car.kite", "car.drum"];
    leaves.forEach((id, i) => {
      expect(node(l, id).y).toBe(l.tree.y + 16 + 32 * i);
    });
    // A node stands at the middle of its first and last leaf.
    expect(bus.y).toBe(l.tree.y + 32);
    expect(root.y).toBe(l.tree.y + 96);
    expect(l.tree.height).toBe(192);
    // The choices' things 24 at a pitch of 28, the two groups side by side.
    const [go, take] = l.groups;
    expect(go?.label).toBe("Go by");
    expect(go?.things.map((t) => t.box.width)).toEqual([28, 28, 28]);
    expect(take?.box.y).toBe(go?.box.y);
    expect(go?.things.map((t) => t.id)).toEqual(["level-1.bus", "level-1.ship", "level-1.car"]);
    // The options in one line, 44 by 36 at the least.
    expect(new Set(l.options.map((o) => o.box.y)).size).toBe(1);
    for (const o of l.options)
      expect(o.box).toMatchObject({ height: 36, width: expect.toSatisfy((w: number) => w >= 44) });
    expect(l.options[0]?.box.width).toBe(44);
    expect(l.options[0]?.box.y).toBe(l.tree.y + l.tree.height + s.option.above);
  });

  test("on an iPad: cells 64 by 52, things 44, the spine's gap 48, rows 52", () => {
    const l = layout(named("tree-lesson-key"), 640);
    expect(l.device).toBe("ipad");
    expect(l.row).toBe(52);
    const bus = node(l, "bus");
    expect(bus.box).toMatchObject({ width: 64, height: 52 });
    expect(bus.seen.width).toBe(44);
    expect(node(l, "bus.kite").box.x - right(bus.box)).toBe(48);
    for (const o of l.options) expect(o.box.height).toBe(44);
  });

  test("three levels of name tags with tick cells take 24 + 3 × (24 + 48) + 8 + 28 = 276", () => {
    const l = layout(friends, PANEL);
    const leaf = node(l, "ada.cy.eve");
    expect(leaf.box.width).toBe(48);
    expect(leaf.seen.width).toBeCloseTo(48);
    expect(leaf.seen.height).toBeCloseTo(28);
    expect(l.gap).toBe(24);
    expect(leaf.tick).toMatchObject({ width: 28, height: 28 });
    expect(right(leaf.tick as Box) - SIZES.phone.edge).toBe(276);
    expect(l.tree.width).toBe(276);
  });

  test("a tick cell 28 by 28 at 8 from its leaf", () => {
    const l = layout(named("enumeration-two-of-five-stickers"), PANEL);
    const leaf = node(l, "star.heart");
    expect(leaf.tick).toMatchObject({ x: right(leaf.box) + 8, width: 28, height: 28 });
    expect((leaf.tick as Box).y + 14).toBe(leaf.y);
    expect(node(l, "star").tick).toBeNull();
  });
});

describe("the choices on a panel narrower than the brief's phone", () => {
  const lines = (l: Layout): number => new Set(l.groups.map((g) => g.box.y)).size;

  test("stand in one line on Шкатулка of grade 3, the panel no higher for its width but by the options", () => {
    const scene = named("enumeration-3-box");
    const options = (scene.options ?? []).map((o) => `option-${o.id}`);
    const at = (width: number) => layout(scene, width, scene.order, options);
    for (const width of NARROW) {
      const l = at(width);
      expect(lines(l), String(width)).toBe(1);
      expect(l.height, String(width)).toBe(at(PANEL).height);
      const things = l.groups.flatMap((g) => g.things);
      for (const [i, t] of things.entries())
        for (const other of things.slice(i + 1))
          expect(overlap(t.box, other.box), `${t.id} ${other.id}`).toBe(false);
    }
  });

  test("the groups come closer first, their things whole, then all shrink alike, and only then wrap", () => {
    const scene = named("enumeration-3-box");
    const c = SIZES.phone.choice;
    const at = (width: number) => {
      const [first, second] = layout(scene, width).groups;
      return {
        between: (second?.box.x ?? 0) - right(first?.box as Box),
        thing: first?.things[0]?.box.width ?? 0,
      };
    };
    expect(at(PANEL)).toEqual({ between: c.between, thing: c.pitch });
    expect(at(246)).toEqual({ between: 7, thing: c.pitch });
    expect(at(210).between).toBeCloseTo(c.leastBetween);
    expect(at(210).thing).toBeCloseTo((28 * 190) / 224);
    expect(lines(layout(scene, 195))).toBe(2);
  });

  test("a group of five name tags keeps within the panel, each tag smaller", () => {
    for (const width of NARROW) {
      const [group] = layout(named("enumeration-2-camp-cards"), width).groups;
      for (const t of group?.things ?? [])
        expect(within(t.box, { x: 0, y: 0, width, height: 999 }), `${t.id} ${width}`).toBe(true);
    }
  });
});

describe("twenty leaves and a walk of eight places", () => {
  test("the stickers' tree keeps a row of 32 for each of its twenty leaves: 640 on a phone", () => {
    const l = layout(named("enumeration-two-of-five-stickers"), PANEL);
    expect(l.row).toBe(32);
    expect(l.tree.height).toBe(640);
  });

  test("on an iPad the rows narrow to keep the tree within 640, never closer than 32", () => {
    expect(layout(named("enumeration-two-of-five-stickers"), 640).tree.height).toBe(640);
    expect(layout(named("enumeration-pet-photos"), 640).row).toBe(52);
    const s = SIZES.ipad;
    expect(rowOf(s, 6)).toBe(52);
    expect(rowOf(s, 16)).toBe(40);
    expect(rowOf(s, 24)).toBe(LEAST_ROW);
    expect(rowOf(SIZES.phone, 24)).toBe(32);
  });

  test("a walk of eight places with tick cells fits a phone's 298: the gaps narrow, then the cells", () => {
    const l = layout(walk, PANEL);
    expect(walk.depth).toBe(8);
    expect(l.gap).toBe(SIZES.phone.tree.leastGap);
    const end = node(l, "a.b.c.d.e.f.g.h");
    expect(right(end.tick as Box)).toBeLessThanOrEqual(PANEL - SIZES.phone.edge + 0.01);
    expect(end.box.width).toBeLessThan(40);
    // Each place a tap grows has a column at least 24 across, so its target keeps from its neighbours'.
    for (const n of walk.nodes.values()) {
      if (n.depth > 0) expect(node(l, n.id).box.width + l.gap).toBeGreaterThanOrEqual(TARGET);
    }
  });
});

describe("the tree keeps its layout", () => {
  test("a fork's two orders keep the options where they stand", () => {
    const fork = named("tree-lesson-fork");
    const any = layout(fork, PANEL, "any");
    const after = layout(fork, PANEL, "after");
    expect(any.tree.height).toBe(12 * 32);
    expect(after.tree.height).toBe(any.tree.height);
    expect(after.options.map((o) => o.box)).toEqual(any.options.map((o) => o.box));
    expect(after.nodes.has("ada.bo")).toBe(true);
    expect(after.nodes.has("bo.ada")).toBe(false);
    expect([...any.joined]).toContainEqual(["bo.ada", "ada.bo"]);
    expect(after.joined.size).toBe(0);
  });

  test("a leaf joined keeps the room of its '=' where the scene asks no tick cells", () => {
    const l = layout(named("tree-lesson-fork"), PANEL);
    expect(node(l, "bo.ada").tick).not.toBeNull();
    const plain = layout(named("tree-lesson-key"), PANEL);
    expect(node(plain, "bus.kite").tick).toBeNull();
  });

  test("a map lays no choices: the tree starts at the top, its places in its columns", () => {
    const l = layout(named("enumeration-tent-house-castle"), PANEL);
    expect(l.groups).toEqual([]);
    expect(l.tree.y).toBe(SIZES.phone.top);
    expect(l.figures.some((f) => f.look === "rule")).toBe(false);
  });

  test("a friend with a picture has its name written under it among the choices", () => {
    const l = layout(named("tree-look"), PANEL);
    const name = l.figures.find((f) => f.look === "thing-name");
    expect(name).toMatchObject({ el: "text", text: "Ada" });
    const ada = l.groups[0]?.things[0];
    expect(ada?.id).toBe("level-1.ada");
    expect(isTag(named("tree-look").things.get("bo") as never)).toBe(true);
  });

  test("an option that shows things lays its label and their pictures within its pill", () => {
    const l = layout(named("enumeration-missing-ride"), PANEL);
    for (const o of l.options) {
      expect(o.things.length).toBe(2);
      for (const t of o.things) expect(within(t.box, o.box)).toBe(true);
      expect(o.label.x).toBeLessThan(o.things[0]?.box.x ?? 0);
    }
    // Five such pills pass one line of a phone's panel: they wrap into centred lines.
    expect(new Set(l.options.map((o) => o.box.y)).size).toBeGreaterThan(1);
  });

  test("a long label of a group is written smaller to keep within the panel", () => {
    const scene = sceneOf({
      things: { a: { picture: "cat" }, b: { picture: "dog" } },
      levels: [{ label: "WWWWWWWWWWWWWWWWWWWWWWWW", things: ["a", "b"] }],
    });
    const l = layout(scene, 200);
    const label = l.figures.find((f) => f.look === "group-label");
    expect(label?.el === "text" && label.size < SIZES.phone.choice.label).toBe(true);
    expect(within(l.groups[0]?.box as Box, { x: 0, y: 0, width: 200, height: l.height })).toBe(
      true,
    );
  });
});

describe("a tree the scene's moves leave partly undrawn", () => {
  const pairs = named("enumeration-2-riddle");
  const fork = named("enumeration-2-fork");

  test("the riddle of pairs keeps a row for each pair it draws, none for the ends no tap grows", () => {
    const l = layout(pairs, PANEL);
    expect(l.whole).toBe(false);
    expect(l.tree.height).toBe(6 * 32);
    expect(l.nodes.has("rabbit.bus")).toBe(true);
    expect(l.nodes.has("rabbit.bus.drum")).toBe(false);
    // The column of the third group stays, empty.
    expect(l.tree.width).toBe(24 + 3 * (24 + 40));
  });

  test("the fork keeps the last pair's four ends and a row for each other pair, and none moves", () => {
    const l = layout(fork, PANEL);
    expect(l.tree.height).toBe(7 * 32);
    const ends = ["key", "crown", "shell", "bell"].map((id) => node(l, `cat.rocket.${id}`));
    expect(ends.map((n) => n.y - l.tree.y)).toEqual([3.5, 4.5, 5.5, 6.5].map((row) => row * 32));
    expect(node(l, "cat.rocket").y - l.tree.y).toBe(5 * 32);
    expect(l.nodes.has("cat.boat.key")).toBe(false);
  });

  test("on an iPad stands within 288, its rows never closer than 32", () => {
    expect(layout(pairs, 640).row).toBe(48);
    expect(layout(fork, 640).row).toBe(41);
    expect(layout(named("tree-lesson-riddle"), 640).row).toBe(52);
    expect(rowOf(SIZES.ipad, 12, false)).toBe(LEAST_ROW);
    expect(rowOf(SIZES.phone, 12, false)).toBe(32);
  });

  test("is laid whole where a showing asks it", () => {
    const l = layout(pairs, 640, "any", [], true);
    expect(l.whole).toBe(true);
    expect(l.nodes.size).toBe(pairs.nodes.size);
    expect(l.row).toBe(52);
  });

  test("a scene that plays nothing keeps the rows of the branch it names alone, for the pen", () => {
    const cards = layout(named("enumeration-3-four-cards-new-number"), PANEL);
    expect(cards.whole).toBe(false);
    // The six ends of the first card's branch and a row for each other card.
    expect(cards.tree.height).toBe(9 * 32);
    expect(cards.nodes.has("one.four.six")).toBe(true);
    expect(cards.nodes.has("four.one")).toBe(false);
  });

  test("a scene that plays nothing and names no node keeps the room of the whole tree, the pen's", () => {
    const l = layout(named("enumeration-2-day-out"), PANEL);
    expect(l.whole).toBe(true);
    expect(l.tree.height).toBe(18 * 32);
  });
});

describe("four in a row and things that stand twice", () => {
  test("lay four columns at their sizes on a phone's panel, a target of 24 for each", () => {
    const l = layout(named("tree-four-in-a-row"), PANEL, "any", [], true);
    expect(l.tree.width).toBe(24 + 4 * (24 + 40));
    expect(l.tree.width).toBeLessThanOrEqual(PANEL);
    expect(node(l, "guitar.drum.bell.trumpet").box.width).toBe(40);
    expect(l.tree.height).toBe(24 * 32);
  });

  test("lay the widest tree, 27 leaves, a row each", () => {
    const l = layout(named("tree-lock-repeats"), PANEL, "any", [], true);
    expect(l.tree.height).toBe(27 * 32);
    expect(layout(named("tree-lock-repeats"), 640, "any", [], true).row).toBe(LEAST_ROW);
  });
});

describe("every vector of the mode of ways", () => {
  test.each(vectors.map((v) => [v.file, v] as const))("%s at every width and order", (_, v) => {
    const { scene } = v;
    const orders = new Set(v.states.map((state) => orderOf(scene, state)));
    for (const width of WIDTHS) {
      for (const order of orders) {
        const l = layout(scene, width, order);
        const panel: Box = { x: 0, y: 0, width, height: l.height };
        const at = `${v.file} ${width} ${order}`;
        const laid = [...l.nodes.values()];
        // Every part within the panel; no two cells, tick cells, groups or pills overlapping.
        const boxes: Box[] = [
          ...laid.map((n) => n.box),
          ...laid.flatMap((n) => (n.tick === null ? [] : [n.tick])),
          ...l.groups.map((g) => g.box),
          ...l.options.map((o) => o.box),
        ];
        for (const [i, a] of boxes.entries()) {
          expect(within(a, panel), at).toBe(true);
          for (const b of boxes.slice(i + 1)) expect(overlap(a, b), at).toBe(false);
        }
        for (const n of laid) {
          expect(within(n.seen, n.box), `${at} ${n.node.id}`).toBe(true);
          expect(within(n.box, l.tree), `${at} ${n.node.id}`).toBe(true);
        }
        for (const g of l.groups) {
          for (const t of g.things) expect(within(t.box, g.box), at).toBe(true);
        }
        for (const f of l.figures) {
          const b = bounds(f);
          const box = { x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 };
          expect(within(box, panel, 1), at).toBe(true);
        }
        // Every node the scene may draw is laid in the order's tree: each a state of it lays, and
        // the whole tree where it is laid whole.
        expect([...l.nodes.keys()], at).toEqual(
          [...scene.trees[order].values()]
            .filter((n) => l.whole || n.parent === null || drawable(scene)?.has(n.parent))
            .map((n) => n.id),
        );
        // What a tap acts on, with every node grown that may be: at least 24 on a side, none overlapping.
        for (const state of v.states) {
          if (orderOf(scene, state) !== order) continue;
          const targets = targetsOf(l, scene, state);
          for (const [i, t] of targets.entries()) {
            expect(t.box.width, at).toBeGreaterThanOrEqual(TARGET);
            expect(t.box.height, at).toBeGreaterThanOrEqual(TARGET);
            expect(within(t.box, panel), at).toBe(true);
            for (const u of targets.slice(i + 1)) expect(overlap(t.box, u.box), at).toBe(false);
          }
        }
      }
    }
  });
});
