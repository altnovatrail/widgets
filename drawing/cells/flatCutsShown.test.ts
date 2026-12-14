// What the tutor shows of the cuts of the flat panel, worked out in Node: the parts of the sheet
// tinted apart as the state's cuts, the walls and the holes leave it, or as an option's cut would;
// the copy of the answer's cut ringed; what the cells and the copies then say; a copy and a part's
// letter highlighted; the parts a lay of one part over another acts on; and why a showing has
// nothing to show.
import { describe, expect, test } from "vitest";
import type { Move, Scene } from "../../kinds/cells/kind.ts";
import type { Box } from "../frame.ts";
import type { Drawn } from "../line/shapes.ts";
import { named, PANEL, read, stateAfter, tapped, written } from "./flat.fixture.ts";
import { flatLayout, flatParts } from "./flat.ts";
import { optionCuts, partsShown, tintFigures } from "./flatCuts.ts";
import { type FlatAsked, moveParts, placeShown, SHOWN, shownFigures } from "./flatShowing.ts";

const key = named("cutting-key");
const riddle = named("cutting-riddle");
const fork = named("cutting-fork");
const cut = (side: string): Move => ({ cut: { side } });
/** The answer's cut, B, as the learner taps it on step 4 of the key. */
const B = ["h2:2", "v2:B", "h1:4", "h2:1", "h1:3"];

const nothing: FlatAsked = { lesson: undefined, showing: undefined, highlights: [], names: false };

/** The three layers the panel lays for what is asked, at a state, on a phone's panel. */
function layers(scene: Scene, asked: Partial<FlatAsked>, state = stateAfter(scene)) {
  const l = flatLayout(scene, PANEL);
  const parts = flatParts(scene, state, l, "en");
  return { l, parts, ...shownFigures(scene, l, parts, { ...nothing, ...asked }) };
}

const rects = (drawn: readonly Drawn[], look: string): readonly Box[] =>
  drawn.flatMap((d) =>
    d.el === "rect" && d.look === look
      ? [{ x: d.x, y: d.y, width: d.width, height: d.height }]
      : [],
  );

describe("the parts of the sheet the tutor tints", () => {
  test("are the parts the state's cuts leave, and none until the cut parts the bar", () => {
    expect(partsShown(key, stateAfter(key))).toBe("nothing-to-show");
    const four = stateAfter(key, ...B.slice(0, 4).map(cut));
    expect(partsShown(key, four)).toBe("nothing-to-show");
    const all = stateAfter(key, ...B.map(cut));
    const b = optionCuts(key)?.[1]?.parts;
    expect(partsShown(key, all)).toEqual({ tints: b });
  });

  test("are the parts an option's cut would leave, its cut not made, and the parts the walls make", () => {
    const cuts = optionCuts(key) ?? [];
    for (const option of cuts) {
      expect(partsShown(key, stateAfter(key), option.id)).toEqual({ tints: option.parts });
    }
    expect(partsShown(key, stateAfter(key), "z")).toBe("not-an-option");
    expect(partsShown(fork, stateAfter(fork), "a")).toBe("not-an-option");
    // The mat's walls part it into three, with no cut.
    expect(partsShown(fork, stateAfter(fork))).toEqual({ tints: [0, 0, 1, 0, 1, 1, 2, 2, 2] });
    // A hole is no part.
    const arch = read({ ...written("cutting-arch-biscuit-share"), view: "flat" });
    const e = partsShown(arch, stateAfter(arch), "e") as { tints: readonly number[] };
    expect(e.tints).toEqual([0, 0, 1, 1, 0, -1, -1, 1]);
    // An option whose cut leaves the bar whole tints nothing.
    const whole = read({
      ...written("cutting-key"),
      options: [
        { id: "a", operations: { cut: { sides: ["v2:A"] } } },
        { id: "b", operations: { cut: { sides: ["v2:B", "h1:3", "h1:4", "h2:1", "h2:2"] } } },
      ],
    });
    expect(partsShown(whole, stateAfter(whole), "a")).toBe("nothing-to-show");
    // Past eight parts two would take one tone: the bar cut into its twelve squares is refused,
    // and into five it is not.
    const lines = ["v1", "v2", "v3"].flatMap((v) => ["A", "B", "C"].map((r) => `${v}:${r}`));
    const across = ["h1", "h2"].flatMap((h) => ["1", "2", "3", "4"].map((c) => `${h}:${c}`));
    expect(partsShown(key, stateAfter(key, ...[...lines, ...across].map(cut)))).toBe(
      "too-many-parts",
    );
    const five = stateAfter(
      key,
      ...["v1:A", "v2:A", "v3:A", "h1:1", "h1:2", "h1:3", "h1:4"].map(cut),
    );
    expect((partsShown(key, five) as { tints: readonly number[] }).tints).toEqual([
      ...[0, 1, 2, 3],
      ...[4, 4, 4, 4, 4, 4, 4, 4],
    ]);
    // On the table no part is drawn.
    expect(partsShown(named("cut-cases"), stateAfter(named("cut-cases")))).toBe("not-seen-flat");
  });

  test("tint each cell's square in its part's tone, over the squares and under all else, a hole none", () => {
    const state = stateAfter(key, ...B.map(cut));
    const { tints } = partsShown(key, state) as { tints: readonly number[] };
    const { l, tints: drawn, under, over } = layers(key, { showing: { tints } }, state);
    expect(rects(drawn, "flat-tint part-0")).toEqual(l.cells.slice(0, 6));
    expect(rects(drawn, "flat-tint part-1")).toEqual(l.cells.slice(6));
    expect([...under, ...over]).toEqual([]);
    // The squares the tints lie over are the layout's first figures, the cells' own.
    expect(l.figures.slice(0, l.ground).every((f) => f.look === "flat-cell")).toBe(true);
    expect(l.figures[l.ground]?.look).not.toBe("flat-cell");
    // Each of eight parts takes a tone of its own; a hole takes none.
    const many = tintFigures([0, 4, 7, -1], l.cells);
    expect(many.map((f) => f.look)).toEqual([
      "flat-tint part-0",
      "flat-tint part-4",
      "flat-tint part-7",
    ]);
  });

  test("say on each cell the part it lies in, by its tone, never a count", () => {
    const { tints } = partsShown(fork, stateAfter(fork)) as { tints: readonly number[] };
    const l = flatLayout(fork, PANEL);
    const said = (lang: "en" | "ru") =>
      flatParts(fork, stateAfter(fork), l, lang, undefined, { tints })
        .filter((p) => /^[A-C][1-3]$/.test(p.id))
        .map((p) => p.look);
    expect(said("en")).toEqual([
      ...["in the orange part", "in the orange part", "in the blue part"],
      ...["in the orange part", "in the blue part", "in the blue part"],
      ...["in the green part", "in the green part", "in the green part"],
    ]);
    expect(said("ru")[2]).toBe("в голубой части");
    expect(said("ru")[8]).toBe("в зелёной части");
    expect(said("en").join(" ")).not.toMatch(/\d/);
  });
});

describe("the answer among the copies of the options' cuts", () => {
  test("is the option the key names, the copy ringed in the answer's green and said to be it", () => {
    expect(placeShown(key, "answer")).toEqual({ key: "b" });
    expect(placeShown(riddle, "answer")).toEqual({ key: "b" });
    // A cut has no way to show.
    expect(placeShown(key, "way")).toBe("no-position");
    const { parts, over } = layers(key, { showing: { key: "b" } });
    const copy = parts.find((p) => p.id === "option-b")?.box as Box;
    const inset = SHOWN.row;
    expect(rects(over, "mark answer")).toEqual([
      {
        x: copy.x + inset,
        y: copy.y + inset,
        width: copy.width - 2 * inset,
        height: copy.height - 2 * inset,
      },
    ]);
    // Where a tap chooses an option, the answer chosen says both.
    const chosen = tapped("cutting-key");
    const l = flatLayout(chosen, PANEL);
    const looks = flatParts(chosen, stateAfter(chosen, { option: "b" }), l, "en", undefined, {
      key: "b",
    })
      .filter((p) => p.id.startsWith("option-"))
      .map((p) => p.look);
    expect(looks).toEqual(["", "chosen, the answer", "", ""]);
  });

  test("is none on the fork's mat, which has no goal", () => {
    expect(placeShown(fork, "answer")).toBe("no-goal");
  });
});

describe("the highlights of the lesson's hints on cuts", () => {
  test("outline a copy round its box, and a part's letter on its cell", () => {
    const { parts, under, over } = layers(key, { highlights: ["option-c"] });
    expect(rects(over, "mark highlight")).toEqual([parts.find((p) => p.id === "option-c")?.box]);
    expect(under).toEqual([]);
    const letter = layers(fork, { highlights: ["thing-a"] });
    const a1 = letter.l.cells[0] as Box;
    expect(rects(letter.under, "mark highlight")).toEqual([a1]);
    // The nuts of step 3, two cells apart in one column, two outlines.
    const nuts = layers(key, { highlights: ["A2", "C2"] });
    expect(rects(nuts.under, "mark highlight")).toHaveLength(2);
  });

  test("of a lesson's lay of a part over another mark the letters of both", () => {
    expect(moveParts(fork, { lay_on: { part: "b", on: "a" } })).toEqual(["thing-b", "thing-a"]);
    expect(moveParts(fork, { lay_on: { part: "z", on: "a" } })).toEqual(["thing-a"]);
    expect(moveParts(fork, { lay_on: { part: 2, on: 3 } } as unknown as Move)).toEqual([]);
  });
});
