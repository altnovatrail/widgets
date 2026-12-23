import { describe, expect, test } from "vitest";
import type { Scene } from "../../kinds/cipher/scene.ts";
import { reckon } from "../cards/picture.ts";
import type { Box } from "../frame.ts";
import { around, COLUMN, layout, SIZES, spread, stripSign, TARGET } from "./layout.ts";
import { partsOf, targetsOf } from "./shown.ts";
import { named, overlap, PANEL, sceneOf, vectors, WIDTHS, within } from "./vectors.fixture.ts";

const right = (b: Box): number => b.x + b.width;
const bottom = (b: Box): number => b.y + b.height;
const size = (b: Box): [number, number] => [b.width, b.height];

const keyWrite = named("cipher-key-write");

/** A scene of the tests' own at the schema's most: four codes of three signs, a word of four, strips of four codes of three. */
const most = sceneOf({
  signs: {
    dot: { mark: "dot" },
    dash: { mark: "dash" },
    left: { arrow: "left" },
    right: { arrow: "right" },
  },
  key: [
    { value: "A", code: ["dot", "dash", "left"] },
    { value: "B", code: ["dash", "dot", "right"] },
    { value: "C", code: ["left", "right", "dot"] },
    { value: "D", code: ["right", "left", "dash"] },
  ],
  note: [
    ["dot", "dash", "left"],
    ["dash", "dot", "right"],
    ["left", "right", "dot"],
    ["right", "left", "dash"],
  ],
  read: true,
  word: "DCBA",
  write: true,
  box: [
    {
      id: "a",
      strip: [
        ["right", "left", "dash"],
        ["left", "right", "dot"],
        ["dash", "dot", "right"],
        ["dot", "dash", "left"],
      ],
    },
    { id: "b", strip: [["dot"], ["dash"]] },
  ],
});

describe("the brief's sizes", () => {
  test("Ключ on a phone's panel: six lines of 140 by 36 in two columns of three, read down each, 288 across", () => {
    const l = layout(keyWrite, PANEL);
    expect(l.device).toBe("phone");
    for (const line of l.lines) expect(size(line.box)).toEqual([140, 36]);
    const [k1, k2, k3, k4] = l.lines.map((line) => line.box) as Box[];
    expect([k2?.x, k3?.x]).toEqual([k1?.x, k1?.x]);
    expect((k2 as Box).y).toBeGreaterThan((k1 as Box).y);
    expect((k4 as Box).y).toBe((k1 as Box).y);
    expect((k4 as Box).x - right(k1 as Box)).toBe(8);
    expect(l.key.width).toBe(288);
    expect(l.key.x).toBe((PANEL - 288) / 2);
    // A line's sign is 26, its value's cell at its right end, the "=" before it.
    const first = l.lines[0] as (typeof l.lines)[number];
    expect(first.signs.map(size)).toEqual([[26, 26]]);
    expect(right(first.cell as Box)).toBe(right(k1 as Box) - SIZES.phone.pad);
    expect(right(first.signs[0] as Box)).toBe((first.cell as Box).x - SIZES.phone.equals);
  });

  test("Ключ's note: four codes of one sign of 32, 16 apart past their slots of 36 by 36, under the key past a hairline", () => {
    const l = layout(keyWrite, PANEL);
    expect(l.noteSign).toBe(32);
    for (const code of l.codes) {
      expect(size(code.box)).toEqual([32, 32]);
      expect(size(code.slot.box)).toEqual([36, 36]);
      // The slot centred under its code.
      expect(code.slot.box.x + 18).toBe(code.box.x + 16);
      expect(code.slot.box.y).toBe(bottom(code.box) + SIZES.phone.slot.gap);
    }
    const slots = l.codes.map((code) => code.slot.box);
    for (let i = 1; i < slots.length; i++) {
      expect((slots[i] as Box).x - right(slots[i - 1] as Box)).toBe(16);
    }
    expect((l.note as Box).y).toBe(bottom(l.key) + 2 * SIZES.phone.rule);
    expect(l.figures.filter((f) => f.look === "rule")).toHaveLength(2);
  });

  test("the word SHIP: a column of 36 for each letter, a slot under each, three strips of 92 by 40 in one line", () => {
    const l = layout(keyWrite, PANEL);
    expect(l.wordSign).toBe(32);
    for (const letter of l.letters) {
      expect(size(letter.box)).toEqual([36, 32]);
      expect(size(letter.slot.box)).toEqual([36, 36]);
    }
    expect(l.things.map((t) => t.form)).toEqual(["strip", "strip", "strip"]);
    for (const thing of l.things) expect(size(thing.box)).toEqual([92, 40]);
    expect(new Set(l.things.map((t) => t.box.y)).size).toBe(1);
    expect(right(l.box as Box) - (l.box as Box).x).toBe(3 * 92 + 2 * 6);
    expect((l.box as Box).y).toBeGreaterThan(bottom(l.letters[0]?.slot.box as Box));
  });

  test("on an iPad: lines of 200 by 52, signs of 40, slots of 52", () => {
    const l = layout(keyWrite, 640);
    expect(l.device).toBe("ipad");
    for (const line of l.lines) {
      expect(size(line.box)).toEqual([200, 52]);
      expect(line.signs.map(size)).toEqual([[40, 40]]);
    }
    for (const code of l.codes) expect(size(code.slot.box)).toEqual([52, 52]);
    expect(l.noteSign).toBe(48);
  });

  test("at the schema's most, four codes of three signs of 22 lie 8 apart in 288, a word of four too", () => {
    const l = layout(most, PANEL);
    expect(l.noteSign).toBe(22);
    expect(around(l.codes.map((c) => c.box)).width).toBe(4 * 66 + 3 * 8);
    expect(l.wordSign).toBe(22);
    expect(around(l.letters.map((c) => c.slot.box)).width).toBe(4 * 66 + 3 * 8);
    for (const part of partsOf(l, most, {}, "en")) {
      expect(within(part.box, { x: 0, y: 0, width: PANEL, height: l.height })).toBe(true);
    }
  });
});

describe("the key's columns", () => {
  test(`a key of ${COLUMN} lines or fewer lies in one column, centred`, () => {
    const l = layout(named("cipher-cases"), PANEL);
    expect(l.lines).toHaveLength(3);
    expect(new Set(l.lines.map((line) => line.box.x)).size).toBe(1);
    expect(l.key.x).toBe((PANEL - 140) / 2);
  });

  test("a key of five fills its first column with three and its second with two", () => {
    const l = layout(named("cipher-fork-pot"), PANEL);
    const xs = l.lines.map((line) => line.box.x);
    expect(xs.slice(0, 3).every((x) => x === xs[0])).toBe(true);
    expect(xs.slice(3).every((x) => x === xs[3])).toBe(true);
    expect(xs[3]).toBeGreaterThan(xs[0] as number);
  });

  test("the signs of a line of three end at its '=', whatever their count", () => {
    const l = layout(most, PANEL);
    for (const line of l.lines) {
      expect(line.signs).toHaveLength(3);
      expect(right(line.signs[2] as Box)).toBe(line.cell.x - SIZES.phone.equals);
      expect(line.signs[0]?.x).toBeGreaterThanOrEqual(line.box.x + SIZES.phone.pad);
    }
  });
});

describe("the places keep from step 1", () => {
  test("steps 2, 3 and 4 of Ключ lay the key, the note and its slots alike, steps 3 and 4 the word and the box", () => {
    for (const width of WIDTHS) {
      const [read, encode, write] = [
        "cipher-key-read",
        "cipher-key-encode",
        "cipher-key-write",
      ].map((file) => layout(named(file), width));
      for (const l of [encode, write]) {
        expect(l?.lines).toEqual(read?.lines);
        expect(l?.codes).toEqual(read?.codes);
      }
      expect(write?.letters).toEqual(encode?.letters);
      expect(write?.things).toEqual(encode?.things);
    }
  });

  test("the row under the note is kept where the scene lays no slot, and no slot is drawn there", () => {
    const riddle = layout(named("cipher-riddle"), PANEL);
    expect(riddle.figures.some((f) => f.look === "slot")).toBe(false);
    const code = riddle.codes[0];
    expect((riddle.box as Box).y).toBeGreaterThan(bottom(code?.slot.box as Box));
  });

  test("a scene with no note lays the word under the key's hairline; one with no box draws no second", () => {
    const l = layout(named("ciphers-bell-shapes"), PANEL);
    expect(l.note).toBeNull();
    expect(l.box).toBeNull();
    expect(l.figures.filter((f) => f.look === "rule")).toHaveLength(1);
    expect((l.word as Box).y).toBe(bottom(l.key) + 2 * SIZES.phone.rule);
    expect(l.height).toBe(bottom(l.letters[0]?.slot.box as Box) + SIZES.phone.top);
  });

  test("a key alone lays no hairline and ends under the key", () => {
    const alone = layout(
      sceneOf({
        signs: { dot: { mark: "dot" }, dash: { mark: "dash" } },
        key: [{ value: "E", code: ["dot"] }],
      }),
      PANEL,
    );
    expect(alone.figures.filter((f) => f.look === "rule")).toHaveLength(0);
    expect(alone.height).toBe(bottom(alone.key) + SIZES.phone.top);
    expect([alone.note, alone.word, alone.box]).toEqual([null, null, null]);
  });
});

describe("Options", () => {
  test("three words lie in pills of 80 by 36 in one line; five in lines of three and two", () => {
    const riddle = layout(named("cipher-riddle"), PANEL);
    expect(riddle.things.map((t) => t.form)).toEqual(["word", "word", "word"]);
    for (const t of riddle.things) expect(size(t.box)).toEqual([80, 36]);
    expect(new Set(riddle.things.map((t) => t.box.y)).size).toBe(1);
    const hen = layout(named("ciphers-note-hen"), PANEL);
    const lines = new Map<number, number>();
    for (const t of hen.things) lines.set(t.box.y, (lines.get(t.box.y) ?? 0) + 1);
    expect([...lines.values()]).toEqual([3, 2]);
  });

  test("five strips lie in lines of three and two, each line centred", () => {
    const l = layout(named("ciphers-label-bus"), PANEL);
    const ys = l.things.map((t) => t.box.y);
    expect(ys.filter((y) => y === ys[0])).toHaveLength(3);
    const second = l.things.slice(3).map((t) => t.box);
    expect(second[0]?.x).toBe((PANEL - 2 * 92 - 6) / 2);
  });

  test("strips of pairs keep the brief's cell, their signs 12; strips past it at the least widen every cell", () => {
    const st = SIZES.phone.strip;
    expect(
      stripSign(
        named("ciphers-write-hat-pairs").box?.flatMap((t) => ("strip" in t ? [t.strip] : [])) ?? [],
        st,
      ),
    ).toEqual({ side: 12, cell: 92 });
    expect(stripSign([[["a"], ["b"], ["c"], ["d"]]], st)).toEqual({ side: 16, cell: 92 });
    expect(stripSign([[["a"]]], st)).toEqual({ side: 20, cell: 92 });
    const wide = stripSign(
      [
        [
          ["a", "b", "c"],
          ["a", "b", "c"],
          ["a", "b", "c"],
          ["a", "b", "c"],
        ],
      ],
      st,
    );
    expect(wide).toEqual({ side: 12, cell: 12 * 12 + 3 * 6 + 2 * 4 });
    const l = layout(most, PANEL);
    for (const t of l.things) expect(t.box.width).toBe(wide.cell);
  });
});

describe("the strips' letters on a task", () => {
  const bus = named("ciphers-label-bus");
  const letters = (scene: Scene, width = PANEL, hidden: readonly string[] = []) => {
    const l = layout(scene, width, hidden, true);
    const written = l.figures.flatMap((f) => (f.look === "strip-letter" ? [f] : []));
    return { l, written };
  };

  test("each strip has the letter of its ID, 14 on a phone and 20 on an iPad, before its cell and clear of it", () => {
    for (const [width, size] of [
      [PANEL, 14],
      [640, 20],
    ] as const) {
      const { l, written } = letters(bus, width);
      expect(l.things.map((t) => t.letter)).toEqual(["A", "B", "C", "D", "E"]);
      expect(written.map((f) => (f.el === "text" ? [f.text, f.size] : []))).toEqual(
        ["A", "B", "C", "D", "E"].map((letter) => [letter, size]),
      );
      const grounds = l.figures.flatMap((f) => (f.el === "rect" && f.look === "strip" ? [f] : []));
      for (const [i, { box }] of l.things.entries()) {
        const face = written[i];
        const ground = grounds[i] as Box;
        if (face?.el !== "text") throw new Error("a letter is a text");
        expect(face.x - size / 2).toBeGreaterThanOrEqual(box.x - 2);
        expect(face.x + (reckon(face.text) * size) / 2).toBeLessThan(ground.x);
        expect(face.y).toBe(box.y + box.height / 2);
        expect(right(ground)).toBe(right(box));
        for (const stamp of l.stamps.filter((s) => within(s.box, box))) {
          expect(within(stamp.box, ground)).toBe(true);
        }
      }
    }
  });

  test("a letter is the strip's own, whatever place it stands in", () => {
    const turned = { ...bus, box: [...(bus.box ?? [])].reverse() };
    const { l } = letters(turned);
    expect(l.things.map((t) => [t.id, t.letter])).toEqual([
      ["box-e", "E"],
      ["box-d", "D"],
      ["box-c", "C"],
      ["box-b", "B"],
      ["box-a", "A"],
    ]);
    // A strip a view hides takes its letter with it, and no other changes its own.
    const some = letters(bus, PANEL, ["box-b"]);
    expect(some.l.things.map((t) => t.letter)).toEqual(["A", "C", "D", "E"]);
    expect(some.written).toHaveLength(4);
  });

  test("the cells stay where a lesson lays them, and a lesson's strips, words and longer IDs have no letter", () => {
    const lesson = layout(bus, PANEL);
    const { l } = letters(bus);
    expect(l.things.map((t) => t.box)).toEqual(lesson.things.map((t) => t.box));
    expect(l.height).toBe(lesson.height);
    expect(lesson.things.every((t) => t.letter === null)).toBe(true);
    expect(lesson.figures.some((f) => f.look === "strip-letter")).toBe(false);
    expect(letters(named("ciphers-note-hen")).written).toEqual([]);
    const long = {
      ...bus,
      box: (bus.box ?? []).map((t, i) => (i === 1 ? { ...t, id: "second" } : t)),
    };
    expect(letters(long).written).toEqual([]);
    expect(letters(long).l.figures).toEqual(layout(long, PANEL).figures);
  });

  test("the part names the strip by its letter on a task, by its place in a lesson", () => {
    const label = (l: ReturnType<typeof layout>, lang: "en" | "ru") =>
      partsOf(l, bus, {}, lang).find((p) => p.id === "box-d")?.label;
    expect(label(letters(bus).l, "en")).toMatch(/strip D: orange diamond/);
    expect(label(letters(bus).l, "ru")).toMatch(/полоса D: /);
    expect(label(layout(bus, PANEL), "en")).toMatch(/strip 4: orange diamond/);
  });
});

describe("the row of options on a step that hides it", () => {
  const hen = named("ciphers-note-hen");
  const bus = named("ciphers-label-bus");
  const parts = (scene: Scene, hidden: readonly string[] = []) =>
    partsOf(layout(scene, PANEL, hidden), scene, {}, "en");
  const boxes = (scene: Scene) => new Map(parts(scene).map((p) => [p.id, p.box]));

  test("leaves every part shown where it lies with nothing hidden, a thing hidden not laid", () => {
    const cases: readonly (readonly [Scene, readonly string[]])[] = [
      [hen, ["box-neh"]],
      [hen, ["box-hen", "box-pen"]],
      [bus, ["box-b"]],
      [bus, ["box-d", "box-e"]],
    ];
    for (const [scene, hidden] of cases) {
      const all = boxes(scene);
      const shown = parts(scene, hidden);
      expect(shown.map((p) => p.id)).toEqual([...all.keys()].filter((id) => !hidden.includes(id)));
      // The box keeps its lines down to the last that holds a thing shown.
      for (const p of shown.filter((q) => q.id !== "box"))
        expect(p.box, p.id).toEqual(all.get(p.id));
    }
  });

  test("draws nothing of a thing hidden: no pill, no words, no strip, no code", () => {
    const all = layout(hen, PANEL);
    const some = layout(hen, PANEL, ["box-neh"]);
    expect(some.figures.length).toBe(all.figures.length - 2);
    expect(some.figures.some((f) => f.el === "text" && f.text === "NEH")).toBe(false);
    const strips = layout(bus, PANEL);
    const fewer = layout(bus, PANEL, ["box-a"]);
    const a = strips.things[0]?.box as Box;
    expect(fewer.figures.length).toBe(strips.figures.length - 1);
    expect(fewer.stamps.length).toBeLessThan(strips.stamps.length);
    expect(fewer.stamps.some((s) => within(s.box, a))).toBe(false);
    expect(fewer.stamps).toEqual(strips.stamps.filter((s) => !within(s.box, a)));
  });

  test("takes no room for its last line hidden whole, nor for the box hidden, nor its hairline", () => {
    const all = layout(hen, PANEL);
    const first = layout(hen, PANEL, ["box-pen", "box-he"]);
    expect(first.height).toBeLessThan(all.height);
    expect(first.box?.y).toBe(all.box?.y);
    expect(bottom(first.box as Box)).toBeLessThan(bottom(all.box as Box));
    // A first line hidden whole keeps its room: the second does not move.
    expect(layout(hen, PANEL, ["box-hen", "box-neh", "box-ten"]).height).toBe(all.height);
    for (const hidden of [["box"], ["box-hen", "box-neh", "box-ten", "box-pen", "box-he"]]) {
      const none = layout(hen, PANEL, hidden);
      expect(none.box).toBeNull();
      expect(none.things).toEqual([]);
      expect(none.height).toBeLessThan(all.box?.y ?? 0);
      expect(none.figures.filter((f) => f.look === "rule")).toHaveLength(
        all.figures.filter((f) => f.look === "rule").length - 1,
      );
      expect(parts(hen, hidden).map((p) => p.id)).toEqual(
        [...boxes(hen).keys()].filter((id) => id !== "box" && !id.startsWith("box-")),
      );
    }
  });
});

test("spread keeps columns the most apart, nearer where the room ends, and centres them", () => {
  expect(spread([36, 36], 298, 16)).toEqual([(298 - 88) / 2, (298 - 88) / 2 + 52]);
  expect(spread([88, 88, 88], 298, 16)).toEqual([5, 105, 205]);
  // Past the room the gaps close and the columns stay centred.
  expect(spread([100, 100, 100], 298, 16)).toEqual([-1, 99, 199]);
  expect(spread([40], 298, 16)).toEqual([129]);
});

describe("every vector at every width", () => {
  test.each(WIDTHS)(
    "at %d every part lies within the panel, nothing overlaps, every target at least 24 and apart",
    { timeout: 60_000 },
    (width) => {
      const all = vectors.flatMap((v) => [
        { ...v, lettered: false },
        { ...v, lettered: true },
      ]);
      for (const { file, scene, states, lettered } of all) {
        const l = layout(scene, width, [], lettered);
        const panel = { x: 0, y: 0, width, height: l.height };
        for (const part of partsOf(l, scene, states[0] ?? {}, "en")) {
          expect(within(part.box, panel), `${file} ${part.id}`).toBe(true);
        }
        const places = [
          ...l.lines.map((line) => line.box),
          ...l.codes.flatMap((code) => [code.box, code.slot.box]),
          ...l.letters.flatMap((letter) => [letter.box, letter.slot.box]),
          ...l.things.map((thing) => thing.box),
        ];
        for (const [i, a] of places.entries()) {
          for (const b of places.slice(i + 1)) expect(overlap(a, b), file).toBe(false);
        }
        for (const code of l.codes) {
          for (const sign of code.signs) expect(within(sign.box, code.box), file).toBe(true);
        }
        for (const stamp of l.stamps) expect(within(stamp.box, panel), file).toBe(true);
        const targets = targetsOf(l, scene);
        for (const [i, t] of targets.entries()) {
          expect(Math.min(t.box.width, t.box.height), `${file} ${t.id}`).toBeGreaterThanOrEqual(
            TARGET,
          );
          for (const u of targets.slice(i + 1)) expect(overlap(t.box, u.box), file).toBe(false);
        }
      }
    },
  );
});
