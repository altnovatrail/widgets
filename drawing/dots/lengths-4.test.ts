// The fourth year's topics of `dots` on the panel, on their scene vectors: a side of a figure drawn
// to scale said by the short ones, by a tap on its number's place or on its band and one on a
// number, each place a finger's and clear of the others at every width; the part's tint; the
// rectangles inside a figure with their lengths, a path's strips and its width, the squares of the
// unit; the outer rectangle an option reckons with; two sticks moved; and what the tutor's answer
// lays of each.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { dots } from "../../kinds/dots/index.ts";
import type { Move, Scene, State } from "../../kinds/dots/kind.ts";
import type { Box } from "../frame.ts";
import type { Language } from "../line/text.ts";
import { movedParts, refusalWords, tap, tapSaid, targets } from "./gesture.ts";
import { layout } from "./layout.ts";
import { heldOf, shownParts, stateLaid } from "./showing.ts";
import { type Showing, shownLaid } from "./shown.ts";
import { answerOf, moveShown } from "./stickShown.ts";
import { refusal, said } from "./text.ts";
import { allVectors, jsonOf, overlap, PANEL, sceneOf, WIDTHS } from "./vectors.fixture.ts";

const named = (name: string): Scene => sceneOf(jsonOf(name));
const unasked = () => {
  throw new Error("the solver is asked");
};
const middle = ({ x, y, width, height }: Box) => ({ x: x + width / 2, y: y + height / 2 });
const inside = (inner: Box, outer: Box) =>
  inner.x >= outer.x &&
  inner.y >= outer.y &&
  inner.x + inner.width <= outer.x + outer.width &&
  inner.y + inner.height <= outer.y + outer.height;

function stateOf(scene: Scene, ...moves: readonly Move[]): State {
  let state = dots.start(scene);
  for (const move of moves) {
    const played = dots.play(scene, state, move, { version: 0, seed: "0" });
    if (!played.ok) throw new Error(played.reason);
    state = played.state;
  }
  return state;
}

/** The parts of a scene at a state and what they say, those that say nothing left out. */
function looks(scene: Scene, state: State, lang: Language, chosen?: string, showing?: Showing) {
  const l = layout(scene, PANEL);
  const held = heldOf(scene, state);
  const laid = stateLaid(l, held, chosen);
  const told = showing === undefined ? undefined : shownLaid(l, laid.height, showing);
  return Object.fromEntries(
    shownParts(l, held, laid, lang, told)
      .filter((part) => part.look !== "")
      .map((part) => [part.id, part.look]),
  );
}

const answer = (scene: Scene, state = dots.start(scene)): Showing => {
  const showing = answerOf(scene, state, unasked);
  if (typeof showing === "string") throw new Error(showing);
  return showing;
};

describe("a side said by the short ones", () => {
  const measuring = allVectors.filter(({ scene }) => scene.plays.has("measure"));

  test("has a place a finger holds at every width, clear of every other's and in the panel", {
    timeout: 60_000,
  }, () => {
    expect(measuring.length).toBeGreaterThanOrEqual(3);
    for (const { file, scene } of measuring) {
      for (const width of [...WIDTHS, 1024]) {
        const l = layout(scene, width);
        const places = l.plane?.within.measures ?? [];
        expect([...(l.plane?.taps ?? [])], file).toEqual(["measure"]);
        for (const [i, { box, id }] of places.entries()) {
          const at = `${file} ${width} ${id}`;
          expect(Math.min(box.width, box.height), at).toBeGreaterThanOrEqual(24);
          expect(inside(box, { x: 0, y: 0, width, height: l.height }), at).toBe(true);
          for (const other of places.slice(i + 1)) expect(overlap(box, other.box), at).toBe(false);
        }
      }
    }
  });

  const scene = named("lengths-4-key");
  const l = layout(scene, PANEL);
  const at = (lifted?: string) => targets(scene, l, null, [], lifted);
  const tapped = (list: ReturnType<typeof targets>, box: Box | undefined) => {
    const p = middle(box as Box);
    return tap(list, p, p);
  };
  const place = (id: string) => l.plane?.within.measures.find((one) => one.id === id)?.box;
  const number = (n: number) => l.items.find((item) => item.thing === n)?.box;

  test("is chosen by its number's place or by its band, and a number then says it", () => {
    for (const id of ["side-1", "inner-1", "side-7", "side-8"]) {
      expect(tapped(at(), place(id))).toMatchObject({ id, lift: id });
      expect(tapped(at(id), number(3))).toMatchObject({
        id: "box-3",
        move: { measure: { side: id, shorts: 3 } },
      });
    }
    const box = place("side-8") as Box;
    // The side's band, between its number's place and its corner.
    const low = { x: box.x + box.width / 2, y: box.y + box.height + 12 };
    expect(tap(at(), low, low)).toMatchObject({ id: "side-8", lift: "side-8" });
  });

  test("is asked for first, and a side the part has not says so", () => {
    expect(tapped(at(), number(3))).toMatchObject({ id: "box-3", refused: "side-first" });
    const other = l.plane?.edges.find((edge) => edge.number === 2)?.box;
    expect(tapped(at(), other)).toMatchObject({ id: "side-2", refused: "not-in-part" });
    for (const lang of ["en", "ru"] as const) {
      expect(refusalWords(scene, l, lang)).toEqual([
        said(lang).sideFirst,
        said(lang).notInPart,
        refusal("not-a-move", lang),
      ]);
    }
    const alone = named("lengths-4-no-part");
    expect(refusalWords(alone, layout(alone, PANEL), "en")).not.toContain(said("en").notInPart);
  });

  test("names a side inside a figure that names no part as inside it", () => {
    const { part: _, ...plane } = jsonOf("lengths-4-key").plane as { part: unknown };
    const { goal: __, ...rest } = jsonOf("lengths-4-key");
    const whole = sceneOf({ ...rest, plane });
    const laid = layout(whole, PANEL);
    const inner = laid.plane?.inner[0]?.box;
    expect(tapped(targets(whole, laid, null), inner)).toMatchObject({ refused: "inside" });
  });

  test("says its number in words, and a tap of a number says the side it went on", () => {
    const move: Move = { measure: { side: "inner-1", shorts: 3 } };
    const state = stateOf(scene, move);
    expect(looks(scene, state, "en")).toMatchObject({ "inner-1": "short sides: 3" });
    expect(looks(scene, state, "ru")).toMatchObject({ "inner-1": "коротких сторон: 3" });
    expect(movedParts({ move })).toEqual(["inner-1", "box-3"]);
    const parts = shownParts(l, heldOf(scene, state), stateLaid(l, heldOf(scene, state)), "en");
    const target = { id: "box-3", box: number(3) as Box, move };
    expect(tapSaid(target, parts, undefined, "en")).toBe("Side inside 1, short sides: 3");
  });

  test("lays its number in its place, the place dashed till then and marked as it is chosen", () => {
    const state = stateOf(scene, { measure: { side: "side-1", shorts: 1 } });
    const laid = stateLaid(l, heldOf(scene, state), "side-7");
    const places = laid.lengths.filter((one) => one.look.startsWith("place-length"));
    expect(places.map((one) => one.look)).toEqual([
      "place-length written-in",
      "place-length",
      "place-length chosen",
      "place-length",
    ]);
  });

  test("is shown by the tutor's answer beside every other, and no number of the row is framed", () => {
    const showing = answer(scene);
    expect(showing).toMatchObject({ framed: null, shorts: [1, 3, 1, 3], lengths: [] });
    const told = shownLaid(l, l.height, showing);
    const words = told.over.filter((one) => one.look === "told");
    expect(words.map((one) => (one.el === "text" ? one.text : ""))).toEqual(["1", "3", "1", "3"]);
    expect(looks(scene, dots.start(scene), "en", undefined, showing)).toMatchObject({
      "side-8": expect.stringContaining("short sides: 3"),
    });
  });
});

describe("a part of a figure", () => {
  test("is a part of the panel by its own shape, tinted under the figure's lines", () => {
    const l = layout(named("lengths-4-lying-tile"), PANEL);
    const { corners } = l.plane as NonNullable<typeof l.plane>;
    const part = shownParts(
      l,
      heldOf(named("lengths-4-lying-tile"), {} as State),
      stateLaid(l, heldOf(named("lengths-4-lying-tile"), {} as State)),
      "ru",
    ).find((one) => one.id === "part");
    expect(part).toMatchObject({ label: "Часть", look: "" });
    expect(part?.box).toMatchObject({ x: corners[0]?.x, y: corners[0]?.y });
    const order = l.figures.map((one) => one.look);
    expect(order.indexOf("part")).toBeLessThan(order.indexOf("plane"));
  });

  test("has its way round answered by one side of each length, as every length is drawn", () => {
    const showing = answer(named("lengths-4-whole-by-a-part"));
    expect(showing).toMatchObject({ framed: 84 });
    expect(showing.lengths).toEqual([
      { side: 1, length: 7 },
      { side: 4, length: 21 },
    ]);
    expect(answer(named("lengths-4-whole-by-a-side")).lengths).toEqual([{ side: 1, length: 6 }]);
  });
});

describe("what lies inside a figure", () => {
  const areas = allVectors.filter(({ file }) => file.startsWith("area-4-"));

  test("keeps its lengths in its rectangle at every width, clear of one another", {
    timeout: 60_000,
  }, () => {
    expect(areas.length).toBeGreaterThanOrEqual(10);
    for (const { file, scene } of areas) {
      for (const width of [...WIDTHS, 1024]) {
        for (const one of layout(scene, width).plane?.within.inside ?? []) {
          const at = `${file} ${width} ${one.id}`;
          const boxes = Object.values(one.lengths).map(({ box }) => box);
          for (const box of boxes) expect(inside(box, one.box), at).toBe(true);
          const [a, b] = boxes;
          if (a !== undefined && b !== undefined) expect(overlap(a, b), at).toBe(false);
        }
      }
    }
  });

  test("keeps them there on the smallest rectangle the reading takes, on a phone", () => {
    for (const [across, down, long, high] of [
      [12, 8, 3, 3],
      [8, 12, 3, 3],
      [12, 12, 3, 3],
      [6, 4, 2, 2],
    ] as const) {
      for (const boxed of [true, false]) {
        const scene = sceneOf({
          plane: {
            corners: [
              [0, 0],
              [across, 0],
              [across, down],
              [0, down],
            ],
            sides: [{ length: 90 }, { length: 80 }, {}, {}],
            unit: "m",
            inside: [{ from: [1, 1], to: [1 + long, 1 + high], across: 2, down: 5 }],
          },
          ...(boxed ? { box: [10, 7190], operations: { choose: {} } } : {}),
          goal: { area: { of: "between" } },
        });
        const [one] = layout(scene, PANEL).plane?.within.inside ?? [];
        for (const { box } of Object.values(one?.lengths ?? {})) {
          expect(inside(box, one?.box as Box), `${across} ${down} ${boxed}`).toBe(true);
        }
      }
    }
  });

  test("leaves a path's strips, which share nothing, hold its width's words and, over a row, a finger", {
    timeout: 60_000,
  }, () => {
    const thinnest = sceneOf({
      plane: {
        corners: [
          [0, 0],
          [9, 0],
          [9, 7],
          [0, 7],
        ],
        sides: [{}, {}, {}, {}],
        inside: [{ from: [1, 1], to: [8, 6], across: 7, down: 5 }],
        path: 1,
      },
      box: [28, 35],
      operations: { choose: {} },
      goal: { area: { of: "between" } },
    });
    for (const { file, scene } of [...areas, { file: "the thinnest", scene: thinnest }]) {
      for (const width of [...WIDTHS, 1024]) {
        const { within } = layout(scene, width).plane ?? {};
        const strips = within?.path?.strips.map(({ box }) => box) ?? [];
        const least = scene.box.length > 0 ? 24 : 20;
        for (const [i, a] of strips.entries()) {
          const thin = Math.min(a.width, a.height);
          expect(thin + 0.01, `${file} ${width}`).toBeGreaterThanOrEqual(least);
          for (const b of strips.slice(i + 1)) expect(overlap(a, b), file).toBe(false);
        }
      }
    }
  });

  test("says its lengths and the path's width in both languages", () => {
    const scene = named("dots-suppose-outer");
    const start = dots.start(scene);
    expect(looks(scene, start, "ru")).toMatchObject({
      "inside-1": "вбок 7 м, вниз 4 м",
      "path-top": "1 м",
    });
    const labels = shownParts(
      layout(scene, PANEL),
      heldOf(scene, start),
      stateLaid(layout(scene, PANEL), heldOf(scene, start)),
      "en",
    )
      .filter(({ id }) => /^(inside|path)-/.test(id))
      .map(({ label }) => label);
    expect(labels).toEqual([
      "Rectangle inside 1",
      "Path: top",
      "Path: right",
      "Path: bottom",
      "Path: left",
    ]);
  });

  test("is told by the tutor where the picture leaves its lengths blank", () => {
    const pool = named("area-4-pool");
    const showing = answer(pool);
    expect(showing).toMatchObject({ inside: true, lengths: [] });
    const told = shownLaid(layout(pool, PANEL), 0, showing).over;
    const words = told.flatMap((one) => (one.el === "text" ? [one.text] : []));
    expect(words).toEqual(["20 m", "10 m"]);
    expect(looks(pool, dots.start(pool), "en", undefined, showing)).toMatchObject({
      "inside-1": expect.stringContaining("across 20 m, down 10 m"),
    });
  });

  test("leaves the tutor nothing to lay where every length is given and there is no row", () => {
    const beds = named("area-4-two-beds");
    expect(answerOf(beds, dots.start(beds), unasked)).toBe("no-answer");
  });

  test("lets the outer lengths the path tells stand, one each way", () => {
    expect(answer(named("dots-suppose-outer")).lengths).toEqual([
      { side: 1, length: 9 },
      { side: 2, length: 6 },
    ]);
    expect(answer(named("area-4-key-inside")).lengths).toEqual([]);
  });
});

describe("the outer rectangle an option reckons with", () => {
  const scene = named("dots-suppose-outer");
  const l = layout(scene, PANEL);
  const [edges, bed] = [l.plane?.box as Box, l.plane?.within.inside[0]?.box as Box];
  const outer = (across: number, down: number) => {
    const state = stateOf(scene, { suppose: { outer: [across, down] } });
    const figures = stateLaid(l, heldOf(scene, state)).lengths;
    const box = figures.find((one) => one.look === "outer") as unknown as Box;
    return { box, words: figures.flatMap((one) => (one.el === "text" ? [one.text] : [])) };
  };

  test("is the garden with the path at both ends, and stands off one side with it at one", () => {
    const both = outer(9, 6);
    expect([both.box.x, both.box.y]).toEqual([edges.x, edges.y]);
    expect(both.box.width).toBeCloseTo(edges.width);
    expect(both.box.height).toBeCloseTo(edges.height);
    const one = outer(8, 5);
    expect([one.box.x, one.box.y]).toEqual([bed.x, bed.y]);
    expect(one.box.x + one.box.width).toBeCloseTo(edges.x + edges.width);
    expect(one.box.y + one.box.height).toBeCloseTo(edges.y + edges.height);
    const none = outer(7, 4);
    expect([none.box.width, none.box.height]).toEqual([bed.width, bed.height]);
  });

  test("has its two lengths where the outer ones stand, and says them", () => {
    expect(outer(8, 5).words).toEqual(["8 м", "5 м"]);
    const state = stateOf(scene, { suppose: { outer: [8, 5] } });
    expect(looks(scene, state, "ru").plane).toContain("вбок 8 м, вниз 5 м");
    expect(movedParts({ move: { suppose: { outer: [8, 5] } } })).toEqual(["plane"]);
  });
});

describe("the room of a figure's words", () => {
  const rect = (sides: readonly unknown[]) => ({
    corners: [
      [0, 0],
      [9, 0],
      [9, 6],
      [0, 6],
    ],
    sides,
    inside: [{ from: [1, 1], to: [8, 5], across: 7, down: 4 }],
    path: 1,
  });

  test("lays an option's outer lengths beside whichever side of a way has a place for one", () => {
    const scene = sceneOf({
      plane: rect([{}, {}, { length: 9 }, { length: 6 }]),
      operations: { suppose: {} },
    });
    const state = stateOf(scene, { suppose: { outer: [8, 5] } });
    const { lengths } = stateLaid(layout(scene, PANEL), heldOf(scene, state));
    expect(lengths.flatMap((one) => (one.el === "text" ? [one.text] : []))).toEqual(["8", "5"]);
  });

  test("keeps a place for the side asked, though another is drawn as long and told another length", () => {
    const corners = [
      [0, 0],
      [4, 0],
      [4, 3],
      [8, 3],
      [8, 8],
      [0, 8],
    ];
    const plane = {
      corners,
      sides: [{ length: "?" }, {}, { length: 6 }, {}, { length: 11 }, {}],
      inside: [{ from: [1, 4], to: [4, 7], across: 2, down: 1 }],
    };
    const asked = sceneOf({ plane, goal: { "side-length": {} } });
    expect(answer(asked).lengths).toEqual([{ side: 1, length: 5 }]);
    expect(layout(asked, PANEL).plane?.edges[0]?.label.width).toBeGreaterThan(0);
  });

  test("keeps the height of a figure drawn to scale where the ladybird walks its short sides", () => {
    const scene = sceneOf({
      plane: {
        corners: [
          [0, 0],
          [12, 0],
          [12, 4],
          [4, 4],
          [4, 12],
          [0, 12],
        ],
        sides: [{ length: 12 }, {}, {}, {}, {}, {}],
        scaled: true,
      },
      box: [48, 40],
      operations: { walk: {}, choose: {} },
      goal: { perimeter: {} },
    });
    expect([...(layout(scene, 358).plane?.taps ?? [])]).toEqual(["walk"]);
  });
});

test("the squares of the unit are as many lines as part them, within the figure alone", () => {
  const lines = (name: string) => {
    const sheet = layout(named(name), PANEL).figures.find((one) => one.look === "sheet");
    return sheet?.el === "path" ? sheet.d.split("M").length - 1 : 0;
  };
  // An L 6 by 3 over 11 by 5: each line of the drawing across or down it once.
  expect(lines("area-4-floor-in-an-l")).toBe(10 + 7);
  expect(lines("area-4-key-whole")).toBe(8 + 5);
  expect(lines("area-4-riddle")).toBe(0);
});

describe("two sticks moved", () => {
  const key = named("matchsticks-4-key");
  const first: Move = { move: { from: "s2:upright", to: "s1:upper-left" } };
  const second: Move = { move: { from: "s5:upper-right", to: "s5:upper-left" } };

  test("are both shown from the start, the one left after the other is moved, then none", () => {
    expect(moveShown(key, dots.start(key), unasked)).toMatchObject({
      put: ["s1:upper-left", "s5:upper-left"],
      left: ["s2:upright", "s5:upper-right"],
    });
    expect(moveShown(key, stateOf(key, first), unasked)).toMatchObject({
      put: ["s5:upper-left"],
      left: ["s5:upper-right"],
    });
    expect(moveShown(key, stateOf(key, first, second), unasked)).toBe("no-move");
  });

  test("have their sum framed where the row holds it", () => {
    const fork = named("matchsticks-4-fork");
    expect(answer(fork)).toMatchObject({ framed: "zero" });
    const { key: proved } = proofJson(prove(dots, jsonOf("matchsticks-4-fork") as Json, "0")) as {
      key: Json;
    };
    expect(proved).toEqual(["box-zero"]);
  });

  test("lie over the text as an option moves them, a stick it adds with no place left behind", () => {
    const fork = named("matchsticks-4-fork");
    const move: Move = {
      suppose: {
        sticks: [{ from: "s5:upper-right", to: "s5:upper-left" }, { to: "s5:lower-right" }],
      },
    };
    expect(movedParts({ move })).toEqual(["s5:upper-right", "s5:upper-left", "s5:lower-right"]);
    const l = layout(fork, PANEL);
    const { sticks } = stateLaid(l, heldOf(fork, stateOf(fork, move)));
    const looks = sticks.map((one) => one.look).filter((look) => look.endsWith(" supposed"));
    expect(looks.filter((look) => look.startsWith("stick "))).toHaveLength(2);
    expect(looks.filter((look) => look.startsWith("empty-place"))).toHaveLength(1);
  });
});
