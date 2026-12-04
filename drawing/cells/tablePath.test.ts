// The path on the canvas, in Node: the steps a drag from its end asks, its band through its cells'
// middles from a dot and its end a hollow disc, the cells its goal names outlined, and a drag from
// its end drawing it on cell by cell, asking a step once and taking back its own steps.

import { describe, expect, test } from "vitest";
import { cells } from "../../kinds/cells/index.ts";
import type { Scene } from "../../kinds/cells/kind.ts";
import type { State } from "../../kinds/cells/sheet.ts";
import { type Place, picture } from "./picture.ts";
import { box, FRAME, laid, middle, origin, played, read, SCREEN, settle } from "./table.fixture.ts";
import type { Item } from "./tableItems.ts";
import { corners, PATH_END, pathSteps } from "./tablePath.ts";
import { pieceSpots, SLIDE } from "./tablePieces.ts";
import { TablePlay } from "./tablePlay.ts";
import { placeLabel } from "./text.ts";

describe("the path on the canvas", () => {
  const route = read({
    sheet: { rows: 3, cols: 3, walls: [["B2", "C2"]] },
    operations: { path: { from: "A1" } },
    goal: { path_closed: {} },
  });
  const ends = read({
    sheet: { rows: 3, cols: 3 },
    operations: { path: { from: "A1", directions: ["right", "down"] } },
    goal: { path_count: { cell: "C3", through: ["B2"] } },
  });
  const bands = (items: readonly Item[]) =>
    items.filter((i) => i.kind === "fill" && i.tone.token === "piece" && i.points.length === 18);
  const hollows = (items: readonly Item[]) =>
    items.filter((i) => i.kind === "fill" && i.tone.token === "paper" && i.points.length === 32);
  // What the drawing does with a touch: each step played by the rules until one is refused, the
  // state then laid again as it was; a step back by the shell's undo, the state before laid.
  function drive(
    play: TablePlay,
    scene: Scene,
    states: State[],
    touch: ReturnType<TablePlay["move"]>,
    now: number,
  ): void {
    if (typeof touch !== "object") throw new Error("no touch");
    if (touch.kind === "back") {
      states.pop();
      play.show(picture(scene, states.at(-1) as State), undefined, true, now);
      return;
    }
    if (touch.kind !== "path") throw new Error(touch.kind);
    for (const index of touch.to) {
      const move = { path: { to: play.picture.places[index]?.name as string } };
      const next = cells.play(scene, states.at(-1) as State, move, { version: 0, seed: "0" });
      if (!next.ok) {
        play.show(play.picture, undefined, false, now);
        return;
      }
      states.push(next.state);
      play.show(picture(scene, next.state), move, true, now);
    }
  }

  test("steps along a row or a column of the end, onto each cell once the point is a fifth into it", () => {
    // From B2's middle, the plane's x to the right and its y toward the far edge.
    expect(pathSteps(3, 3, 4, [0.69, 0, 0])).toEqual([]);
    expect(pathSteps(3, 3, 4, [0.71, 0.4, 0])).toEqual([5]);
    expect(pathSteps(3, 3, 4, [-0.71, 0, 0])).toEqual([3]);
    expect(pathSteps(3, 3, 4, [0, 0.71, 0])).toEqual([1]);
    expect(pathSteps(3, 3, 4, [0, -0.71, 0])).toEqual([7]);
    // Past a corner, none; quick along a row, every cell passed, kept to the sheet.
    expect(pathSteps(3, 3, 4, [0.9, 0.6, 0])).toEqual([]);
    expect(pathSteps(3, 3, 0, [1.8, 1, 0])).toEqual([1, 2]);
    expect(pathSteps(3, 3, 0, [4, 1, 0])).toEqual([1, 2]);
  });

  test("is a band through its cells' middles from a dot, its end a hollow disc; a closed route has none", () => {
    const shown = picture(route, { marks: {}, path: ["A1", "A2", "B2"] });
    expect(shown.path).toEqual({ cells: [0, 1, 4], closed: false });
    expect(shown.pieces).toEqual([{ name: "path", cell: 4 }]);
    expect(shown.places.filter((p) => p.onPath).map((p) => p.name)).toEqual(["A1", "A2", "B2"]);
    expect(pieceSpots(shown).get("path")).toMatchObject({ at: [0, 0, 0], size: PATH_END });
    const play = new TablePlay(shown, "above");
    play.resize(SCREEN);
    const items = play.draw(0, [], false).items;
    expect(bands(items)).toHaveLength(2);
    expect(hollows(items)).toHaveLength(1);
    expect(play.parts("en", origin)?.find((p) => p.id === "path")?.label).toBe("Path's end on B2");
    expect(placeLabel(shown.places[1] as Place, shown, "ru")).toBe("A2, на пути");
    const closed = picture(route, { marks: {}, path: ["A1", "A2", "B2", "B1", "A1"] });
    expect(closed.path?.closed).toBe(true);
    expect(closed.pieces).toEqual([]);
    play.show(closed, { path: { to: "A1" } }, true, 10);
    const shut = play.draw(20, [], false).items;
    expect(bands(shut)).toHaveLength(4);
    expect(hollows(shut)).toHaveLength(0);
    // A run straight on is one band; a step not yet under way keeps its point.
    play.show(picture(route, { marks: {}, path: ["A1", "A2", "A3", "B3"] }), undefined, false, 30);
    expect(bands(play.draw(40, [], false).items)).toHaveLength(2);
    expect(
      corners([
        [0, 0, 0],
        [1, 0, 0],
        [1, 0, 0],
      ]),
    ).toHaveLength(3);
    // A state whose path the rules never draw shows none, its end off the sheet.
    const astray = picture(route, { marks: {}, path: ["B1"] });
    expect(astray.path).toBeUndefined();
    expect(astray.pieces).toEqual([{ name: "path" }]);
  });

  test("outlines the cell the path is to end on, and dashed the one it is to pass", () => {
    const shown = picture(ends, cells.start(ends));
    expect(shown.aim).toBe("end");
    expect(shown.places[8]).toMatchObject({ goal: true, through: false });
    expect(shown.places[4]).toMatchObject({ goal: false, through: true });
    expect(placeLabel(shown.places[8] as Place, shown, "en")).toBe("C3, the path to end here");
    expect(placeLabel(shown.places[4] as Place, shown, "en")).toBe("B2, the path to pass here");
    const items = laid(ends, "above").draw(0, [], false).items;
    const dashed = items.filter(
      (i) => i.kind === "stroke" && i.tone.token === "violet" && i.dash !== undefined,
    );
    expect(dashed).toHaveLength(1);
  });

  test("a step by a tap or a handle takes its end on to the cell, the line growing with it", () => {
    const play = laid(route, "above");
    const after = played(route, cells.start(route), { path: { to: "A2" } });
    play.show(picture(route, after), { path: { to: "A2" } }, true, 0);
    const tip = (now: number) => {
      const band = bands(play.draw(now, [], false).items)[0];
      return band?.kind === "fill" ? Math.max(...band.points.map((p) => p[0])) : Number.NaN;
    };
    const early = tip(FRAME);
    expect(play.moving).toBe(true);
    const end = settle(play, FRAME);
    expect(end).toBeLessThan(SLIDE + 3 * FRAME);
    expect(tip(end)).toBeGreaterThan(early + 10);
  });

  test("a drag from its end draws it on cell by cell, asks a step once, and drawn back takes back its own steps", () => {
    const play = laid(route, "above");
    const states: State[] = [cells.start(route)];
    const parts = play.parts("en", origin);
    const at = (id: string) => middle(box(parts, id));
    const a1 = at("path");
    expect(play.down(a1, 0)).toBeUndefined();
    expect(play.move([a1[0] + 3, a1[1]], 5)).toBe(false);
    const along = play.move(at("A3"), 10);
    expect(along).toEqual({ kind: "path", to: [1, 2] });
    drive(play, route, states, along, 10);
    expect(play.picture.path?.cells).toEqual([0, 1, 2]);
    // Laid at once, so that the end keeps up with the finger.
    expect(play.moving).toBe(false);
    expect(play.move(at("A3"), 15)).toBe(false);
    const down = play.move(at("B3"), 20);
    expect(down).toEqual({ kind: "path", to: [5] });
    drive(play, route, states, down, 20);
    // Back onto the cell before the end: its step taken back, and the one before it.
    const back = play.move(at("A3"), 30);
    expect(back).toEqual({ kind: "back" });
    drive(play, route, states, back, 30);
    expect(play.picture.path?.cells).toEqual([0, 1, 2]);
    drive(play, route, states, play.move(at("A2"), 40), 40);
    drive(play, route, states, play.move(at("B2"), 50), 50);
    expect(play.picture.path?.cells).toEqual([0, 1, 4]);
    // A step the rules refuse, through the wall, leaves the drag drawing, and is asked once.
    const wall = play.move(at("C2"), 60);
    expect(wall).toEqual({ kind: "path", to: [7] });
    drive(play, route, states, wall, 60);
    expect(play.picture.path?.cells).toEqual([0, 1, 4]);
    expect(play.move([at("C2")[0] + 2, at("C2")[1]], 65)).toBe(false);
    drive(play, route, states, play.move(at("A2"), 70), 70);
    drive(play, route, states, play.move(at("A1"), 80), 80);
    expect(play.picture.path?.cells).toEqual([0]);
    expect(play.move(at("A1"), 85)).toBe(false);
    expect(play.up(90)).toBeUndefined();
    // A drag drew no step back past its own: onto a visited cell is a step for the rules to refuse.
    const a2 = played(route, cells.start(route), { path: { to: "A2" } });
    play.show(picture(route, a2), { path: { to: "A2" } }, false, 100);
    const again = play.parts("en", origin);
    play.down(middle(box(again, "path")), 110);
    expect(play.move(middle(box(again, "A1")), 120)).toEqual({ kind: "path", to: [0] });
    // A step the drag did not ask, the tutor's, ends it: drawn back, it takes back nothing.
    const tutor = played(route, a2, { path: { to: "B2" } });
    play.show(picture(route, tutor), { path: { to: "B2" } }, true, 130);
    expect(play.move(middle(box(again, "A2")), 140)).toBe(false);
    // So does any other change of the state.
    play.down(middle(box(again, "B2")), 200);
    expect(play.move(middle(box(again, "C2")), 210)).toEqual({ kind: "path", to: [7] });
    play.show(picture(route, { marks: {}, path: ["A1", "B1"] }), undefined, false, 220);
    expect(play.move(middle(box(again, "A3")), 230)).toBe(false);
  });

  test("a quick drag stops at a step refused, and asks it no more; a drag that asks none is a tap", () => {
    const walled = read({
      sheet: { rows: 1, cols: 4, walls: [["A2", "A3"]] },
      operations: { path: { from: "A1" } },
    });
    const play = laid(walled, "above");
    const states: State[] = [cells.start(walled)];
    const parts = play.parts("en", origin);
    const at = (id: string) => middle(box(parts, id));
    play.down(at("A1"), 0);
    const quick = play.move(at("A4"), 10);
    expect(quick).toEqual({ kind: "path", to: [1, 2, 3] });
    drive(play, walled, states, quick, 10);
    expect(play.picture.path?.cells).toEqual([0, 1]);
    expect(play.move([at("A4")[0] - 2, at("A4")[1]], 20)).toBe(false);
    expect(play.up(30)).toBeUndefined();
    // A finger that drifts on the end past a tap's slop but steps nowhere chooses it.
    const end = at("A2");
    play.down(end, 100);
    expect(play.move([end[0] + 12, end[1]], 110)).toBe(false);
    expect(play.up(120)).toEqual({ kind: "cell", index: 1, piece: "path" });
  });

  test("a drag from a cell off the path's end draws nothing", () => {
    const play = laid(route, "above");
    const parts = play.parts("en", origin);
    play.down(middle(box(parts, "B2")), 0);
    expect(play.move(middle(box(parts, "B3")), 10)).toBe(false);
    expect(play.up(20)).toBeUndefined();
  });
});
