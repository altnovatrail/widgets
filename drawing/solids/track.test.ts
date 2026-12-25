// A die on its track and a tower of dice as the panel lays them: the die within the track's room on
// every square, nothing else moved by a roll; the prints, the row of dice under the track and a die
// supposed; the buttons that roll it.
import { describe, expect, test } from "vitest";
import { solids } from "../../kinds/solids/index.ts";
import type { State } from "../../kinds/solids/kind.ts";
import type { Scene } from "../../kinds/solids/scene.ts";
import { ways } from "../../kinds/solids/track.ts";
import type { Point } from "../frame.ts";
import { answerShown } from "./answer.ts";
import { tapOn, targets } from "./gesture.ts";
import { layout } from "./layout.ts";
import { shown, tapped } from "./showing.ts";
import { covers } from "./track.ts";
import { named, SHEET, within } from "./vectors.fixture.ts";

const looks = (figures: readonly { readonly look: string }[], look: string) =>
  figures.filter((f) => f.look === look).length;
const tracks = [
  "nets-4-key-lowest",
  "nets-4-prints",
  "solids-track-cases",
  "solids-track-longest",
  "solids-track-widest",
].map((name) => [name, named(name)] as const);

/** Whether a point lies in a convex outline, its corners in turn. */
const inside = (outline: readonly Point[], { x, y }: Point) => {
  const sides = outline.map((a, i) => {
    const b = outline[(i + 1) % outline.length] as Point;
    return (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x);
  });
  return sides.every((side) => side > 0) || sides.every((side) => side < 0);
};

/** The points a dot's rim is drawn by. */
const rimOf = (d: string): Point[] =>
  [...d.matchAll(/(-?[\d.]+)[ ,](-?[\d.]+)/g)].map(([, x, y]) => ({ x: Number(x), y: Number(y) }));

const on = (scene: Scene, square: number, more: Partial<State> = {}): State => ({
  ...solids.start(scene),
  square,
  ...more,
});

describe("a die on its track", () => {
  test.each(tracks)(
    "lies within the track's room on every square of %s, nothing else moved",
    (_name, scene) => {
      for (const width of [298, SHEET, 640, 1024]) {
        const l = layout(scene, width, "en");
        const room = l.track?.room;
        const squares = scene.track?.squares.length ?? 0;
        if (room === undefined) throw new Error("no track");
        expect(within(room, { x: 0, y: 0, width, height: l.height })).toBe(true);
        const start = shown(scene, on(scene, 1), l, "en", null).parts;
        const still = (parts: typeof start) =>
          parts.filter((p) => !/^die/.test(p.id)).map(({ id, box }) => ({ id, box }));
        for (let square = 1; square <= squares; square++) {
          const { parts } = shown(scene, on(scene, square), l, "en", null);
          const die = parts.find((p) => p.id === "die");
          expect(die !== undefined && within(die.box, room), `${width} ${square}`).toBe(true);
          expect(still(parts)).toEqual(still(start));
          expect(parts.find((p) => p.id === `track-${square}`)?.look).toBe("the die stands here");
          const under = parts.find((p) => p.id === `track-${square}`)?.box;
          // It stands on its square: its front edge is the square's.
          expect((die?.box.y ?? 0) + (die?.box.height ?? 0)).toBeCloseTo(
            (under?.y ?? 0) + (under?.height ?? 0),
          );
          expect(die?.box.x).toBeCloseTo(under?.x ?? 0);
        }
        for (const { box } of l.buttons) {
          expect(within(box, { x: 0, y: 0, width, height: l.height })).toBe(true);
        }
      }
    },
  );

  test("hides no dot of a print from its last square, on every track of four rolls the kind reads", () => {
    const die = [{ id: "die", top: 1, front: 2, right: 3 }];
    let read = 0;
    for (const list of Array.from({ length: 4 ** 4 }, (_, n) => n)) {
      const track = { ways: [0, 1, 2, 3].map((i) => ways[(list >> (2 * i)) & 3]), prints: true };
      const r = solids.read({ dice: die, track });
      if (!r.ok) continue;
      read++;
      const l = layout(r.scene, 640, "en");
      const { figures, parts } = shown(r.scene, on(r.scene, 5), l, "en", null);
      const faces = parts.filter((p) => /^die-/.test(p.id)).flatMap((p) => p.outline ?? []);
      expect(faces).toHaveLength(3);
      const rims = figures.flatMap((f) => (f.look === "print-dot" && "d" in f ? [rimOf(f.d)] : []));
      expect(rims.length).toBeGreaterThan(3);
      const hidden = rims.flat().filter((point) => faces.some((face) => inside(face, point)));
      expect(hidden, track.ways.join(" ")).toEqual([]);
    }
    expect(read).toBeGreaterThan(20);
  });

  test.each(tracks)("covers the squares of %s that covers names, and no other", (_name, scene) => {
    const l = layout(scene, 640, "en");
    const { track } = scene;
    if (track === null) throw new Error("no track");
    for (let stood = 1; stood <= track.squares.length; stood++) {
      const { parts } = shown(scene, on(scene, stood), l, "en", null);
      const faces = parts.filter((p) => /^die-/.test(p.id)).flatMap((p) => p.outline ?? []);
      for (let square = 1; square <= track.squares.length; square++) {
        const [a, b, , d] = parts.find((p) => p.id === `track-${square}`)?.outline?.[0] ?? [];
        if (a === undefined || b === undefined || d === undefined) throw new Error("no square");
        const steps = Array.from({ length: 19 }, (_, i) => (i + 0.5) / 19);
        const hidden = steps.some((u) =>
          steps.some((v) => {
            const x = a.x + u * (b.x - a.x) + v * (d.x - a.x);
            const y = a.y + u * (b.y - a.y) + v * (d.y - a.y);
            return faces.some((face) => inside(face, { x, y }));
          }),
        );
        expect(covers(track, stood, square), `${stood} ${square}`).toBe(hidden);
      }
    }
  });

  test("says its faces as they stand, and its flat faces as the roll turns them", () => {
    const scene = named("solids-track-cases");
    const l = layout(scene, SHEET, "ru");
    const { parts } = shown(scene, on(scene, 2), l, "ru", null);
    const label = (id: string) => parts.find((p) => p.id === id)?.label;
    expect(label("die-top")).toBe("Верхняя грань, 2 точки");
    expect(label("face-left")).toBe("left: 4 точки");
  });

  test("leaves a print on each square behind it, and stands anew in the row under the track", () => {
    const scene = named("nets-4-prints");
    const l = layout(scene, SHEET, "en");
    const { figures, parts } = shown(scene, on(scene, 4), l, "en", null);
    // 3, 5 and 1 dots, and the numbers of the squares ahead.
    expect(looks(figures, "print-dot")).toBe(9);
    expect(looks(figures, "track-number")).toBe(2);
    expect(parts.find((p) => p.id === "track-1")?.look).toBe("print of 3 dots");
    const key = named("nets-4-key");
    const own = layout(key, SHEET, "en");
    const dice = (square: number) =>
      looks(shown(key, on(key, square), own, "en", null).figures, "die-face die-top");
    expect([dice(1), dice(4)]).toEqual([2, 5]);
  });

  test("lays a die supposed on the next square over its own faded, the faces it breaks ringed", () => {
    const scene = named("nets-4-fork-first");
    const l = layout(scene, SHEET, "en");
    const at = (top: number, front: number) =>
      shown(scene, on(scene, 1, { supposed: { top, front } }), l, "en", null);
    const wrong = at(2, 1);
    expect(looks(wrong.figures, "ring")).toBe(2);
    expect(looks(wrong.figures, "die-face die-top faded")).toBe(1);
    // The one supposed, and the first of the row under the track.
    expect(looks(wrong.figures, "die-face die-top")).toBe(2);
    expect(wrong.parts.find((p) => p.id === "track-2")?.look).toBe(
      "supposed: top face 2 dots, front face 1 dot, right face 4 dots",
    );
    expect(looks(at(5, 6).figures, "ring")).toBe(0);
  });

  test("rings the flat face and the face in sight that breaks the dots supposed on it", () => {
    const scene = named("solids-track-cases");
    const l = layout(scene, SHEET, "en");
    const rings = (square: number, dots: number) => {
      const supposed = { face: "bottom", dots };
      const { figures, parts } = shown(scene, on(scene, square, { supposed }), l, "en", null);
      return [looks(figures, "ring"), parts.find((p) => p.id === "face-bottom")?.look];
    };
    // On top 6 at the start and 2 after a roll to the front.
    expect(rings(1, 1)).toEqual([0, "supposed 1 dot"]);
    expect(rings(2, 1)[0]).toBeGreaterThan(1);
  });
});

describe("the buttons of a track", () => {
  const scene = named("nets-4-key");
  const l = layout(scene, SHEET, "en");
  const rolls = (square: number) =>
    targets(scene, l, on(scene, square))
      .filter((t) => t.id.startsWith("roll"))
      .map((t) => [t.id, tapOn(scene, t, null).move]);

  test("roll the die on and back, none where the track ends", () => {
    expect(rolls(1)).toEqual([["roll", { roll: 2 }]]);
    expect(rolls(2)).toEqual([
      ["roll-back", { roll: 1 }],
      ["roll", { roll: 3 }],
    ]);
    expect(rolls(4)).toEqual([["roll-back", { roll: 3 }]]);
    const { figures } = shown(scene, on(scene, 1), l, "en", null);
    expect(looks(figures, "button off")).toBe(1);
  });

  test("are what a roll of the best path marks, and the square what the answer outlines", () => {
    expect(tapped({ move: { roll: 2 } })).toEqual(["roll"]);
    expect(tapped({ move: { roll: 2 } }, 3)).toEqual(["roll-back"]);
    expect(answerShown(scene)).toMatchObject({ makers: ["track-3"], things: ["box-6"] });
    const step = named("nets-4-key-rolled");
    const showing = answerShown(step);
    if (typeof showing === "string") throw new Error(showing);
    expect(showing).toMatchObject({ makers: ["track-2"], things: [] });
    const own = layout(step, SHEET, "en");
    expect(looks(shown(step, on(step, 1), own, "en", null, showing).figures, "maker")).toBe(1);
  });
});

describe("a tower of dice", () => {
  test("shows two faces of each die and the top of the highest, within the panel's height", () => {
    for (const name of ["nets-4-tower-faces-that-touch", "solids-tower-of-four"]) {
      const scene = named(name);
      const high = scene.tower?.dice.length ?? 0;
      for (const [width, most] of [
        [SHEET, 190],
        [640, 300],
      ] as const) {
        const l = layout(scene, width, "en");
        expect(l.tower?.room.height).toBeLessThanOrEqual(most + 0.01);
        const { parts } = shown(scene, solids.start(scene), l, "en", null);
        const faces = parts.filter((p) => /^tower-\d-/.test(p.id));
        expect(faces).toHaveLength(2 * high + 1);
        for (const { box } of parts.filter((p) => p.id.startsWith("tower-"))) {
          expect(l.tower !== null && within(box, l.tower.room)).toBe(true);
        }
        expect(parts.find((p) => p.id === "tower-1")?.label).toBe("Die 1 from the table");
      }
    }
  });
});
