// Where the panel of expr lays each part: the chain at the brief's sizes on a phone's panel and an
// iPad, shrunk only where the width needs; the room of the turned row kept under every chain, and
// the room's places under the boxes of a chain that turns no machine; the turned boxes under their
// boxes; Pip's box as line's, its numbers on a line and its operations under them; what a lesson's
// step hides, every other part where it lies with nothing hidden, so the key's steps 1 to 3 and its
// step 4 lay every part shown alike, a hidden card with no hairline of its own, and Pip's box hidden
// whole taking no room; the arrows; the parts' IDs and labels; a scene of rule cards
// or a walk laid as its room alone; and every part within the panel, apart, on every scene vector
// the kind reads at a phone's panel and the test host's width.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { expr } from "../../kinds/expr/index.ts";
import type { Scene } from "../../kinds/expr/kind.ts";
import type { ChainScene } from "../../kinds/expr/scene.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { overlap, within } from "../boxes.fixture.ts";
import type { Box } from "../frame.ts";
import { bounds } from "../line/shapes.ts";
import { targets } from "./gesture.ts";
import {
  CHAIN_SIZES,
  captionOf,
  type Layout,
  layout,
  panelParts,
  SIZES,
  turnedBox,
} from "./layout.ts";

/** The panel of the brief's phone of 390 CSS px: the sheet of 306 less its sides. */
const PANEL = 298;

const folder = new URL("../../kinds/expr/vectors/", import.meta.url);

const vectors = readdirSync(folder)
  .filter((file) => file.endsWith(".json"))
  .sort()
  .flatMap((file) => {
    const vector = JSON.parse(readFileSync(new URL(file, folder), "utf8")) as { scene: unknown };
    const r = expr.read(vector.scene);
    return r.ok ? [{ file, scene: r.scene }] : [];
  });
const named = (file: string) => vectors.find((v) => v.file === `${file}.json`)?.scene as Scene;

const boxOf = (scene: Scene, l: Layout, id: string): Box => {
  const part = panelParts(scene, l, "en").find((p) => p.id === id);
  if (part === undefined) throw new Error(`no part ${id}`);
  return part.box;
};
const span = (l: Layout): number => {
  const first = l.tiles[0]?.box as Box;
  const last = l.tiles.at(-1)?.box as Box;
  return last.x + last.width - first.x;
};

describe("the chain", () => {
  test("of two boxes lays tiles of 40, boxes of 52 by 40 and arrows of 16, 288 in all, centred on a phone's panel", () => {
    const scene = named("expr-lesson-key");
    const l = layout(scene, PANEL);
    expect(l.device).toBe("phone");
    expect(boxOf(scene, l, "tile-1")).toEqual({ x: 5, y: 6, width: 40, height: 40 });
    expect(boxOf(scene, l, "op-1")).toEqual({ x: 61, y: 6, width: 52, height: 40 });
    expect(boxOf(scene, l, "tile-2").x).toBe(129);
    expect(span(l)).toBe(288);
  });

  test("of three boxes lays tiles of 32, boxes of 38 and arrows of 8, 290 in all", () => {
    const scene = named("rules-machine-three-boxes-back");
    const l = layout(scene, PANEL);
    expect(l.chain).toEqual(CHAIN_SIZES.phone.three);
    expect(boxOf(scene, l, "op-1").width).toBe(38);
    expect(boxOf(scene, l, "tile-4").height).toBe(32);
    expect(span(l)).toBe(290);
  });

  test("of one box takes the sizes of two", () => {
    const l = layout(named("rules-machine-adds-six"), PANEL);
    expect(l.chain).toEqual(CHAIN_SIZES.phone.two);
    expect(span(l)).toBe(2 * 40 + 52 + 2 * 16);
  });

  test("grows on an iPad: tiles of 56, boxes of 72 and arrows of 28", () => {
    const scene = named("rules-machine-three-boxes-back");
    const l = layout(scene, PAGE_WIDTH);
    expect(l.device).toBe("ipad");
    expect(l.chain).toEqual(CHAIN_SIZES.ipad.three);
    expect(span(l)).toBe(4 * 56 + 3 * 72 + 6 * 28);
    expect(boxOf(scene, l, "tile-1").x).toBe(SIZES.ipad.side);
  });

  test("shrinks where the width needs, below a target's 24 only on a panel narrower than a phone's", () => {
    const scene = named("rules-machine-three-boxes-back");
    const narrow = layout(scene, 250);
    expect(span(narrow)).toBeCloseTo(250 - 2 * SIZES.phone.side);
    expect(narrow.chain?.tile).toBeLessThan(32);
    // A panel narrower than a phone's still holds the whole chain, its first tile at the side.
    const least = layout(scene, 200);
    expect(least.chain?.tile).toBeLessThan(24);
    expect(span(least)).toBeCloseTo(200 - 2 * SIZES.phone.side);
    expect(least.tiles[0]?.box.x).toBeCloseTo(SIZES.phone.side);
  });

  test("draws a frame for each tile and box, a given one's number or operation, and an arrow between each two", () => {
    const l = layout(named("expr-lesson-riddle"), PANEL);
    const looks = l.figures.map((f) => f.look);
    expect(looks.filter((look) => look === "tile")).toHaveLength(1);
    expect(looks.filter((look) => look === "tile place")).toHaveLength(2);
    expect(looks.filter((look) => look === "op")).toHaveLength(2);
    // Each arrow is a shaft and a head: four arrows along the chain.
    expect(looks.filter((look) => look === "arrow")).toHaveLength(8);
    const texts = l.figures.flatMap((f) => (f.el === "text" && f.look === "given" ? [f.text] : []));
    expect(texts).toEqual(["+4", "−6", "9"]);
  });
});

describe("the turned row", () => {
  test("keeps its room under every chain, so a scene that turns the machine lays every other part where one that does not does", () => {
    const key = named("expr-lesson-key") as ChainScene;
    // The same chain turning no machine, its places along the chain alone.
    const before: Scene = { ...key, turned: null, places: key.places.slice(0, 2) };
    for (const width of [PANEL, PAGE_WIDTH]) {
      const [a, b] = [layout(before, width), layout(key, width)];
      for (const id of [
        "tile-1",
        "op-1",
        "tile-2",
        "op-2",
        "tile-3",
        "box",
        "box-9",
        "box-take-5",
      ]) {
        expect(boxOf(key, b, id), id).toEqual(boxOf(before, a, id));
      }
      expect(captionOf(b)?.y).toBe(captionOf(a)?.y);
      expect(a.turned).toEqual([]);
      // The room's places are the turned boxes' own, whether the scene turns the machine or not.
      expect(a.room).toEqual(b.turned);
      expect(b.room).toEqual(b.turned);
    }
  });

  test("frames a turned box with an arrow pointing left in the gap at each side, by the looks given", () => {
    const l = layout(named("expr-lesson-key"), PANEL);
    const box = l.room[1]?.box as Box;
    const drawn = turnedBox(l, box, "op laid", "arrow laid");
    expect(drawn.map((d) => d.look)).toEqual([
      "op laid",
      "arrow laid",
      "arrow laid",
      "arrow laid",
      "arrow laid",
    ]);
    expect(bounds(drawn[0] as (typeof drawn)[number])).toMatchObject({ x0: box.x, y0: box.y });
    // Each arrow is a shaft, then a head whose tip is at its left end: left of the box, and into it.
    const tips = drawn.flatMap((d) =>
      d.el === "path" ? [Number(d.d.slice(1).split(" ")[0])] : [],
    );
    expect(tips.filter((_, i) => i % 2 === 1)).toEqual([box.x - 16 + 1, box.x + box.width + 1]);
    expect(turnedBox(l, box, "op").at(-1)?.look).toBe("arrow");
    const none = layout(named("rules-two-cards-two-steps"), PANEL);
    expect(none.room).toEqual([]);
    expect(turnedBox(none, box, "op")).toEqual([]);
  });

  test("lays each turned box under its box, as large, with arrows pointing left", () => {
    const scene = named("expr-turned-given");
    const l = layout(scene, PANEL);
    for (const n of [1, 2]) {
      const [above, under] = [boxOf(scene, l, `op-${n}`), boxOf(scene, l, `turn-op-${n}`)];
      expect(under.x).toBe(above.x);
      expect(under.width).toBe(above.width);
      expect(under.y).toBe(above.y + above.height + SIZES.phone.turnGap);
    }
    // The given turned box framed whole and written, the empty one dashed.
    const given = l.figures.filter((f) => f.el === "text" && f.look === "given");
    expect(given.map((f) => (f.el === "text" ? f.text : ""))).toContain("−6");
    const heads = l.figures.filter((f) => f.look === "arrow" && f.el === "path" && f.d.length < 40);
    expect(heads.length).toBeGreaterThan(0);
  });
});

describe("Pip's box", () => {
  test("is line's, under a hairline, its cards in cells with their words", () => {
    const scene = named("expr-lesson-riddle");
    const l = layout(scene, PANEL);
    expect(l.cards.map((c) => c.id)).toEqual(["box-7", "box-11", "box-19"]);
    for (const c of l.cards) expect(c.box).toMatchObject({ width: 46, height: 40 });
    const words = l.figures.flatMap((f) => (f.el === "text" && f.look === "card" ? [f.text] : []));
    expect(words).toEqual(["7", "11", "19"]);
    expect(captionOf(l)?.anchor).toBe("end");
  });

  test("lays its numbers on a line and its operations on a line of their own under them", () => {
    for (const width of [PANEL, PAGE_WIDTH]) {
      const scene = named("expr-lesson-key");
      const l = layout(scene, width);
      expect(l.cards.map((c) => c.id)).toEqual([
        "box-9",
        "box-10",
        "box-15",
        "box-20",
        "box-add-3",
        "box-take-3",
        "box-take-5",
      ]);
      const [numbers, ops] = [l.cards.slice(0, 4), l.cards.slice(4)];
      const top = numbers[0]?.box.y as number;
      for (const c of numbers) expect(c.box).toMatchObject({ y: top, width: 46, height: 40 });
      for (const c of ops) expect(c.box).toMatchObject({ y: top + 40, width: 46, height: 40 });
      expect(l.box?.box.height).toBe(80);
      // A box given out of order lays its numbers first all the same.
      const mixed = named("expr-cases");
      const m = layout(mixed, width);
      expect(m.cards.map((c) => c.id)).toEqual(["box-9", "box-16", "box-12", "box-take-6"]);
      expect(m.cards[3]?.box.y).toBe((m.cards[0]?.box.y as number) + 40);
    }
  });
});

describe("what a lesson's step hides", () => {
  const scene = named("expr-lesson-key");
  const ops = ["box-add-3", "box-take-3", "box-take-5"];
  const steps = ["turn-op-1", "turn-op-2", ...ops];

  test("is not laid, and leaves every part shown where it lies with nothing hidden", () => {
    for (const width of [PANEL, PAGE_WIDTH]) {
      const [all, some] = [layout(scene, width), layout(scene, width, steps)];
      const shown = panelParts(scene, some, "en");
      expect(shown.map((p) => p.id)).toEqual([
        "tile-1",
        "op-1",
        "tile-2",
        "op-2",
        "tile-3",
        "box",
        "box-9",
        "box-10",
        "box-15",
        "box-20",
      ]);
      for (const p of shown.filter((part) => part.id !== "box")) {
        expect(p.box, p.id).toEqual(boxOf(scene, all, p.id));
      }
      expect(captionOf(some)).toEqual(captionOf(all));
      // The turned row keeps its room; the line of operations goes, and the panel with it.
      expect(some.room).toEqual(all.room);
      expect(some.turned).toEqual([]);
      expect(some.box?.box.height).toBe(40);
      expect(some.height).toBe(all.height - 40);
      const looks = some.figures.map((f) => f.look);
      expect(looks.filter((look) => look === "op place")).toHaveLength(0);
      const words = some.figures.flatMap((f) =>
        f.el === "text" && f.look === "card" ? [f.text] : [],
      );
      expect(words).toEqual(["9", "10", "15", "20"]);
    }
  });

  test("hides each turned box and each card by its own name, a card's cell kept on its line", () => {
    const one = layout(scene, PANEL, ["turn-op-2", "box-take-3", "box-10"]);
    const all = layout(scene, PANEL);
    expect(one.turned.map((t) => t.id)).toEqual(["turn-op-1"]);
    expect(one.cards.map((c) => c.id)).toEqual([
      "box-9",
      "box-15",
      "box-20",
      "box-add-3",
      "box-take-5",
    ]);
    for (const c of one.cards) expect(c.box, c.id).toEqual(boxOf(scene, all, c.id));
    expect(one.height).toBe(all.height);
    // A hidden card's cell stays empty, with no hairline beside it: the numbers' line keeps the one
    // between 15 and 20, the operations' none; every hairline left lies where it lay.
    const hairs = (l: Layout) => l.figures.filter((f) => f.look === "hair");
    expect(hairs(one)).toHaveLength(hairs(all).length - 4);
    for (const hair of hairs(one)) expect(hairs(all)).toContainEqual(hair);
    const x = (id: string) => boxOf(scene, all, id).x - 0.5;
    const beside = ["box-10", "box-15", "box-take-3", "box-take-5"].map(x);
    for (const hair of hairs(one)) {
      if (hair.el === "rect") expect(beside).not.toContain(hair.x);
    }
    // Only the operations hidden: the turned boxes stay, the box loses its bottom line.
    const turned = layout(scene, PANEL, ops);
    expect(turned.turned).toEqual(all.turned);
    expect(turned.height).toBe(all.height - 40);
    // A name of a part that never hides, or of none, hides nothing.
    expect(layout(scene, PANEL, ["tile-1", "op-2", "box-12"])).toEqual(all);
  });

  test("hides Pip's box whole by its name or by every card of it, taking no room at the panel's bottom", () => {
    const all = layout(scene, PANEL);
    const none = layout({ ...(scene as ChainScene), box: [] }, PANEL);
    const cards = panelParts(scene, all, "en")
      .map((p) => p.id)
      .filter((id) => id.startsWith("box-"));
    for (const hidden of [["box"], cards, ["box", "box-9"]]) {
      const l = layout(scene, PANEL, hidden);
      expect(l.box, hidden.join(" ")).toBeNull();
      expect(l.cards).toEqual([]);
      expect(captionOf(l)).toBeNull();
      // No rule, no hairline, no card: the panel ends where a scene with no box ends.
      expect(l.figures.filter((f) => f.look === "hair" || f.look === "card")).toEqual([]);
      expect(l.figures).toEqual(none.figures);
      expect(l.height).toBe(none.height);
      expect(l.height).toBeLessThan(all.height);
      expect(panelParts(scene, l, "en").map((p) => p.id)).toEqual(
        panelParts(scene, all, "en")
          .map((p) => p.id)
          .filter((id) => id !== "box" && !cards.includes(id)),
      );
      expect(targets(scene, l)).toEqual([]);
      for (const p of panelParts(scene, l, "en"))
        expect(p.box, p.id).toEqual(boxOf(scene, all, p.id));
    }
  });

  test("is not laid where the scene has none", () => {
    const l = layout(named("expr-lesson-fork"), PANEL);
    expect(l.box).toBeNull();
    expect(captionOf(l)).toBeNull();
    expect(l.height).toBe(SIZES.phone.top + 2 * 40 + SIZES.phone.turnGap + SIZES.phone.bottom);
  });
});

describe("the parts", () => {
  test("are named as the brief names them, in order", () => {
    const scene = named("rules-machine-lost-sticker");
    expect(panelParts(scene, layout(scene, PANEL), "en").map((p) => p.id)).toEqual([
      "tile-1",
      "op-1",
      "tile-2",
      "op-2",
      "tile-3",
      "box",
      "box-add-5",
      "box-add-3",
      "box-add-8",
      "box-take-3",
      "box-take-2",
    ]);
  });

  test("are labelled in the interface language: a tile by what it holds, a box by what it does", () => {
    const scene = named("expr-turned-given");
    const l = layout(scene, PANEL);
    const labels = (lang: "en" | "ru") => panelParts(scene, l, lang).map((p) => p.label);
    expect(labels("en")).toEqual([
      "Tile 1: 3",
      "Box 1: adds 6",
      "Tile 2: empty",
      "Box 2: takes away 2",
      "Tile 3: empty",
      "Turned box 1: takes away 6",
      "Turned box 2: empty",
      "Pip's box",
      "adds 2",
      "takes away 2",
    ]);
    expect(labels("ru")).toEqual([
      "Окошко 1: 3",
      "Блок 1: прибавляет 6",
      "Окошко 2: пусто",
      "Блок 2: отнимает 2",
      "Окошко 3: пусто",
      "Обратный блок 1: отнимает 6",
      "Обратный блок 2: пусто",
      "Коробка Пипа",
      "прибавляет 2",
      "отнимает 2",
    ]);
    const asked = named("rules-machine-hidden-box");
    expect(
      panelParts(asked, layout(asked, PANEL), "en")
        .slice(0, 3)
        .map((p) => p.label),
    ).toEqual(["Tile 1: 8", "Box 1: question mark", "Tile 2: 14"]);
  });

  test("are none on a scene of rule cards or a walk, laid as the panel's room alone", () => {
    for (const file of ["rules-two-cards-two-steps", "rules-mouse-eight-runs"]) {
      const scene = named(file);
      const l = layout(scene, PANEL);
      expect(panelParts(scene, l, "en")).toEqual([]);
      expect(targets(scene, l)).toEqual([]);
      expect(l.figures).toEqual([]);
      expect(l.height).toBe(SIZES.phone.top + SIZES.phone.bottom);
    }
  });
});

describe("every scene vector", () => {
  for (const width of [PANEL, PAGE_WIDTH]) {
    test(`lays every part within the panel and apart, every target 24 by 24, at ${width} CSS px`, {
      timeout: 60_000,
    }, () => {
      expect(vectors.length).toBeGreaterThan(30);
      for (const { file, scene } of vectors) {
        const l = layout(scene, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        const parts = panelParts(scene, l, "en");
        const ids = parts.map((p) => p.id);
        expect(new Set(ids).size, file).toBe(ids.length);
        for (const p of parts) expect(within(p.box, panel), `${file} ${p.id}`).toBe(true);
        for (const f of l.figures) {
          const b = bounds(f);
          const fb = { x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 };
          expect(within(fb, panel, 0.5), `${file} ${f.look}`).toBe(true);
        }
        for (const t of targets(scene, l)) {
          expect(t.box.width, `${file} ${t.id}`).toBeGreaterThanOrEqual(24);
          expect(t.box.height, `${file} ${t.id}`).toBeGreaterThanOrEqual(24);
        }
        const apart = [...l.tiles, ...l.ops, ...l.turned, ...l.cards];
        for (const [i, a] of apart.entries()) {
          for (const b of apart.slice(i + 1))
            expect(overlap(a.box, b.box), `${file} ${a.id} ${b.id}`).toBe(false);
        }
      }
    });
  }
});
