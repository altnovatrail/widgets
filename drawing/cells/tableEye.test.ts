// The eye over the sheet on the canvas, in Node: its first place by the sheet's size and the
// canvas's width, its move between its places with the framing, and its turn by a drag begun off
// the sheet or by the tutor, the tabs, names and parts kept true from every side. Time is given
// frame by frame.
import { describe, expect, test } from "vitest";
import { cells } from "../../kinds/cells/index.ts";
import { LEAST_TEXT } from "./geometry.ts";
import { picture } from "./picture.ts";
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
} from "./table.fixture.ts";
import { leastSide, MOVE, ORBIT, PRESETS, TAB, TAP_SLOP } from "./table.ts";
import { firstPosition, type Position, RATIO, TARGET } from "./tableEye.ts";
import { TablePlay } from "./tablePlay.ts";

describe("the eye's first place", () => {
  test("the eye first stands on the table over a small sheet, above a large one", () => {
    expect(firstPosition(4, 4)).toBe("table");
    expect(firstPosition(8, 8)).toBe("table");
    expect(firstPosition(9, 9)).toBe("table");
    expect(firstPosition(2, 10)).toBe("above");
    expect(firstPosition(26, 26)).toBe("above");
    expect(new TablePlay(picture(fold4, cells.start(fold4))).position).toBe("table");
  });

  test("above a smaller sheet too where the canvas is so narrow that the table lays a cell under a finger's size and above does not", () => {
    const side = (rows: number, cols: number, place: Position, width: number) =>
      leastSide(rows, cols, PRESETS[place], width, width / RATIO);
    // At a phone's width a sheet of 4 × 4 is laid under 24 CSS px on the table, over it above.
    expect(side(4, 4, "table", 390)).toBeLessThan(TARGET);
    expect(side(4, 4, "above", 390)).toBeGreaterThanOrEqual(TARGET);
    expect(firstPosition(4, 4, 390)).toBe("above");
    expect(firstPosition(6, 6, 390)).toBe("above");
    expect(firstPosition(4, 6, 390)).toBe("above");
    // Too small from either place: the table, as at any width.
    expect(side(7, 7, "above", 390)).toBeLessThan(TARGET);
    expect(firstPosition(7, 7, 390)).toBe("table");
    // Large enough on the table: the table.
    expect(firstPosition(3, 3, 390)).toBe("table");
    expect(firstPosition(4, 4, 640)).toBe("table");
    expect(firstPosition(9, 9, 640)).toBe("above");
    expect(firstPosition(26, 26, 1600)).toBe("above");
    // No width yet to go by.
    expect(firstPosition(4, 4, 0)).toBe("table");
  });

  test("is set by each width the canvas takes, at the proportion the widget asks, until the learner presses or keys", () => {
    // Taller than the widget asks, as before the host lays the height it asked: the width decides.
    const phone = { width: 390, height: 434, dpr: 2 };
    const play = new TablePlay(picture(fold4, cells.start(fold4)));
    play.resize({ width: 0, height: 0, dpr: 1 });
    expect(play.position).toBe("table");
    play.resize(phone);
    expect(play.position).toBe("above");
    // A host that grows the iframe in, or lays it at a provisional width first.
    play.resize(SCREEN);
    expect(play.position).toBe("table");
    play.resize(phone);
    expect(play.position).toBe("above");
    // A canvas with no room, hidden or collapsed, keeps the place it had.
    play.resize({ width: 0, height: 0, dpr: 1 });
    expect(play.position).toBe("above");
    play.hold();
    play.resize(SCREEN);
    expect(play.position).toBe("above");
    // A new scene stands it again by the canvas as it is, and lets it go by the width again.
    play.restart(picture(fold4, cells.start(fold4)));
    expect(play.position).toBe("table");
    play.resize(phone);
    expect(play.position).toBe("above");
    // The place given is kept whatever the size.
    const given = new TablePlay(picture(fold4, cells.start(fold4)), "table");
    given.resize(phone);
    expect(given.position).toBe("table");
  });

  test("stood again by a width, lays its framing at once, and a move shown holds it", () => {
    const phone = { width: 390, height: 244, dpr: 2 };
    const start = cells.start(fold4);
    const play = laid(fold4);
    expect(play.position).toBe("table");
    const before = box(play.parts("en", origin), "A1");
    play.resize(phone);
    expect(play.position).toBe("above");
    // From above, at once: no glide from the framing the table had.
    expect(play.draw(FRAME, [], false).moving).toBe(false);
    const above = box(play.parts("en", origin), "A1");
    expect(above.width).toBeCloseTo(above.height, 6);
    play.resize(SCREEN);
    expect(play.position).toBe("table");
    expect(play.draw(2 * FRAME, [], false).moving).toBe(false);
    expect(box(play.parts("en", origin), "A1").x).toBeCloseTo(before.x, 6);
    // The tutor's move, or the learner's, shown on the sheet holds the place it is seen from.
    play.show(
      picture(fold4, played(fold4, start, { fold: { line: "v2" } })),
      { fold: { line: "v2" } },
      false,
      3 * FRAME,
    );
    play.resize(phone);
    expect(play.position).toBe("table");
    // A state laid anew, with no move, holds nothing.
    const fresh = laid(fold4);
    fresh.show(picture(fold4, start), undefined, false, FRAME);
    fresh.resize(phone);
    expect(fresh.position).toBe("above");
  });

  test("is left where the learner or the tutor moved the eye before the canvas had room", () => {
    const phone = { width: 390, height: 244, dpr: 2 };
    const switched = new TablePlay(picture(fold4, cells.start(fold4)));
    switched.reduced = true;
    switched.toggle(0);
    switched.resize(phone);
    expect(switched.position).toBe("above");
    const tutor = new TablePlay(picture(fold4, cells.start(fold4)));
    tutor.reduced = true;
    tutor.turnTo({ place: "table" }, 0);
    tutor.resize(phone);
    expect(tutor.position).toBe("table");
    // A drag begun off the sheet that turns the eye holds the place it was turned off.
    const dragged = laid(fold4);
    dragged.down([5, 5], 0);
    expect(dragged.move([5 + 4 * TAP_SLOP, 5], FRAME)).toEqual({ kind: "turn" });
    dragged.up(2 * FRAME);
    dragged.resize(phone);
    expect(dragged.position).toBe("table");
  });
});

describe("the eye's move and the framing", () => {
  test("goes to the other place in half a second, the parts moving till it stands", () => {
    const play = laid(fold4);
    const before = box(play.parts("en", origin), "A1");
    play.toggle(0);
    expect(play.position).toBe("above");
    expect(play.moving).toBe(true);
    play.draw(MOVE / 2, [], false);
    expect(play.parts("en", origin)).toBeUndefined();
    const end = settle(play, MOVE / 2);
    expect(end).toBeGreaterThanOrEqual(MOVE);
    expect(end).toBeLessThan(MOVE + 100);
    const after = box(play.parts("en", origin), "A1");
    expect(after.width).toBeCloseTo(after.height, 6);
    expect(after).not.toEqual(before);
    play.reduced = true;
    play.toggle(end);
    expect(play.position).toBe("table");
    expect(play.draw(end, [], false).moving).toBe(false);
    expect(box(play.parts("en", origin), "A1").x).toBeCloseTo(before.x, 6);
  });

  test("frames a cell or a tab closer, and the whole sheet again", () => {
    const play = laid(fold4);
    const whole = box(play.parts("en", origin), "A1");
    play.frameParts(["A1", "nothing"]);
    expect(play.moving).toBe(true);
    const t = settle(play, 0);
    const near = box(play.parts("en", origin), "A1");
    expect(near.width).toBeGreaterThan(whole.width * 1.5);
    play.frameParts(["v3"]);
    const t2 = settle(play, t);
    expect(box(play.parts("en", origin), "v3").x).toBeGreaterThan(0);
    play.frameParts([]);
    settle(play, t2);
    expect(box(play.parts("en", origin), "A1").width).toBeCloseTo(whole.width, 3);
  });

  test("a new scene is laid at once, its paint on, its framing whole, the eye where its size puts it", () => {
    const play = laid(fold4);
    play.frameParts(["A1"]);
    play.light("v1");
    play.restart(picture(paint3, cells.start(paint3)));
    expect(play.picture.rows).toBe(3);
    expect(play.position).toBe("table");
    play.toggle(0);
    const big = read({ sheet: { rows: 12, cols: 12 }, operations: { fold: { color: "red" } } });
    play.restart(picture(big, cells.start(big)));
    expect(play.position).toBe("above");
    expect(play.moving).toBe(true);
    // Its first frame takes its framing, not the zoom of the scene before.
    play.draw(0, [], false);
    expect(play.moving).toBe(false);
    settle(play, 0);
    // No line is marked from the scene before.
    expect(
      play.draw(1000, [], false).items.some((i) => i.kind === "stroke" && i.dash !== undefined),
    ).toBe(false);
    play.restart(picture(paint3, cells.start(paint3)));
    settle(play, 0);
    expect(play.parts("en", origin)).toHaveLength(9);
  });
});

describe("the eye turned", () => {
  // The corner of the canvas: off the sheet and its tabs from any place, which the framing keeps
  // within 94% of the canvas's width and 92% of its height.
  const corner = [2, 2] as const;

  test("by a drag begun off the sheet, past a tap's drift, the sheet following the finger at once", () => {
    const play = laid(fold4);
    const before = box(play.parts("en", origin), "A1");
    expect(play.down(corner, 0)).toBeUndefined();
    expect(play.move([corner[0] + TAP_SLOP - 1, corner[1]], 10)).toBe(false);
    expect(play.moving).toBe(false);
    expect(play.move([corner[0] + 60, corner[1] + 20], 20)).toEqual({ kind: "turn" });
    expect(play.moving).toBe(true);
    expect(play.turned).toBe(true);
    expect(play.position).toBe("table");
    expect(play.parts("en", origin)).toBeUndefined();
    // A finger at rest mid-turn asks no frames: each of its moves draws one.
    expect(play.draw(20, [], false)).toMatchObject({ moving: true, animating: false });
    expect(play.move([corner[0] + 120, corner[1] + 40], 30)).toEqual({ kind: "turn" });
    expect(play.up(40)).toBeUndefined();
    // Let go, the eye stands where the drag turned it: the framing glides no more.
    expect(play.draw(40, [], false).moving).toBe(false);
    const after = box(play.parts("en", origin), "A1");
    expect(after).not.toEqual(before);
    // The same angles from the tutor give the same view.
    const twin = laid(fold4);
    twin.reduced = true;
    twin.turnTo(
      {
        azimuth: PRESETS.table.azimuth - 120 * ORBIT.azimuth,
        elevation: PRESETS.table.elevation + 40 * ORBIT.elevation,
      },
      0,
    );
    settle(twin, 0);
    const same = box(twin.parts("en", origin), "A1");
    expect(same.x).toBeCloseTo(after.x, 6);
    expect(same.y).toBeCloseTo(after.y, 6);
    expect(same.width).toBeCloseTo(after.width, 6);
  });

  test("a tap off the sheet is nothing, and a pointer lost leaves the eye where it was turned", () => {
    const play = laid(fold4);
    play.down(corner, 0);
    expect(play.up(10)).toBeUndefined();
    expect(play.turned).toBe(false);
    play.down(corner, 20);
    play.move([corner[0] + 50, corner[1]], 30);
    play.cancel();
    expect(play.turned).toBe(true);
    expect(play.draw(40, [], false).moving).toBe(false);
  });

  test("the switch brings a turned eye back to its place, then to the other", () => {
    const play = laid(fold4);
    const before = box(play.parts("en", origin), "A1");
    play.down(corner, 0);
    play.move([corner[0] + 80, corner[1] + 30], 10);
    play.up(20);
    play.toggle(20);
    expect(play.turned).toBe(false);
    expect(play.position).toBe("table");
    expect(play.moving).toBe(true);
    const end = settle(play, 20);
    expect(end).toBeGreaterThanOrEqual(20 + MOVE);
    expect(box(play.parts("en", origin), "A1").x).toBeCloseTo(before.x, 3);
    play.toggle(end);
    expect(play.position).toBe("above");
  });

  test("by the tutor to a place, to angles kept from where it stands, and to a place's own angles", () => {
    const play = laid(fold4);
    play.turnTo({ azimuth: Math.PI / 2 }, 0);
    expect(play.turned).toBe(true);
    expect(play.moving).toBe(true);
    const t = settle(play, 0);
    expect(t).toBeGreaterThanOrEqual(MOVE);
    // From the east the first column is the farthest: its cells lie higher on the canvas.
    const parts = play.parts("en", origin);
    expect(box(parts, "A1").y).toBeLessThan(box(parts, "A4").y);
    play.turnTo({ place: "above" }, t);
    expect(play.turned).toBe(false);
    expect(play.position).toBe("above");
    play.reduced = true;
    play.turnTo({ place: "table", elevation: 0.5 }, t);
    expect(play.position).toBe("table");
    expect(play.turned).toBe(true);
    expect(play.draw(t, [], false).moving).toBe(false);
    // The place above's own angles are that place.
    play.turnTo({ azimuth: 0, elevation: Math.PI / 2 }, t);
    expect(play.turned).toBe(false);
    expect(play.position).toBe("above");
    // A new scene stands the eye where its size puts it, turned no more.
    play.turnTo({ azimuth: 1 }, t);
    play.restart(picture(fold4, cells.start(fold4)));
    expect(play.turned).toBe(false);
    expect(play.position).toBe("table");
  });

  test("on a large sheet seen aslant, the tabs drawn and the names keep apart and on the canvas, every line a part", () => {
    const fold26 = read({
      sheet: { rows: 26, cols: 26, marks: { A1: { color: "red" } } },
      operations: { fold: { color: "red" } },
    });
    const play = laid(fold26, "above");
    play.reduced = true;
    play.turnTo({ azimuth: -0.96, elevation: 1.21 }, 0);
    const items = play.draw(0, [], false).items;
    const parts = play.parts("en", origin);
    expect(parts?.filter((p) => /^[vh][0-9]+$/.test(p.id))).toHaveLength(50);
    const discs = items.flatMap((i) => (i.kind === "disc" ? [i.centre] : []));
    expect(discs.length).toBeGreaterThan(4);
    for (const [i, a] of discs.entries()) {
      expect(a[0]).toBeGreaterThan(0);
      expect(a[1]).toBeGreaterThan(0);
      expect(a[0]).toBeLessThan(SCREEN.width);
      expect(a[1]).toBeLessThan(SCREEN.height);
      for (const b of discs.slice(i + 1)) {
        expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThanOrEqual(
          2 * TAB.radius + TAB.gap - 1e-6,
        );
      }
    }
    // The names of rows and columns keep the least size, however far the far corner lies, and the
    // numbers of the columns, shortened along an edge seen aslant, keep a gap of a fifth of their
    // width between them.
    for (const t of items) if (t.kind === "text") expect(t.size).toBeGreaterThanOrEqual(LEAST_TEXT);
    const numbers = items.flatMap((t) => (t.kind === "text" && /^\d+$/.test(t.text) ? [t] : []));
    expect(numbers.length).toBeGreaterThan(3);
    for (const [i, a] of numbers.slice(1).entries()) {
      const b = numbers[i] as (typeof numbers)[0];
      const across = Math.max(
        Math.hypot(a.matrix[0], a.matrix[1]),
        Math.hypot(b.matrix[0], b.matrix[1]),
      );
      const wide = 0.62 * 2 * b.size * across;
      expect(Math.hypot(a.matrix[4] - b.matrix[4], a.matrix[5] - b.matrix[5])).toBeGreaterThan(
        1.2 * wide,
      );
    }
  });

  test("seen from the far side, a tab, a tap and a drag across a line still fold and paint as they did", () => {
    const play = laid(fold4);
    play.reduced = true;
    play.turnTo({ azimuth: Math.PI, elevation: 0.6 }, 0);
    settle(play, 0);
    const parts = play.parts("en", origin);
    const a1 = box(parts, "A1");
    const a2 = box(parts, "A2");
    // From the north, A1 lies to the right of A2.
    expect(a1.x).toBeGreaterThan(a2.x);
    expect(play.down(middle(box(parts, "v1")), 0)).toMatchObject({
      kind: "fold",
      line: { name: "v1" },
    });
    play.up(10);
    play.down(middle(a1), 20);
    expect(play.up(30)).toEqual({ kind: "cell", index: 0 });
    play.down(middle(a1), 40);
    expect(play.move(middle(a2), 50)).toBe(true);
    expect(play.up(60)).toMatchObject({ kind: "fold", line: { name: "v1" }, side: "a" });
  });
});
