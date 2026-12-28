// Grade 5's lesson of lines by their two ends on its scene vectors, by the lesson's brief: the Key's
// numbers have two drawings and no more, so the line its view lays leaves one, and the states its
// words answer are none of them; the options of the Fork lay as many lines at each child as their
// words say; and the four tasks of a child's own take no tap and have the keys of their topic.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { countsOf, linesOf } from "../../kinds/dots/degrees.ts";
import { dots } from "../../kinds/dots/index.ts";
import type { Move, Scene, State } from "../../kinds/dots/kind.ts";
import { parts } from "../../kinds/dots/parts.ts";
import { targets } from "./gesture.ts";
import { layout } from "./layout.ts";
import { jsonOf, PANEL, sceneOf, WIDTHS } from "./vectors.fixture.ts";

const named = (name: string): Scene => sceneOf(jsonOf(`paths-5-${name}`));
const keyOf = (name: string): unknown => {
  const proof = proofJson(prove(dots, jsonOf(`paths-5-${name}`) as Json, "0"));
  return "key" in proof ? proof.key : proof;
};
const ends = (lines: string) =>
  lines.split(" ").map((two): [string, string] => [two[0] as string, two[1] as string]);
const joined = (scene: Scene, lines: string): State => {
  let state = dots.start(scene);
  for (const link of lines === "" ? [] : ends(lines)) {
    const played = dots.play(scene, state, { link }, { version: 0, seed: "0" });
    if (!played.ok) throw new Error(played.reason);
    state = played.state;
  }
  return state;
};
/** Every state of the scene whose lines give each child their number, as the letters of its lines. */
const drawings = (scene: Scene, count: number): string[] => {
  const lines = linesOf(count);
  return Array.from({ length: 2 ** lines.length }, (_, set) =>
    lines.filter((_line, i) => Math.floor(set / 2 ** i) % 2 === 1),
  )
    .filter((links) => dots.meets(scene, { ...dots.start(scene), links }))
    .map((links) => links.map((line) => line.replace(/seg:|-/g, "")).join(" "));
};

const DRAWN = "AB AC AD AE BC BD CE";
const OTHER = "AB AC AD AE BC BE CD";

describe("the lines a child draws", () => {
  test("of the Key have two right drawings, the line laid already in one of them", () => {
    const scene = named("key-drawn");
    expect(drawings(scene, 5).sort()).toEqual([DRAWN, OTHER].sort());
    expect(joined(scene, `BD ${DRAWN.replace(" BD", "")}`)).toEqual(joined(scene, DRAWN));
    // As the step tells who found the other drawing.
    expect(joined(scene, `${OTHER} BE CD BD CE`)).toEqual(joined(scene, DRAWN));
  });

  test("of the Key are no goal where the step's words answer a drawing unfinished", () => {
    const scene = named("key-drawn");
    const all = DRAWN.split(" ");
    const wrong = [
      "BD",
      "AB AC AD AE BD",
      ...all.map((line) => all.filter((one) => one !== line).join(" ")),
    ];
    expect(new Set(wrong).size).toBe(9);
    for (const lines of wrong) expect(dots.meets(scene, joined(scene, lines)), lines).toBe(false);
  });

  test("of the Box have one drawing, which one line or two fall short of", () => {
    const scene = named("box");
    expect(drawings(scene, 3)).toEqual(["AB AC BC"]);
    for (const lines of ["", "AB", "AC", "BC", "AB AC", "AB BC", "AC BC"]) {
      expect(dots.meets(scene, joined(scene, lines)), lines).toBe(false);
    }
  });
});

describe("the options of the Fork", () => {
  const square = "AB BC CD DE EF FG GH AH AE BF CG DH";
  const all = (count: number) => linesOf(count).map((line) => line.replace(/seg:|-/g, ""));
  test.each([
    ["fork", 7, "AB BC CD DE EF FG AG AD BE CF", 10, [3, 3, 3, 3, 3, 3, 2]],
    ["fork", 7, all(7).join(" "), 21, [6, 6, 6, 6, 6, 6, 6]],
    ["fork-eight", 8, square, 12, [3, 3, 3, 3, 3, 3, 3, 3]],
    [
      "fork-eight",
      8,
      all(8)
        .filter((line) => !["AE", "BF", "CG", "DH"].includes(line))
        .join(" "),
      24,
      [6, 6, 6, 6, 6, 6, 6, 6],
    ],
  ])("of %s, %i children, lay %s: %i lines", (name, count, lines, many, at) => {
    const scene = named(name);
    const move: Move = { suppose: { links: ends(lines) } };
    const played = dots.play(scene, dots.start(scene), move, { version: 0, seed: "0" });
    if (!played.ok) throw new Error(played.reason);
    expect(dots.meets(scene, played.state)).toBe(false);
    const links = linesOf(count).filter((line) => lines.includes(line.replace(/seg:|-/g, "")));
    expect(links).toHaveLength(many);
    expect(countsOf(count, links)).toEqual(at);
  });
});

test.each([
  ["riddle", 3, "ABC"],
  ["key-sum", 7, "ABCDE"],
  ["key-drawn", 7, "ABCDE"],
  ["key-never", "unreachable", "ABCDE"],
  ["fork", "unreachable", "ABCDEFG"],
  ["fork-eight", 12, "ABCDEFGH"],
  ["box", 3, "ABC"],
])("%s has the key %j and the points its steps name", (name, key, points) => {
  expect(keyOf(name)).toEqual(key);
  const there = parts(named(name)).map(({ id }) => id);
  expect(there).toEqual(expect.arrayContaining([...points].map((point) => `point:${point}`)));
  expect(there.includes("box")).toBe(name === "riddle");
});

test("the Key's children stand in one place on every step, and no scene passes its stage's room", () => {
  for (const width of WIDTHS) {
    const places = ["key-sum", "key-drawn", "key-never"].map((name) =>
      layout(named(name), width).ring?.points.map(({ at }) => ({ ...at })),
    );
    expect(places[1]).toEqual(places[0]);
    expect(places[2]).toEqual(places[0]);
  }
  expect(layout(named("riddle"), PANEL).height).toBeLessThan(240);
  for (const name of ["key-sum", "key-drawn", "key-never", "fork", "fork-eight", "box"]) {
    expect(layout(named(name), PANEL).height, name).toBeLessThan(240);
  }
});

test.each([
  ["globe-of-sticks-and-clay", 24],
  ["airline-with-a-big-airport", 23],
  ["shining-star-of-glass-tubes", 3],
  ["cables-of-the-eighth-robot", 5],
])("the child's own %s has the key %j, no row and no tap", (name, answer) => {
  const scene = named(name);
  expect(keyOf(name)).toEqual(answer);
  expect(dots.start(scene)).toEqual({});
  for (const width of WIDTHS) {
    const laid = layout(scene, width);
    expect(laid.box).toBeNull();
    expect(targets(scene, laid, null, [])).toEqual([]);
  }
});
