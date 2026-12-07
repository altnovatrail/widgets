import { describe, expect, test } from "vitest";
import type { State } from "../../kinds/sums/kind.ts";
import type { Point } from "../frame.ts";
import { type LaidBoard, targetLayout } from "./targetLayout.ts";
import { dartsAt, shownTargets, targetParts } from "./targetShown.ts";
import { named, PANEL } from "./vectors.fixture.ts";

const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

const looks = (figures: readonly { look: string }[], look: string): number =>
  figures.filter((f) => f.look === look).length;

describe("the darts thrown", () => {
  const scene = named("number-puzzles-nadia-two-darts");
  const l = targetLayout(scene, PANEL);
  const nadia = l.boards[0] as LaidBoard;

  test("at the start both darts wait in their slots under the board, none thrown", () => {
    const start: State = { darts: {}, chosen: null };
    expect(dartsAt(nadia, l, scene, start)).toEqual(nadia.quiver);
    const figures = shownTargets(l, scene, start);
    expect(looks(figures, "dart")).toBe(2);
    expect(looks(figures, "dart-slot")).toBe(0);
    const darts = targetParts(l, scene, start, "en").filter((p) => p.id.includes("-dart-"));
    expect(darts.map((p) => [p.label, p.look])).toEqual([
      ["Board Nadia, dart 1", "not thrown"],
      ["Board Nadia, dart 2", "not thrown"],
    ]);
  });

  test("a dart thrown lies in its ring, its slot left dashed, the other still waiting", () => {
    const state: State = { darts: { nadia: [3] }, chosen: null };
    const [first, second] = dartsAt(nadia, l, scene, state);
    expect(first?.ring).toBe(3);
    const ring = nadia.rings[2];
    const d = distance(first?.at ?? { x: 0, y: 0 }, nadia.centre);
    expect(d).toBeGreaterThan(ring?.inner ?? 0);
    expect(d).toBeLessThan(ring?.outer ?? 0);
    expect(second).toEqual(nadia.quiver[1]);
    const figures = shownTargets(l, scene, state);
    expect(looks(figures, "dart")).toBe(2);
    expect(looks(figures, "dart-slot")).toBe(1);
    const parts = targetParts(l, scene, state, "ru").filter((p) => p.id.includes("-dart-"));
    expect(parts.map((p) => [p.label, p.look])).toEqual([
      ["Мишень Nadia, дротик 1", "кольцо 3"],
      ["Мишень Nadia, дротик 2", "не брошен"],
    ]);
  });

  test("darts are held in the order the state holds them, the centre's first", () => {
    const state: State = { darts: { nadia: [3, 1] }, chosen: null };
    const darts = dartsAt(nadia, l, scene, state);
    expect(darts.map((d) => [d.id, d.ring])).toEqual([
      ["board-nadia-dart-1", 1],
      ["board-nadia-dart-2", 3],
    ]);
    expect(looks(shownTargets(l, scene, state), "dart-slot")).toBe(2);
  });

  test("the option chosen is ringed and says so; none chosen, no ring", () => {
    const chosen = shownTargets(l, scene, { darts: {}, chosen: 9 });
    expect(looks(chosen, "option-chosen")).toBe(1);
    const ring = chosen.find((f) => f.look === "option-chosen");
    const pill = l.options.find((o) => o.option.number === 9);
    expect(ring?.el === "rect" && pill !== undefined && ring.x < pill.box.x).toBe(true);
    expect(looks(shownTargets(l, scene, { darts: {}, chosen: null }), "option-chosen")).toBe(0);
    const options = targetParts(l, scene, { darts: {}, chosen: 9 }, "en").filter((p) =>
      p.id.startsWith("option-"),
    );
    expect(options.map((p) => [p.id, p.label, p.look])).toEqual([
      ["option-2", "Option 2", ""],
      ["option-5", "Option 5", ""],
      ["option-8", "Option 8", ""],
      ["option-9", "Option 9", "chosen"],
      ["option-12", "Option 12", ""],
    ]);
    const ru = targetParts(l, scene, { darts: {}, chosen: 9 }, "ru").find(
      (p) => p.id === "option-9",
    );
    expect([ru?.label, ru?.look]).toEqual(["Вариант 9", "выбран"]);
  });
});

describe("the parts' words", () => {
  test("a board, its rings, its darts given and its total, in English and in Russian", () => {
    const scene = named("number-puzzles-most-points");
    const l = targetLayout(scene, PANEL);
    const of = (lang: "en" | "ru") =>
      targetParts(l, scene, {}, lang)
        .filter((p) => p.id.startsWith("board-aiko"))
        .map((p) => p.label);
    expect(of("en")).toEqual([
      "Board Aiko",
      "Board Aiko, ring 1: scores 4",
      "Board Aiko, ring 2: scores 2",
      "Board Aiko, ring 3: scores 1",
      "Board Aiko, dart 1: ring 1",
      "Board Aiko, total",
    ]);
    expect(of("ru")).toEqual([
      "Мишень Aiko",
      "Мишень Aiko, кольцо 1: даёт 4",
      "Мишень Aiko, кольцо 2: даёт 2",
      "Мишень Aiko, кольцо 3: даёт 1",
      "Мишень Aiko, дротик 1: кольцо 1",
      "Мишень Aiko, сумма",
    ]);
    const ring = targetParts(l, scene, {}, "en").find((p) => p.id === "board-aiko-ring-2");
    expect(ring?.outline).toHaveLength(2);
  });

  test("a board with no label is named by its place", () => {
    const scene = named("sums-throw-cases");
    const parts = targetParts(targetLayout(scene, PANEL), scene, {}, "en");
    expect(parts[0]?.label).toBe("Board 1");
    expect(shownTargets(targetLayout(scene, PANEL), scene, {})).toEqual([]);
  });
});
