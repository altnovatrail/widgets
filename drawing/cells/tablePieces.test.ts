// The pieces on the canvas, in Node: where each stands on its cell, alone or two to a cell, their
// parts and labels, chosen by a tap and sent by the next, dragged onto another cell, and sliding to
// their cell after a move by a key or a handle.
import { describe, expect, test } from "vitest";
import { cells } from "../../kinds/cells/index.ts";
import { picture } from "./picture.ts";
import { box, FRAME, laid, middle, origin, played, read, settle } from "./table.fixture.ts";
import type { Item } from "./tableItems.ts";
import { pieceSpots, SLIDE } from "./tablePieces.ts";

describe("pieces on the canvas", () => {
  const two = read({
    sheet: { rows: 3, cols: 3 },
    operations: { knight: { cell: "A1" }, bishop: { cell: "C1" } },
    goal: { bishop_on: { cell: "A3" } },
  });
  const pieceFills = (items: readonly Item[]) =>
    items.filter(
      (i): i is Extract<Item, { kind: "fill" }> => i.kind === "fill" && i.tone.token === "piece",
    );
  const near = (a: readonly number[], b: readonly number[]) =>
    Math.hypot((a[0] ?? 0) - (b[0] ?? 0), (a[1] ?? 0) - (b[1] ?? 0)) < 2;
  const discCentre = (fill: Extract<Item, { kind: "fill" }>) => {
    const xs = fill.points.map((p) => p[0]);
    const ys = fill.points.map((p) => p[1]);
    return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  };

  test("stand alone in a cell's middle, or two to a cell side by side", () => {
    const shown = picture(two, cells.start(two));
    const spots = pieceSpots(shown);
    expect(spots.get("knight")).toMatchObject({ at: [-1, 1, 0], size: 0.72 });
    const together = picture(two, { ...cells.start(two), bishop_at: "A1" });
    const both = pieceSpots(together);
    expect(both.get("knight")?.size).toBe(0.5);
    expect(both.get("knight")?.at[0]).toBeLessThan(both.get("bishop")?.at[0] as number);
  });

  test("are parts with their labels, framed by the camera, a tap on one chooses it and the next cell sends it there", () => {
    const play = laid(two, "above");
    const parts = play.parts("en", origin);
    expect(parts?.find((p) => p.id === "knight")).toMatchObject({
      label: "Knight on A1",
      look: "A1",
    });
    const knight = box(parts, "knight");
    expect(knight.width).toBeLessThan(box(parts, "A1").width);
    expect(play.down(middle(knight), 0)).toBeUndefined();
    const touch = play.up(10);
    expect(touch).toEqual({ kind: "cell", index: 0, piece: "knight" });
    expect(play.tapCell(0, "knight")).toEqual({});
    expect(play.selected).toBe("knight");
    const ringed = play.draw(20, [], false).items;
    expect(ringed.some((i) => i.kind === "stroke" && i.tone.token === "amber" && i.closed)).toBe(
      true,
    );
    expect(play.tapCell(7)).toEqual({ move: { knight: { to: "C2" } } });
    expect(play.selected).toBeUndefined();
    // The goal's circle holds the piece's own glyph, pale.
    expect(
      ringed.some((i) => i.kind === "fill" && i.tone.token === "paper-ink" && i.alpha === 0.2),
    ).toBe(true);
    play.frameParts(["knight"]);
    settle(play, 20);
    expect(box(play.parts("en", origin), "knight").width).toBeGreaterThan(knight.width);
    // A mark on a piece rings it.
    const marks = play.draw(5000, [{ id: "bishop", kind: "highlight" }], false).items;
    expect(marks.at(-1)).toMatchObject({ kind: "stroke", tone: { token: "violet" }, closed: true });
  });

  test("dragged onto another cell goes there, from where it was let go; dragged back home, stays", () => {
    const play = laid(two, "above");
    const parts = play.parts("en", origin);
    const bishop = middle(box(parts, "bishop"));
    const a3 = middle(box(parts, "A3"));
    play.down(bishop, 0);
    expect(play.move([bishop[0] + 3, bishop[1]], 10)).toBe(false);
    expect(play.move(a3, 20)).toBe(true);
    const carried = pieceFills(play.draw(20, [], false).items);
    expect(carried.some((fill) => near(discCentre(fill), a3))).toBe(true);
    expect(play.up(30)).toEqual({ kind: "drop", piece: "bishop", index: 2 });
    const after = played(two, cells.start(two), { bishop: { to: "A3" } });
    play.show(picture(two, after), { bishop: { to: "A3" } }, true, 30);
    expect(play.moving).toBe(true);
    // It sets off from where it was let go, and stands in its cell once it has gone.
    const first = pieceFills(play.draw(31, [], false).items);
    expect(first.some((fill) => near(discCentre(fill), a3))).toBe(true);
    const end = settle(play, 31);
    expect(end - 30).toBeLessThan(SLIDE + 2 * FRAME);
    // Dragged and let go on its own cell, it makes no move.
    const home = middle(box(play.parts("en", origin), "bishop"));
    play.down(home, 1000);
    play.move([home[0] + 30, home[1]], 1010);
    play.move(home, 1020);
    expect(play.up(1030)).toBeUndefined();
    // A pointer lost while it carries one leaves it where it stands.
    play.down(home, 2000);
    play.move([home[0] + 30, home[1]], 2010);
    play.cancel();
    expect(play.up(2020)).toBeUndefined();
  });

  test("a move by a key or a handle slides the piece from its cell, a new state cuts it short", () => {
    const play = laid(two, "above");
    const after = played(two, cells.start(two), { knight: { to: "C2" } });
    play.show(picture(two, after), { knight: { to: "C2" } }, true, 0);
    expect(play.draw(FRAME, [], false).moving).toBe(true);
    play.down([1, 1], 50);
    expect(play.moving).toBe(false);
    play.show(picture(two, after), { knight: { to: "C2" } }, true, 100);
    play.reduced = true;
    expect(play.draw(110, [], false).moving).toBe(false);
  });
});
