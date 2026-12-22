// What a touch means on the panel of expr: the targets in the keys' order — the places to fill a
// card of the box fits, then the cards —; a tap on a place that chooses it and lets it go, a card
// that fills the place chosen or says what it takes, a card chosen with no place; a touch that
// starts and ends on the same target; the cursor's steps; and what the panel says after a tap. A
// turned box or a card a lesson's step hides is no target, nor any card of the row of options hidden whole.
import { describe, expect, test } from "vitest";
import { expr } from "../../kinds/expr/index.ts";
import type { Scene } from "../../kinds/expr/kind.ts";
import cases from "../../kinds/expr/vectors/expr-cases.json" with { type: "json" };
import fork from "../../kinds/expr/vectors/expr-lesson-fork.json" with { type: "json" };
import key from "../../kinds/expr/vectors/expr-lesson-key.json" with { type: "json" };
import rules from "../../kinds/expr/vectors/rules-two-cards-two-steps.json" with { type: "json" };
import type { Box } from "../frame.ts";
import { hit, refusesTap, type Target, tap, tapOn, targets } from "./gesture.ts";
import { layout } from "./layout.ts";
import { tapSaid } from "./text.ts";

const read = (scene: unknown): Scene => {
  const r = expr.read(scene);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const centre = (b: Box) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
const target = (scene: Scene, id: string): Target => {
  const t = targets(scene, layout(scene, 298)).find((x) => x.id === id);
  if (t === undefined) throw new Error(`no target ${id}`);
  return t;
};

describe("the targets", () => {
  test("are the places a card of the box fits, along the chain and the turned row, then the cards", () => {
    const k = read(key.scene);
    expect(targets(k, layout(k, 298)).map((t) => t.id)).toEqual([
      "tile-1",
      "tile-2",
      "turn-op-1",
      "turn-op-2",
      "box-9",
      "box-10",
      "box-15",
      "box-20",
      "box-add-3",
      "box-take-3",
      "box-take-5",
    ]);
  });

  test("leave out what a lesson's step hides, and a place only a hidden card fits", () => {
    const k = read(key.scene);
    const ops = ["box-add-3", "box-take-3", "box-take-5"];
    // Steps 1 to 3 of the key: the turned boxes and the operations hidden.
    const first = layout(k, 298, ["turn-op-1", "turn-op-2", ...ops]);
    expect(targets(k, first).map((t) => t.id)).toEqual([
      "tile-1",
      "tile-2",
      "box-9",
      "box-10",
      "box-15",
      "box-20",
    ]);
    // The turned boxes shown with every operation hidden take no tap: no card shown fits them.
    expect(targets(k, layout(k, 298, ops)).map((t) => t.id)).toEqual([
      "tile-1",
      "tile-2",
      "box-9",
      "box-10",
      "box-15",
      "box-20",
    ]);
    expect(targets(k, layout(k, 298, ["box-take-3"])).map((t) => t.id)).not.toContain("box-take-3");
  });

  test("are none where the step hides the row of options: a tap at a card's place does nothing", () => {
    const k = read(key.scene);
    const at = centre(target(k, "box-15").box);
    const hidden = layout(k, 298, ["box"]);
    expect(targets(k, hidden)).toEqual([]);
    expect(hit(k, hidden, at)).toBeUndefined();
    expect(tap(k, hidden, at, at, null)).toBeUndefined();
    // With only that card hidden, its cell takes no tap either.
    const one = layout(k, 298, ["box-15"]);
    expect(tap(k, one, at, at, null)).toBeUndefined();
    expect(tap(k, layout(k, 298), at, at, null)?.move).toEqual({ choose: 15 });
  });

  test("are none on a fork with no box: its supposition is no tap", () => {
    const f = read(fork.scene);
    expect(targets(f, layout(f, 298))).toEqual([]);
  });
});

describe("a tap", () => {
  const k = read(key.scene);
  const c = read(cases.scene);

  test("on a place chooses it, and on the place chosen lets it go", () => {
    expect(tapOn(k, target(k, "tile-2"), null)).toEqual({ place: "tile-2", said: "picked" });
    expect(tapOn(k, target(k, "tile-1"), "tile-2")).toEqual({ place: "tile-1", said: "picked" });
    expect(tapOn(k, target(k, "tile-2"), "tile-2")).toEqual({ place: null });
  });

  test("on a card fills the place chosen, and with none chooses the card", () => {
    expect(tapOn(k, target(k, "box-15"), "tile-2")).toEqual({
      move: { fill: { at: "tile-2", card: 15 } },
      place: null,
    });
    expect(tapOn(k, target(k, "box-15"), null)).toEqual({ move: { choose: 15 }, place: null });
  });

  test("on a card the place chosen does not take plays nothing and says what it takes", () => {
    expect(tapOn(c, target(c, "box-take-6"), "tile-2")).toEqual({
      place: "tile-2",
      said: "number",
    });
    // A turned box takes an operation.
    expect(tapOn(k, target(k, "box-9"), "turn-op-1")).toEqual({ place: "turn-op-1", said: "op" });
  });

  test("is a touch that starts and ends on the same target", () => {
    const l = layout(k, 298);
    const [a, b] = [target(k, "box-9"), target(k, "box-10")];
    expect(tap(k, l, centre(a.box), centre(a.box), null)).toEqual({
      move: { choose: 9 },
      place: null,
    });
    expect(tap(k, l, centre(a.box), centre(b.box), null)).toBeUndefined();
    // A given tile takes no tap.
    const given = l.tiles[2]?.box as Box;
    expect(hit(k, l, centre(given))).toBeUndefined();
    expect(tap(k, l, centre(given), centre(given), null)).toBeUndefined();
  });
});

describe("what the panel says after a tap", () => {
  test("may be a refusal only where a place takes one card of the box and not another", () => {
    expect(refusesTap(read(key.scene))).toBe(true);
    // Numbers alone, or operations alone: whatever a tap puts there, no place refuses it.
    const { turned: _, ...plain } = key.scene;
    expect(refusesTap(read({ ...plain, box: [9, 10, 15] }))).toBe(false);
    const ops = { ...key.scene, box: ["-5", "+3"], goal: { turned: true } };
    expect(refusesTap(read(ops))).toBe(false);
    expect(refusesTap(read(fork.scene))).toBe(false);
    expect(refusesTap(read(rules.scene))).toBe(false);
  });

  test("names the place chosen, what a place takes, a refusal, or nothing", () => {
    expect(tapSaid({ place: "tile-2", said: "picked" }, "Tile 2: empty", true, "en")).toBe(
      "Tile 2: empty: tap a card among the options to put it there.",
    );
    expect(tapSaid({ place: "tile-2", said: "number" }, "", true, "en")).toBe(
      "A tile takes a number: tap a number.",
    );
    expect(tapSaid({ place: "op-1", said: "op" }, "", true, "ru")).toBe(
      "В блок ставят действие: нажми на действие.",
    );
    expect(tapSaid({ place: null }, "", false, "en")).toBe("That tap is not allowed.");
    expect(tapSaid({ place: null }, "", true, "en")).toBe("");
  });
});
