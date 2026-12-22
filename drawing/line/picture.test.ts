// What the drawing of line shows of a state: the posts, the gaps, the cuts, the jumper, the goal's
// stretch and the counters with what the goal asks of them; the parts the stage lays with their
// labels in both languages; and the words of a refusal.
import { describe, expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import { layout } from "./layout.ts";
import { counterText, gapId, jumps, picture, placeLabel, stageParts } from "./picture.ts";
import { counterName, language, refusal, text } from "./text.ts";

const scene = (input: unknown): Scene => {
  const read = line.read(input);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};

describe("the picture", () => {
  test("of a fence shows its posts, the gaps between them and its counters with the goal", () => {
    const fence = scene({
      line: { places: 8, first: 1, spacing: 2 },
      operations: { post: {} },
      goal: { counters: { is: { posts: 8 }, max: "length" } },
    });
    const shown = picture(fence, { posts: [5, 1, 3] });
    expect(shown.posts).toEqual([1, 3, 5]);
    expect(shown.gaps).toEqual([
      [1, 3],
      [3, 5],
    ]);
    expect(shown.post).toBe(true);
    expect(shown.cut).toBe(false);
    expect(shown.counters).toEqual([
      { name: "posts", value: 3, target: 8 },
      { name: "gaps", value: 2 },
      { name: "length", value: 8, asks: "max" },
    ]);
  });

  test("of a ring has a gap round past the last place, and a lone post's gap round to itself", () => {
    const ring = scene({ line: { places: 6, closed: true }, operations: { post: {} } });
    expect(picture(ring, { posts: [1, 4] }).gaps).toEqual([
      [1, 4],
      [4, 1],
    ]);
    expect(picture(ring, { posts: [2] }).gaps).toEqual([[2, 2]]);
    expect(picture(ring, { posts: [] }).gaps).toEqual([]);
  });

  test("of cuts leaves out an open line's ends, which a state from outside may name", () => {
    const log = scene({ line: { places: 6, first: 0 }, operations: { cut: {} } });
    const shown = picture(log, { posts: [], cuts: [0, 2, 5] });
    expect(shown.cuts).toEqual([2]);
    expect(shown.counters).toEqual([
      { name: "cuts", value: 1 },
      { name: "pieces", value: 2 },
    ]);
  });

  test("of a jumper shows it where it stands, at its start where the state names no place", () => {
    const frog = scene({
      line: { places: 9, first: 1 },
      operations: { jump: { from: 1, step: 2, back: true } },
      goal: { counters: { is: { at: 9 } } },
    });
    expect(picture(frog, { posts: [], at: 5 }).jumper).toEqual({
      from: 1,
      step: 2,
      back: true,
      trail: false,
      at: 5,
    });
    expect(picture(frog, { posts: [], at: 40 }).jumper?.at).toBe(1);
    expect(picture(frog, { posts: [] }).counters.map((c) => c.name)).toEqual(["at", "distance"]);
    expect(jumps(picture(frog, { posts: [] }))).toEqual(["forward", "back"]);
    const forward = scene({ line: { places: 4 }, operations: { jump: { from: 0, step: 1 } } });
    expect(jumps(picture(forward, { posts: [] }))).toEqual(["forward"]);
    expect(jumps(picture(scene({ line: { places: 4 }, operations: {} }), { posts: [] }))).toEqual(
      [],
    );
  });

  test("shows the line's counters where it has posts, a stretch asks them, or the goal names one", () => {
    const names = (input: unknown) =>
      picture(scene(input), { posts: [], cuts: [] }).counters.map((c) => c.name);
    expect(names({ line: { places: 4, posts: [1] }, operations: {} })).toEqual([
      "posts",
      "gaps",
      "length",
    ]);
    expect(names({ line: { places: 4 }, operations: { cut: {} } })).toEqual(["cuts", "pieces"]);
    expect(
      names({
        line: { places: 4 },
        operations: { cut: {} },
        goal: { counters: { is: { posts: 0 } } },
      }),
    ).toEqual(["posts", "gaps", "length", "cuts", "pieces"]);
    const stretch = scene({
      line: { places: 6, closed: true },
      operations: {},
      goal: { every: { from: 5, to: 2 } },
    });
    expect(picture(stretch, { posts: [] }).stretch).toEqual({ from: 5, to: 2 });
    expect(picture(stretch, { posts: [] }).counters).toHaveLength(3);
  });

  test("shows the places a jumper landed on or missed only where the goal names them", () => {
    const names = (input: unknown) =>
      picture(scene(input), { posts: [], at: 5 }).counters.map((c) => [c.name, c.value, c.asks]);
    const crab = { line: { places: 12, first: 1 }, operations: { jump: { from: 3, step: 2 } } };
    expect(names(crab)).toEqual([
      ["at", 5, undefined],
      ["distance", 2, undefined],
    ]);
    expect(names({ ...crab, goal: { counters: { min: "missed" } } })).toEqual([
      ["at", 5, undefined],
      ["distance", 2, undefined],
      ["missed", 10, "min"],
    ]);
    expect(names({ ...crab, goal: { counters: { max: "landed" } } })).toContainEqual([
      "landed",
      2,
      "max",
    ]);
  });
});

describe("the stage's parts", () => {
  const cases = scene({
    line: { places: 5, first: 1, posts: [5] },
    operations: { post: {}, cut: {}, jump: { from: 1, step: 2 } },
  });

  test("are each place, each gap and the jumper, by IDs from the scene and the state", () => {
    const shown = picture(cases, { posts: [2, 5], cuts: [3], at: 3 });
    const parts = stageParts(shown, layout(cases.line, 640), "en");
    expect(parts.map((p) => p.id)).toEqual(["1", "2", "3", "4", "5", "2-5", "jumper"]);
    expect(parts.map((p) => p.look)).toEqual(["", "post", "cut", "", "post", "", "3"]);
    expect(parts.find((p) => p.id === "2-5")?.label).toBe("The gap from 2 to 5");
    expect(parts.find((p) => p.id === "jumper")?.label).toBe("The jumper, on place 3");
    expect(parts.find((p) => p.id === "1")?.label).toBe("Place 1: the jumper's start");
    // A gap's box runs from its first post to its last, a pad round them.
    const middle = (id: string) => {
      const box = parts.find((p) => p.id === id)?.box;
      return (box?.x as number) + (box?.width as number) / 2;
    };
    const gap = parts.find((p) => p.id === "2-5")?.box;
    expect((gap?.x as number) + 8).toBeCloseTo(middle("2"), 6);
    expect((gap?.x as number) + (gap?.width as number) - 8).toBeCloseTo(middle("5"), 6);
    expect(gapId([4, 1])).toBe("4-1");
  });

  test("are labelled in Russian too", () => {
    const shown = picture(cases, { posts: [2, 5], cuts: [2], at: 1 });
    expect(placeLabel(shown, 2, "ru")).toBe("Место 2: столб, распил");
    expect(placeLabel(shown, 4, "ru")).toBe("Место 4");
    const parts = stageParts(shown, layout(cases.line, 640), "ru");
    expect(parts.find((p) => p.id === "jumper")?.label).toBe("Прыгун на месте 1");
    expect(text("ru").gap(4, 4)).toBe("Промежуток по кругу от 4 к нему же");
    expect(text("en").gap(4, 4)).toBe("The gap round from 4 back to it");
  });

  test("say what a place holds where the line has things: a thing, the ? or empty", () => {
    const row = scene({
      line: {
        places: 4,
        first: 1,
        things: { red: { bead: "red" }, star: { shape: "star", color: "yellow" } },
        holds: ["red", "?", null, "star"],
        box: ["red", "star"],
        posts: [1],
      },
      operations: { post: {}, fill: {} },
    });
    const shown = picture(row, { posts: [1], filled: { "3": "star" } });
    expect(shown.held).toEqual(["red", "?", "star", "star"]);
    expect([1, 2, 3, 4].map((n) => placeLabel(shown, n, "en"))).toEqual([
      "Place 1: red, a post",
      "Place 2: ?",
      "Place 3: yellow star",
      "Place 4: yellow star",
    ]);
    const empty = picture(row, { posts: [] });
    expect(placeLabel(empty, 3, "ru")).toBe("Место 3: пусто");
    expect(picture(cases, { posts: [] }).held).toBeNull();
    const bare = scene({ line: { places: 3, holds: [null, "?", null] }, operations: {} });
    expect(picture(bare, { posts: [] }).held).toEqual([null, "?", null]);
  });

  test('say a queue\'s names, and the option "It cannot be told" by its words, chosen', () => {
    const queue = scene({
      line: {
        places: 3,
        things: {
          bell: { picture: "bell" },
          nia: { picture: "girl", name: "Nia" },
          ben: { picture: "boy", name: "Ben" },
          untold: { words: "It cannot be told" },
        },
        holds: ["bell", "?", "nia"],
        box: ["ben", "untold"],
      },
      operations: { fill: {}, choose: {} },
    });
    const shown = picture(queue, { posts: [], filled: {}, chosen: "untold" });
    expect([0, 1, 2].map((n) => placeLabel(shown, n, "en"))).toEqual([
      "Place 0: bell",
      "Place 1: ?",
      "Place 2: Nia",
    ]);
    const parts = new Map(stageParts(shown, layout(queue.line, 298), "en").map((p) => [p.id, p]));
    expect(parts.get("box-ben")?.label).toBe("Options: Ben");
    expect(parts.get("box-untold")).toMatchObject({
      label: "Options: It cannot be told, chosen",
      look: "chosen",
    });
  });
});

describe("the words", () => {
  test("of a counter give its name, its value and what the goal asks", () => {
    expect(counterText({ name: "posts", value: 3, target: 8 }, "en")).toEqual({
      name: "Posts",
      value: "3",
      asked: "→ 8",
    });
    expect(counterText({ name: "gaps", value: 2, asks: "max" }, "ru").asked).toBe("наибольшее");
    expect(counterText({ name: "length", value: 0, asks: "min" }, "en").asked).toBe("the least");
    expect(counterText({ name: "cuts", value: 1 }, "ru")).toEqual({
      name: "Распилы",
      value: "1",
      asked: "",
    });
    expect(counterName("new_counter", "en")).toBe("new_counter");
    expect(counterName("landed", "ru")).toBe("Был на местах");
    expect(counterName("missed", "en")).toBe("Missed");
  });

  test("say each refusal of the kind in both languages, and any other as not allowed", () => {
    for (const code of [
      ...["no-place", "taken", "end", "cut", "not-a-jump", "no-back", "off-line"],
      ...["given", "not-in-box", "no-part", "no-thing", "untold", "no-queue", "not-hidden"],
    ]) {
      expect(refusal(code, "en")).not.toBe(text("en").refused);
      expect(refusal(code, "ru")).not.toBe(text("ru").refused);
    }
    expect(refusal("op-not-in-scene", "ru")).toBe("Так ходить нельзя.");
  });

  test("are in the text language, English where it is neither", () => {
    expect(language("ru-RU")).toBe("ru");
    expect(language("de")).toBe("en");
    for (const lang of ["en", "ru"] as const) {
      const said = text(lang);
      expect(said.jump(false, false)).not.toBe(said.jump(true, false));
      expect(said.jump(false, true)).not.toBe(said.jump(false, false));
      expect(said.jump(true, true)).not.toBe(said.jump(false, true));
      for (const shape of ["row", "upright", "round"]) {
        expect(said.line(5, 1, 5, shape)).toContain("5");
      }
      expect(new Set([said.enter("post"), said.enter("cut"), said.enter("jump")]).size).toBe(3);
    }
  });
});
