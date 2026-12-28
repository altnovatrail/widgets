// The tank of water: its lengths and the height of its water in words, the stone beside it and in
// it, the water risen and its height before kept, the layer lifted out with its cubes, or with its
// lengths where they are asked; every part within the panel whatever the tank's proportions, and
// the solver's answer on the part asked.
import { describe, expect, test } from "vitest";
import type { Move } from "../../kinds/solids/kind.ts";
import { answerShown, type Showing } from "./answer.ts";
import { layButtons } from "./buttons.ts";
import { panelAfter } from "./modes.fixture.ts";
import { boundsOf, named, within } from "./vectors.fixture.ts";

const key = "volume-5-key-stone";
const sink: Move = { sink: true };
const layer: Move = { layer: true };

describe("a tank", () => {
  test("says its lengths and its water, and the stone lies beside it", () => {
    const { part, words } = panelAfter(key);
    expect(part("tank")).toMatchObject({
      label: "Tank: bottom 40 cm by 20 cm, height 20 cm",
      look: "water 7 cm",
    });
    expect(words).toEqual(expect.arrayContaining(["40 cm", "20 cm", "7 cm"]));
    expect(words).not.toContain("12 cm");
    const [tank, stone] = [part("tank").box, part("stone").box];
    expect(stone.x).toBeGreaterThan(tank.x + tank.width);
    expect(part("stone").look).toBe("");
  });

  test("with the stone in it holds the stone under water that has risen, its height before kept", () => {
    const before = panelAfter(key);
    const { part, words, looks } = panelAfter(key, [sink]);
    expect(part("tank").look).toBe("water 12 cm");
    expect(words).toEqual(expect.arrayContaining(["12 cm", "7 cm"]));
    expect(looks("water-was")).toBe(1);
    expect(within(part("stone").box, part("tank").box)).toBe(true);
    expect(part("stone").look).toBe("in the water");
    expect(part("tank").box).toEqual(before.part("tank").box);
    expect(panelAfter(key, [sink, sink]).now).toEqual(before.now);
  });

  test("lays the layer lifted out beside it with its cubes, or its lengths where they are asked", () => {
    const { part, words } = panelAfter(key, [layer]);
    expect(part("water-layer").label).toBe("One layer: 800 cubes");
    expect(words).toContain("800 cubes");
    const asked = panelAfter("volume-5-key-layer", [layer], { lang: "ru" });
    expect(asked.part("water-layer").label).toBe("Один слой: 40 × 20");
    expect(asked.words).not.toContain("800 кубиков");
    expect(panelAfter(key).now.parts.some((p) => p.id === "water-layer")).toBe(false);
  });

  test("lies within the panel in either language, whatever its proportions and its state", () => {
    const sizes = [
      [100, 1, 100],
      [1, 100, 50],
      [70, 70, 3],
      [1, 1, 100],
      [2, 2, 2],
      [25, 20, 16],
    ];
    for (const size of sizes) {
      for (const [width, label] of [
        [272, null],
        [288, "Бак семьи Ивановых у самого окна"],
        [298, "Бак семьи Ивановых у самого окна"],
        [630, null],
      ] as const) {
        for (const lang of ["en", "ru"] as const) {
          for (const moves of [[], [sink], [sink, layer]]) {
            const captioned = { size, water: 1, ...(label === null ? {} : { label }) };
            const scene = { tank: size[2] === 2 ? captioned : { ...captioned, after: 2 } };
            const own = size[2] === 2 ? moves.filter((move) => move !== sink) : moves;
            const { now, l } = panelAfter(scene, own, { width, lang });
            const panel = { x: 0, y: 0, width, height: l.height };
            for (const { box } of l.buttons) expect(within(box, panel), `${width}`).toBe(true);
            for (const part of now.parts) {
              expect(within(part.box, panel), `${size} ${width} ${part.id}`).toBe(true);
            }
            for (const f of now.figures) {
              if (f.el === "text") continue;
              expect(within(boundsOf(f), panel, 2), `${size} ${width} ${f.look}`).toBe(true);
            }
          }
        }
      }
    }
  });

  test("bears the scene's caption under it, and is named by it", () => {
    const { part, words, l } = panelAfter("volume-5-water-alone");
    expect(words).toContain("The tank");
    expect(part("tank").label).toBe("The tank: bottom 50 cm by 20 cm, height 12 cm");
    const { tank, box } = { tank: { size: [50, 20, 12], water: 10 }, box: [1000, 9999, 10_000] };
    const bare = { tank, box: box.map((number) => ({ number })), goal: { water: true } };
    expect(l.height).toBeGreaterThan(panelAfter(bare).l.height);
  });

  test("names each button by what it does next", () => {
    const { state, l } = panelAfter(key, [sink, layer]);
    const labels = (now: typeof state, lang: "en" | "ru") =>
      layButtons(named(key), now, l.buttons, lang).map((b) => b.label);
    expect(labels(panelAfter(key).state, "ru")).toEqual(["Опустить камень", "Вынуть один слой"]);
    expect(labels(state, "en")).toEqual(["Take the stone out", "Lay it back"]);
  });
});

describe("the answer on a tank", () => {
  test("outlines the stone, the water's tank, the layer once lifted, or the button of a step", () => {
    const made = (name: string) => (answerShown(named(name)) as Showing).makers;
    expect(made(key)).toEqual(["stone"]);
    expect(made("volume-5-water-alone")).toEqual(["tank"]);
    expect(made("volume-5-key-rises")).toEqual(["tank"]);
    expect(made("volume-5-pour-onto-water")).toEqual(["tank"]);
    expect(made("volume-5-key-layer")).toEqual(["water-layer"]);
    expect(made("volume-5-key-sunk")).toEqual(["sink"]);
    expect(made("volume-5-key-out")).toEqual(["lift-out"]);
    const showing = answerShown(named("volume-5-key-layer")) as Showing;
    expect(panelAfter("volume-5-key-layer", [], { showing }).looks("maker")).toBe(0);
    expect(panelAfter("volume-5-key-layer", [layer], { showing }).looks("maker")).toBe(1);
  });
});
