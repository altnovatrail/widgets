// The braces of a line on the stage: over a row the shorter runs lower and each clear of the
// others' words, the row moved down for them; inside a ring along its arc; each a part with its
// words, hidden by a step in its room, and marked by a frame.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import type { Box } from "../frame.ts";
import { BRACE, type BraceLaid } from "./braces.ts";
import { layout } from "./layout.ts";
import { braceLabel, bracesOf, picture, raised, stageParts } from "./picture.ts";
import { stageMarks } from "./showing.ts";

const PHONE = 298;
const WIDE = 630;

const scene = (input: unknown): Scene => {
  const read = line.read(input);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const vector = (name: string): Scene =>
  scene(
    (
      JSON.parse(
        readFileSync(new URL(`../../kinds/line/vectors/${name}.json`, import.meta.url), "utf8"),
      ) as { scene: unknown }
    ).scene,
  );
const laid = (s: Scene, width: number) => {
  const shown = picture(s, line.start(s));
  const l = layout(s.line, width, raised(shown));
  return { shown, l, braces: l.braces ?? [] };
};
const byId = (braces: readonly BraceLaid[]) =>
  Object.fromEntries(braces.map((brace) => [brace.id, brace]));
const apart = (a: Box, b: Box) =>
  a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;

describe("the braces over a row", () => {
  test("end at their places, the shorter run lower, over the tops of the row's things", () => {
    for (const width of [PHONE, WIDE]) {
      const { l, braces } = laid(vector("posts-and-gaps-3-key"), width);
      const { "brace-1-5": given, "brace-1-12": asked } = byId(braces) as Record<string, BraceLaid>;
      if (given === undefined || asked === undefined) throw new Error("two braces");
      const x = (place: number) => l.spots[place - 1]?.at.x ?? 0;
      expect(given.box.x).toBeCloseTo(x(1) + BRACE.inset);
      expect(given.box.x + given.box.width).toBeCloseTo(x(5) - BRACE.inset);
      expect(asked.box.y + asked.box.height).toBeLessThan(given.box.y + given.box.height);
      expect(given.box.y + given.box.height).toBeLessThan((l.spots[0]?.at.y ?? 0) - l.thing / 2);
      expect(Math.min(...braces.map((brace) => brace.box.y))).toBeGreaterThanOrEqual(0);
      expect([given.text.text, given.asked]).toEqual(["36 m", false]);
      expect([asked.text.text, asked.asked]).toEqual(["?", true]);
      // The longer brace's right end stands over no other, so a line leads it down.
      expect(given.leaders).toEqual([]);
      expect(asked.leaders).toHaveLength(1);
    }
  });

  test("keep their words clear of one another on every vector, on the stage", () => {
    for (const name of [
      "posts-and-gaps-3-key",
      "posts-and-gaps-3-flags-third-to-seventh",
      "posts-and-gaps-3-three-braces",
      "posts-and-gaps-3-pond-other-way",
      "posts-and-gaps-3-pond-fence",
    ]) {
      for (const width of [PHONE, WIDE]) {
        const { l, braces } = laid(vector(name), width);
        expect(braces.length).toBeGreaterThan(0);
        braces.forEach((brace, i) => {
          expect(brace.box.x, name).toBeGreaterThanOrEqual(0);
          expect(brace.box.x + brace.box.width, name).toBeLessThanOrEqual(width);
          expect(brace.box.y + brace.box.height, name).toBeLessThanOrEqual(l.height);
          for (const other of braces.slice(i + 1)) {
            expect(apart(brace.box, other.box), `${name} ${width}`).toBe(true);
          }
        });
      }
    }
  });

  test("move the row down by their room, and words wider than their run past it on the stage", () => {
    const close = (braces: unknown) =>
      scene({
        line: { places: 20, first: 1, posts: [1, 2, 3], shown: [], ...(braces as object) },
        operations: {},
      });
    const bare = layout(close({}).line, PHONE);
    const runs = [
      { from: 1, to: 2, worth: 100 },
      { from: 2, to: 3, worth: 100 },
    ];
    const l = layout(close({ braces: { unit: "steps", runs } }).line, PHONE);
    expect(l.height).toBeGreaterThan(bare.height);
    expect(l.height - bare.height).toBeCloseTo(
      (l.spots[0]?.at.y ?? 0) - (bare.spots[0]?.at.y ?? 0),
    );
    const [one, two] = l.braces ?? [];
    if (one === undefined || two === undefined) throw new Error("two braces");
    expect(one.box.x).toBeGreaterThanOrEqual(0);
    expect(one.box.y).toBeGreaterThan(two.box.y);
  });
});

describe("the braces inside a ring", () => {
  test("lie within its numbers, the two ways between two places on one level", () => {
    for (const width of [PHONE, WIDE]) {
      const { l, braces } = laid(vector("posts-and-gaps-3-pond-other-way"), width);
      expect(braces.map((brace) => brace.id)).toHaveLength(2);
      for (const { text, path } of braces) {
        expect(Math.hypot(text.at.x - l.centre.x, text.at.y - l.centre.y)).toBeLessThan(l.radius);
        expect(path).toMatch(/^M .* A .* Q /);
      }
      const radii = braces.map((brace) => / A ([\d.]+) /.exec(brace.path)?.[1]);
      expect(radii[0]).toBe(radii[1]);
    }
  });

  test("go a level nearer the middle where their runs overlap, and leave the whole way round open", () => {
    const ring = scene({
      line: {
        places: 8,
        first: 1,
        closed: true,
        numbers: "none",
        braces: {
          runs: [
            { from: 1, to: 1, worth: 40 },
            { from: 1, to: 4, worth: 15 },
          ],
        },
      },
      operations: {},
    });
    const { shown, l, braces } = laid(ring, WIDE);
    const radius = (brace: BraceLaid | undefined) =>
      Number(/ A ([\d.]+) /.exec(brace?.path ?? "")?.[1]);
    const { "brace-1-1": whole, "brace-1-4": part } = byId(braces);
    expect(radius(whole)).toBeLessThan(radius(part));
    expect(whole?.path).toMatch(/ 0 1 1 /);
    expect(bracesOf(shown, l).map((brace) => braceLabel(shown, brace, "en"))).toEqual([
      "The whole way round from place 1: 40",
      "From place 1 to place 4: 15",
    ]);
    expect(braceLabel(shown, bracesOf(shown, l)[0] as BraceLaid, "ru")).toBe(
      "Весь круг от места 1: 40",
    );
  });
});

describe("the words inside a ring", () => {
  const ring = (places: number, unit: string, runs: unknown, more: object = {}) =>
    scene({
      line: { places, first: 1, closed: true, braces: { unit, runs }, ...more },
      operations: {},
    });
  const arcOf = (brace: BraceLaid) => Number(/ A ([\d.]+) /.exec(brace.path)?.[1]);
  /** How near a box comes to a point, 0 where it holds it. */
  const near = (box: Box, p: { x: number; y: number }) =>
    Math.hypot(
      Math.max(box.x - p.x, 0, p.x - box.x - box.width),
      Math.max(box.y - p.y, 0, p.y - box.y - box.height),
    );

  test("keep off the arc of a brace nearer the middle, beside a wide unit too", () => {
    for (const width of [PHONE, WIDE]) {
      const { l, braces } = laid(
        ring(8, "m", [
          { from: 1, to: 5, worth: 120 },
          { from: 1, to: 1, worth: "?" },
        ]),
        width,
      );
      const { "brace-1-5": outer, "brace-1-1": inner } = byId(braces);
      if (outer === undefined || inner === undefined) throw new Error("two braces");
      expect(near(outer.box, l.centre), String(width)).toBeGreaterThan(arcOf(inner) + BRACE.depth);
      expect(arcOf(inner)).toBeLessThan(arcOf(outer));
      expect(apart(outer.box, inner.box)).toBe(true);
    }
  });

  test("keep off each other on opposite sides, and within their arcs", () => {
    const things = { a: { picture: "rock" } };
    const holds = Array(14).fill("a");
    for (const [unit, worth] of [
      ["m", 140],
      ["min", 210],
    ] as const) {
      for (const width of [PHONE, WIDE]) {
        const { l, braces } = laid(
          ring(
            14,
            unit,
            [
              { from: 1, to: 8, worth },
              { from: 8, to: 1, worth },
            ],
            { things, holds },
          ),
          width,
        );
        const [one, two] = braces;
        if (one === undefined || two === undefined) throw new Error("two braces");
        expect(apart(one.box, two.box), `${unit} ${width}`).toBe(true);
        for (const { box } of [one, two]) {
          for (const x of [box.x, box.x + box.width]) {
            for (const y of [box.y, box.y + box.height]) {
              expect(Math.hypot(x - l.centre.x, y - l.centre.y)).toBeLessThan(arcOf(one));
            }
          }
        }
      }
    }
  });
});

describe("a brace as a part", () => {
  const road = vector("posts-and-gaps-3-key");
  const { shown, l } = laid(road, WIDE);

  test("carries its run and its words, and is marked by a frame", () => {
    const part = stageParts(shown, l, "ru").find(({ id }) => id === "brace-1-5");
    expect(part?.label).toBe("От места 1 до места 5: 36 m");
    expect(stageMarks(shown, l, [{ id: "brace-1-5", kind: "lesson" }])).toEqual([
      { kind: "lesson", outline: expect.any(String) },
    ]);
  });

  test("is hidden by a step with its room kept", () => {
    const step = picture(road, line.start(road), ["brace-1-12"]);
    expect(bracesOf(step, l).map((brace) => brace.id)).toEqual(["brace-1-5"]);
    expect(stageParts(step, l, "en").map(({ id }) => id)).not.toContain("brace-1-12");
  });
});
