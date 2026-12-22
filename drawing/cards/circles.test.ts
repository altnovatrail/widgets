// Two circles on the panel of cards: each part's room inside the circles it lies in and clear of
// the other, its cards within it, every target a finger's size and apart, on an iPad and on a
// phone's sheet; a tap on a slot and a number of the box; the parts' labels and what they show;
// and the counts the tutor's answer writes.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { cards } from "../../kinds/cards/index.ts";
import type { Scene } from "../../kinds/cards/kind.ts";
import { parts } from "../../kinds/cards/parts.ts";
import { regionIn } from "../../kinds/cards/scene.ts";
import { PAGE_WIDTH, PHONE_WIDTH } from "../../template/host.ts";
import type { Box } from "../frame.ts";
import { CIRCLE_SIZES, numberPills, regionBox, regionPath } from "./circles.ts";
import { act, aimed, targets } from "./gesture.ts";
import { layout, partBoxes, TARGET } from "./layout.ts";
import { answerShown, panelParts, regionsFound, tapped } from "./showing.ts";
import { refusal, text } from "./text.ts";

const folder = new URL("../../kinds/cards/vectors/", import.meta.url);

/** The scenes of two circles the kind takes, by their files' names. */
const vectors = readdirSync(folder)
  .filter((file) => file.endsWith(".json"))
  .sort()
  .flatMap((file) => {
    const vector = JSON.parse(readFileSync(new URL(file, folder), "utf8")) as { scene: unknown };
    const r = cards.read(vector.scene);
    return r.ok && r.scene.circles !== null ? [{ file, scene: r.scene }] : [];
  });
const named = (file: string) => vectors.find((v) => v.file === file)?.scene as Scene;

const corners = (b: Box) => [
  [b.x, b.y],
  [b.x + b.width, b.y],
  [b.x, b.y + b.height],
  [b.x + b.width, b.y + b.height],
];
const within = (inner: Box, outer: Box) =>
  inner.x >= outer.x - 0.01 &&
  inner.y >= outer.y - 0.01 &&
  inner.x + inner.width <= outer.x + outer.width + 0.01 &&
  inner.y + inner.height <= outer.y + outer.height + 0.01;
const overlap = (a: Box, b: Box) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

describe("two circles", () => {
  test("are among the vectors, with a box round them, things, number cards and slots", () => {
    expect(vectors.length).toBeGreaterThanOrEqual(10);
  });

  // The phone's sheet is 306 wide on a phone of 390.
  for (const width of [PAGE_WIDTH, PHONE_WIDTH, 306]) {
    test(`at ${width} CSS px lay each part inside its circles, its cards within it, every target a finger's size, none over another`, {
      timeout: 60_000,
    }, () => {
      for (const { file, scene } of vectors) {
        const l = layout(scene, width);
        const c = l.circles;
        expect(c, file).not.toBeNull();
        if (c === null) continue;
        expect(c.box.x, file).toBeGreaterThanOrEqual(0);
        expect(c.box.x + c.box.width, file).toBeLessThanOrEqual(width);
        for (const circle of c.circles) {
          expect(circle.centre.x - circle.radius, file).toBeGreaterThanOrEqual(c.box.x);
          expect(circle.centre.x + circle.radius, file).toBeLessThanOrEqual(c.box.x + c.box.width);
          for (const t of circle.label) {
            expect(t.text.length, file).toBeGreaterThan(0);
          }
        }
        for (const region of c.regions) {
          if (region.id !== "out") {
            const [inA, inB] = regionIn[region.id];
            c.circles.forEach((circle, i) => {
              const inside = i === 0 ? inA : inB;
              for (const [x, y] of corners(region.box)) {
                const d = Math.hypot(
                  (x as number) - circle.centre.x,
                  (y as number) - circle.centre.y,
                );
                if (inside) expect(d, `${file}: ${region.id}`).toBeLessThanOrEqual(circle.radius);
              }
              if (!inside) {
                const b = region.box;
                const nx = Math.min(Math.max(circle.centre.x, b.x), b.x + b.width);
                const ny = Math.min(Math.max(circle.centre.y, b.y), b.y + b.height);
                const d = Math.hypot(nx - circle.centre.x, ny - circle.centre.y);
                expect(d, `${file}: ${region.id}`).toBeGreaterThanOrEqual(circle.radius);
              }
            });
          } else {
            expect(within(region.box, c.box), `${file}: out`).toBe(true);
          }
          for (const card of region.cards) {
            expect(within(card.box, region.box), `${file}: ${card.id}`).toBe(true);
            expect(card.box.width, `${file}: ${card.id}`).toBeGreaterThanOrEqual(TARGET);
          }
          if (region.written !== null) {
            expect(within(region.written.box, region.box), `${file}: ${region.id}`).toBe(true);
          }
        }
        const aims = aimed(scene, l);
        expect(aims.map((a) => a.id)).toEqual(
          targets(scene).filter((id) => aims.some((a) => a.id === id)),
        );
        aims.forEach((a, i) => {
          expect(a.box.width, `${file}: ${a.id}`).toBeGreaterThanOrEqual(TARGET);
          expect(a.box.height, `${file}: ${a.id}`).toBeGreaterThanOrEqual(TARGET);
          expect(a.box.x + a.box.width, `${file}: ${a.id}`).toBeLessThanOrEqual(width);
          for (const b of aims.slice(i + 1)) {
            expect(overlap(a.box, b.box), `${file}: ${a.id} and ${b.id}`).toBe(false);
          }
        });
        const boxes = partBoxes(l);
        for (const part of parts(scene))
          expect(boxes.has(part.id), `${file}: ${part.id}`).toBe(true);
      }
    });
  }

  test("lay the cards of a part in lines of two, centred, and the box's numbers on lines within the width", () => {
    const l = layout(named("attributes-circles-numbers-has-two.json"), 306);
    const counts = (l.circles?.regions ?? []).map((r) => r.cards.length);
    expect(counts.reduce((a, b) => a + b, 0)).toBe(12);
    const pills = numberPills([3, 5, 6, 14, 100, 2, 7, 9], 0, 0, 200, "phone");
    expect(pills.pills).toHaveLength(8);
    expect(pills.height).toBeGreaterThan(CIRCLE_SIZES.phone.pill.height);
    for (const p of pills.pills) expect(p.box.x + p.box.width).toBeLessThanOrEqual(200);
  });

  test("find no room where a part is too small, and draw each part's shape", () => {
    const centres = [
      { x: 100, y: 100 },
      { x: 185, y: 100 },
    ] as const;
    expect(regionBox("in-1-2", centres, 100, 4, 90, 150)).toBeNull();
    expect(regionBox("in-1", centres, 100, 4, 250, 30)).toBeNull();
    expect(regionBox("in-2", centres, 100, 4, 40, 40)).not.toBeNull();
    for (const at of ["in-1", "in-1-2", "in-2"] as const) {
      expect(regionPath(at, centres, 100, null)).toMatch(/^M .* Z$/);
    }
    expect(regionPath("out", centres, 100, { x: 0, y: 0, width: 300, height: 220 })).toContain(
      "H 300",
    );
  });
});

describe("a tap on two circles", () => {
  const scene = () => named("circles-key-fill.json");
  const start = () => cards.start(scene());

  test("chooses a slot, lets it go, writes a number in it and keeps it chosen", () => {
    expect(act(scene(), start(), undefined, "in-1")).toEqual({ gap: "in-1" });
    expect(act(scene(), start(), "in-1", "in-1")).toEqual({ gap: null });
    expect(act(scene(), start(), "in-1", "in-2")).toEqual({ gap: "in-2" });
    expect(act(scene(), start(), "in-1", "number-6")).toEqual({
      move: { fill: { at: "in-1", number: 6 } },
      gap: "in-1",
    });
  });

  test("says to tap a part first where a number is tapped with none chosen", () => {
    expect(act(scene(), start(), undefined, "number-6")).toEqual({ gapFirst: true });
  });

  test("chooses a part where a tap chooses it", () => {
    const choosing = named("circles-choose-part.json");
    expect(targets(choosing)).toContain("in-1-2");
    expect(act(choosing, cards.start(choosing), undefined, "in-1-2")).toEqual({
      move: { choose: "in-1-2" },
    });
  });

  test("is on the slot and the number a fill writes", () => {
    expect(tapped(scene())({ move: { fill: { at: "in-1", number: 6 } } })).toEqual([
      "in-1",
      "number-6",
    ]);
    expect(tapped(scene())({ move: { fill: {} } as never })).toEqual([]);
  });
});

describe("the parts of two circles", () => {
  test("say each circle, part and number, and what a slot holds, in English and Russian", () => {
    const s = named("circles-key-fill.json");
    const state = { chosen: [], filled: { "in-1": 6 } };
    const l = layout(s, PAGE_WIDTH);
    const en = new Map(panelParts(s, state, l, "en", "in-2").map((p) => [p.id, p] as const));
    expect(en.get("circle-1")?.label).toBe("a cat: 11");
    expect(en.get("in-1")?.label).toBe("a cat, not a dog");
    expect(en.get("in-2")?.label).toBe("a dog, not a cat: empty");
    expect(en.get("in-1")?.look).toBe("written 6");
    expect(en.get("in-2")?.look).toBe("chosen");
    expect(en.get("in-1-2")?.label).toBe("both a cat and a dog: asked");
    expect(en.get("out")?.label).toBe("neither a cat nor a dog: 6");
    expect(en.get("box")?.label).toBe("Numbers");
    expect(en.get("number-14")?.label).toBe("14");
    const ru = new Map(panelParts(s, state, l, "ru").map((p) => [p.id, p] as const));
    expect(ru.get("in-1")?.look).toBe("написано 6");
    expect(ru.get("in-1-2")?.label).toBe("и a cat, и a dog: спрошено");
    const totals = named("circles-fill-totals.json");
    const t = new Map(
      panelParts(totals, cards.start(totals), layout(totals, PAGE_WIDTH), "en").map(
        (p) => [p.id, p.label] as const,
      ),
    );
    expect(t.get("circle-1")).toBe("a cat: empty");
    expect(t.get("in-1")).toBe("a cat, not a dog");
  });

  test("have words for a fill refused and for the slot chosen, in both languages", () => {
    for (const lang of ["en", "ru"] as const) {
      expect(refusal("not-fillable", lang)).not.toBe(text(lang).refused);
      expect(refusal("not-in-box", lang)).not.toBe(text(lang).refused);
      expect(text(lang).partFirst.length).toBeGreaterThan(0);
      expect(text(lang).region("out", "a", "b")).toContain("a");
    }
  });
});

describe("the answer on two circles", () => {
  test("writes the counts the givens tell and the totals they make, none where the scene tells them", () => {
    const whistle = named("attributes-whistle-or-cartwheel.json");
    expect(answerShown(whistle)?.regions).toEqual([
      { id: "in-1", n: 5 },
      { id: "in-2", n: 3 },
    ]);
    const totals = named("circles-fill-totals.json");
    expect(regionsFound(totals, { regions: {} })).toEqual([
      { id: "circle-1", n: 4 },
      { id: "circle-2", n: 5 },
    ]);
    expect(regionsFound(named("circles-untold.json"), { counts: [1, 2] })).toEqual([]);
  });

  test("writes under a bound only the one part it asks, and the box's total asked", () => {
    const most = named("circles-most-both.json");
    expect(answerShown(most)?.regions).toEqual([{ id: "in-1-2", n: most.answer?.value }]);
    const r = cards.read({
      circles: {
        sets: [
          { label: "a", total: 9 },
          { label: "b", total: 7 },
        ],
        outside: { label: "all", total: "?" },
        regions: { "in-1-2": 4, out: 2 },
      },
      goal: { regions: ["in-1", "in-1-2", "in-2", "out"] },
    });
    if (!r.ok) throw new Error(JSON.stringify(r.errors));
    expect(answerShown(r.scene)?.regions).toEqual([
      { id: "outside", n: 14 },
      { id: "in-1", n: 5 },
      { id: "in-2", n: 3 },
    ]);
  });

  test("rings the option of the answer where one names it", () => {
    const shown = answerShown(named("circles-choose-part.json"));
    expect(shown?.parts.length).toBe(1);
  });
});
