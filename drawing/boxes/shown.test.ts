// What a state of boxes lays on the panel: the balls of each row and the ring each ball taken
// leaves past them, the slots filled from the left, the option chosen ringed; the parts' labels and
// what they show in both languages; and what a tap acts on as the bag empties.
import { describe, expect, test } from "vitest";
import type { State } from "../../kinds/boxes/kind.ts";
import { type Color, colors } from "../../kinds/boxes/scene.ts";
import { layout } from "./layout.ts";
import { ballFigures, EMPTY_BALL } from "./pictures.ts";
import { partsOf, shownFigures, targetsOf } from "./shown.ts";
import { ballLabel, boxLabel, rowLabel, slotLabel, wantSaid } from "./text.ts";
import { named, PANEL, sceneOf, vectors } from "./vectors.fixture.ts";

const key = named("boxes-unlucky-key");
const bag = named("boxes-sure-key");
const fork = named("boxes-unlucky-fork");

describe("what a state lays", () => {
  test("at the start every ball in its row and every slot an empty ring", () => {
    const l = layout(key, PANEL);
    const { figures, stamps } = shownFigures(l, key, { out: {} });
    expect(figures).toEqual([]);
    expect(stamps).toHaveLength(18);
    expect(stamps.slice(0, 4).map((s) => s.figures)).toEqual(Array(4).fill(ballFigures("red")));
    expect(stamps.slice(9).map((s) => s.figures)).toEqual(Array(9).fill(EMPTY_BALL));
  });

  test("a ball taken leaves its ring past those still in, and fills its box from the left", () => {
    const l = layout(key, PANEL);
    const start = shownFigures(l, key, { out: {} }).stamps;
    const { stamps } = shownFigures(l, key, { out: { red: 4, yellow: 1 } });
    // Nothing moves: every ball and slot stands in the box it stood in at the start.
    expect(stamps.map((s) => s.box)).toEqual(start.map((s) => s.box));
    const looks = stamps.map((s) => (s.figures === EMPTY_BALL ? "ring" : "ball"));
    // Rows: red 4 taken, blue 3 in, yellow 1 in and 1 taken; boxes: red 4 filled, blue none, yellow 1.
    expect(looks).toEqual([
      ...["ring", "ring", "ring", "ring"],
      ...["ball", "ball", "ball"],
      ...["ball", "ring"],
      ...["ball", "ball", "ball", "ball"],
      ...["ring", "ring", "ring"],
      ...["ball", "ring"],
    ]);
    expect(stamps[16]?.figures).toEqual(ballFigures("yellow"));
  });

  test("rings the option chosen 3 out from its pill", () => {
    const l = layout(fork, PANEL);
    const { figures } = shownFigures(l, fork, { out: {}, chosen: "4" });
    const pill = l.options.find((o) => o.option.id === "4")?.box;
    expect(figures).toEqual([
      {
        el: "rect",
        look: "option-chosen",
        x: (pill?.x ?? 0) - 3,
        y: (pill?.y ?? 0) - 3,
        width: (pill?.width ?? 0) + 6,
        height: (pill?.height ?? 0) + 6,
        rx: (pill?.height ?? 0) / 2 + 3,
      },
    ]);
  });
});

describe("the parts", () => {
  test("say the bag, the rows, the balls, the boxes and their slots in English", () => {
    const l = layout(bag, PANEL);
    const parts = partsOf(l, bag, { out: { red: 4, yellow: 2 } }, "en");
    const by = (id: string) => parts.find((p) => p.id === id);
    expect(by("bag")).toMatchObject({
      label: "box of balls",
      look: "3 balls, wanted: 1 blue",
      box: l.bag,
    });
    expect(by("in-red")).toMatchObject({ label: "red row", look: "0 balls" });
    expect(by("in-blue")).toMatchObject({ label: "blue row", look: "3 balls" });
    expect(by("in-red.4")).toMatchObject({ label: "red ball", look: "taken" });
    expect(by("in-blue.1")).toMatchObject({ label: "blue ball", look: "" });
    expect(by("box-yellow")).toMatchObject({ label: "yellow box", look: "2 balls" });
    expect(by("box-yellow.2")).toMatchObject({ label: "yellow slot", look: "filled" });
    expect(by("box-blue.1")).toMatchObject({ label: "blue slot", look: "empty" });
    expect(by("draw")).toMatchObject({ label: "Take one without looking", look: "" });
    expect(by("option-7")).toMatchObject({ label: "7", look: "" });
  });

  test("say them in Russian, a colour agreeing with its noun", () => {
    const l = layout(fork, PANEL);
    const parts = partsOf(l, fork, { out: { white: 1 }, chosen: "3" }, "ru");
    const by = (id: string) => parts.find((p) => p.id === id);
    expect(by("bag")).toMatchObject({
      label: "банка с шарами",
      look: "шаров: 6, нужно: одного цвета 2",
    });
    expect(by("in-white")).toMatchObject({ label: "белый ряд", look: "шаров: 0" });
    expect(by("in-white.1")).toMatchObject({ label: "белый шар", look: "вынут" });
    expect(by("box-white")).toMatchObject({ label: "белая коробка", look: "шаров: 1" });
    expect(by("box-white.1")).toMatchObject({ label: "белая ячейка", look: "занято" });
    expect(by("box-red.1")).toMatchObject({ look: "пусто" });
    expect(by("option-3")).toMatchObject({ look: "выбран" });
  });

  test("name the three colours the kind adds in both languages", () => {
    expect(["brown", "black", "gray"].map((c) => rowLabel(c as "brown", "en"))).toEqual([
      "brown row",
      "black row",
      "gray row",
    ]);
    expect(ballLabel("black", "ru")).toBe("чёрный шар");
    expect(boxLabel("gray", "ru")).toBe("серая коробка");
    expect(slotLabel("brown", "ru")).toBe("коричневая ячейка");
    expect(boxLabel("green", "en")).toBe("green box");
    expect(rowLabel("green", "ru")).toBe("зелёный ряд");
  });

  test("say the button has no ball left to give once the bag is empty", () => {
    const l = layout(bag, PANEL);
    const out: State = { out: { red: 4, blue: 3, yellow: 2 } };
    expect(partsOf(l, bag, out, "en").find((p) => p.id === "draw")?.look).toBe("no balls left");
    expect(partsOf(l, bag, out, "ru").find((p) => p.id === "bag")?.look).toBe(
      "шаров: 0, нужно: синих 1",
    );
  });

  test("say what the goal wants on the bag, every part of it, in both languages", () => {
    const said = (file: string, lang: "en" | "ru") => {
      const scene = named(file);
      return partsOf(layout(scene, PANEL), scene, {}, lang).find((p) => p.id === "bag")?.look;
    };
    expect(said("sure-to-get-3-riddle", "en")).toBe("15 balls, wanted: 1 green and 3 pink");
    expect(said("sure-to-get-3-riddle", "ru")).toBe("шаров: 15, нужно: зелёных 1 и розовых 3");
    expect(said("sure-to-get-flat-pyramid-six-balls", "en")).toBe(
      "18 balls, wanted: 3 blue, 2 white and 1 orange",
    );
    expect(said("sure-to-get-flat-pyramid-six-balls", "ru")).toBe(
      "шаров: 18, нужно: синих 3, белых 2 и оранжевых 1",
    );
    expect(said("boxes-unlucky-each-named", "en")).toBe("12 balls, wanted: 1 red and 1 yellow");
    expect(said("boxes-look", "en")).not.toContain("wanted");
    expect(wantSaid({ k: 3, of: null }, "en")).toBe("wanted: 3 of one colour");
    const ru = colors.map((of: Color) => wantSaid({ k: 2, of }, "ru"));
    expect(new Set(ru).size).toBe(colors.length);
    for (const words of ru) expect(words).toMatch(/^нужно: [а-яё]+ых 2$|^нужно: синих 2$/);
  });
});

describe("what a tap acts on", () => {
  test("each row with a ball still in where the scene plays out, then the options it chooses", () => {
    const l = layout(fork, PANEL);
    expect(targetsOf(l, fork, { out: {} }).map((t) => t.id)).toEqual([
      "in-red",
      "in-green",
      "in-white",
      "option-2",
      "option-3",
      "option-4",
    ]);
    expect(targetsOf(l, fork, { out: { white: 1 } }).map((t) => t.id)).toEqual([
      "in-red",
      "in-green",
      "option-2",
      "option-3",
      "option-4",
    ]);
  });

  test("a row of one ball widened to 24 across about its middle", () => {
    const l = layout(fork, PANEL);
    const white = l.rows[2];
    const target = targetsOf(l, fork, { out: {} }).find((t) => t.id === "in-white");
    expect(white?.box.width).toBe(24);
    expect(target?.box).toEqual(white?.box);
  });

  test("the bag and the button where the scene draws and not taps out, while a ball is left", () => {
    const l = layout(bag, PANEL);
    expect(targetsOf(l, bag, { out: {} }).map((t) => t.id)).toEqual(["bag", "draw"]);
    expect(targetsOf(l, bag, { out: { red: 4, blue: 3, yellow: 2 } })).toEqual([]);
  });

  test("only the button besides the rows where the scene draws and taps out", () => {
    const both = sceneOf({
      bag: {
        look: "jar",
        balls: [
          { color: "red", count: 2 },
          { color: "brown", count: 1 },
        ],
      },
      draw: { label: "Draw" },
      moves: ["out", "draw"],
      goal: { sure: { k: 2 } },
    });
    const l = layout(both, PANEL);
    expect(targetsOf(l, both, { out: {} }).map((t) => t.id)).toEqual([
      "in-red",
      "in-brown",
      "draw",
    ]);
    const fork = named("boxes-sure-fork");
    expect(targetsOf(layout(fork, PANEL), fork, { out: {} }).map((t) => t.id)).toEqual([
      "bag",
      "draw",
      "option-2",
      "option-3",
      "option-4",
    ]);
  });
});

describe("every vector", () => {
  test("lays a stamp for every ball and every slot at every state, in both languages", () => {
    for (const v of vectors) {
      const l = layout(v.scene, PANEL);
      const balls = v.scene.balls.reduce((sum, b) => sum + b.count, 0);
      for (const state of v.states) {
        expect(shownFigures(l, v.scene, state).stamps, v.file).toHaveLength(2 * balls);
        for (const lang of ["en", "ru"] as const) {
          for (const p of partsOf(l, v.scene, state, lang)) expect(p.label, v.file).not.toBe("");
        }
      }
    }
  }, 60_000);
});
