// The sheet on the canvas as it plays, in Node: the parts' boxes, the fold by a tab, a key and a
// drag with the prototype's spring, the paint coming on, taps and a finger's drift, the tabs marked
// and the marks drawn over the sheet, and what the two drawings share. Time is given frame by frame.
import { describe, expect, test } from "vitest";
import { cells } from "../../kinds/cells/index.ts";
import { arrow } from "./gesture.ts";
import { inked, type Picture, picture } from "./picture.ts";
import { layerKeeper, sheetMarks } from "./showing.ts";
import { SPRING } from "./spring.ts";
import {
  box,
  FRAME,
  fold4,
  laid,
  middle,
  origin,
  paint3,
  played,
  read,
  SCREEN,
  settle,
  tableCamera,
} from "./table.fixture.ts";
import { TAP_SLOP } from "./table.ts";
import type { Item } from "./tableItems.ts";
import { markList } from "./tableList.ts";
import { TablePlay } from "./tablePlay.ts";

describe("the parts on the canvas", () => {
  test("move until the first frame, then give each cell's square and each tab's disc", () => {
    const play = new TablePlay(picture(fold4, cells.start(fold4)));
    expect(play.parts("en", origin)).toBeUndefined();
    play.resize(SCREEN);
    expect(play.parts("en", origin)).toBeUndefined();
    expect(play.draw(0, [], false).moving).toBe(false);
    const parts = play.parts("en", { x: 10, y: 20 });
    expect(parts?.map((p) => p.id)).toEqual([
      ...["A", "B", "C", "D"].flatMap((r) => [1, 2, 3, 4].map((c) => `${r}${c}`)),
      "v1",
      "v2",
      "v3",
      "h1",
      "h2",
      "h3",
    ]);
    expect(parts?.[0]).toMatchObject({ label: "A1, red", look: expect.any(String) });
    const a1 = box(parts, "A1");
    const d4 = box(parts, "D4");
    // Row A lies far up the table, column 4 on the right.
    expect(a1.y).toBeLessThan(d4.y);
    expect(a1.x).toBeLessThan(d4.x);
    expect(a1.x).toBeGreaterThan(10);
    expect(a1.y).toBeGreaterThan(20);
    expect(box(parts, "v1")).toMatchObject({ width: 22, height: 22 });
    // A canvas with no room asks for no frames, and takes its framing at once once it has some.
    const hidden = new TablePlay(picture(fold4, cells.start(fold4)));
    expect(hidden.draw(0, [], false)).toEqual({ items: [], moving: true, animating: false });
    hidden.resize(SCREEN);
    expect(hidden.draw(FRAME, [], false).moving).toBe(false);
    expect(box(hidden.parts("en", origin), "A1")).toEqual(box(play.parts("en", origin), "A1"));
  });

  test("lie square from above, and glide to a new place after a resize", () => {
    const play = laid(fold4, "above");
    const a1 = box(play.parts("en", origin), "A1");
    expect(a1.width).toBeCloseTo(a1.height, 6);
    play.resize({ width: 320, height: 200, dpr: 2 });
    expect(play.parts("en", origin)).toBeUndefined();
    const frame = play.draw(FRAME, [], false);
    expect(frame.moving).toBe(true);
    settle(play, FRAME);
    const small = box(play.parts("en", origin), "A1");
    expect(small.width).toBeCloseTo(a1.width / 2, 3);
  });
});

describe("a fold on the canvas", () => {
  const start = cells.start(fold4);
  const after = played(fold4, start, { fold: { line: "v2" } });

  test("by a tab: the smaller part turns by the spring, the paint passes when it is pressed, and it opens", () => {
    const play = laid(fold4);
    const parts = play.parts("en", origin);
    const touch = play.down(middle(box(parts, "v2")), 0);
    expect(touch).toEqual({ kind: "fold", line: { name: "v2", vertical: true, k: 2 }, side: "a" });
    expect(play.up(0)).toBeUndefined();
    play.show(picture(fold4, after), { fold: { line: "v2" } }, true, 0);
    expect(play.moving).toBe(true);
    expect(play.parts("en", origin)).toBeUndefined();
    let now = 0;
    let back = false;
    let pressedAt: number | undefined;
    const reds = () =>
      play
        .draw(now, [], false)
        .items.filter((item) => item.kind === "fill" && item.tone.token === "red").length;
    for (; now < 5000; now += FRAME) {
      const frame = play.draw(now, [], false);
      back ||= frame.items.some((i) => i.kind === "fill" && i.tone.token === "paper-back");
      if (pressedAt === undefined && reds() >= 2 && play.moving) pressedAt = now;
      if (!frame.moving) break;
    }
    // The flap shows its back past the upright, the paint passes mid-way, and it ends within the spring's time.
    expect(back).toBe(true);
    expect(pressedAt).toBeGreaterThan(200);
    expect(now).toBeGreaterThan((pressedAt as number) + SPRING.press * 1000);
    expect(now).toBeLessThan(4000);
    expect(play.draw(now + 1000, [], false)).toMatchObject({ moving: false, animating: false });
    expect(play.parts("en", origin)?.find((p) => p.id === "A4")?.label).toBe("A4, red");
  });

  test("with reduced motion, or unanimated, laid at once", () => {
    const play = laid(fold4);
    play.reduced = true;
    play.show(picture(fold4, after), { fold: { line: "v2" } }, false, 0);
    const frame = play.draw(FRAME, [], false);
    expect(frame).toMatchObject({ moving: false, animating: false });
    expect(frame.items.filter((i) => i.kind === "fill" && i.tone.token === "red")).toHaveLength(2);
  });

  test("cut short: finished at once, the state after it laid", () => {
    const play = laid(fold4);
    play.show(picture(fold4, after), { fold: { line: "v2" } }, true, 0);
    play.draw(100, [], false);
    play.finish();
    const frame = play.draw(120, [], false);
    expect(frame.moving).toBe(false);
    expect(frame.items.filter((i) => i.kind === "fill" && i.tone.token === "red")).toHaveLength(2);
    play.finish();
  });

  test("the state shown again while a fold is in the air: the fold's paint passes and comes on in its time", () => {
    const play = laid(fold4);
    play.show(picture(fold4, after), { fold: { line: "v2" } }, true, 0);
    play.draw(100, [], false);
    // As a refused move shows the state again.
    play.show(picture(fold4, after), undefined, false, 120);
    const reds = play
      .draw(200, [], false)
      .items.filter((i) => i.kind === "fill" && i.tone.token === "red");
    // A1 painted all along, and A4's paint, which the fold passed, coming on.
    expect(reds).toHaveLength(2);
    expect(reds.filter((i) => i.kind === "fill" && (i.alpha ?? 1) < 1)).toHaveLength(1);
  });

  test("by a drag past half: the flap follows, is let go, and the spring lays it on", () => {
    const play = laid(fold4);
    const parts = play.parts("en", origin);
    const a1 = box(parts, "A1");
    const a2 = box(parts, "A2");
    const from = middle(a1);
    expect(play.down(from, 0)).toBeUndefined();
    // Not yet a drag: a few pixels.
    expect(play.move([from[0] + 2, from[1]], 10)).toBe(false);
    expect(play.move([a2.x + a2.width * 0.9, from[1]], 20)).toBe(true);
    expect(play.moving).toBe(false);
    const turned = play
      .draw(20, [], false)
      .items.some((i) => i.kind === "fill" && i.tone.token === "paper-back");
    expect(turned).toBe(true);
    const touch = play.up(30);
    expect(touch).toMatchObject({ kind: "fold", line: { name: "v1" }, side: "a" });
    const next = played(fold4, start, { fold: { line: "v1" } });
    play.show(picture(fold4, next), { fold: { line: "v1" } }, true, 30);
    expect(play.moving).toBe(true);
    const end = settle(play, 30);
    expect(end).toBeLessThan(4000);
  });

  test("a fold along a line whose flap is still in the air turns a flap of its own", () => {
    const play = laid(fold4);
    const flying = (now: number) =>
      play
        .draw(now, [], false)
        .items.some((i) => i.kind !== "disc" && ["flap-line", "paper-back"].includes(i.tone.token));
    const next = played(fold4, start, { fold: { line: "v1" } });
    play.show(picture(fold4, next), { fold: { line: "v1" } }, true, 0);
    expect(flying(100)).toBe(true);
    // A handle's fold along the same line: its flap starts flat, from the state before it.
    const again = played(fold4, next, { fold: { line: "v1" } });
    play.show(picture(fold4, again), { fold: { line: "v1" } }, true, 100);
    expect(flying(100)).toBe(false);
    expect(flying(200)).toBe(true);
  });

  test("by a drag short of half: the flap springs back, and no fold is made", () => {
    const play = laid(fold4);
    const parts = play.parts("en", origin);
    const a1 = box(parts, "A1");
    const from = middle(a1);
    play.down(from, 0);
    expect(play.move([a1.x + a1.width * 0.9, from[1]], 20)).toBe(true);
    expect(play.up(30)).toBeUndefined();
    expect(play.moving).toBe(true);
    settle(play, 30);
    // With reduced motion, the flap goes at once.
    play.reduced = true;
    play.down(from, 5000);
    play.move([a1.x + a1.width * 0.9, from[1]], 5020);
    expect(play.up(5030)).toBeUndefined();
    expect(play.moving).toBe(false);
  });

  test("by a drag the pointer loses, or one pointing at no line, or past the sheet: no fold", () => {
    const play = laid(fold4);
    const parts = play.parts("en", origin);
    const a1 = box(parts, "A1");
    const from = middle(a1);
    play.down(from, 0);
    play.move([a1.x + a1.width * 2, from[1]], 20);
    play.cancel();
    expect(play.up(30)).toBeUndefined();
    expect(play.moving).toBe(false);
    // Up and to the left, toward no line: the drag lifts nothing.
    play.down(from, 100);
    expect(play.move([from[0] - 40, from[1] - 3], 120)).toBe(false);
    expect(play.up(130)).toBeUndefined();
    // Off the sheet, a press is nothing; far above the table, the ray meets nothing.
    expect(play.down([2, 2], 200)).toBeUndefined();
    expect(play.up(210)).toBeUndefined();
    play.down(from, 300);
    expect(play.move([from[0], -1e6], 310)).toBe(false);
    play.up(320);
  });

  test("by a key: the tab's fold, its smaller side or the other", () => {
    const play = laid(fold4);
    const v1 = { name: "v1", vertical: true, k: 1 };
    expect(play.tab(v1, false)).toMatchObject({ side: "a" });
    expect(play.tab(v1, true)).toMatchObject({ side: "b" });
    const v3 = { name: "v3", vertical: true, k: 3 };
    expect(play.tab(v3, false)).toMatchObject({ side: "b" });
    expect(play.tab(v3, true)).toMatchObject({ side: "a" });
    // The side the key chose is the side the flap turns.
    const next = played(fold4, start, { fold: { line: "v3" } });
    play.show(picture(fold4, next), { fold: { line: "v3" } }, true, 0);
    const flap = play
      .draw(200, [], false)
      .items.filter((i) => i.kind === "fill" && i.tone.token === "paper");
    expect(flap.length).toBeGreaterThan(0);
  });

  test("on a large sheet a tab only on every other line or fewer, every line a part, its key and a drag across it", () => {
    const fold26 = read({
      sheet: { rows: 26, cols: 26, marks: { A1: { color: "red" } } },
      operations: { fold: { color: "red" } },
    });
    const play = laid(fold26, "above");
    const parts = play.parts("en", origin);
    const lines = parts?.map((p) => p.id).filter((id) => /^[vh][0-9]+$/.test(id));
    expect(lines).toHaveLength(50);
    expect(play.down(middle(box(parts, "v13")), 0)).toMatchObject({
      kind: "fold",
      line: { name: "v13" },
    });
    play.finish();
    // v12's tab is left out: a tap where it would stand is no fold along it.
    expect(play.down(middle(box(parts, "v12")), 10)).not.toMatchObject({ line: { name: "v12" } });
    play.up(20);
    play.finish();
    expect(play.tab({ name: "v12", vertical: true, k: 12 }, false)).toMatchObject({
      kind: "fold",
      line: { name: "v12" },
    });
    const m12 = box(parts, "M12");
    const m13 = box(parts, "M13");
    play.down(middle(m12), 100);
    play.move([m13.x + m13.width * 0.9, middle(m12)[1]], 120);
    expect(play.up(130)).toMatchObject({ kind: "fold", line: { name: "v12" }, side: "a" });
    play.finish();
    // Lit by its key, or marked, a left-out tab is drawn and takes a tap.
    const at = middle(box(parts, "v12"));
    const discAt = (items: readonly Item[]) =>
      items.some(
        (i) => i.kind === "disc" && Math.hypot(i.centre[0] - at[0], i.centre[1] - at[1]) < 1,
      );
    expect(discAt(play.draw(200, [], false).items)).toBe(false);
    play.light("v12");
    expect(discAt(play.draw(210, [], false).items)).toBe(true);
    expect(play.down(at, 220)).toMatchObject({ line: { name: "v12" } });
    play.light(undefined);
    expect(discAt(play.draw(230, [{ id: "v12", kind: "path", label: "1" }], false).items)).toBe(
      true,
    );
    expect(play.down(at, 240)).toMatchObject({ line: { name: "v12" } });
    play.draw(250, [], false);
    expect(play.down(at, 260)).not.toMatchObject({ line: { name: "v12" } });
  });

  test("on a large sheet a camera framing a line keeps its tab on the canvas", () => {
    const fold26 = read({
      sheet: { rows: 26, cols: 26 },
      operations: { fold: { color: "red" } },
    });
    const play = laid(fold26, "above");
    play.frameParts(["v12", "Z1"]);
    settle(play, 0);
    const tab = box(play.parts("en", origin), "v12");
    expect(tab.y).toBeGreaterThanOrEqual(0);
    expect(tab.x).toBeGreaterThanOrEqual(0);
    expect(tab.x + tab.width).toBeLessThanOrEqual(SCREEN.width);
  });
});

describe("paint, taps and marks on the canvas", () => {
  test("a tap on a cell is a tap, and paint comes on in its time", () => {
    const play = laid(paint3);
    const parts = play.parts("en", origin);
    expect(parts?.map((p) => p.id)).toHaveLength(9);
    const b2 = box(parts, "B2");
    expect(play.down(middle(b2), 0)).toBeUndefined();
    expect(play.up(10)).toEqual({ kind: "cell", index: 4 });
    // A drag on a sheet with no lines turns nothing.
    play.down(middle(b2), 20);
    expect(play.move([b2.x + 3 * b2.width, b2.y], 30)).toBe(false);
    expect(play.up(40)).toBeUndefined();
    const after = played(paint3, cells.start(paint3), { paint: { cell: "B2" } });
    play.show(picture(paint3, after), { paint: { cell: "B2" } }, true, 100);
    const early = play.draw(150, [], false);
    expect(early).toMatchObject({ moving: false, animating: true });
    const late = play.draw(100 + SPRING.ink, [], false);
    expect(late.animating).toBe(false);
    const blue = late.items.find((i) => i.kind === "fill" && i.tone.token === "blue");
    expect(blue).toMatchObject({ alpha: 1 });
    // The goal's cell is outlined in the goal's colour, dashed, over a band of the ink that reads
    // on it.
    const under = late.items.findIndex((i) => i.kind === "stroke" && i.tone.token === "on-blue");
    expect(under).toBeGreaterThan(0);
    expect(late.items[under + 1]).toMatchObject({ kind: "stroke", tone: { token: "blue" } });
    expect(late.items[under + 1]).toHaveProperty("dash");
  });

  test("a finger's drift on a small cell is still a tap, and a drag past it is none", () => {
    const big = read({ sheet: { rows: 26, cols: 26 }, operations: { paint: { color: "red" } } });
    const play = laid(big, "above");
    const m13 = box(play.parts("en", origin), "M13");
    expect(m13.width).toBeLessThan(TAP_SLOP * 2);
    const [x, y] = middle(m13);
    play.down([x, y], 0);
    // Past the share of a cell that starts a drag on the plane, short of the finger's drift.
    expect(play.move([x + TAP_SLOP - 1, y], 10)).toBe(false);
    expect(play.up(20)).toEqual({ kind: "cell", index: 12 * 26 + 12 });
    play.down([x, y], 30);
    play.move([x + TAP_SLOP + 1, y], 40);
    expect(play.up(50)).toBeUndefined();
  });

  test("a pointer over a tab marks its line, and a key's line is marked too", () => {
    const play = laid(fold4);
    const v2 = middle(box(play.parts("en", origin), "v2"));
    expect(play.move(v2, 0)).toBe(true);
    expect(play.move(v2, 10)).toBe(false);
    const dashed = () =>
      play
        .draw(20, [], false)
        .items.filter((i) => i.kind === "stroke" && i.dash !== undefined && !i.closed).length;
    expect(dashed()).toBe(1);
    play.leave();
    expect(dashed()).toBe(0);
    play.light("h1");
    expect(dashed()).toBe(1);
    play.light(undefined);
    expect(dashed()).toBe(0);
  });

  test("lays the marks and the cells' names over the sheet", () => {
    const play = laid(fold4);
    const marks = [
      { id: "A1", kind: "highlight" },
      { id: "B2", kind: "path", label: "2" },
      { id: "v1", kind: "path", label: "1" },
      { id: "h2", kind: "outcome same" },
      { id: "C3", kind: "unknown" },
      { id: "Z9", kind: "hint" },
    ];
    const plain = play.draw(0, [], false).items.length;
    const items = play.draw(0, marks, true).items.slice(plain);
    const words = items.filter((i) => i.kind === "text").map((i) => i.text);
    expect(words).toEqual([
      ...["A", "B", "C", "D"].flatMap((r) => [1, 2, 3, 4].map((c) => `${r}${c}`)),
      "2",
      "1",
    ]);
    const strokes = items.filter((i) => i.kind === "stroke");
    // A1's ring, B2's, v1 along and round its tab, h2 along and round its tab.
    expect(strokes).toHaveLength(6);
    expect(strokes.map((s) => s.tone.token)).toEqual([
      "violet",
      "violet",
      "violet",
      "violet",
      "amber",
      "amber",
    ]);
    for (const item of items) {
      if (item.kind === "text") expect(item.size).toBeGreaterThanOrEqual(11 / 1.5);
    }
  });

  test("names on a large sheet keep to the least size, and words on a tab stand upright", () => {
    const big = read({ sheet: { rows: 26, cols: 26 }, operations: { paint: { color: "red" } } });
    const names = big.sheet.rows * big.sheet.cols;
    const items = markList(
      { rows: 26, cols: 26, lines: [{ name: "v1", vertical: true, k: 1 }] },
      picture(big, cells.start(big)).places.map((p) => p.name),
      [{ id: "v1", kind: "path", label: "3" }],
      true,
      tableCamera(26, 26, 1280, 800),
      2,
    );
    const texts = items.filter((i) => i.kind === "text");
    expect(texts).toHaveLength(names + 1);
    expect(texts.at(-1)).toMatchObject({ text: "3", size: 13 });
    expect((texts.at(-1) as { matrix: readonly number[] }).matrix.slice(0, 4)).toEqual([
      2, 0, 0, 2,
    ]);
    for (const t of texts.slice(0, -1)) expect(t.size).toBeGreaterThan(24);
  });
});

describe("what the two drawings share", () => {
  const start = cells.start(fold4);
  const shown = picture(fold4, start);

  test("the marks of a lesson, its hint, the solver, the highlights and the cursor, in order", () => {
    const lesson = {
      step: 0,
      scene: "s",
      position: start,
      path: [],
      fork: [],
      parts: ["B2"],
      hidden: [],
      solver: {
        shows: ["best_path" as const],
        asks: "fewest" as const,
        distance: 4,
        nearest: 4,
        next: [],
        best: [{ move: { fold: { line: "v1" } }, state: start }],
        layers: [],
      },
    };
    const tutor = {
      answers: { asks: "fewest" as const, distance: 4, nearest: 4, next: [], best: [], layers: [] },
      shows: new Set(["outcomes" as const]),
    };
    expect(sheetMarks(shown, lesson, tutor, ["C3"], "D4")).toEqual([
      { id: "B2", kind: "lesson" },
      { id: "v1", kind: "hint" },
      { id: "C3", kind: "highlight" },
      { id: "D4", kind: "cursor" },
    ]);
    expect(sheetMarks(shown, undefined, undefined, [], undefined)).toEqual([]);
    expect(
      sheetMarks(
        shown,
        { ...lesson, solver: { ...lesson.solver, shows: [] } },
        undefined,
        [],
        undefined,
      ),
    ).toEqual([{ id: "B2", kind: "lesson" }]);
  });

  test("the layer of a graph, found once for a view and a graph", () => {
    const keep = layerKeeper();
    const view = {};
    const layers = [[{ state: start, distance: 1 }]];
    expect(keep(view, start, layers)).toBe(0);
    // Kept: a state the graph lacks is not looked up again for the same view and graph.
    expect(keep(view, { marks: {} }, layers)).toBe(0);
    expect(keep({}, { marks: {} }, layers)).toBe(-1);
  });

  test("the cells a change painted, and the cell an arrow takes the cursor to", () => {
    const after = picture(fold4, played(fold4, start, { fold: { line: "v2" } }));
    expect([...inked(shown, after)]).toEqual([3]);
    expect([...inked(after, shown)]).toEqual([]);
    const sheet: Picture = shown;
    expect(arrow(sheet, 0, "ArrowRight")).toBe(1);
    expect(arrow(sheet, 0, "ArrowUp")).toBe(0);
    expect(arrow(sheet, 15, "ArrowDown")).toBe(15);
    expect(arrow(sheet, 5, "ArrowLeft")).toBe(4);
    expect(arrow(sheet, 5, "ArrowDown")).toBe(9);
    expect(arrow(sheet, 5, "Enter")).toBeUndefined();
  });
});
