// What the learner's touch and keys mean on the panel of a dial: the targets in the keys' order, a
// clock to choose and the two buttons of a clock that turns, each with its move; a lesson's next
// tap on the part its move acts on; what the panel says after a tap and at a refusal; and every
// target a finger's size on every scene vector of a dial at every width.
import { describe, expect, test } from "vitest";
import { tapIn } from "../panel.ts";
import { movedParts, tapSaid, targets } from "./gesture.ts";
import { layout } from "./layout.ts";
import { heldOf, shownParts } from "./showing.ts";
import { named, PANEL, vectors, WIDTHS } from "./vectors.fixture.ts";

describe("the key of the lesson", () => {
  const scene = named("cycle-lesson-key");
  const l = layout(scene, PANEL);

  test("taps A's two buttons, then the three clocks to choose, in the order of the rows", () => {
    const list = targets(l);
    expect(list.map((t) => [t.id, t.move])).toEqual([
      ["A-back", { hop: { clock: "A", by: -1 } }],
      ["A-on", { hop: { clock: "A", by: 1 } }],
      ["x", { choose: "x" }],
      ["y", { choose: "y" }],
      ["z", { choose: "z" }],
    ]);
    const y = l.clocks.find((c) => c.clock.id === "y");
    const middle = { x: y?.centre.x ?? 0, y: y?.centre.y ?? 0 };
    expect(tapIn(list, middle, middle)?.id).toBe("y");
    // An hour of A is the pen's: a touch there taps nothing.
    const nine = l.clocks[0]?.hours.find((h) => h.hour === 9)?.at ?? { x: 0, y: 0 };
    expect(tapIn(list, nine, nine)).toBeUndefined();
  });

  test("says the clock a tap acted on as it stands, or why the rules refused it", () => {
    const on = targets(l).find((t) => t.id === "A-on");
    if (on === undefined) throw new Error("A-on");
    const turnedOn = shownParts(l, heldOf(scene, { hops: { A: 1 }, chosen: null }), "en");
    expect(tapSaid(on, turnedOn, undefined, "en")).toBe("Clock A, 9:30, now 10:30");
    const chosen = shownParts(l, heldOf(scene, { hops: { A: 0 }, chosen: "y" }), "ru");
    const y = targets(l).find((t) => t.id === "y");
    if (y === undefined) throw new Error("y");
    expect(tapSaid(y, chosen, undefined, "ru")).toBe("Часы y, 1:30, выбраны");
    expect(tapSaid(on, turnedOn, "too-far", "en")).toBe(
      "A whole turn from the start is as far as the clock goes.",
    );
    expect(tapSaid(on, turnedOn, "too-far", "ru")).toBe(
      "Дальше целого оборота от начала часы не идут.",
    );
    expect(tapSaid(on, turnedOn, "not-turning", "en")).toBe("That tap is not allowed.");
  });

  test("marks for a lesson's next tap the clock chosen, or the button that hops the way the clock turns", () => {
    expect(movedParts({ move: { choose: "y" } })).toEqual(["y"]);
    expect(movedParts({ move: { hop: { clock: "A", by: 4 } } })).toEqual(["A-on"]);
    expect(movedParts({ move: { hop: { clock: "T", by: -3 } } })).toEqual(["T-back"]);
    expect(movedParts({ move: { hop: { by: 1 } } })).toEqual([]);
  });
});

test("gives no target on a clock only to look at, nor on a scene that plays nothing", () => {
  expect(targets(layout(named("clocks-lamb-feeds-row"), PANEL))).toEqual([]);
});

describe("every scene vector of a dial", () => {
  for (const { file, scene } of vectors) {
    test(`${file}: every target a finger's size, at every width`, () => {
      for (const width of WIDTHS) {
        for (const t of targets(layout(scene, width))) {
          expect(t.box.width, `${file} at ${width}: ${t.id}`).toBeGreaterThanOrEqual(24);
          expect(t.box.height, `${file} at ${width}: ${t.id}`).toBeGreaterThanOrEqual(24);
        }
      }
    });
  }
});
