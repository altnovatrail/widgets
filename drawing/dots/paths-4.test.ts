// Grade 4's lesson of the figure in one stroke on its scene vectors, by the lesson's brief: the
// mistakes its words name are the ones a stroke makes — every stroke of the Key begun at a point of
// an odd number of lines draws the figure whichever way it turns and no other does, and in the last
// stage one begun at a foot may come to the other too soon —; the options of the Fork stop where
// their words say, laid beside no stroke of the child's; the points a step rings or hints at are
// parts; and the four tasks of a child's own take no tap and have the keys of their topic.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { dots } from "../../kinds/dots/index.ts";
import type { Move, Scene, State } from "../../kinds/dots/kind.ts";
import { parts } from "../../kinds/dots/parts.ts";
import {
  type Drawn,
  drawTo,
  isWhole,
  oddPoints,
  strokeThrough,
  undrawnYet,
} from "../../kinds/dots/stroke.ts";
import { targets } from "./gesture.ts";
import { layout } from "./layout.ts";
import { jsonOf, sceneOf, WIDTHS } from "./vectors.fixture.ts";

const named = (name: string): Scene => sceneOf(jsonOf(`paths-4-${name}`));
const keyOf = (name: string): unknown => {
  const proof = proofJson(prove(dots, jsonOf(`paths-4-${name}`) as Json, "0"));
  return "key" in proof ? proof.key : proof;
};
const playedFrom = (scene: Scene, state: State, move: Move): State => {
  const played = dots.play(scene, state, move, { version: 0, seed: "0" });
  if (!played.ok) throw new Error(played.reason);
  return played.state;
};

/**
 * The states a stroke stops at with lines left and none to go on by, each with the points such a
 * stroke began at; and the points one that draws the whole figure began at.
 */
function strokesOf({ drawing }: Scene) {
  const names = drawing.points.map(({ name }) => name);
  const stuck = new Map<string, Set<string>>();
  const whole = new Set<string>();
  for (const first of names) {
    const seen = new Set<string>();
    const go = (drawn: Drawn): void => {
      const key = JSON.stringify(drawn);
      if (seen.has(key)) return;
      seen.add(key);
      if (isWhole(drawing, drawn)) {
        whole.add(first);
        return;
      }
      const next = names.flatMap((name) => {
        const led = drawTo(drawing, drawn, name);
        return typeof led === "string" ? [] : [led];
      });
      if (next.length === 0) stuck.set(key, (stuck.get(key) ?? new Set()).add(first));
      for (const one of next) go(one);
    };
    go(drawTo(drawing, undrawnYet, first) as Drawn);
  }
  return { stuck: [...stuck.values()].map((from) => [...from].sort().join("")), whole };
}

describe("the strokes a child may draw", () => {
  test("of the Key are stuck only where they began at a point of an even number of lines", () => {
    const scene = named("key");
    const { stuck, whole } = strokesOf(scene);
    expect([...whole]).toEqual(oddPoints(scene.drawing));
    expect([...whole]).toEqual(["B", "E"]);
    expect(stuck).toHaveLength(16);
    for (const from of stuck) expect(from).toMatch(/^[ACDF]+$/);
  });

  test("of the house may come to the other foot too soon, and are else stuck by their start", () => {
    const scene = named("box");
    const { stuck, whole } = strokesOf(scene);
    expect([...whole]).toEqual(["A", "E"]);
    const rightly = stuck.filter((from) => /[AE]/.test(from));
    expect([stuck.length, rightly.length]).toEqual([42, 6]);
    // No state is both, so each has words of its own.
    for (const from of rightly) expect(from).toMatch(/^[AE]+$/);
  });

  test("leave the child who began right one more way to go in the Key, whatever is drawn", () => {
    const scene = named("key");
    let state = dots.start(scene);
    for (const point of "EBAFED") state = playedFrom(scene, state, { draw: point });
    expect(state).toMatchObject({ pencil: "D" });
    for (const point of "CB") state = playedFrom(scene, state, { draw: point });
    expect(dots.meets(scene, state)).toBe(true);
    expect(state).toHaveProperty("pencil", null);
  });
});

describe("the options of the Fork", () => {
  test.each([
    ["fork", "ABCDEFA", "A", ["seg:B-E"]],
    ["fork", "AFEBCDE", "E", ["seg:A-B"]],
    ["fork-look", "ABCDAC", "C", ["seg:B-D"]],
  ])("of %s stop, by %s, at %s with a line left", (name, stroke, at, left) => {
    const scene = named(name);
    const drawn = strokeThrough(scene.drawing, [...stroke]) as Drawn;
    expect(drawn.pencil).toBe(at);
    const lines = parts(scene).flatMap(({ id }) => (id.startsWith("seg:") ? [id] : []));
    expect(lines.filter((id) => !drawn.lines.includes(id))).toEqual(left);
    const laid = playedFrom(scene, dots.start(scene), { suppose: { stroke: [...stroke] } });
    expect(dots.meets(scene, laid)).toBe(false);
    // An option is picked in the tutor's panel: no point here takes a tap.
    for (const width of WIDTHS) {
      expect(targets(scene, layout(scene, width), null, [])).toEqual([]);
    }
  });
});

test.each([
  ["riddle", 1, "ACE"],
  ["key", 7, "ABCDEF"],
  ["fork", ["point:B", "point:E"], "BE"],
  ["fork-look", 2, "A"],
  ["box", 8, "ABCDE"],
])("%s has the key %j and the points its steps name", (name, key, points) => {
  expect(keyOf(name)).toEqual(key);
  const there = parts(named(name)).map(({ id }) => id);
  expect(there).toEqual(expect.arrayContaining([...points].map((point) => `point:${point}`)));
  expect(there.includes("box")).toBe(name === "riddle");
});

test("the Riddle and the last stage lay one house, no higher than its last question has room for", () => {
  const [riddle, box] = [jsonOf("paths-4-riddle"), jsonOf("paths-4-box")];
  expect([box.points, box.lines]).toEqual([riddle.points, riddle.lines]);
  expect(jsonOf("paths-4-fork").lines).toEqual(jsonOf("paths-4-key").lines);
  expect(layout(named("box"), WIDTHS[0]).height).toBeLessThan(180);
});

test.each([
  ["red-beads-on-straws", 4],
  ["long-row-of-dominoes", ["point:D", "point:E"]],
  ["one-more-bridge", ["point:B", "point:F"]],
  ["wheel-of-wool", 3],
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
