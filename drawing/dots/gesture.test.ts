// What a touch and the keys mean on the panel of dots: the targets in the keys' order, a tap in a
// piece's shape and not in its box's corner, a touch that ends off the target it began on, the
// parts a move acts on, and what the panel says after a tap, in both languages; a band checked by a
// tap in its shape; and, on every scene vector, every target a finger's size at every width, and
// every vector that shades pieces or checks one band playable by taps at the test host's width.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { dots } from "../../kinds/dots/index.ts";
import type { State } from "../../kinds/dots/kind.ts";
import { hit, movedParts, refusalWords, type Target, tap, tapSaid, targets } from "./gesture.ts";
import { layout } from "./layout.ts";
import { heldOf, shownParts, stateLaid } from "./showing.ts";
import { refusal } from "./text.ts";
import {
  allVectors,
  bandsNamed,
  bandVectors,
  keyChoosing,
  named,
  PANEL,
  vectors,
  WIDTHS,
} from "./vectors.fixture.ts";

const folder = new URL("../../kinds/dots/vectors/", import.meta.url);

const key = keyChoosing;
const targetsAt = (state: State, width = PANEL) => {
  const l = layout(key, width);
  return targets(key, l, stateLaid(l, heldOf(key, state)).copies);
};
const start = { picked: [], kept: [], chosen: null };

describe("the targets", () => {
  test("are the pieces, the numbers of the box and the copies, in the keys' order", () => {
    const list = targetsAt({ picked: [], kept: [[1, 2], [3]], chosen: null });
    expect(list.map((t) => [t.id, t.move])).toEqual([
      ["piece-1", { pick: 1 }],
      ["piece-2", { pick: 2 }],
      ["piece-3", { pick: 3 }],
      ["box-3", { choose: 3 }],
      ["box-5", { choose: 5 }],
      ["box-6", { choose: 6 }],
      ["box-7", { choose: 7 }],
      ["copy-new", { keep: {} }],
      ["copy:3", { drop: [3] }],
      ["copy:1.2", { drop: [1, 2] }],
    ]);
    // A piece is tapped anywhere in its shape; the keys and the tests take it by its square.
    const l = layout(key, PANEL);
    expect(list[0]?.box).toEqual(l.pieces[0]?.square);
    expect(list[0]?.shape).toEqual(l.pieces[0]?.shape);
  });

  test("leave out the pieces where the scene plays no pick or a piece is too thin, and the box where it plays no choice", () => {
    const riddle = named("dots-lesson-riddle");
    expect(targets(riddle, layout(riddle, PANEL), null).map((t) => t.id)).toEqual([
      "box-4",
      "box-6",
      "box-8",
    ]);
    const limit = named("dots-limit");
    const narrow = layout(limit, PANEL);
    expect(narrow.picks).toBe(false);
    expect(targets(limit, narrow, null).some((t) => t.id.startsWith("piece-"))).toBe(false);
    const alone = named("dots-pick-alone");
    expect(targets(alone, layout(alone, PANEL), null).every((t) => t.id.startsWith("piece-"))).toBe(
      true,
    );
  });

  test("are each 24 by 24 at least, a piece and a band by its square, on every vector at every width", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene, states } of [...vectors, ...bandVectors]) {
      for (const width of WIDTHS) {
        const l = layout(scene, width);
        for (const state of states) {
          for (const t of targets(scene, l, stateLaid(l, heldOf(scene, state)).copies)) {
            expect(
              Math.min(t.box.width, t.box.height),
              `${file} at ${width}: ${t.id}`,
            ).toBeGreaterThanOrEqual(24);
          }
        }
      }
    }
  });

  test("hold every piece a vector shades at the test host's width, so the engines tap it", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of vectors) {
      const { sequences = [] } = JSON.parse(readFileSync(new URL(file, folder), "utf8")) as {
        sequences?: { move: object; state?: unknown }[][];
      };
      const picks = sequences
        .flat()
        .some((step) => "pick" in step.move && step.state !== undefined);
      if (picks) expect(layout(scene, 640).picks, file).toBe(true);
    }
  });

  test("hold every band a vector checks alone at the test host's width, so the engines tap it", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of bandVectors) {
      const { sequences = [] } = JSON.parse(readFileSync(new URL(file, folder), "utf8")) as {
        sequences?: { move: { check?: unknown }; state?: unknown }[][];
      };
      const taps = sequences
        .flat()
        .some(
          (step) =>
            Array.isArray(step.move.check) &&
            step.move.check.length === 1 &&
            step.state !== undefined,
        );
      if (taps) expect(layout(scene, 640).checks, file).toBe(true);
    }
  });
});

describe("a band", () => {
  const fork = bandsNamed("dots-lesson-fork");
  const l = layout(fork, PANEL);
  const list = targets(fork, l, null);

  test("is a target where the scene plays check, before the box, checked alone by a tap", () => {
    expect(list.map((t) => [t.id, t.move])).toEqual([
      ["band-a", { check: ["a"] }],
      ["band-b", { check: ["b"] }],
      ["band-c", { check: ["c"] }],
      ["band-d", { check: ["d"] }],
    ]);
    const cases = bandsNamed("dots-bands-cases");
    expect(targets(cases, layout(cases, PANEL), null).map((t) => t.id)).toEqual([
      "band-a",
      "band-b",
      "band-c",
      "band-d",
      "box-1",
      "box-2",
      "box-3",
    ]);
    const triangles = bandsNamed("figure-counting-band-triangles");
    expect(
      targets(triangles, layout(triangles, PANEL), null).every((t) => t.id.startsWith("box-")),
    ).toBe(true);
  });

  test("is tapped within its shape, not in the corner of its box: C stands on its corner", () => {
    const c = list[2] as Target;
    expect(c.shape).toEqual(l.lattice?.bands[2]?.corners);
    const box = l.lattice?.bands[2]?.box ?? { x: 0, y: 0, width: 0, height: 0 };
    expect(hit(list, { x: box.x + box.width / 2, y: box.y + box.height / 2 })?.id).toBe("band-c");
    expect(hit(list, { x: box.x + 2, y: box.y + 2 })).toBeUndefined();
  });

  test("says after a tap the band as it stands", () => {
    const held = heldOf(fork, { checked: ["c"] });
    const parts = shownParts(l, held, stateLaid(l, held), "en");
    expect(tapSaid(list[2] as Target, parts, undefined, "en")).toBe(
      "Band: green, checked; square corners: 1, 2, 3, 4",
    );
  });
});

describe("a touch", () => {
  const list = targetsAt(start);
  const piece = (n: number) => list.find((t) => t.id === `piece-${n}`) as Target;

  test("lands in a piece's shape, not in the corner of its box another piece fills", () => {
    const one = piece(1);
    const two = piece(2);
    const s = one.box;
    expect(hit(list, { x: s.x + s.width / 2, y: s.y + s.height / 2 })?.id).toBe("piece-1");
    // Piece 1's box reaches over piece 2 at its bottom right.
    const shape = one.shape ?? [];
    const right = Math.max(...shape.map((p) => p.x));
    const bottom = Math.max(...shape.map((p) => p.y));
    expect(hit(list, { x: right - 2, y: bottom - 2 })?.id).toBe(two.id);
    const item = list.find((t) => t.id === "box-6") as Target;
    expect(hit(list, { x: item.box.x + 1, y: item.box.y + 1 })?.id).toBe("box-6");
    expect(hit(list, { x: -10, y: -10 })).toBeUndefined();
  });

  test("taps where it began and ended on one target, and nowhere across two", () => {
    const [a, b] = [piece(1).box, piece(3).box];
    const middle = (box: typeof a) => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 });
    expect(tap(list, middle(a), { x: middle(a).x + 2, y: middle(a).y })?.id).toBe("piece-1");
    expect(tap(list, middle(a), middle(b))).toBeUndefined();
    expect(tap(list, { x: -10, y: -10 }, middle(b))).toBeUndefined();
  });

  test("names the parts a move acts on", () => {
    expect(movedParts({ move: { pick: 2 } })).toEqual(["piece-2"]);
    expect(movedParts({ move: { choose: 6 } })).toEqual(["box-6"]);
    expect(movedParts({ move: { keep: {} } })).toEqual(["copy-new"]);
    expect(movedParts({ move: { drop: [1, 2] } })).toEqual(["copy:1.2"]);
    expect(movedParts({ move: { check: ["a", "c"] } })).toEqual(["band-a", "band-c"]);
    expect(movedParts({ move: { lay: "2.0-3.0" } })).toEqual(["2.0-3.0"]);
    expect(movedParts({ move: { move: { from: "s1:top", to: "s1:middle" } } })).toEqual([
      "s1:top",
      "s1:middle",
    ]);
  });
});

describe("what the panel says after a tap", () => {
  const l = layout(key, PANEL);
  const partsAt = (state: State, lang: "en" | "ru" = "en") => {
    const held = heldOf(key, state);
    return shownParts(l, held, stateLaid(l, held), lang);
  };
  const list = targetsAt(start);
  const target = (id: string) => list.find((t) => t.id === id) as Target;

  test("is the part tapped as it stands, or the line of copies for a copy", () => {
    const after = partsAt({ picked: [2], kept: [], chosen: 6 });
    expect(tapSaid(target("piece-2"), after, undefined, "en")).toBe("Piece 2, shaded");
    expect(tapSaid(target("box-6"), after, undefined, "en")).toBe("Options: 6, chosen");
    const kept = partsAt({ picked: [], kept: [[2]], chosen: null }, "ru");
    expect(tapSaid(target("copy-new"), kept, undefined, "ru")).toBe("Копии, сохранено: 1");
  });

  test("is why, where the rules refuse the move, in both languages", () => {
    const parts = partsAt(start);
    expect(tapSaid(target("copy-new"), parts, "none-picked", "en")).toBe(
      "Shade the pieces of a figure first, then tap the empty copy.",
    );
    expect(refusal("kept", "en")).toBe("That copy is kept already.");
    expect(refusal("kept", "ru")).toBe("Такая копия уже есть.");
    expect(refusal("none-picked", "ru")).toBe(
      "Сначала закрась куски фигуры, потом нажми на пустую копию.",
    );
    expect(refusal("no-piece", "en")).toBe("That tap is not allowed.");
    expect(refusal("no-piece", "ru")).toBe("Так нажать нельзя.");
  });

  test.each(["en", "ru"] as const)(
    "has its room kept from the start, on every vector's state, in %s",
    { timeout: 60_000 },
    (lang) => {
      const heard = new Set<string>();
      for (const { file, scene, states } of allVectors) {
        const l = layout(scene, PANEL);
        const room = refusalWords(scene, l, lang);
        for (const state of states) {
          const held = heldOf(scene, state);
          const { copies } = stateLaid(l, held);
          const { walked, joined, marks, turned } = held;
          const reach = targets(scene, l, copies, [], undefined, walked, joined, marks.led, turned);
          for (const t of reach) {
            const taken = t.move && dots.play(scene, state, t.move, { version: 0, seed: "0" });
            const reason = t.refused ?? (taken?.ok === false ? taken.reason : undefined);
            if (reason === undefined) continue;
            heard.add(reason);
            expect(room, `${file}: ${reason}`).toContain(refusal(reason, lang));
          }
        }
      }
      expect([...heard]).toEqual(
        expect.arrayContaining(["none-picked", "no-side", "no-step", "not-next", "walk-first"]),
      );
    },
  );
});
