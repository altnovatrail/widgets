// What the panel of expr shows of the state: the cards on places, the card chosen and a fork's
// supposition, read off the state; each part's look; the words a state writes on the places — a
// card put there, a supposition's numbers faded, the "?" asked while nothing covers it, and what
// a showing of the solver writes in their stead —; the parts a move acts on; the marks in their order and where each is drawn; and what a screen reader
// is told at the cursor.
import { describe, expect, test } from "vitest";
import { expr } from "../../kinds/expr/index.ts";
import type { Scene, State } from "../../kinds/expr/kind.ts";
import fork3 from "../../kinds/expr/vectors/expr-lesson-3-fork.json" with { type: "json" };
import factors from "../../kinds/expr/vectors/expr-lesson-3-key.json" with { type: "json" };
import lucia from "../../kinds/expr/vectors/expr-lesson-3-own-lucia.json" with { type: "json" };
import fork from "../../kinds/expr/vectors/expr-lesson-fork.json" with { type: "json" };
import key from "../../kinds/expr/vectors/expr-lesson-key.json" with { type: "json" };
import lost from "../../kinds/expr/vectors/rules-machine-lost-sticker.json" with { type: "json" };
import { cursorSaid } from "../panel.ts";
import { layout } from "./layout.ts";
import {
  heldOf,
  inPanel,
  markBox,
  panelMarks,
  partBoxes,
  shownParts,
  tapped,
  written,
} from "./showing.ts";

const read = (scene: unknown): Scene => {
  const r = expr.read(scene);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const k = read(key.scene);
const f = read(fork.scene);
const texts = (scene: Scene, state: State) =>
  written(scene, heldOf(scene, state), layout(scene, 298)).map((d) =>
    d.el === "text" ? `${d.look} ${d.text}` : d.look,
  );
const looks = (scene: Scene, state: State) =>
  Object.fromEntries(
    shownParts(scene, state, layout(scene, 298), "en")
      .filter((p) => p.look !== "")
      .map((p) => [p.id, p.look]),
  );

describe("what a state shows", () => {
  test("writes a supposition of three digits and a box's sign within their places, smaller where a place is", () => {
    const three = read(lucia.scene);
    const l = layout(three, 298);
    const c = l.chain as NonNullable<typeof l.chain>;
    const filled = { filled: { "tile-1": 420 }, chosen: null };
    const [number] = written(three, heldOf(three, filled), l);
    expect(number?.el === "text" && number.text).toBe("420");
    expect(number?.el === "text" && number.size).toBeCloseTo(13.5, 1);
    expect(c.font).toBe(15);
    const turned = read(factors.scene);
    const state = { filled: { "tile-2": 54, "turn-op-1": "÷3", "turn-op-2": "+14" }, chosen: null };
    expect(texts(turned, state)).toEqual(["asked ?", "filled 54", "filled ÷3", "filled +14"]);
    expect(looks(turned, state)).toEqual({
      "tile-2": "holds 54",
      "turn-op-1": "holds divides by 3",
      "turn-op-2": "holds adds 14",
    });
    // The fork of grade 3's lesson: 200 comes out at 90, the tile out ringed.
    const f3 = read(fork3.scene);
    const at200 = { filled: {}, chosen: null, supposed: 200 };
    expect(texts(f3, at200)).toEqual(["supposed 200", "supposed 50"]);
    expect(looks(f3, at200)["tile-3"]).toBe("breaks the supposition");
  });

  test("writes a box's word put on a place in the text language, at a word's size", () => {
    const doubled = read({
      chain: { ops: ["+6", "double"], tiles: ["?", null, 40] },
      turned: [null, null],
      box: [14, 20, "-6", "halve", "double"],
      goal: { tile: "tile-1" },
    });
    const state = { filled: { "turn-op-2": "halve" }, chosen: null };
    for (const [lang, word] of [
      ["en", "halve"],
      ["ru", "пополам"],
    ] as const) {
      const l = layout(doubled, 298, [], lang);
      const drawn = written(doubled, heldOf(doubled, state), l).filter(
        (d) => d.el === "text" && d.look === "filled",
      );
      expect(drawn.map((d) => d.el === "text" && [d.text, d.size])).toEqual([
        [word, (l.chain?.font ?? 0) * (l.chain?.word ?? 0)],
      ]);
    }
    expect(looks(doubled, state)).toEqual({ "turn-op-2": "holds halves" });
  });

  test("writes the cards put on places, and the ? asked while nothing covers it", () => {
    expect(texts(k, { filled: {}, chosen: null })).toEqual(["asked ?"]);
    expect(texts(k, { filled: { "tile-2": 15 }, chosen: 10 })).toEqual(["asked ?", "filled 15"]);
    expect(texts(k, { filled: { "tile-1": 10, "tile-2": 15 }, chosen: null })).toEqual([
      "filled 10",
      "filled 15",
    ]);
    const t = read(key.scene);
    expect(texts(t, { filled: { "turn-op-1": "-5", "turn-op-2": "+3" }, chosen: null })).toEqual([
      "asked ?",
      "filled −5",
      "filled +3",
    ]);
    // A turned box a lesson's step hides writes nothing.
    const hidden = layout(t, 298, ["turn-op-1"]);
    expect(
      written(t, heldOf(t, { filled: { "turn-op-1": "-5" }, chosen: null }), hidden).map((d) =>
        d.el === "text" ? d.text : "",
      ),
    ).toEqual(["?"]);
    const box = read(lost.scene);
    expect(texts(box, { filled: {}, chosen: null })).toEqual(["asked ?"]);
    expect(texts(box, { filled: { "op-2": "-3" }, chosen: null })).toEqual(["filled −3"]);
  });

  test("lays a supposition's numbers faded on the tiles it reaches, given tiles keeping theirs", () => {
    expect(texts(f, { filled: {}, chosen: null, supposed: 15 })).toEqual([
      "supposed 15",
      "supposed 11",
    ]);
    // 3 cannot go through "-4": the run stops there, and the box is ringed.
    expect(texts(f, { filled: {}, chosen: null, supposed: 3 })).toEqual(["supposed 3"]);
    expect(heldOf(f, { filled: {}, chosen: null, supposed: 3 }).supposed?.ring).toBe("op-1");
    expect(texts(f, { filled: {}, chosen: null, supposed: null })).toEqual(["asked ?"]);
  });

  test("writes what a showing of the solver lays in place of a wrong card, the ? and a supposition's number, a place that holds it left as it is", () => {
    const shown = new Map([
      ["tile-1", { card: 10, look: "answer" }],
      ["tile-2", { card: 15, look: "run" }],
    ] as const);
    const laid = (scene: Scene, state: State, on: typeof shown | ReadonlyMap<string, never>) =>
      written(scene, heldOf(scene, state), layout(scene, 298), on).map((d) =>
        d.el === "text" ? `${d.look} ${d.text}` : d.look,
      );
    expect(laid(k, { filled: {}, chosen: null }, shown)).toEqual([
      "shown answer 10",
      "shown run 15",
    ]);
    // A wrong 9 on the middle tile is covered; the right 15 there stays the learner's.
    expect(laid(k, { filled: { "tile-2": 9 }, chosen: null }, shown)).toEqual([
      "shown answer 10",
      "shown run 15",
    ]);
    expect(laid(k, { filled: { "tile-2": 15 }, chosen: null }, shown)).toEqual([
      "shown answer 10",
      "filled 15",
    ]);
    expect(laid(f, { filled: {}, chosen: null, supposed: 15 }, shown)).toEqual([
      "shown answer 10",
      "shown run 15",
    ]);
    const t = read(key.scene);
    const ops = new Map([["turn-op-2", { card: "+3", look: "turned" }]] as const);
    expect(
      written(t, heldOf(t, { filled: { "turn-op-1": "-5" }, chosen: null }), layout(t, 298), ops)
        .map((d) => (d.el === "text" ? `${d.look} ${d.text}` : d.look))
        .slice(1),
    ).toEqual(["filled −5", "shown turned +3"]);
    expect(laid(k, { filled: {}, chosen: null }, new Map())).toEqual(["asked ?"]);
  });

  test("gives each part its look: what a place holds, a supposition's number and break, the card chosen", () => {
    expect(looks(k, { filled: { "tile-2": 15 }, chosen: 10 })).toEqual({
      "tile-2": "holds 15",
      "box-10": "chosen",
    });
    expect(looks(f, { filled: {}, chosen: null, supposed: 15 })).toEqual({
      "tile-1": "supposed 15",
      "tile-2": "supposed 11",
      "tile-3": "breaks the supposition",
    });
    expect(looks(f, { filled: {}, chosen: null, supposed: 3 })).toEqual({
      "tile-1": "supposed 3",
      "op-1": "breaks the supposition",
    });
    const t = read(key.scene);
    expect(looks(t, { filled: { "turn-op-1": "-5" }, chosen: null })).toEqual({
      "turn-op-1": "holds takes away 5",
    });
  });

  test("counts a state's card the box lacks, or on a place that does not take it, as none", () => {
    expect(heldOf(k, { filled: { "tile-2": 99, "op-1": 9 }, chosen: 7 } as State)).toEqual({
      filled: new Map(),
      chosen: null,
      supposed: null,
    });
  });

  test("tells a screen reader the part at the cursor and its look", () => {
    const parts = shownParts(k, { filled: { "tile-2": 15 }, chosen: null }, layout(k, 298), "en");
    expect(cursorSaid(parts.find((p) => p.id === "tile-2"))).toBe("Tile 2: empty, holds 15");
    expect(cursorSaid(parts.find((p) => p.id === "box-9"))).toBe("9");
    expect(cursorSaid(undefined)).toBe("");
  });
});

describe("the marks", () => {
  test("name the parts a move acts on: the place and the card of a fill, the card chosen, none of a supposition", () => {
    expect(tapped({ move: { fill: { at: "tile-2", card: 15 } } })).toEqual(["tile-2", "box-15"]);
    expect(tapped({ move: { fill: { at: "turn-op-1", card: "-5" } } })).toEqual([
      "turn-op-1",
      "box-take-5",
    ]);
    expect(tapped({ move: { choose: 10 } })).toEqual(["box-10"]);
    expect(tapped({ move: { suppose: { number: 3 } } })).toEqual([]);
  });

  test("lie in order: the break, the card chosen, the place chosen, then the lesson, the highlights and the cursor", () => {
    const held = heldOf(f, { filled: {}, chosen: null, supposed: 3 });
    expect(panelMarks(held, "tile-2", undefined, ["op-2"], "tile-1")).toEqual([
      { id: "op-1", kind: "break" },
      { id: "tile-2", kind: "picked" },
      { id: "op-2", kind: "highlight" },
      { id: "tile-1", kind: "cursor" },
    ]);
    const chosen = heldOf(k, { filled: {}, chosen: 15 });
    expect(panelMarks(chosen, null, { parts: ["tile-3"] } as never, [], undefined)).toEqual([
      { id: "box-15", kind: "chosen" },
      { id: "tile-3", kind: "lesson" },
    ]);
  });

  test("are drawn round their part, a card's within its cell", () => {
    const box = { x: 10, y: 10, width: 40, height: 40 };
    expect(markBox("tile-1", box, "chosen")).toEqual({
      x: 8,
      y: 8,
      width: 44,
      height: 44,
      r: 8,
    });
    expect(markBox("box-15", box, "chosen")).toEqual({
      x: 12,
      y: 12,
      width: 36,
      height: 36,
      r: 4,
    });
    expect(markBox("tile-1", box, "other").x).toBe(4);
    // The card that answers lies on its tint where the ring of the card chosen is drawn.
    expect(markBox("box-15", box, "answer")).toEqual(markBox("box-15", box, "chosen"));
  });

  test("stay within the panel, so a ring round the first tile on a phone shows every side", () => {
    const l = layout(k, 298);
    const tile = l.tiles[0]?.box as { x: number; y: number; width: number; height: number };
    const m = inPanel(markBox("tile-1", tile, "hint"), l);
    expect(m).toEqual({
      x: 1.5,
      y: 1.5,
      width: tile.x + tile.width + 14 - 1.5,
      height: tile.y + tile.height + 14 - 1.5,
      r: 20,
    });
    const inside = markBox("tile-2", l.tiles[1]?.box as typeof tile, "chosen");
    expect(inPanel(inside, l)).toEqual(inside);
  });

  test("find every part's box by its ID", () => {
    const l = layout(k, 298);
    const boxes = partBoxes(k, l, "en");
    expect(boxes.get("tile-1")).toEqual(l.tiles[0]?.box);
    expect(boxes.get("box")).toEqual(l.box?.box);
  });
});
