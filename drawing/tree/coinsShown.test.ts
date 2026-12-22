// What a state of coins lays and says: the coins of a value taken their last ones in the holder,
// laid as rings, the tray's coins biggest first, or smallest first with the money counted on from
// the price under each where the tray answers change, a hidden coin's "?" and the value tried on it, the
// option chosen and its holder ringed, the parts in the keys' order with their words in both
// languages; and every vector at every state its sequences reach, all within the panel, no part
// moving from one state to the next.
import { describe, expect, test } from "vitest";
import type { Holder } from "../../kinds/tree/coins.ts";
import type { State } from "../../kinds/tree/kind.ts";
import type { Stamp } from "../cells/flatThings.ts";
import { bounds } from "../line/shapes.ts";
import { type CoinsLayout, coinsLayout } from "./coinsLayout.ts";
import { coinsPartsOf, coinsShownFigures, inTray, takenPlaces } from "./coinsShown.ts";
import { coinVectors, namedCoins, PANEL, sceneOf, WIDTHS, within } from "./vectors.fixture.ts";

const key = namedCoins("tree-coins-key");

/** What each stamp of a box shows: a coin's value, "ring" where taken, "?" or the guess "~2". */
const face = (stamp: Stamp): string => {
  const [first, second] = stamp.figures;
  if (first?.look === "empty") return "ring";
  if (first?.look === "asked")
    return second?.el === "text" && second.text === "?"
      ? "?"
      : `~${second?.el === "text" ? second.text : ""}`;
  const value = stamp.figures.find((f) => f.look === "coin-value");
  return value?.el === "text" ? value.text : "";
};

/** The stamps a state lays on each coin of the holders, then in the tray. */
function faces(l: CoinsLayout, state: State, scene = key): string[] {
  return coinsShownFigures(l, scene, state).stamps.map(face);
}

describe("what a state lays", () => {
  test("the key's start: every coin in its purse, the tray's six slots empty", () => {
    const l = coinsLayout(key, PANEL);
    expect(faces(l, {})).toEqual(["5", "5", "2", "1", "1", "1"]);
    const parts = coinsPartsOf(l, key, {}, "en");
    expect(parts.map((p) => p.id)).toEqual([
      "good-boat",
      "tag-boat",
      "holder-purse",
      ...[1, 2, 3, 4, 5, 6].map((n) => `purse.${n}`),
      "tray",
      ...[1, 2, 3, 4, 5, 6].map((n) => `tray.${n}`),
      "option-2",
      "option-3",
      "option-4",
      "option-6",
    ]);
    expect(parts.slice(0, 4).map((p) => p.label)).toEqual(["boat", "price 8", "purse", "5"]);
    expect(parts.find((p) => p.id === "tray.1")?.label).toBe("empty");
  });

  test("5, 2 and 1 taken: the last coin of each value a ring, the tray 5, 2, 1, biggest first", () => {
    const l = coinsLayout(key, PANEL);
    const state = { taken: { purse: [5, 2, 1] } };
    expect(faces(l, state)).toEqual(["5", "ring", "ring", "1", "1", "ring", "5", "2", "1"]);
    const parts = coinsPartsOf(l, key, state, "ru");
    const look = (id: string) => parts.find((p) => p.id === id)?.look;
    expect(["purse.2", "purse.3", "purse.6", "purse.1"].map(look)).toEqual([
      "взята",
      "взята",
      "взята",
      "",
    ]);
    expect(parts.filter((p) => p.id.startsWith("tray.")).map((p) => p.label)).toEqual([
      "5",
      "2",
      "1",
      "пусто",
      "пусто",
      "пусто",
    ]);
    expect(parts.find((p) => p.id === "tag-boat")?.label).toBe("цена 8");
    expect(parts.find((p) => p.id === "tray")).toMatchObject({ label: "лоток", look: "5, 2, 1" });
    expect(coinsPartsOf(l, key, {}, "en").find((p) => p.id === "tray")?.look).toBe("");
  });

  test("the places a list takes, and the tray's coins from the holders and the strip", () => {
    const purse: Holder = { id: "purse", look: "purse", label: null, coins: [5, 5, 2, 1, 1, 1] };
    expect([...takenPlaces(purse, [5, 1, 1])].sort()).toEqual([2, 5, 6]);
    expect([...takenPlaces(purse, [])]).toEqual([]);
    expect(
      inTray(
        new Map([
          ["A", [2]],
          ["strip", [10, 1]],
        ]),
      ),
    ).toEqual([10, 2, 1]);
  });

  test("a tray that answers change lays its coins smallest first, each with the money counted on from the price", () => {
    const drum = namedCoins("tree-coins-change-tray");
    const l = coinsLayout(drum, PANEL);
    const state = { taken: { strip: [10, 2, 2] } };
    const laid = coinsShownFigures(l, drum, state);
    expect(laid.stamps.map(face)).toEqual(["50", "2", "2", "10"]);
    const counts = laid.figures.filter((f) => f.look === "tray-count");
    expect(counts.map((f) => (f.el === "text" ? f.text : ""))).toEqual(["38", "40", "50"]);
    for (const [i, f] of counts.entries()) {
      const at = l.counts[i] as { x: number; width: number };
      expect(f.el === "text" && f.x).toBe(at.x + at.width / 2);
    }
    const looks = (lang: "en" | "ru") =>
      coinsPartsOf(l, drum, state, lang)
        .filter((p) => p.id.startsWith("tray."))
        .map((p) => [p.label, p.look]);
    expect(looks("en").slice(0, 4)).toEqual([
      ["2", "counted on to 38"],
      ["2", "counted on to 40"],
      ["10", "counted on to 50"],
      ["empty", ""],
    ]);
    expect(looks("ru")[2]).toEqual(["10", "досчитано до 50"]);
    expect(coinsPartsOf(l, drum, state, "en").find((p) => p.id === "tray")?.look).toBe("2, 2, 10");
    expect(coinsShownFigures(l, drum, {}).figures.filter((f) => f.look === "tray-count")).toEqual(
      [],
    );
  });

  test("a coin taken from the strip lies in the tray; the strip stays", () => {
    const scene = namedCoins("coins-rocket-fewest-any");
    const l = coinsLayout(scene, PANEL);
    expect(faces(l, { taken: { strip: [10, 5, 2, 1] } }, scene)).toEqual(["10", "5", "2", "1"]);
    expect(l.stamps.map(face).slice(1)).toEqual(["10", "5", "2", "1"]);
    const parts = coinsPartsOf(l, scene, {}, "en");
    expect(parts.find((p) => p.id === "strip-5")?.label).toBe("kind 5");
  });

  test("a hidden coin shows its ? and, once a value is tried, the value in its ring", () => {
    const scene = namedCoins("coins-guitar-two-hidden");
    const l = coinsLayout(scene, PANEL);
    expect(faces(l, {}, scene)).toEqual(["10", "2", "?", "?"]);
    expect(faces(l, { guess: 2 }, scene)).toEqual(["10", "2", "~2", "~2"]);
    const parts = coinsPartsOf(l, scene, { guess: 5 }, "en");
    expect(parts.find((p) => p.id === "hand.3")).toMatchObject({
      label: "hidden",
      look: "guess 5",
    });
    expect(coinsPartsOf(l, scene, { guess: 5 }, "ru").find((p) => p.id === "hand.3")).toMatchObject(
      {
        label: "скрыта",
        look: "догадка 5",
      },
    );
  });

  test("the option chosen ringed, and the holder its ID names", () => {
    const scene = namedCoins("coins-four-purses-most");
    const l = coinsLayout(scene, PANEL);
    const rings = coinsShownFigures(l, scene, { chosen: "B" }).figures;
    expect(rings.map((f) => f.look)).toEqual(["option-chosen", "option-chosen"]);
    const b = l.holders[1]?.box;
    const ring = bounds(rings[1] as (typeof rings)[number]);
    expect(b && ring.x0 < b.x && ring.x1 > b.x + b.width).toBe(true);
    const parts = coinsPartsOf(l, scene, { chosen: "B" }, "en");
    expect(parts.find((p) => p.id === "holder-B")).toMatchObject({ label: "B", look: "chosen" });
    expect(parts.find((p) => p.id === "option-B")?.look).toBe("chosen");
    expect(coinsShownFigures(l, scene, { chosen: "same" }).figures).toHaveLength(1);
  });

  test("a holder is said by its label, else its look and its letter", () => {
    const scene = namedCoins("tree-coins-cases");
    const l = coinsLayout(scene, PANEL);
    const said = (lang: "en" | "ru") =>
      coinsPartsOf(l, scene, {}, lang)
        .filter((p) => p.id.startsWith("holder-"))
        .map((p) => p.label);
    expect(said("en")).toEqual(["hand A", "Ben's purse"]);
    expect(said("ru")).toEqual(["рука A", "Ben's purse"]);
    const piggy = namedCoins("coins-piggy-ones-and-twos");
    const pl = coinsLayout(piggy, PANEL);
    expect(coinsPartsOf(pl, piggy, {}, "ru")[0]?.label).toBe("копилка");
  });

  test("two holders of a look with no label and no letter are said by their places among them", () => {
    const hand = (id: string) => ({ id, look: "hand", coins: [5] });
    const scene = sceneOf({
      coins: { holders: [hand("sam"), hand("lia"), hand("B"), { ...hand("raj"), look: "purse" }] },
    });
    const l = coinsLayout(scene, PANEL);
    const said = (lang: "en" | "ru") =>
      coinsPartsOf(l, scene, {}, lang)
        .filter((p) => p.id.startsWith("holder-"))
        .map((p) => p.label);
    expect(said("en")).toEqual(["hand 1", "hand 2", "hand B", "purse"]);
    expect(said("ru")).toEqual(["рука 1", "рука 2", "рука B", "кошелёк"]);
  });
});

describe("every vector of the mode of coins", () => {
  test.each(coinVectors.map((v) => [v.file, v] as const))("%s at every width and state", (_, v) => {
    for (const width of WIDTHS) {
      const l = coinsLayout(v.scene, width);
      const panel = { x: 0, y: 0, width, height: l.height };
      const at = `${v.file} ${width}`;
      const start = coinsPartsOf(l, v.scene, v.states[0] ?? {}, "en");
      expect(new Set(start.map((p) => p.id)).size, at).toBe(start.length);
      for (const state of v.states) {
        const { figures, stamps } = coinsShownFigures(l, v.scene, state);
        for (const s of stamps) expect(within(s.box, panel, 1), at).toBe(true);
        for (const f of figures) {
          const b = bounds(f);
          expect(
            within({ x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 }, panel, 4),
            at,
          ).toBe(true);
        }
        // No part moves from one state to the next: the panel keeps its layout.
        const parts = coinsPartsOf(l, v.scene, state, "en");
        expect(
          parts.map((p) => [p.id, p.box]),
          at,
        ).toEqual(start.map((p) => [p.id, p.box]));
        for (const p of parts) expect(within(p.box, panel), `${at} ${p.id}`).toBe(true);
      }
    }
  });
});
