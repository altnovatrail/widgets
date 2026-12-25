// Where the panel of expr lays each part: the chain at the brief's sizes on a phone's panel and an
// iPad, shrunk only where the width needs; the room of the turned row kept under every chain, and
// the room's places under the boxes of a chain that turns no machine; the turned boxes under their
// boxes; the row of options as line's, its numbers on a line and its operations under them; what a lesson's
// step hides, every other part where it lies with nothing hidden, so the key's steps 1 to 3 and its
// step 4 lay every part shown alike, a hidden card with no hairline of its own, and every card and
// the row of options hidden whole keeping their room, so the panel never grows at a later step; the arrows; the parts' IDs and labels; a scene of rule cards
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
import { wordsWidth } from "../line/words.ts";
import { targets } from "./gesture.ts";
import {
  CHAIN_SIZES,
  type ChainSizes,
  type Layout,
  LONG_CARD,
  LONGEST_CARD,
  layout,
  panelParts,
  SIZES,
  turnedBox,
  WORD,
  wideBoxes,
  writesWords,
  writtenSize,
} from "./layout.ts";
import { boxWords } from "./text.ts";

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

const read = (input: unknown): Scene => {
  const r = expr.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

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
      expect(b.box?.rule.y).toBe(a.box?.rule.y);
      expect(a.turned).toEqual([]);
      // The room's places are the turned boxes' own, whether the scene turns the machine or not.
      expect(a.room).toEqual(b.turned);
      expect(b.room).toEqual(b.turned);
    }
  });

  test("lays a chain of three with a word anew, its boxes widened for the words the turned ones may take", () => {
    const uma = named("expr-lesson-2-own-uma") as ChainScene;
    const [plain, turning] = [uma, { ...uma, turned: [null, null, null] }].map((s) =>
      layout(s, PANEL),
    ) as [Layout, Layout];
    const widths = (l: Layout) => l.ops.map((op) => op.box.width);
    expect(widths(plain)[0]).toBeLessThan(widths(plain)[1] as number);
    expect(new Set(widths(turning)).size).toBe(1);
    expect(turning.turned.map((t) => t.box.width)).toEqual(widths(turning));
    expect(turning.chain?.tile).toBeGreaterThanOrEqual(24);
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

describe("Options", () => {
  test("is line's, under a hairline, its cards in cells with their words", () => {
    const scene = named("expr-lesson-riddle");
    const l = layout(scene, PANEL);
    expect(l.cards.map((c) => c.id)).toEqual(["box-7", "box-11", "box-19"]);
    for (const c of l.cards) expect(c.box).toMatchObject({ width: 46, height: 40 });
    const words = l.figures.flatMap((f) => (f.el === "text" && f.look === "card" ? [f.text] : []));
    expect(words).toEqual(["7", "11", "19"]);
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
      expect(some.box?.rule).toEqual(all.box?.rule);
      // The turned row keeps its room, and so does the line of operations hidden.
      expect(some.room).toEqual(all.room);
      expect(some.turned).toEqual([]);
      expect(some.box).toEqual(all.box);
      expect(some.height).toBe(all.height);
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
    // Only the operations hidden: the turned boxes stay, the box keeps its bottom line's room.
    const turned = layout(scene, PANEL, ops);
    expect(turned.turned).toEqual(all.turned);
    expect(turned.height).toBe(all.height);
    // A name of a part that never hides, or of none, hides nothing.
    expect(layout(scene, PANEL, ["tile-1", "op-2", "box-12"])).toEqual(all);
  });

  test("hides the row of options whole by its name or by every card of it, its room kept in a lesson alone", () => {
    const all = layout(scene, PANEL);
    const none = layout({ ...(scene as ChainScene), box: [] }, PANEL);
    const cards = panelParts(scene, all, "en")
      .map((p) => p.id)
      .filter((id) => id.startsWith("box-"));
    for (const hidden of [["box"], cards, ["box", "box-9"]]) {
      const l = layout(scene, PANEL, hidden);
      expect(l.box, hidden.join(" ")).toBeNull();
      expect(l.cards).toEqual([]);
      // No rule, no hairline, no card, but the panel as high as with every card shown.
      expect(l.figures.filter((f) => f.look === "hair" || f.look === "card")).toEqual([]);
      expect(l.figures).toEqual(none.figures);
      expect(l.height).toBe(all.height);
      expect(l.height).toBeGreaterThan(none.height);
      // Outside a lesson no later step shows it, so it takes no room.
      expect(layout(scene, PANEL, hidden, "en", true).height).toBe(none.height);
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

  test("are labelled in the text language: a tile by what it holds, a box by what it does", () => {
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
      "Options",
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
      "Варианты",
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

describe("boxes that double and halve", () => {
  const texts = (l: Layout, look: string) =>
    l.figures.flatMap((f) => (f.el === "text" && f.look === look ? [f] : []));

  test("write their words in the text language, every box of a machine turned round as wide as the longest word takes", () => {
    const scene = named("expr-double-key") as ChainScene;
    expect(writesWords(scene)).toBe(true);
    for (const width of [PANEL, PAGE_WIDTH]) {
      const [en, ru] = [layout(scene, width, [], "en"), layout(scene, width, [], "ru")];
      // Every part where it lies in either language.
      expect(panelParts(scene, ru, "ru").map((p) => p.box)).toEqual(
        panelParts(scene, en, "en").map((p) => p.box),
      );
      expect(texts(en, "given").map((f) => f.el === "text" && f.text)).toEqual([
        "+6",
        "double",
        "40",
      ]);
      expect(texts(ru, "given").map((f) => f.el === "text" && f.text)).toEqual([
        "+6",
        "удвоить",
        "40",
      ]);
      const c = en.chain;
      if (c === null) throw new Error("no chain");
      const word = texts(en, "given")[1];
      expect(word?.el === "text" && word.size).toBeCloseTo(c.font * c.word);
      for (const op of [...en.ops, ...en.room]) {
        for (const text of boxWords()) {
          expect(wordsWidth(text, c.font * c.word), `${width} ${op.id} ${text}`).toBeLessThan(
            op.box.width,
          );
        }
      }
      expect(c.tile).toBeGreaterThanOrEqual(24);
    }
    // On a phone the boxes widen past the brief's 52 and the chain shrinks a little to fit.
    const phone = layout(scene, PANEL);
    for (const op of phone.ops) expect(op.box.width).toBeGreaterThan(CHAIN_SIZES.phone.two.op);
    expect(span(phone)).toBeLessThanOrEqual(PANEL - 2 * SIZES.phone.side + 0.01);
  });

  test("lay three boxes on a phone with the word's alone widened, tiles of 28, arrows of 7 and a word of 11 at least, where they lie in either language", () => {
    for (const name of ["uma", "covered", "shells"]) {
      const scene = named(`expr-lesson-2-own-${name}`) as ChainScene;
      const l = layout(scene, PANEL, [], "ru");
      const c = l.chain;
      if (c === null) throw new Error("no chain");
      expect(c.tile, name).toBeGreaterThanOrEqual(28);
      expect(c.arrow, name).toBeGreaterThanOrEqual(7);
      expect(c.font * c.word, name).toBeGreaterThanOrEqual(11);
      expect(span(l), name).toBeLessThanOrEqual(PANEL - 2 * SIZES.phone.side + 0.01);
      scene.ops.forEach((op, i) => {
        const width = l.ops[i]?.box.width as number;
        if (op !== "double" && op !== "halve") expect(width, name).toBeCloseTo(c.op);
        else for (const w of boxWords()) expect(wordsWidth(w, c.font * c.word)).toBeLessThan(width);
      });
      for (const t of targets(scene, l)) expect(t.box.width).toBeGreaterThanOrEqual(24);
      expect(panelParts(scene, layout(scene, PANEL), "en").map((p) => p.box)).toEqual(
        panelParts(scene, l, "en").map((p) => p.box),
      );
    }
    // A chain that writes no word keeps the brief's sizes.
    const plain = layout(named("rules-machine-zeki-middle-tile"), PANEL);
    expect(plain.chain?.op).toBe(CHAIN_SIZES.phone.two.op);
  });

  test("widen every box of a chain of two or of a machine turned round, and of three else those that write a word or may be asked one", () => {
    const uma = named("expr-lesson-2-own-uma") as ChainScene;
    expect(wideBoxes(uma)).toEqual([false, true, false]);
    expect(wideBoxes({ ...uma, turned: [null, null, null] })).toEqual([true, true, true]);
    expect(wideBoxes({ ...uma, ops: [null, 5, 14], box: ["+6", "halve"] })).toEqual([
      true,
      false,
      false,
    ]);
    expect(wideBoxes({ ...uma, ops: [null, 5, 14], box: ["+6", "+7"] })).toEqual([
      false,
      false,
      false,
    ]);
    expect(wideBoxes(named("expr-lesson-2-fork") as ChainScene)).toEqual([true, true]);
    expect(wideBoxes(named("expr-lesson-key") as ChainScene)).toEqual([false, false]);
  });

  test("lay a card's word in a cell as wide as the longest word takes, the numbers' cells as they were", () => {
    const scene = named("expr-double-key");
    for (const width of [PANEL, PAGE_WIDTH]) {
      for (const lang of ["en", "ru"] as const) {
        const l = layout(scene, width, [], lang);
        const on = width === PANEL ? "phone" : "ipad";
        const cards = new Map(l.cards.map((c) => [c.id, c.box]));
        expect(cards.get("box-14")?.width).toBe(46);
        const halve = cards.get("box-halve") as Box;
        for (const text of boxWords()) {
          expect(wordsWidth(text, WORD[on].card)).toBeLessThan(halve.width);
        }
        const written = texts(l, "card").map((f) => f.el === "text" && f.text);
        expect(written.slice(-3)).toEqual(
          lang === "en" ? ["−6", "halve", "double"] : ["−6", "пополам", "удвоить"],
        );
      }
    }
  });

  test("are labelled by what they do in both languages", () => {
    const scene = named("expr-double-key");
    const l = layout(scene, PANEL);
    const label = (lang: "en" | "ru", id: string) =>
      panelParts(scene, l, lang).find((p) => p.id === id)?.label;
    expect([label("en", "op-2"), label("en", "box-halve"), label("en", "box-double")]).toEqual([
      "Box 2: doubles",
      "halves",
      "doubles",
    ]);
    expect([label("ru", "op-2"), label("ru", "box-halve"), label("ru", "box-double")]).toEqual([
      "Блок 2: удваивает",
      "делит пополам",
      "удваивает",
    ]);
  });
});

describe("numbers to 10 000 and boxes that multiply and divide", () => {
  const texts = (l: Layout, look: string) =>
    l.figures.flatMap((f) => (f.el === "text" && f.look === look ? [f] : []));

  test("keep the brief's sizes of a chain with no word, a sign and its number in each box", () => {
    const scene = named("expr-lesson-3-key") as ChainScene;
    expect(writesWords(scene)).toBe(false);
    const phone = layout(scene, PANEL);
    expect(phone.chain).toEqual(CHAIN_SIZES.phone.two);
    expect(texts(phone, "given").map((f) => f.el === "text" && f.text)).toEqual([
      "×3",
      "−14",
      "40",
    ]);
    expect(layout(scene, PAGE_WIDTH).chain).toEqual(CHAIN_SIZES.ipad.two);
    expect(layout(named("expr-lesson-3-own-lucia"), PANEL).chain).toEqual(CHAIN_SIZES.phone.three);
  });

  test("write a number whole within its tile, smaller only where its digits would touch the sides", () => {
    const sizes = (file: string, width: number) =>
      texts(layout(named(file), width), "given").map(
        (f) => f.el === "text" && [f.text, Math.round(f.size * 10) / 10],
      );
    // 125 in a phone's smallest tile of 32, the boxes' signs and two digits at the chain's size.
    expect(sizes("expr-lesson-3-own-lucia", PANEL)).toEqual([
      ["−60", 15],
      ["÷4", 15],
      ["+35", 15],
      ["125", 13.5],
    ]);
    const c = CHAIN_SIZES.phone.three;
    expect(writtenSize(c, 1000, c.tile)).toBeGreaterThan(10);
    expect(writtenSize(c, "-1000", c.op)).toBeGreaterThan(10);
    expect(writtenSize(CHAIN_SIZES.ipad.two, "+400", 72)).toBeLessThanOrEqual(24);
    for (const width of [PANEL, PAGE_WIDTH]) {
      const scene = named("expr-thousand") as ChainScene;
      const l = layout(scene, width);
      const c = l.chain as ChainSizes;
      for (const [i, n] of scene.told.tiles.entries()) {
        const box = l.tiles[i]?.box as Box;
        const wide = String(n).length * 0.6 * writtenSize(c, n, box.width);
        expect(wide, `${n} at ${width}`).toBeLessThan(box.width - 3.5);
      }
    }
  });

  test("lay the cells of a row with a card of three digits wider, five of them on a phone's line", () => {
    for (const [width, cell] of [
      [PANEL, LONG_CARD.phone],
      [PAGE_WIDTH, LONG_CARD.ipad],
    ] as const) {
      const key = layout(named("expr-lesson-3-key"), width);
      for (const c of key.cards) expect(c.box).toMatchObject({ width: cell, height: 40 });
      expect(new Set(key.cards.map((c) => c.box.y)).size).toBe(2);
      const five = layout(named("expr-lesson-3-own-lucia"), width);
      expect(new Set(five.cards.map((c) => c.box.y)).size).toBe(1);
      for (const c of five.cards) expect(c.box.width).toBe(cell);
      // A row of two digits keeps the cells it had.
      expect(layout(named("expr-lesson-3-own-boats"), width).cards[0]?.box.width).toBe(46);
    }
  });

  test("write four digits in a phone's chain of three nearer the sides, and larger by it", () => {
    const scene = named("expr-ten-thousand") as ChainScene;
    const l = layout(scene, PANEL);
    expect(l.chain).toEqual(CHAIN_SIZES.phone.long);
    expect(span(l)).toBeLessThanOrEqual(PANEL - 2 * SIZES.phone.side);
    const [three, long] = [CHAIN_SIZES.phone.three, CHAIN_SIZES.phone.long];
    const four = writtenSize(long, 3250, long.tile);
    expect(four).toBeGreaterThan(12);
    expect(four).toBeGreaterThan(writtenSize(three, 3250, three.tile) + 1.5);
    expect(writtenSize(long, "-2750", long.op)).toBeGreaterThan(10);
    for (const [i, n] of scene.told.tiles.entries()) {
      const box = l.tiles[i]?.box as Box;
      expect(String(n).length * 0.6 * writtenSize(long, n, box.width)).toBeLessThan(
        box.width - 3.5,
      );
    }
    // So does a fork whose supposition alone runs to four digits.
    const fork = { ops: ["×10", "+100", "÷5"], tiles: ["?", null, null, 100] };
    const sizes = (suppose: number[]) => layout(read({ chain: fork, suppose }), PANEL).chain;
    expect(sizes([40, 50])).toEqual(three);
    expect(sizes([40, 140])).toEqual(long);
    // An iPad has the room as it is, and a phone in a chain of two.
    expect(layout(scene, PAGE_WIDTH).chain).toEqual(CHAIN_SIZES.ipad.three);
    const two = { ops: ["×6", "-1500"], tiles: ["?", null, 7500] };
    expect(layout(read({ chain: two }), PANEL).chain).toEqual(CHAIN_SIZES.phone.two);
  });

  test("lay the cells of a row wider still for a sign and four digits, not for four alone", () => {
    const chain = { ops: ["×4", "-1200"], tiles: ["?", null, 6000] };
    for (const [width, on] of [
      [PANEL, "phone"],
      [PAGE_WIDTH, "ipad"],
    ] as const) {
      const cells = (box: readonly unknown[]) =>
        new Set(layout(read({ chain, box }), width).cards.map((c) => c.box.width));
      expect(cells([1800, 7200])).toEqual(new Set([LONG_CARD[on]]));
      expect(cells([1800, 10_000])).toEqual(new Set([LONGEST_CARD[on]]));
      expect(cells([1800, "+1200"])).toEqual(new Set([LONGEST_CARD[on]]));
    }
  });

  test("are labelled by what they do in both languages", () => {
    const scene = named("expr-lesson-3-key");
    const labels = (lang: "en" | "ru") =>
      new Map(panelParts(scene, layout(scene, PANEL), lang).map((p) => [p.id, p.label]));
    const ids = ["op-1", "box-divide-3", "box-times-3", "box-add-14"];
    expect(ids.map((id) => labels("en").get(id))).toEqual([
      "Box 1: multiplies by 3",
      "divides by 3",
      "multiplies by 3",
      "adds 14",
    ]);
    expect(ids.map((id) => labels("ru").get(id))).toEqual([
      "Блок 1: умножает на 3",
      "делит на 3",
      "умножает на 3",
      "прибавляет 14",
    ]);
  });
});

describe("every scene vector", () => {
  for (const width of [PANEL, PAGE_WIDTH]) {
    test(`lays every part within the panel and apart, every target 24 by 24, at ${width} CSS px`, {
      timeout: 60_000,
    }, () => {
      expect(vectors.length).toBeGreaterThan(30);
      for (const { file, scene } of vectors) {
        const l = layout(scene, width, [], file.length % 2 === 0 ? "en" : "ru");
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
