// The solver's showings on the panel of cipher, in Node: the lookup and the answer of the lesson's
// scenes, one pair or all, their refusals, two showings of one version together, what each lays
// over the layout — a badge at each code, letter and line of a pair, the rings and the thing
// framed —, the lines laid in place of what the state lays, the parts' words in both languages, and
// every vector at every width.
import { describe, expect, test } from "vitest";
import { cipher } from "../../kinds/cipher/index.ts";
import type { Scene } from "../../kinds/cipher/kind.ts";
import type { Drawn } from "../line/shapes.ts";
import { markBox } from "../panel.ts";
import { layout } from "./layout.ts";
import {
  answerShown,
  covers,
  joined,
  laidLines,
  lookupShown,
  type Showing,
  shownLaid,
  shownSaid,
} from "./showings.ts";
import { partsOf, shownFigures, underName } from "./shown.ts";
import { said } from "./text.ts";
import { named, PANEL, sceneOf, vectors, WIDTHS, within } from "./vectors.fixture.ts";

const riddle = named("cipher-riddle");
const write = named("cipher-key-write");
const encode = named("cipher-key-encode");
const fork = named("cipher-fork-pot");
const bell = named("ciphers-bell-shapes");

/** A showing as the handles give it, or the test fails on a refusal. */
const surely = (shown: Showing | string): Showing => {
  if (typeof shown === "string") throw new Error(`refused: ${shown}`);
  return shown;
};

const texts = (figures: readonly Drawn[]) =>
  figures.flatMap((f) => (f.el === "text" ? [[f.look, f.text]] : []));

// Each code or letter with its one line and its number, by their numbers.
const pairs = (row: "note" | "word", from: number, ...lines: number[]) =>
  lines.map((line, i) => ({ at: `${row}-${i + 1}`, lines: [`key-${line}`], n: from + i }));

/** What the parts say under a showing, by their IDs, in a language. */
const looks = (scene: Scene, showing: Showing, lang: "en" | "ru", state = cipher.start(scene)) => {
  const l = layout(scene, PANEL);
  const parts = partsOf(l, scene, state, lang);
  return new Map(
    shownSaid(parts, showing, lang, underName(scene, lang)).map((p) => [p.id, p.look]),
  );
};

describe("the lookup", () => {
  test("every pair in order, the note's codes and then the word's letters", () => {
    expect(lookupShown(riddle)).toEqual({
      pairs: pairs("note", 1, 1, 2, 3),
      laid: new Map(),
      framed: [],
      count: null,
    });
    expect(surely(lookupShown(write)).pairs).toEqual([
      ...pairs("note", 1, 1, 2, 3, 4),
      ...pairs("word", 5, 3, 4, 2, 6),
    ]);
  });

  test("one pair, its number kept", () => {
    expect(surely(lookupShown(write, "word-4")).pairs).toEqual([
      { at: "word-4", lines: ["key-6"], n: 8 },
    ]);
    expect(surely(lookupShown(fork, "note-2")).pairs).toEqual([
      { at: "note-2", lines: ["key-2"], n: 2 },
    ]);
  });
});

describe("the answer", () => {
  test("each line under its code or letter, the thing framed, the count", () => {
    expect(answerShown(riddle)).toEqual({
      pairs: [],
      laid: new Map([
        ["note-1", "key-1"],
        ["note-2", "key-2"],
        ["note-3", "key-3"],
      ]),
      framed: ["box-sun"],
      count: null,
    });
    expect(surely(answerShown(encode)).framed).toEqual(["box-a"]);
    expect(surely(answerShown(encode)).laid.get("word-1")).toBe("key-5");
    expect(surely(answerShown(bell)).count).toBe(9);
    expect(laidLines(surely(answerShown(riddle)))).toEqual(
      new Map([
        ["note-1", 0],
        ["note-2", 1],
        ["note-3", 2],
      ]),
    );
    expect(laidLines(undefined)).toEqual(new Map());
    expect(covers(surely(answerShown(riddle)))).toBe(true);
    expect(covers(surely(answerShown(named("ciphers-web-hearts"))))).toBe(false);
    expect(covers(surely(lookupShown(riddle)))).toBe(false);
    expect(covers(undefined)).toBe(false);
  });
});

describe("the refusals", () => {
  test("with neither a note nor a word, no pair read, a part no pair has, nothing to answer", () => {
    const bare = named("cases");
    expect(lookupShown(bare)).toBe("no-message");
    expect(answerShown(bare)).toBe("no-message");
    expect(lookupShown(write, undefined, 0)).toBe("no-lookup");
    expect(lookupShown(riddle, "note-4")).toBe("no-pair");
    expect(lookupShown(riddle, "word-1")).toBe("no-pair");
    const smudged = sceneOf({
      signs: { dot: { mark: "dot" }, dash: { mark: "dash" } },
      key: [
        { value: "E", code: ["dot"] },
        { value: "T", code: ["dash"] },
      ],
      note: [["?"]],
    });
    expect(answerShown(smudged)).toBe("no-answer");
    expect(surely(answerShown(riddle, 0)).laid.size).toBe(0);
  });
});

describe("two showings of one version", () => {
  test("the pairs of both by their numbers, the lines laid, each thing framed once, the count", () => {
    const both = joined(
      surely(lookupShown(write, "word-2")),
      joined(surely(lookupShown(write, "note-1")), surely(answerShown(write))),
    );
    expect(both.pairs.map((pair) => pair.n)).toEqual([1, 6]);
    expect(both.laid.size).toBe(8);
    expect(joined(both, surely(lookupShown(write, "note-1")))).toEqual(both);
    const counted = joined(surely(answerShown(bell)), surely(lookupShown(bell)));
    expect(counted.count).toBe(9);
    expect(joined(counted, surely(answerShown(bell))).framed).toEqual([]);
  });
});

describe("what a showing lays", () => {
  test("a badge with each pair's number at its code and its line, the rings and the frame", () => {
    const l = layout(riddle, PANEL);
    const shown = shownLaid(l, joined(surely(lookupShown(riddle)), surely(answerShown(riddle))));
    expect(texts(shown.figures)).toEqual([
      ["shown-way", "1"],
      ["shown-way", "2"],
      ["shown-way", "3"],
      ["shown-way", "1"],
      ["shown-way", "2"],
      ["shown-way", "3"],
    ]);
    const boxes = [
      ...l.codes.map((code) => code.box),
      ...l.lines.map((line) => ({ ...line.box, width: line.cell.x - line.box.x })),
    ];
    const badges = shown.figures.filter((f) => f.look === "shown-badge");
    for (const [i, badge] of badges.entries()) {
      const box = boxes[i];
      if (badge.el !== "rect" || box === undefined) throw new Error("no badge");
      expect(within(badge, box)).toBe(true);
      expect(badge.x + badge.width).toBeCloseTo(box.x + box.width);
      expect(badge.y).toBeCloseTo(box.y);
    }
    expect(shown.marks).toEqual([
      { id: "note-1", kind: "step" },
      { id: "note-2", kind: "step" },
      { id: "note-3", kind: "step" },
      { id: "key-1", kind: "step" },
      { id: "key-2", kind: "step" },
      { id: "key-3", kind: "step" },
      { id: "box-sun", kind: "answer" },
    ]);
    expect(shownLaid(l, undefined)).toEqual({ figures: [], marks: [] });
  });

  test("a line in two pairs gets both numbers, a code no line has its ring alone", () => {
    const l = layout(bell, PANEL);
    const laid = texts(shownLaid(l, surely(lookupShown(bell))).figures);
    expect(laid.at(-1)).toEqual(["shown-way", "3,4"]);
    const stray = sceneOf({
      signs: { up: { arrow: "up" }, down: { arrow: "down" }, left: { arrow: "left" } },
      key: [
        { value: "U", code: ["up"] },
        { value: "D", code: ["down"] },
      ],
      note: [["up"], ["left"], ["down"]],
    });
    const shown = shownLaid(layout(stray, PANEL), surely(lookupShown(stray)));
    expect(shown.marks.map((mark) => mark.id)).toEqual(["note-1", "note-2", "key-1"]);
  });

  test("the answer's letters in the green over a fill and a supposition, its codes over a fill", () => {
    const l = layout(write, PANEL);
    const state = {
      read: { "1": "key-6" },
      written: { "1": "key-1" },
      chosen: null,
      supposed: undefined,
    };
    const lines = laidLines(surely(answerShown(write)));
    const laid = shownFigures(l, write, state, null, lines);
    expect(texts(laid.figures)).toEqual([
      ["value shown", "F"],
      ["value shown", "I"],
      ["value shown", "S"],
      ["value shown", "H"],
    ]);
    const shown = laid.stamps.filter((stamp) => stamp.look === "thing shown");
    expect(shown).toHaveLength(4);
    expect(laid.stamps.some((stamp) => stamp.look === "thing")).toBe(false);
    const forked = { chosen: null, supposed: "top" };
    const pot = laidLines(surely(answerShown(fork)));
    const over = shownFigures(layout(fork, PANEL), fork, forked, undefined, pot);
    expect(texts(over.figures).map(([look]) => look)).toEqual([
      "value shown",
      "value shown",
      "value shown",
    ]);
    expect(over.stamps.some((stamp) => stamp.look === "thing faded")).toBe(false);
  });

  test("says each pair, its lines, what the answer lays, the frame and the count, in both languages", () => {
    const both = joined(surely(lookupShown(write)), surely(answerShown(write)));
    const en = looks(write, both, "en");
    expect(en.get("note-1")).toBe("pair 1: line 1, shown F");
    expect(en.get("word-4")).toBe("pair 8: line 6, shown pink heart");
    expect(en.get("key-6")).toBe("pair 8");
    expect(en.get("box")).toBe("");
    const ru = looks(write, both, "ru");
    expect(ru.get("note-1")).toBe("пара 1: строка 1, показано F");
    expect(ru.get("key-6")).toBe("пара 8");
    const twice = looks(bell, joined(surely(lookupShown(bell)), surely(answerShown(bell))), "en");
    expect(twice.get("key-3")).toBe("pairs 3, 4");
    expect(twice.get("word")).toBe("answer: 9 signs");
    expect(looks(bell, surely(answerShown(bell)), "ru").get("word")).toBe("ответ: 9 знаков");
    const open = sceneOf({
      signs: { dot: { mark: "dot" }, dash: { mark: "dash" } },
      key: [
        { value: "E", code: ["dot"] },
        { value: "T", code: ["dash"] },
      ],
      note: [["?"]],
    });
    expect(looks(open, surely(lookupShown(open)), "en").get("note-1")).toBe("pair 1: lines 1, 2");
    expect(looks(open, surely(lookupShown(open)), "ru").get("note-1")).toBe("пара 1: строки 1, 2");
    const riddleSaid = looks(riddle, surely(answerShown(riddle)), "en", {
      chosen: "sun",
    } as never);
    expect(riddleSaid.get("box-sun")).toBe("chosen, answer");
    expect(looks(riddle, surely(answerShown(riddle)), "ru").get("box-sun")).toBe("ответ");
    const parts = partsOf(layout(riddle, PANEL), riddle, cipher.start(riddle), "en");
    expect(shownSaid(parts, undefined, "en", underName(riddle, "en"))).toBe(parts);
  });

  test("counts one sign and many, in both languages", () => {
    expect([1, 2].map(said("en").count)).toEqual(["answer: 1 sign", "answer: 2 signs"]);
    expect([1, 3, 5, 11, 22].map(said("ru").count)).toEqual([
      "ответ: 1 знак",
      "ответ: 3 знака",
      "ответ: 5 знаков",
      "ответ: 11 знаков",
      "ответ: 22 знака",
    ]);
  });

  test("a code no line has says so", () => {
    const stray = sceneOf({
      signs: { up: { arrow: "up" }, down: { arrow: "down" }, left: { arrow: "left" } },
      key: [
        { value: "U", code: ["up"] },
        { value: "D", code: ["down"] },
      ],
      note: [["up"], ["left"], ["down"]],
    });
    const shown = surely(lookupShown(stray));
    expect(looks(stray, shown, "en").get("note-2")).toBe("pair 2: no line");
    expect(looks(stray, shown, "ru").get("note-2")).toBe("пара 2: нет строки");
  });
});

describe("every vector at every width", () => {
  test("lays each showing's badges within their parts and every mark round a part, within the panel", {
    timeout: 60_000,
  }, () => {
    let laid = 0;
    for (const { file, scene } of vectors) {
      for (const width of WIDTHS) {
        const l = layout(scene, width);
        const parts = new Map(partsOf(l, scene, cipher.start(scene), "en").map((p) => [p.id, p]));
        for (const shown of [lookupShown(scene), answerShown(scene)]) {
          if (typeof shown === "string") continue;
          const { figures, marks } = shownLaid(l, shown);
          const boxes = [...l.codes, ...l.letters, ...l.lines].map((part) => part.box);
          for (const badge of figures.filter((f) => f.look === "shown-badge")) {
            if (badge.el !== "rect") throw new Error("a badge is a rectangle");
            expect(
              boxes.some((box) => within(badge, box)),
              `${file} ${width}`,
            ).toBe(true);
          }
          for (const mark of marks) {
            const part = parts.get(mark.id);
            expect(part, `${file} ${width} ${mark.id}`).toBeDefined();
            const m = markBox(mark, (part as NonNullable<typeof part>).box, l);
            expect(m.x, file).toBeGreaterThanOrEqual(0);
            expect(m.y, file).toBeGreaterThanOrEqual(0);
            expect(m.x + m.width, file).toBeLessThanOrEqual(l.width);
            expect(m.y + m.height, file).toBeLessThanOrEqual(l.height);
          }
          laid += 1;
        }
      }
    }
    expect(laid).toBeGreaterThan(60);
  });
});
