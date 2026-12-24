// The lesson of patterns of grade 3 on the stage, worked out in Node at a phone's sheet and an
// iPad's: the gaps of a row of figures framed from the middle of one place to the middle of the
// next, with the room for a host's hop over them; the row that stands still from the key's second
// step to its last; every part a step takes a tap on wide enough for a finger; and the white tiles.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import { figureFigures } from "./figure.ts";
import { ABOVE, gapFrame, layout, RAISED, TARGET } from "./layout.ts";
import { goesOn, picture, stageParts } from "./picture.ts";
import { stageMarks } from "./showing.ts";
import { thingName } from "./text.ts";

const PHONE = 298;
const WIDE = 630;
const WIDTHS = [PHONE, 390, WIDE];

const read = (input: unknown): Scene => {
  const scene = line.read(input);
  if (!scene.ok) throw new Error(JSON.stringify(scene.errors));
  return scene.scene;
};
const sceneOf = (name: string): Scene =>
  read(
    (
      JSON.parse(
        readFileSync(
          new URL(`../../kinds/line/vectors/patterns-3-${name}.json`, import.meta.url),
          "utf8",
        ),
      ) as { scene: unknown }
    ).scene,
  );
const laidOf = (scene: Scene, width: number, hidden: readonly string[] = []) =>
  layout(scene.line, width, false, false, false, hidden, goesOn(scene));
const partsOf = (scene: Scene, width: number, hidden: readonly string[] = []) =>
  new Map(
    stageParts(picture(scene, line.start(scene), hidden), laidOf(scene, width, hidden), "en").map(
      (part) => [part.id, part],
    ),
  );
const gaps = ["1-2", "2-3", "3-4", "4-5"];
/** Half a hop's stroke as a host draws it, with a pixel of air. */
const STROKE = 3;

describe("the gaps of a row of figures", () => {
  test("run from the middle of a place to the middle of the next, a hop over each on the stage", () => {
    for (const name of ["key-times", "key", "riddle", "box", "floor-blue-border"]) {
      const scene = sceneOf(name);
      for (const width of WIDTHS) {
        const l = laidOf(scene, width);
        const parts = partsOf(scene, width);
        for (let i = 0; i < l.spots.length - 1; i++) {
          const [a, b] = [l.spots[i], l.spots[i + 1]];
          if (a === undefined || b === undefined) throw new Error("two places");
          const part = parts.get(`${a.number}-${b.number}`);
          const at = `${name}, ${i} at ${width}`;
          expect(part?.box.x, at).toBeCloseTo(a.at.x);
          expect(part?.box.width, at).toBeCloseTo(b.at.x - a.at.x);
          expect(part?.box.y, at).toBeCloseTo(a.at.y - l.thing / 2);
          expect(part?.box.height, at).toBeCloseTo(l.thing);
          expect(part?.box.width, at).toBeGreaterThanOrEqual(TARGET);
          // A host draws the hop as half a circle on the frame's top, for the part has no outline.
          expect(part?.outline, at).toBeUndefined();
          const top = (part?.box.y ?? 0) - (part?.box.width ?? 0) / 2;
          expect(top - STROKE, at).toBeGreaterThanOrEqual(0);
          // A hint on the gap is the hop over it, as its frame would cut the figures.
          const [mark] = stageMarks(picture(scene, line.start(scene)), l, [
            { id: `${a.number}-${b.number}`, kind: "highlight" },
          ]);
          expect(mark !== undefined && "outline" in mark && mark.outline, at).toMatch(
            /^M [^MZ]* A /,
          );
        }
      }
    }
  });

  test("stay between the figures whose squares are parts, and between cards", () => {
    for (const name of ["key-squares", "fork"]) {
      const l = laidOf(sceneOf(name), PHONE);
      expect(l.strides, name).toBeUndefined();
      expect(gapFrame(l, 0).along, name).toBeLessThan(TARGET);
      expect((l.spots[0]?.at.y ?? 0) - l.thing / 2, name).toBeCloseTo(ABOVE);
    }
  });

  test("keep their hops under a row's braces, and under the posts the scene plays", () => {
    const row = {
      places: 4,
      first: 1,
      things: { one: { figure: ["#"] }, two: { figure: ["##"] } },
      holds: ["one", "two", null, null],
    };
    const braces = { runs: [{ from: 1, to: 3, worth: 8 }] };
    const over = read({ line: { ...row, braces }, operations: { post: {} } });
    for (const width of WIDTHS) {
      // The brace clears the hop where the scene plays posts under it and where it plays none.
      for (const posts of [false, true]) {
        const l = layout(over.line, width, posts);
        const { box } = gapFrame(l, 0);
        const [brace] = l.braces ?? [];
        expect(brace, String(width)).toBeDefined();
        expect((brace?.box.y ?? 0) + (brace?.box.height ?? 0)).toBeLessThanOrEqual(
          box.y - box.width / 2,
        );
      }
      const raised = layout(read({ line: row, operations: { post: {} } }).line, width, true);
      const frame = gapFrame(raised, 0).box;
      expect(frame.y).toBeGreaterThanOrEqual(RAISED);
      expect(frame.y - frame.width / 2).toBeGreaterThanOrEqual(STROKE);
    }
  });
});

describe("the steps of the key", () => {
  test("take a tap on squares a finger wide, on gaps and on options", () => {
    for (const width of WIDTHS) {
      const of = (name: string, ids: readonly string[], hidden: readonly string[] = []) => {
        const parts = partsOf(sceneOf(name), width, hidden);
        for (const id of ids) {
          const box = parts.get(id)?.box;
          expect(Math.min(box?.width ?? 0, box?.height ?? 0), `${id} at ${width}`).toBeGreaterThan(
            TARGET,
          );
        }
        return parts;
      };
      const squares = ["1-1", "2-1", "3-1", "4-1", "2-2", "3-2", "4-2"].map(
        (at) => `square-2-${at}`,
      );
      const first = of("key-squares", squares);
      for (const id of squares) expect(first.get(id)).toMatchObject({ look: "" });
      expect(first.get("square-2-3-2")?.label).toBe("Square of place 2, row 3, column 2");
      expect(of("key-times", gaps, ["box"]).has("box-c14")).toBe(false);
      of("key-times", ["box-c14", "box-c15", "box-c45"]);
      of("key", ["box-c43", "box-c45", "box-c46", "box-c49"]);
      of("fork", ["box-c31", "box-c32", "box-c34"]);
      of("box-times", ["box-c4", "box-c40", "box-c41"]);
      of("box", ["box-c164", "box-c167", "box-c171"]);
    }
  });

  test("move no place and no gap from the second step to the last, and in the last stage", () => {
    for (const width of WIDTHS) {
      const boxes = (name: string, ids: readonly string[], hidden: readonly string[] = []) => {
        const parts = partsOf(sceneOf(name), width, hidden);
        return ids.map((id) => parts.get(id)?.box);
      };
      const row = ["1", "2", "3", "4", "5", ...gaps];
      const second = boxes("key-times", row, ["box"]);
      expect(boxes("key-times", row)).toEqual(second);
      expect(boxes("key", row)).toEqual(second);
      expect(boxes("box", ["1", "2", "3", "box"])).toEqual(
        boxes("box-times", ["1", "2", "3", "box"]),
      );
    }
  });
});

describe("the white tiles of a floor", () => {
  const floor = sceneOf("floor-blue-border").line.things.get("f2");

  test("are drawn beside the blue, with no mark, and named apart from the count", () => {
    if (floor === undefined || !("figure" in floor)) throw new Error("a figure");
    const looks = figureFigures(floor).map((figure) => figure.look);
    expect(looks.filter((look) => look === "p-white")).toHaveLength(4);
    expect(looks.filter((look) => look === "p-blue")).toHaveLength(12);
    expect(looks).toHaveLength(16);
    expect(thingName(floor, "en")).toBe("a figure of 12 squares, and 4 white");
    expect(thingName(floor, "ru")).toBe("фигура из 12 клеток, и белых: 4");
  });
});
