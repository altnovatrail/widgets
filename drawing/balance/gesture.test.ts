// What a touch means on the panel of balance: the targets in the keys' order, a tap on an option or
// a place with a place chosen or none, a touch that ends off where it began, and the targets' size
// on every scene vector at a phone's sheet and the test host's width.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { balance } from "../../kinds/balance/index.ts";
import type { Scene } from "../../kinds/balance/kind.ts";
import { hit, type Target, tap, tapOn, targets } from "./gesture.ts";
import { layout } from "./layout.ts";

const read = (input: unknown): Scene => {
  const r = balance.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const pic = (picture: string) => ({ picture, name: picture });
const base = {
  things: { kite: pic("kite"), bus: pic("bus") },
  balances: [{ left: [{ thing: "kite" }], right: [{ thing: "bus" }], tilt: "right" }],
  options: ["kite", "bus", "same", "untold"],
  words: { same: "They weigh the same", untold: "It cannot be told" },
  goal: { which: "heaviest" },
};
const row = read({ ...base, order: { places: 2 } });
const fork = read({ ...base, suppose: true });
const target = (scene: Scene, id: string): Target => {
  const found = targets(scene, layout(scene, 306, "en")).find((t) => t.id === id);
  if (found === undefined) throw new Error(id);
  return found;
};
const centre = (t: Target) => ({ x: t.box.x + t.box.width / 2, y: t.box.y + t.box.height / 2 });

describe("the targets of a tap", () => {
  test("are the options, then the places of the row, in order", () => {
    expect(targets(row, layout(row, 306, "en")).map((t) => t.id)).toEqual([
      "option-kite",
      "option-bus",
      "option-same",
      "option-untold",
      "order-1",
      "order-2",
    ]);
  });

  test("are none on a scene of moves on the balances", () => {
    const moves = read({
      things: { x: { bead: "red" }, y: { bead: "blue" } },
      balances: [{ left: [{ thing: "x" }], right: [{ thing: "y", count: 2 }], tilt: "level" }],
      moves: ["off"],
    });
    expect(targets(moves, layout(moves, 306, "en"))).toEqual([]);
  });

  test("hits the target under a point, and nothing on a balance or between targets", () => {
    const l = layout(row, 306, "en");
    expect(hit(row, l, centre(target(row, "order-2")))?.id).toBe("order-2");
    const b = l.balances[0]?.box ?? { x: 0, y: 0, width: 0, height: 0 };
    expect(hit(row, l, { x: b.x + b.width / 2, y: b.y + b.height / 2 })).toBeUndefined();
    expect(hit(row, l, { x: 1, y: l.height - 1 })).toBeUndefined();
  });
});

describe("a tap", () => {
  test("on a thing's option chooses it, and on a fork supposes it", () => {
    expect(tapOn(row, target(row, "option-bus"), null)).toEqual({
      move: { choose: "bus" },
      place: null,
    });
    expect(tapOn(fork, target(fork, "option-kite"), null)).toEqual({
      move: { suppose: { thing: "kite" } },
      place: null,
    });
    expect(tapOn(fork, target(fork, "option-untold"), null)).toEqual({
      move: { choose: "untold" },
      place: null,
    });
  });

  test("on a place chooses it, on the place chosen lets it go, on another moves to it", () => {
    expect(tapOn(row, target(row, "order-1"), null)).toEqual({ place: 1, said: "picked" });
    expect(tapOn(row, target(row, "order-1"), 1)).toEqual({ place: null });
    expect(tapOn(row, target(row, "order-2"), 1)).toEqual({ place: 2, said: "picked" });
  });

  test("on a thing's option with a place chosen puts it there; on a word's, says so and keeps it", () => {
    expect(tapOn(row, target(row, "option-kite"), 2)).toEqual({
      move: { order: { at: 2, thing: "kite" } },
      place: null,
    });
    expect(tapOn(row, target(row, "option-same"), 2)).toEqual({ place: 2, said: "word" });
  });

  test("is a touch that starts and ends on one target, none off it", () => {
    const l = layout(row, 306, "en");
    const [kite, bus] = [centre(target(row, "option-kite")), centre(target(row, "option-bus"))];
    expect(tap(row, l, kite, kite, null)?.move).toEqual({ choose: "kite" });
    expect(tap(row, l, kite, bus, null)).toBeUndefined();
    expect(tap(row, l, { x: 1, y: 1 }, { x: 1, y: 1 }, null)).toBeUndefined();
  });
});

describe("every target on every scene vector", () => {
  const folder = new URL("../../kinds/balance/vectors/", import.meta.url);
  const scenes = readdirSync(folder)
    .filter((file) => file.endsWith(".json"))
    .sort()
    .flatMap((file) => {
      const r = balance.read(JSON.parse(readFileSync(new URL(file, folder), "utf8")).scene);
      return r.ok ? [{ file, scene: r.scene }] : [];
    });

  test.each([306, 640])(
    "is at least 36 by 36, past the 24 by 24 a finger needs, and apart, at %i CSS px",
    (width) => {
      for (const { file, scene } of scenes) {
        const all = targets(scene, layout(scene, width, "ru"));
        for (const t of all) {
          expect(t.box.width, `${file}: ${t.id}`).toBeGreaterThanOrEqual(36);
          expect(t.box.height, `${file}: ${t.id}`).toBeGreaterThanOrEqual(36);
          expect(hit(scene, layout(scene, width, "ru"), centre(t))?.id, file).toBe(t.id);
        }
      }
    },
  );
});
