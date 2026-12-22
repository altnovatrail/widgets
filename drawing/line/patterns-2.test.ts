// The lesson of patterns of grade 2 on the stage, worked out in Node: the sign that a row goes on
// past its last place, the strip of the fork with a place supposed, the parts each step takes a tap
// on, and the keys along the lines, at a phone's sheet and an iPad's.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import type { State } from "../../kinds/line/line.ts";
import { parts } from "../../kinds/line/parts.ts";
import { itemStep } from "./gesture.ts";
import { layout, ONWARD, onwardApart, TARGET } from "./layout.ts";
import { goesOn, picture, placeLabel, stageParts } from "./picture.ts";
import { BREAK_OUT, placedLaid } from "./suppose.ts";
import { refusal, text } from "./text.ts";

const WIDTHS = [298, 390, 630];

const sceneOf = (name: string): Scene => {
  const read = line.read(
    (
      JSON.parse(
        readFileSync(new URL(`../../kinds/line/vectors/${name}.json`, import.meta.url), "utf8"),
      ) as { scene: unknown }
    ).scene,
  );
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const key = sceneOf("patterns-2-key");
const lines = sceneOf("patterns-2-key-lines");
const fork = sceneOf("patterns-2-fork");
const laidOf = (scene: Scene, width: number) =>
  layout(scene.line, width, false, false, false, [], goesOn(scene));

describe("a row that goes on past its last place", () => {
  test("is one whose goal asks past the places drawn", () => {
    const names = [
      ...["patterns-2-riddle", "patterns-2-key", "patterns-2-box", "patterns-2-fence-posts"],
      ...[
        "patterns-toy-queue-ducks",
        "patterns-picnic-fruit-kiwi",
        "patterns-shape-snake-sixty-two",
      ],
    ];
    for (const name of names) expect(goesOn(sceneOf(name)), name).toBe(true);
    for (const name of ["patterns-2-key-lines", "patterns-2-fork", "patterns-sam", "cases"]) {
      expect(goesOn(sceneOf(name)), name).toBe(false);
    }
  });

  test("keeps room for its sign past the last thing and inside the stage", () => {
    for (const name of ["patterns-2-key", "patterns-2-riddle"]) {
      const scene = sceneOf(name);
      for (const width of WIDTHS) {
        const l = laidOf(scene, width);
        const reach = onwardApart(l) + ONWARD.dot;
        const last = l.spots.at(-1)?.at.x as number;
        const x = l.onward?.x as number;
        expect(x - reach, `${name} ${width}`).toBeGreaterThan(last + l.thing / 2);
        expect(x + reach, `${name} ${width}`).toBeLessThan(width);
      }
    }
    expect(layout(key.line, 298).onward).toBeUndefined();
  });

  test("stands past the last line's end of a row laid in lines", () => {
    const l = layout(lines.line, 298, false, false, false, [], true);
    const last = l.spots.at(-1)?.at;
    expect(l.onward?.y).toBe(last?.y);
    expect(l.onward?.x).toBeGreaterThan((last?.x ?? 0) + l.thing / 2);
  });

  test("says so no more where a step hides the row's end", () => {
    expect(picture(key, line.start(key)).goesOn).toBe(true);
    expect(picture(key, line.start(key), ["4"]).goesOn).toBe(false);
    expect(text("en").goesOn).not.toBe(text("ru").goesOn);
  });
});

describe("a place supposed on the fork's strip", () => {
  const shownOf = (at: number) => picture(fork, { posts: [], supposed: { at } } as State);

  test("lays the part faded before the place, and rings the place with its number", () => {
    for (const width of WIDTHS) {
      const l = laidOf(fork, width);
      const right = placedLaid(shownOf(52), l);
      expect(right?.things.map(({ thing }) => "shape" in thing && thing.shape)).toEqual([
        ...["star", "moon", "moon"],
      ]);
      expect(right?.things.map(({ at }) => at)).toEqual([48, 49, 50].map((i) => l.spots[i]?.at));
      expect(right?.ring).toEqual({ at: l.spots[51]?.at, r: l.thing / 2 + BREAK_OUT });
      expect(right?.number?.text).toBe("52");
      expect(placedLaid(shownOf(53), l)?.things).toHaveLength(4);
      const given = placedLaid(shownOf(2), l);
      expect(given?.things).toEqual([]);
      expect(given?.number?.text).toBe("2");
      // The ring stays clear of the number under it.
      expect((given?.number?.at.y as number) - 6).toBeGreaterThan(
        (given?.ring.at.y as number) + (given?.ring.r as number),
      );
    }
    expect(placedLaid(picture(fork, line.start(fork)), laidOf(fork, 298))).toBeUndefined();
  });

  test("writes no number where the line writes none", () => {
    const bare = { ...fork, line: { ...fork.line, numbers: "none" as const } };
    const shown = picture(bare, { posts: [], supposed: { at: 52 } } as State);
    expect(placedLaid(shown, laidOf(bare, 298))?.number).toBeUndefined();
  });

  test("says it in the places' labels, and changes the ringed place's look", () => {
    const shown = shownOf(52);
    expect(placeLabel(shown, 49, "en")).toBe(
      "Place 49: empty, the row gone on with puts here: yellow star",
    );
    expect(placeLabel(shown, 52, "en")).toBe("Place 52: empty, the place tried");
    expect(placeLabel(shown, 52, "ru")).toBe("Место 52: пусто, пробное место");
    expect(placeLabel(shown, 53, "en")).toBe("Place 53: empty");
    const looks = stageParts(shown, laidOf(fork, 298), "en").filter((p) => p.look !== "");
    expect(looks.map((p) => [p.id, p.look])).toEqual([["52", "supposed"]]);
  });

  test("is refused in words of both languages", () => {
    for (const reason of ["left-out", "no-repeat"]) {
      expect(refusal(reason, "en")).not.toBe(text("en").refused);
      expect(refusal(reason, "ru")).not.toBe(text("ru").refused);
    }
  });
});

describe("the parts the lesson's steps take a tap on", () => {
  test("stand on both scenes of the key, each a target", () => {
    const rings = ["1", "2", "3"];
    const options = ["box-five", "box-one", "box-seven"];
    const rows = ["line-1-3", "line-4-6", "line-22-24", "line-25-27"];
    expect(parts(key).map((p) => p.id)).toEqual(expect.arrayContaining([...rings, "6"]));
    expect(parts(lines).map((p) => p.id)).toEqual(
      expect.arrayContaining([...rings, ...rows, ...options]),
    );
    for (const width of WIDTHS) {
      for (const [scene, ids] of [
        [key, ["1", "2", "3", "4", "5", "6"]],
        [lines, [...rows, ...options]],
        [fork, ["box-star", "box-moon", "box-heart"]],
      ] as const) {
        const laid = stageParts(picture(scene, line.start(scene)), laidOf(scene, width), "en");
        for (const id of ids) {
          const box = laid.find((p) => p.id === id)?.box;
          expect(
            Math.min(box?.width ?? 0, box?.height ?? 0),
            `${id} ${width}`,
          ).toBeGreaterThanOrEqual(TARGET);
        }
      }
    }
  });

  test("hold a line's things and its last number in its box, clear of the next line's", () => {
    for (const width of WIDTHS) {
      const l = laidOf(lines, width);
      const laid = stageParts(picture(lines, line.start(lines)), l, "en");
      const first = laid.find((p) => p.id === "line-22-24")?.box;
      const next = laid.find((p) => p.id === "line-25-27")?.box;
      const bottom = (first?.y ?? 0) + (first?.height ?? 0);
      expect(bottom).toBeGreaterThan((l.spots[23]?.at.y as number) + l.numberOff);
      expect((next?.y ?? 0) - bottom).toBeGreaterThanOrEqual(12);
    }
    const none = { ...lines, line: { ...lines.line, numbers: "none" as const } };
    const l = laidOf(none, 298);
    const box = stageParts(picture(none, line.start(none)), l, "en").find(
      (p) => p.id === "line-22-24",
    )?.box;
    expect(box?.height).toBe(l.thing);
  });
});

describe("the keys on a row laid in lines", () => {
  const rows = laidOf(lines, 298).lines?.rows ?? [];
  const step = (index: number, at: string, box = 3) =>
    itemStep("row", 27, box, index, at, index, rows);

  test("go a line down and up to the place under and over, past the lines left out, then to the box", () => {
    expect(step(1, "ArrowDown")).toBe(4);
    expect(step(4, "ArrowDown")).toBe(22);
    expect(step(22, "ArrowUp")).toBe(4);
    expect(step(25, "ArrowDown")).toBe(27);
    expect(step(1, "ArrowUp")).toBeUndefined();
    expect(step(25, "ArrowDown", 0)).toBeUndefined();
    expect(step(27, "ArrowUp")).toBe(27);
    expect(step(1, "ArrowRight")).toBe(2);
  });

  test("land on a shorter line's last place", () => {
    expect(
      itemStep("row", 25, 0, 19, "ArrowDown", 0, [
        [0, 9],
        [10, 19],
        [20, 24],
      ]),
    ).toBe(24);
  });
});
