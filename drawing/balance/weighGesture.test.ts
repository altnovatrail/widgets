// What a touch means on a scene of moves on the balances: the things on the pans and the share
// pills as targets, a tap that chooses a thing, lets it go, takes it off both pans, puts in its
// place what weighs it, or shares a balance by its count, and what the panel says of it, in English
// and in Russian; and the balances laid from the state, the pan of the "?" with them.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { balance } from "../../kinds/balance/index.ts";
import type { Move, Scene, State } from "../../kinds/balance/kind.ts";
import { type Layout, layout, panelParts } from "./layout.ts";
import { heldMarks, heldParts, shownParts } from "./showing.ts";
import { askedLabel, askedPanLabel, refusedSaid, shareLabel, weighSaid } from "./text.ts";
import { type Held, type WeighTarget, weighs, weighTapOn, weighTargets } from "./weighGesture.ts";

const folder = new URL("../../kinds/balance/vectors/", import.meta.url);
const read = (name: string): Scene => {
  const v = JSON.parse(readFileSync(new URL(`${name}.json`, folder), "utf8")) as { scene: unknown };
  const r = balance.read(v.scene);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const carrots = read("balance-carrots-rabbit");
const lemons = read("balance-lemons-strawberries");
const potato = read("balance-potato-onions");

const played = (scene: Scene, moves: readonly Move[]): State =>
  moves.reduce((state, move, version) => {
    const r = balance.play(scene, state, move, { version, seed: "0" });
    if (!r.ok) throw new Error(r.reason);
    return r.state;
  }, balance.start(scene));

const target = (l: Layout, id: string): WeighTarget => {
  const found = weighTargets(l).find((t) => t.id === id);
  if (found === undefined) throw new Error(id);
  return found;
};
const at = (where: Held["at"], side: Held["side"], thing: string): Held => ({
  at: where,
  side,
  thing,
});

describe("the targets of a scene of moves", () => {
  test('are each copy of a thing, balance by balance and the "?" last, then the share pills', () => {
    const l = layout(carrots, 306, "en");
    expect(weighs(carrots, l)).toBe(true);
    expect(weighTargets(l).map((t) => t.id)).toEqual([
      "b1-left-rabbit",
      "b1-left-carrot",
      "b1-right-carrot-1",
      "b1-right-carrot-2",
      "b1-right-carrot-3",
      "b1-right-carrot-4",
      "b1-right-carrot-5",
      "asked-left-rabbit",
      "b1-share",
    ]);
    expect(target(l, "asked-left-rabbit")).toMatchObject({ held: at("?", "left", "rabbit") });
    expect(target(l, "b1-share")).toMatchObject({ share: 1 });
  });

  test("are none of this module's where the scene has no moves or lays rows", () => {
    const still = read("balance-lesson-key");
    expect(weighs(still, layout(still, 306, "en"))).toBe(false);
    const rows = read("shape-sums-triangle-then-star");
    expect(weighs(rows, layout(rows, 306, "en"))).toBe(false);
  });
});

describe("a tap on a thing", () => {
  const l = layout(carrots, 306, "en");
  const start = balance.start(carrots);

  test("chooses it, lets it go on the same copy, and chooses another in its place", () => {
    const left = target(l, "b1-left-carrot");
    expect(weighTapOn(carrots, start, left, null)).toEqual({
      held: at(1, "left", "carrot"),
      said: "held",
    });
    expect(weighTapOn(carrots, start, left, at(1, "left", "carrot"))).toEqual({ held: null });
    expect(weighTapOn(carrots, start, left, at(1, "left", "rabbit"))).toEqual({
      held: at(1, "left", "carrot"),
      said: "held",
    });
  });

  test("on the other pan of its balance takes one off both pans", () => {
    expect(
      weighTapOn(carrots, start, target(l, "b1-right-carrot-3"), at(1, "left", "carrot")),
    ).toEqual({ move: { off: "carrot", balance: 1 }, held: null });
  });

  test("on another balance puts in its place what weighs it there, the balance tapped second", () => {
    const p = layout(potato, 306, "en");
    expect(
      weighTapOn(
        potato,
        balance.start(potato),
        target(p, "b1-left-cucumber-1"),
        at(2, "right", "cucumber"),
      ),
    ).toEqual({ move: { swap: "cucumber", balance: 2, by: 1 }, held: null });
  });

  test('puts on the "?" what weighs a thing there, and on the "?" tapped second only chooses it', () => {
    const q = layout(lemons, 306, "en");
    const start = balance.start(lemons);
    expect(weighTapOn(lemons, start, target(q, "b1-left-lemon"), at("?", "left", "lemon"))).toEqual(
      {
        move: { swap: "lemon", balance: "?", by: 1 },
        held: null,
      },
    );
    expect(
      weighTapOn(lemons, start, target(q, "asked-left-lemon-1"), at(1, "left", "lemon")),
    ).toEqual({ held: at("?", "left", "lemon"), said: "held" });
  });
});

describe("a tap on a share pill", () => {
  const l = layout(potato, 306, "en");
  const pill = target(l, "b1-share");
  const start = balance.start(potato);

  test("shares the balance by the count of the thing chosen on it", () => {
    expect(weighTapOn(potato, start, pill, at(1, "left", "cucumber"))).toEqual({
      move: { share: 2, balance: 1 },
      held: null,
    });
    expect(weighTapOn(potato, start, pill, at(1, "right", "onion"))).toEqual({
      move: { share: 8, balance: 1 },
      held: null,
    });
  });

  test("says a thing comes first with none chosen, one of another balance or no state, and that one alone shares nothing", () => {
    const first = { said: "shareFirst" };
    expect(weighTapOn(potato, start, pill, null)).toEqual({ held: null, ...first });
    expect(weighTapOn(potato, start, pill, at(2, "left", "potato"))).toMatchObject(first);
    const halved = played(potato, [{ share: 2, balance: 1 }]);
    const two = { held: at(1, "left", "cucumber"), said: "shareTwo" };
    expect(weighTapOn(potato, halved, pill, at(1, "left", "cucumber"))).toEqual(two);
    expect(weighTapOn(potato, {}, pill, at(1, "left", "cucumber"))).toEqual(two);
  });
});

describe("the balances of a scene of moves", () => {
  test('are laid from the state: a share halves the pans, the "?" fills as things go on it', () => {
    const halved = layout(potato, 306, "en", [], played(potato, [{ share: 2, balance: 1 }]));
    expect(
      weighTargets(halved)
        .map((t) => t.id)
        .filter((id) => id.startsWith("b1-")),
    ).toEqual([
      "b1-left-cucumber",
      "b1-right-onion-1",
      "b1-right-onion-2",
      "b1-right-onion-3",
      "b1-right-onion-4",
      "b1-share",
    ]);
    const moved = played(lemons, [{ swap: "lemon", balance: "?", by: 1 }]);
    const asked = weighTargets(layout(lemons, 306, "en", [], moved))
      .map((t) => t.id)
      .filter((id) => id.startsWith("asked-"));
    expect(asked).toEqual([
      "asked-left-lemon-1",
      "asked-left-lemon-2",
      "asked-left-strawberry-1",
      "asked-left-strawberry-2",
      "asked-left-strawberry-3",
      "asked-left-strawberry-4",
      "asked-left-strawberry-5",
    ]);
  });

  test("lay twenty of a thing on a pan within the panel, at a phone's sheet and an iPad's", () => {
    const scene = balance.read({
      things: { rabbit: { picture: "rabbit" }, carrot: { picture: "carrot" } },
      balances: [
        { left: [{ thing: "rabbit" }], right: [{ thing: "carrot", count: 20 }], tilt: "level" },
      ],
      moves: ["swap"],
      goal: { count: "carrot", as: [{ thing: "rabbit" }] },
    });
    if (!scene.ok) throw new Error(JSON.stringify(scene.errors));
    const twenty = played(scene.scene, [{ swap: "rabbit", balance: "?", by: 1 }]);
    expect(
      weighTargets(layout(scene.scene, 306, "en", [], twenty)).filter((t) =>
        t.id.startsWith("asked-"),
      ),
    ).toHaveLength(20);
    for (const width of [306, 390, 640, 1194]) {
      const l = layout(scene.scene, width, "en", [], twenty);
      for (const t of weighTargets(l)) {
        expect(t.box.x, `${width}: ${t.id}`).toBeGreaterThanOrEqual(0);
        expect(t.box.x + t.box.width, `${width}: ${t.id}`).toBeLessThanOrEqual(l.width);
        expect(Math.min(t.box.width, t.box.height), `${width}: ${t.id}`).toBeGreaterThanOrEqual(24);
      }
    }
  });

  test('name the "?", its pans and each share pill, in English and in Russian', () => {
    const en = panelParts(carrots, layout(carrots, 306, "en"), "en");
    expect(en.find((p) => p.id === "asked")?.label).toBe(askedLabel("en"));
    expect(en.find((p) => p.id === "asked-left")?.label).toBe(askedPanLabel("left", "en"));
    expect(en.find((p) => p.id === "b1-share")?.label).toBe(shareLabel(1, "en"));
    const ru = panelParts(carrots, layout(carrots, 306, "ru"), "ru");
    expect(ru.find((p) => p.id === "b1-share")?.label).toBe(shareLabel(1, "ru"));
    expect(shareLabel(1, "ru")).not.toBe(shareLabel(1, "en"));
    expect(askedPanLabel("right", "ru")).toContain(askedLabel("ru"));
  });
});

describe("the thing chosen", () => {
  test('marks every copy of it on its pan, on a balance or on the "?", and looks chosen', () => {
    const l = layout(
      lemons,
      306,
      "en",
      [],
      played(lemons, [{ swap: "lemon", balance: "?", by: 1 }]),
    );
    expect(heldParts(l, at("?", "left", "lemon"))).toEqual([
      "asked-left-lemon-1",
      "asked-left-lemon-2",
    ]);
    expect(heldMarks(l, at(1, "right", "strawberry"))).toHaveLength(5);
    expect(heldMarks(l, at(1, "right", "strawberry"))[0]).toEqual({
      id: "b1-right-strawberry-1",
      kind: "picked",
    });
    expect(heldParts(l, null)).toEqual([]);
    expect(heldParts(l, at(3, "left", "lemon"))).toEqual([]);
    const parts = shownParts(
      lemons,
      balance.start(lemons),
      layout(lemons, 306, "en"),
      "en",
      at(1, "left", "lemon"),
    );
    expect(parts.find((p) => p.id === "b1-left-lemon")?.look).not.toBe("");
  });
});

describe("what the panel says", () => {
  test("after a tap: a thing chosen, a thing first, or nothing", () => {
    expect(weighSaid("held", "en")).not.toBe("");
    expect(weighSaid("shareFirst", "ru")).not.toBe(weighSaid("shareFirst", "en"));
    expect(weighSaid("shareTwo", "ru")).not.toBe(weighSaid("shareTwo", "en"));
    expect(weighSaid(undefined, "en")).toBe("");
  });

  test("of a move refused: why, in words where it has them, else that it was refused", () => {
    for (const reason of [
      "not-level",
      "on-both-pans",
      "too-many",
      "empty-pan",
      "same-balance",
      "no-thing",
    ]) {
      expect(refusedSaid(reason, "en"), reason).not.toBe(refusedSaid("not-a-move", "en"));
      expect(refusedSaid(reason, "ru"), reason).not.toBe(refusedSaid(reason, "en"));
    }
  });
});
