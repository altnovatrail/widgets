// The floor a learner builds on: the building in depth beside its floor from above, what it shows
// of each view told laid over it and a view that comes right ticked, a building supposed in its
// place, the button that has a tap take a cube off, and the answer's heights on the places; the
// brief's heights of a panel, and no part moved by what stands.
import { describe, expect, test } from "vitest";
import { offPart, placePart } from "../../kinds/solids/build.ts";
import type { Move } from "../../kinds/solids/kind.ts";
import { answerShown, type Showing } from "./answer.ts";
import { tap, tapOn, tapRefused, targets } from "./gesture.ts";
import { layout } from "./layout.ts";
import { panelAfter } from "./modes.fixture.ts";
import { named } from "./vectors.fixture.ts";

const put = (...places: string[]): Move[] => places.map((at) => ({ put: `place-${at}` }));
const fork = "views-5-fork";
/** The six cubes, towers of 3, 2 and 1 that each serve both views. */
const six: Move = {
  suppose: {
    stands: [
      [0, 0, 2],
      [3, 0, 0],
      [0, 1, 0],
    ],
  },
};

describe("the building that stands", () => {
  test("is counted under it and on the places of its floor", () => {
    const { part, words } = panelAfter(fork, put("1-2", "1-2", "3-1"));
    expect(part("stands").look).toBe("3 cubes");
    expect(words).toContain("3 cubes");
    expect(part("place-1-2")).toMatchObject({
      label: "Place 1, row from the back 2",
      look: "2 cubes",
    });
    expect(part("place-2-2").look).toBe("0 cubes");
    expect(words.filter((w) => w === "2")).toHaveLength(1);
  });

  test("lays on each view told the squares it shows, one told none there ringed", () => {
    const { part, looks } = panelAfter(fork, put("2-1", "2-1"));
    // From the front its two cubes stand in the middle, where one is told.
    expect(part("view-front-2-1").look).toBe("filled, a cube stands there");
    expect(part("view-front-2-2").look).toBe("a cube stands there");
    expect(part("view-front-1-1").look).toBe("filled");
    expect(part("view-front").look).toBe("");
    expect(looks("stood")).toBe(4);
    expect(looks("ring")).toBe(1);
    expect(looks("tick")).toBe(0);
  });

  test("ticks each view that comes right, from a side and from above", () => {
    const right = panelAfter(fork, [six]);
    expect(right.part("view-front").look).toBe("right");
    expect(right.part("view-left").look).toBe("right");
    expect(right.looks("tick")).toBe(2);
    expect(right.looks("ring")).toBe(0);
    expect(right.part("stands").look).toBe("supposed: 6 cubes");
    expect(right.looks("added")).toBeGreaterThan(0);
    const above = panelAfter("views-5-three-views-built", put("1-1", "3-1", "2-2", "3-2"));
    expect(above.part("view-top").look).toBe("right");
    expect(above.part("view-front").look).toBe("");
  });

  test("moves no part of the panel, whatever stands, in either language and size", () => {
    for (const name of [fork, "views-5-floor-of-four", "views-5-three-views-built"]) {
      for (const width of [298, 630]) {
        for (const lang of ["en", "ru"] as const) {
          const boxes = (moves: Move[]) =>
            panelAfter(name, moves, { width, lang }).now.parts.map((p) => [p.id, p.box]);
          expect(boxes(put("1-1", "1-1", "2-2"))).toEqual(boxes([]));
        }
      }
    }
  });
});

describe("the panel's room", () => {
  test("holds a fork's height on a phone and on an iPad, with the line of what a tap says", () => {
    expect(layout(named(fork), 298, "en").height + 30).toBeLessThanOrEqual(340);
    expect(layout(named(fork), 630, "en").height + 34).toBeLessThanOrEqual(470);
    expect(layout(named("views-5-floor-of-four"), 298, "en").height + 30).toBeLessThanOrEqual(400);
    expect(layout(named("views-5-floor-of-four"), 630, "en").height + 34).toBeLessThanOrEqual(510);
  });
});

describe("a tap on a place", () => {
  const scene = named(fork);
  const l = layout(scene, 298, "en");
  const target = (id: string) => targets(scene, l).find((t) => t.id === id) as never;

  test("puts a cube on it, and takes one off while the button for it is pressed", () => {
    expect(tapOn(scene, target("place-2-1"), null)).toEqual({
      move: { put: "place-2-1" },
      square: null,
    });
    expect(tapOn(scene, target(offPart), null)).toEqual({ square: offPart, said: "off" });
    expect(tapOn(scene, target("place-2-1"), offPart)).toEqual({
      move: { remove: "place-2-1" },
      square: offPart,
    });
    expect(tapOn(scene, target(offPart), offPart)).toEqual({ square: null });
    // A card is chosen either way.
    expect(tapOn(scene, target("box-6"), offPart)).toEqual({
      move: { choose: "6" },
      square: offPart,
    });
  });

  test("is told from its neighbour's by where it falls, and says why it plays nothing", () => {
    const { box } = target(placePart(2, 1)) as { box: { x: number; y: number } };
    const at = { x: box.x + 2, y: box.y + 2 };
    const made = tap(scene, l, at, at, null);
    expect(made?.move).toEqual({ put: "place-3-2" });
    expect(tapRefused(made as never, "too-high")).toBe(true);
    expect(tapRefused({ square: offPart, said: "off" }, null)).toBe(false);
  });

  test("shows the button pressed", () => {
    const { part, looks } = panelAfter(fork, [], { pressed: offPart });
    expect(part(offPart)).toMatchObject({ label: "Take a cube off", look: "chosen" });
    expect(looks("pressed")).toBe(2);
  });
});

describe("the answer", () => {
  test("is the heights of the fewest, of the most or of a building that gives the views", () => {
    const heights = (name: string) => {
      const showing = answerShown(named(name)) as Showing;
      return {
        things: showing.things,
        cubes: Object.values(showing.plan).reduce((sum, n) => sum + n, 0),
        drawn: panelAfter(name, [], { showing }).looks("plan-answer"),
      };
    };
    expect(heights(fork)).toEqual({ things: ["box-6"], cubes: 6, drawn: 9 });
    expect(heights("views-5-fork-most")).toEqual({ things: ["box-14"], cubes: 14, drawn: 9 });
    expect(heights("views-5-three-views-built")).toMatchObject({ things: [], drawn: 6 });
  });
});
