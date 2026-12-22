// The walk of an option's strip on the flat panel of cells, on the fork of the lesson of paths of
// grade 2: the figure at the strip's end or before what stops it, its way under the things, the row
// walked ringed in dashes and the cell the figure could not enter in red; the walk as far as its
// motion has come, and how long that runs; the words of the row and of the cell, in English and
// Russian; the part its move names; and the size of a board beside a strip whose runs are laid.
import { describe, expect, test } from "vitest";
import { cells as kind } from "../../kinds/cells/index.ts";
import type { Move, Scene } from "../../kinds/cells/kind.ts";
import type { State } from "../../kinds/cells/sheet.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { named, PANEL, read, stateAfter, written } from "./flat.fixture.ts";
import { cellSide, flatLayout, flatParts, flatShown } from "./flat.ts";
import {
  optionWalk,
  STOP,
  stopFigures,
  WALK_MS,
  walkedOut,
  walkersOf,
  walkMs,
  wayOf,
} from "./flatFigure.ts";
import { moveParts } from "./flatShowing.ts";
import { flatTapSaid } from "./text.ts";

const fork = named("paths-2-fork");
const walk = (option: string): Move => ({ walk_option: { option } });
const start = kind.start(fork);
const [a, b] = [stateAfter(fork, walk("a")), stateAfter(fork, walk("b"))];
const l = flatLayout(fork, PANEL);
const looks = (state: State, walked?: number) =>
  flatShown(fork, state, l, undefined, undefined, walked).figures.map((f) => f.look);

/** The cells by name, on the fork's board of 4 by 4. */
const at = (...names: readonly string[]) =>
  names.map((name) => "ABCD".indexOf(name.charAt(0)) * 4 + Number(name.slice(1)) - 1);

describe("the walk of an option's strip", () => {
  test("lays the figure and its way on the strip's cells, another walk in place of the last", () => {
    expect(optionWalk(fork, start)).toBeUndefined();
    expect(wayOf(fork, start)).toBeUndefined();
    expect(walkersOf(fork, start).map((w) => [w.part, w.cell])).toEqual([["figure", 0]]);
    expect(wayOf(fork, a)).toEqual(at("A1", "B1", "B2", "C2", "C3", "D3", "D4"));
    expect(walkersOf(fork, a)).toEqual([
      { part: "figure", cell: 15, look: { picture: "rabbit" }, bare: "finger" },
    ]);
    const other = stateAfter(fork, walk("a"), walk("b"));
    expect(wayOf(fork, other)).toEqual(at("A1", "A2", "B2", "B3", "C3"));
    expect(walkersOf(fork, other).map((w) => w.cell)).toEqual(at("C3"));
    // A scene that walks none lays none, whatever its state says.
    expect(optionWalk(named("paths-2-riddle"), { ...a })).toBeUndefined();
  });

  test("rings the row walked in dashes and the cell it could not enter in red, the row chosen in one line", () => {
    expect(looks(start)).toEqual([]);
    expect(looks(a)).toEqual(["flat-walked"]);
    expect(looks(b)).toEqual(["flat-walked", "flat-stop"]);
    expect(looks(stateAfter(fork, walk("b"), { option: "a" }))).toEqual([
      "flat-chosen",
      "flat-walked",
      "flat-stop",
    ]);
    expect(looks(stateAfter(fork, walk("b"), { option: "b" }))).toEqual([
      "flat-chosen",
      "flat-stop",
    ]);
    const [ring] = stopFigures(optionWalk(fork, b), l.cells);
    const cell = l.cells[at("C4")[0] as number];
    expect(ring).toMatchObject({ x: (cell?.x ?? 0) + STOP.inset, y: (cell?.y ?? 0) + STOP.inset });
  });

  test("is laid as far as its motion has come, the cell that stops it only at its end", () => {
    // B stands on five cells: a fifth of the motion on each.
    const reached = [0, 0.19, 0.21, 0.5, 0.99].map((share) => {
      const way = wayOf(fork, b, share) ?? [];
      expect(walkersOf(fork, b, share)[0]?.cell, String(share)).toBe(way.at(-1));
      return way.length;
    });
    expect(reached).toEqual([1, 1, 2, 3, 5]);
    expect(looks(b, 0.99)).toEqual(["flat-walked"]);
    expect(looks(b, 1)).toEqual(["flat-walked", "flat-stop"]);
  });

  test("runs a cell at a time where the state walks another option, and no longer than its most", () => {
    expect(walkMs(fork, start, b)).toBe(5 * WALK_MS.cell);
    expect(walkMs(fork, a, b)).toBe(5 * WALK_MS.cell);
    expect([walkMs(fork, b, b), walkMs(fork, b, start)]).toEqual([0, 0]);
    const long = read({
      sheet: { rows: 6, cols: 6, things: { pear: { picture: "pear" } }, holds: { A1: "pear" } },
      view: "flat",
      operations: { walk_option: {} },
      options: ["a", "b"].map((id) => ({
        id,
        operations: {
          strip: {
            from: "A1",
            arrows: [
              { repeat: 9, arrows: ["right", "right", "left", "left"] },
              "down",
              ...(id === "a" ? ["up"] : []),
            ],
          },
        },
      })),
      goal: { strip_to: { thing: "pear" } },
    });
    expect(walkMs(long, kind.start(long), stateAfter(long, walk("a")))).toBe(WALK_MS.most);
  });

  test("says in the row's part that its way is drawn and in the cell's that the way stops there", () => {
    const look = (scene: Scene, state: State, id: string, lang: "en" | "ru") =>
      flatParts(scene, state, l, lang).find((part) => part.id === id)?.look;
    expect(look(fork, b, "option-b", "en")).toBe("its way is drawn");
    expect(look(fork, stateAfter(fork, walk("b"), { option: "b" }), "option-b", "ru")).toBe(
      "выбрано, путь нарисован",
    );
    expect(look(fork, b, "option-a", "en")).toBe("");
    expect(look(fork, b, "C4", "en")).toBe("the way stops before it");
    expect(look(fork, b, "C4", "ru")).toBe("путь обрывается перед этой клеткой");
    expect(look(fork, a, "C4", "en")).toBe("");
  });

  test("says in the row's part that a way leaves the board, where no cell is ringed", () => {
    const { options: _, ...scene } = written("paths-2-fork");
    const strips = [["right", "up"], [{ repeat: 3, arrows: ["down", "right"] }]];
    const off = read({
      ...scene,
      options: strips.map((arrows, i) => ({
        id: "ab"[i],
        operations: { strip: { from: "A1", arrows } },
      })),
    });
    const at = flatLayout(off, PANEL);
    const state = stateAfter(off, walk("a"));
    expect(flatShown(off, state, at).figures.map((f) => f.look)).toEqual(["flat-walked"]);
    const row = (lang: "en" | "ru") =>
      flatParts(off, state, at, lang).find((part) => part.id === "option-a")?.look;
    expect(row("en")).toBe("its way is drawn, up to where it leaves the board");
    expect(row("ru")).toBe("путь нарисован до края поля");
  });

  test("names the row of the option its move walks", () => {
    expect(moveParts(fork, walk("b"))).toEqual(["option-b"]);
    expect(moveParts(fork, { walk_option: { option: 1 } } as unknown as Move)).toEqual([]);
  });
});

describe("a board beside a strip whose runs are laid under it", () => {
  test("has cells of 32 on a phone's panel, and at the test host's width as tall a board of 5 and of 7 rows", () => {
    const [key, frog] = [named("paths-2-key"), named("paths-cells-frog-hop-then-frame")];
    expect([cellSide(key, PANEL), cellSide(frog, PANEL)]).toEqual([32, 32]);
    expect([cellSide(key, PAGE_WIDTH), cellSide(frog, PAGE_WIDTH)]).toEqual([56, 40]);
    expect(cellSide(named("paths-2-riddle"), PANEL)).toBe(40);
  });

  test("keeps the cells of a strip with no runs, and a pointer's target on a sheet of many rows", () => {
    const plain = written("paths-2-key");
    const { runs: _, ...strip } = (plain.operations as { strip: Record<string, unknown> }).strip;
    expect(cellSide(read({ ...plain, operations: { strip } }), PANEL)).toBe(40);
    const tall = read({
      sheet: { rows: 26, cols: 2 },
      view: "flat",
      operations: {
        strip: { from: "A1", arrows: [{ repeat: 2, arrows: ["down"] }], shown: true, runs: true },
      },
    });
    expect(cellSide(tall, PANEL)).toBe(24);
  });
});

test("a trail the lesson's step laid to its end is told from one with a step left, and from the learner's own", () => {
  const key = named("paths-2-key");
  const steps = ["E2", "D2", "D3", "C3", "C4", "B4", "B5", "A5"].map((to) => ({ step: { to } }));
  const [whole, short] = [stateAfter(key, ...steps), stateAfter(key, ...steps.slice(0, 7))];
  expect(walkedOut(key, whole, whole)).toBe(true);
  expect(walkedOut(key, short, short)).toBe(false);
  expect(walkedOut(key, whole, short)).toBe(false);
  expect(walkedOut(key, whole, undefined)).toBe(false);
  expect(walkedOut(fork, b, b)).toBe(false);
});

test("the end of a trail is said in words", () => {
  const move = { move: { step: { to: "A1" } } };
  expect(flatTapSaid(move, "", "trail-end", "en")).toBe(
    "The trail goes no farther: step back along it.",
  );
  expect(flatTapSaid(move, "", "trail-done", "en")).toBe("The way is walked to its end.");
  expect(flatTapSaid(move, "", "trail-end", "ru")).toBe(
    "Дальше след не идёт: шагни назад по нему.",
  );
});
