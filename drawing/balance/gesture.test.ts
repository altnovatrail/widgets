// What a touch means on the panel of balance: the targets in the keys' order, a tap on an option or
// a place with a place chosen or none, on rows a tap on a shape or a number of the box with a shape
// chosen or none, a touch that ends off where it began, and the targets' size on every scene vector
// at a phone's sheet and the test host's width.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { balance } from "../../kinds/balance/index.ts";
import type { Scene } from "../../kinds/balance/kind.ts";
import { hit, type Target, tap, tapOn, targets } from "./gesture.ts";
import { layout } from "./layout.ts";
import type { LeverTarget } from "./leverGesture.ts";
import type { TrialTarget } from "./trialGesture.ts";
import type { WeighTarget } from "./weighGesture.ts";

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
// Two balances whose steps put the kite, the bus and the ship in one chain, the goal the row.
const chain = read({
  ...base,
  things: { ...base.things, ship: pic("ship") },
  balances: [
    ...base.balances,
    { left: [{ thing: "bus" }], right: [{ thing: "ship" }], tilt: "right" },
  ],
  options: ["kite", "bus", "ship", "same", "untold"],
  order: { places: 3 },
  goal: { order: "heaviest-first" },
});
type Tapped = Exclude<Target, WeighTarget | TrialTarget | LeverTarget>;
const target = (scene: Scene, id: string): Tapped => {
  const found = targets(scene, layout(scene, 306, "en")).find((t) => t.id === id);
  if (found === undefined || "held" in found || "share" in found) throw new Error(id);
  if ("alike" in found || "weigh" in found) throw new Error(id);
  if ("written" in found || "writes" in found || "to" in found) throw new Error(id);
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

  test("on a scene of moves on the balances are the things on the pans, then the share pills", () => {
    const moves = read({
      things: { x: { bead: "red" }, y: { bead: "blue" } },
      balances: [{ left: [{ thing: "x" }], right: [{ thing: "y", count: 2 }], tilt: "level" }],
      moves: ["off", "share"],
    });
    expect(targets(moves, layout(moves, 306, "en")).map((t) => t.id)).toEqual([
      "b1-left-x",
      "b1-right-y-1",
      "b1-right-y-2",
      "b1-share",
    ]);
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

  test("on an option with no place chosen, where the goal asks the chain, plays nothing and says a place comes first", () => {
    expect(tapOn(chain, target(chain, "option-ship"), null)).toEqual({
      place: null,
      said: "place",
    });
    expect(tapOn(chain, target(chain, "option-untold"), null)).toEqual({
      place: null,
      said: "place",
    });
    expect(tapOn(chain, target(chain, "option-ship"), 1)).toEqual({
      move: { order: { at: 1, thing: "ship" } },
      place: null,
    });
    // While a lesson's step hides the row, no place is there to ask for: the tap says nothing.
    const hidden = layout(chain, 306, "en", ["order-1"]);
    const ship = target(chain, "option-ship");
    expect(tap(chain, hidden, centre(ship), centre(ship), null)).toEqual({ place: null });
    expect(targets(chain, hidden).some((t) => "place" in t)).toBe(false);
  });

  test("on rows: a shape chooses it, again lets it go; a number writes in the shape chosen, else is chosen but where the goal asks the shapes' numbers", () => {
    const given = {
      things: {
        circle: { shape: "circle", color: "blue" },
        star: { shape: "star", color: "yellow" },
      },
      balances: [
        { left: [{ thing: "circle" }, { thing: "star" }], right: [{ number: 11 }], tilt: "level" },
        { left: [{ thing: "circle", count: 2 }], right: [{ number: 8 }], tilt: "level" },
      ],
      box: [3, 4, 7, 8, 11, 15],
    };
    const key = read({ ...given, goal: { values: [{ thing: "star" }] } });
    const l = layout(key, 306, "en");
    expect(targets(key, l).map((t) => t.id)).toEqual([
      "row-1-left-1",
      "row-1-left-2",
      "row-2-left-1",
      "row-2-left-2",
      "row-3-left-1",
      "number-3",
      "number-4",
      "number-7",
      "number-8",
      "number-11",
      "number-15",
    ]);
    const circle = target(key, "row-2-left-2");
    expect(tapOn(key, circle, null)).toEqual({ place: null, shape: "circle", said: "shape" });
    expect(tapOn(key, circle, null, "circle")).toEqual({ place: null, shape: null });
    expect(tapOn(key, circle, null, "star")).toMatchObject({ shape: "circle" });
    expect(tapOn(key, target(key, "number-4"), null, "circle")).toEqual({
      move: { swap: { shape: "circle", number: 4 } },
      place: null,
      shape: null,
    });
    // The goal asks the shapes' numbers, which no number chosen answers: a shape comes first.
    expect(tapOn(key, target(key, "number-8"), null)).toEqual({
      place: null,
      shape: null,
      said: "shapeFirst",
    });
    const guess = read({ ...given, goal: { weight: [{ thing: "star" }] } });
    expect(tapOn(guess, target(guess, "number-8"), null)).toEqual({
      move: { choose: 8 },
      place: null,
      shape: null,
    });
    const at = centre(target(key, "number-7"));
    expect(tap(key, l, at, at, null, "star")?.move).toEqual({ swap: { shape: "star", number: 7 } });
    // A number on a row, the "?" and a row's "=" take no tap: they are the pen's to mark.
    const rows = l.rows?.rows ?? [];
    const untapped = [
      ...rows.map((r) => r.eq),
      ...rows.flatMap((r) => r.items.filter((it) => !("thing" in it.token))),
    ];
    expect(untapped.map((p) => p.id)).toEqual([
      "row-1-eq",
      "row-2-eq",
      "row-3-eq",
      "row-1-right-1",
      "row-2-right-1",
      "row-3-right-1",
    ]);
    for (const p of untapped) {
      const { x, y, width, height } = p.box;
      expect(hit(key, l, { x: x + width / 2, y: y + height / 2 }), p.id).toBeUndefined();
    }
  });

  test("on rows that are joined adds a row wherever on it, takes half by the button and chooses a number", () => {
    const pair = (a: string, b: string, number: number) => ({
      left: [{ thing: a }, { thing: b }],
      right: [{ number }],
      tilt: "level",
    });
    const joining = read({
      things: { ...base.things, ship: pic("ship") },
      balances: [pair("kite", "bus", 17), pair("bus", "ship", 13), pair("kite", "ship", 20)],
      box: [5, 8, 12],
      join: true,
      goal: { weight: [{ thing: "ship" }] },
    });
    const l = layout(joining, 306, "en");
    expect(targets(joining, l).map((t) => t.id)).toEqual([
      "row-1",
      "row-2",
      "row-3",
      "halve",
      "number-5",
      "number-8",
      "number-12",
    ]);
    const tapped = (id: string) => tapOn(joining, target(joining, id), null);
    expect(tapped("row-2")).toEqual({ move: { join: 2 }, place: null, shape: null });
    expect(tapped("halve")).toEqual({ move: { halve: true }, place: null, shape: null });
    expect(tapped("number-8")).toEqual({ move: { choose: 8 }, place: null, shape: null });
    const shape = l.rows?.rows[1]?.items[1]?.box ?? { x: 0, y: 0, width: 0, height: 0 };
    expect(hit(joining, l, { x: shape.x + 2, y: shape.y + 2 })?.id).toBe("row-2");
    // The button a step hides, or that no tap reaches while the host takes every touch, is no target.
    for (const none of [
      layout(joining, 306, "en", ["halve"]),
      layout(joining, 306, "en", [], undefined, false, true),
    ]) {
      expect(targets(joining, none).map((t) => t.id)).not.toContain("halve");
      expect(none.height).toBe(l.height);
    }
  });

  test("on rows of a scene of moves is none", () => {
    const moves = read({
      things: { star: { shape: "star", color: "green" } },
      balances: [{ left: [{ thing: "star", count: 2 }], right: [{ number: 10 }], tilt: "level" }],
      moves: ["off", "swap", "share"],
      goal: { weight: [{ thing: "star" }] },
    });
    const l = layout(moves, 306, "en");
    expect(l.rows).not.toBeNull();
    expect(targets(moves, l)).toEqual([]);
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
    "is at least 36 by 36, a shape or a number of rows 28 by 28, one of a row that shrinks and a thing to weigh 24 by 24, as a finger needs, and apart, at %i CSS px",
    { timeout: 60_000 },
    (width) => {
      let rows = 0;
      let weighed = 0;
      for (const { file, scene } of scenes) {
        const l = layout(scene, width, "ru");
        if (l.rows !== null && scene.box.length > 0) rows += 1;
        if (scene.moves.length > 0 && l.rows === null) weighed += 1;
        for (const t of targets(scene, l)) {
          const least =
            "held" in t || "alike" in t || (l.rows?.scale ?? 1) < 1
              ? 24
              : l.rows === null
                ? 36
                : 28;
          expect(t.box.width, `${file}: ${t.id}`).toBeGreaterThanOrEqual(least);
          expect(t.box.height, `${file}: ${t.id}`).toBeGreaterThanOrEqual(least);
          expect(hit(scene, l, centre(t))?.id, file).toBe(t.id);
        }
      }
      expect(rows).toBeGreaterThan(4);
      expect(weighed).toBeGreaterThan(8);
    },
  );
});
