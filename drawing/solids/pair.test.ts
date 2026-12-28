// Two blocks beside each other at one size of cube: whole, apart into as many squares as cubes,
// each within the room of the block; copies of the first in the second, and a brick's layers laid;
// the buttons dead at either end; captions that widen a slot; and what a tap on a block plays.
import { describe, expect, test } from "vitest";
import type { Move } from "../../kinds/solids/kind.ts";
import { answerShown, type Showing } from "./answer.ts";
import { layButtons } from "./buttons.ts";
import { tapOn, targets } from "./gesture.ts";
import { panelAfter } from "./modes.fixture.ts";
import { boundsOf, named, within } from "./vectors.fixture.ts";

const fork = "volume-5-fork";
const bricks = "volume-5-bricks";

describe("two blocks", () => {
  test("stand on one table, each as large as its cubes", () => {
    const { part } = panelAfter(fork);
    const [small, large] = [part("block-first").box, part("block-second").box];
    expect(large.width).toBeCloseTo(2 * small.width);
    expect(large.height).toBeCloseTo(2 * small.height);
    expect(large.y + large.height).toBeCloseTo(small.y + small.height);
    expect(part("block-first")).toMatchObject({ label: "Edge 2: 2 by 2 by 2", look: "" });
  });

  test("come apart into every cube, seen from above, in the room of the block", () => {
    const { part, now, looks } = panelAfter(fork, [{ apart: "first" }, { apart: "second" }]);
    expect(looks("layer-square")).toBe(8 + 64);
    expect(part("block-second").look).toBe("apart: 4 layers");
    const rooms = [part("block-first").box, part("block-second").box];
    for (const f of now.figures) {
      if (f.look !== "layer-square") continue;
      expect(rooms.some((room) => within(boundsOf(f), room))).toBe(true);
    }
    expect(panelAfter(fork, [{ apart: "first" }]).looks("layer-square")).toBe(8);
  });

  test("hold copies of the first in the second, in two shades by turns", () => {
    const { part, looks } = panelAfter(fork, [{ suppose: { copies: 4 } }]);
    expect(looks("copy-top")).toBe(4);
    expect(looks("other")).toBe(2 * 3);
    expect(looks("glass")).toBe(3);
    expect(part("block-second").look).toBe("inside: 4");
    expect(looks("cube-top")).toBe(4);
  });

  test("keep their captions apart and within the panel, the cubes smaller for a wide one", () => {
    const scene = {
      pair: {
        first: { size: [1, 1, 1], label: "Самый маленький кубик" },
        second: { size: [6, 4, 3], label: "Большая коробка для кубиков" },
      },
    };
    for (const width of [298, 630]) {
      const { now, l } = panelAfter(scene, [], { width, lang: "ru" });
      const panel = { x: 0, y: 0, width, height: l.height };
      for (const f of now.figures) expect(within(boundsOf(f), panel, 1), f.look).toBe(true);
      const captions = now.figures.flatMap((f) => (f.el === "text" ? [boundsOf(f)] : []));
      const [first, second] = [captions[0], captions.at(-1)];
      expect((first?.x ?? 0) + (first?.width ?? 0)).toBeLessThan(second?.x ?? 0);
    }
  });
});

describe("a brick and a box", () => {
  test("lay four bricks a layer, the button dead where no layer goes on or comes off", () => {
    const on = (moves: Move[]) => {
      const { state, l } = panelAfter(bricks, moves);
      return layButtons(named(bricks), state, l.buttons, "en").map((b) => b.on);
    };
    expect(on([])).toEqual([false, true]);
    expect(on([{ lay: 1 }])).toEqual([true, true]);
    expect(on([{ lay: 1 }, { lay: 2 }])).toEqual([true, false]);
    expect(panelAfter(bricks).part("block-second").look).toBe("");
    expect(panelAfter(bricks, [{ lay: 1 }]).part("block-second").look).toBe("inside: 4");
    expect(panelAfter(bricks, [{ lay: 1 }, { lay: 2 }]).looks("copy-front")).toBe(8);
  });
});

describe("a tap", () => {
  test("on a block takes it apart; on a button lays the next layer or takes the last one off", () => {
    const own = panelAfter(fork);
    const [first] = targets(named(fork), own.l, own.state);
    expect(tapOn(named(fork), first as never, null)).toEqual({
      move: { apart: "first" },
      square: null,
    });
    const one = panelAfter(bricks, [{ lay: 1 }]);
    const buttons = targets(named(bricks), one.l, one.state).filter((t) => "press" in t);
    expect(buttons.map((t) => tapOn(named(bricks), t, null).move)).toEqual([
      { lay: 0 },
      { lay: 2 },
    ]);
  });
});

describe("the answer", () => {
  test("outlines the block asked, the one filled, those to take apart, or the button that lays", () => {
    const made = (name: string) => (answerShown(named(name)) as Showing).makers;
    expect(made(fork)).toEqual(["block-second"]);
    expect(made("volume-5-fork-fits")).toEqual(["block-second"]);
    expect(made("volume-5-fork-apart")).toEqual(["block-first", "block-second"]);
    expect(made("volume-5-bricks-laid")).toEqual(["lay"]);
    const showing = answerShown(named(fork)) as Showing;
    expect(panelAfter(fork, [], { showing }).looks("maker")).toBe(1);
  });
});
