import { describe, expect, test } from "vitest";
import type { State } from "../../kinds/cipher/kind.ts";
import { parts } from "../../kinds/cipher/parts.ts";
import { supposition } from "../../kinds/cipher/suppose.ts";
import type { Drawn } from "../line/shapes.ts";
import { layout } from "./layout.ts";
import { partsOf, shownFigures, supposedLines, targetsOf } from "./shown.ts";
import { language } from "./text.ts";
import { named, PANEL, sceneOf, vectors, WIDTHS, within } from "./vectors.fixture.ts";

const texts = (figures: readonly Drawn[]) =>
  figures.flatMap((f) => (f.el === "text" ? [[f.look, f.text]] : []));

const keyRead = named("cipher-key-read");
const keyWrite = named("cipher-key-write");
const riddle = named("cipher-riddle");

const part = (said: ReturnType<typeof partsOf>, id: string) => said.find((p) => p.id === id);

describe("what a state lays", () => {
  test("step 2 at its start lays nothing; its slots filled lay each line's value in its slot", () => {
    const l = layout(keyRead, PANEL);
    expect(shownFigures(l, keyRead, { read: {} })).toEqual({ figures: [], stamps: [] });
    const state: State = { read: { "1": "key-6", "3": "key-3" } };
    const { figures } = shownFigures(l, keyRead, state);
    expect(texts(figures)).toEqual([
      ["value filled", "P"],
      ["value filled", "S"],
    ]);
    const said = partsOf(l, keyRead, state, "en");
    expect(part(said, "read-1")).toMatchObject({ label: "Slot under code 1", look: "P" });
    expect(part(said, "read-2")).toMatchObject({ look: "empty" });
  });

  test("step 4's slots under the word lay the line's code in the slot, at the word's sign", () => {
    const l = layout(keyWrite, PANEL);
    const state: State = { read: {}, written: { "1": "key-3", "4": "key-1" }, chosen: null };
    const { stamps } = shownFigures(l, keyWrite, state);
    expect(stamps).toHaveLength(2);
    expect(stamps.every((s) => s.look === "thing" && s.box.width === l.wordSign)).toBe(true);
    expect(within(stamps[0]?.box ?? l.key, l.letters[0]?.slot.box ?? l.key)).toBe(true);
    expect(within(stamps[1]?.box ?? l.key, l.letters[3]?.slot.box ?? l.key)).toBe(true);
    const said = partsOf(l, keyWrite, state, "ru");
    expect(part(said, "write-1")).toMatchObject({
      label: "Место под буквой 1",
      look: "зелёный треугольник",
    });
    expect(part(said, "write-2")?.look).toBe("пусто");
  });

  test("the riddle's word chosen is ringed round its pill, and says so", () => {
    const l = layout(riddle, PANEL);
    const { figures } = shownFigures(l, riddle, { chosen: "bun" });
    const ring = figures.find((f) => f.look === "option-chosen");
    const pill = l.things[2]?.box;
    expect(ring).toMatchObject({ x: (pill?.x ?? 0) - 3, rx: 18 + 3 });
    const said = partsOf(l, riddle, { chosen: "bun" }, "en");
    expect(part(said, "box-bun")).toMatchObject({ label: "Pip's box: BUN", look: "chosen" });
    expect(part(said, "box-sun")?.look).toBe("");
  });

  test("a word chosen that a lesson's step hides is ringed none, and is no part", () => {
    for (const hidden of [["box-bun"], ["box"]]) {
      const l = layout(riddle, PANEL, hidden);
      const { figures } = shownFigures(l, riddle, { chosen: "bun" });
      expect(
        figures.filter((f) => f.look === "option-chosen"),
        hidden[0],
      ).toEqual([]);
      expect(part(partsOf(l, riddle, { chosen: "bun" }, "en"), "box-bun")).toBeUndefined();
    }
  });

  test("a strip chosen is ringed round its cell's corners", () => {
    const encode = named("cipher-key-encode");
    const l = layout(encode, PANEL);
    const ring = shownFigures(l, encode, { read: {}, chosen: "b" }).figures[0];
    expect(ring).toMatchObject({ look: "option-chosen", rx: 4 + 3 });
  });

  test("a strip a state names chosen on a box that takes no tap is ringed none", () => {
    const l = layout(keyWrite, PANEL);
    const { figures } = shownFigures(l, keyWrite, { read: {}, written: {}, chosen: "b" });
    expect(figures.filter((f) => f.look === "option-chosen")).toEqual([]);
  });
});

describe("a fork's supposition", () => {
  const top = named("cipher-fork-top");

  test("TOP lays heart, circle and triangle faded under the note and rings the first code", () => {
    const l = layout(top, PANEL);
    const state: State = { chosen: null, supposed: "top" };
    const { figures, stamps } = shownFigures(l, top, state);
    expect(stamps).toHaveLength(3);
    expect(stamps.every((s) => s.look === "thing faded")).toBe(true);
    for (const [i, s] of stamps.entries()) {
      expect(within(s.box, l.codes[i]?.slot.box ?? l.key)).toBe(true);
    }
    const ring = figures.find((f) => f.look === "supposed-ring");
    const first = l.codes[0]?.box;
    expect(ring).toMatchObject({ x: (first?.x ?? 0) - 3, y: (first?.y ?? 0) - 3 });
    const said = partsOf(l, top, state, "en");
    expect(part(said, "note-1")?.look).toBe("red heart, supposed, ringed");
    expect(part(said, "note-2")).toMatchObject({
      label: "Code 2: smudged",
      look: "blue circle, supposed",
    });
    expect(part(said, "note-3")?.look).toBe("green triangle, supposed");
  });

  test("POT rings nothing, and says each code's line in Russian", () => {
    const l = layout(top, PANEL);
    const state: State = { chosen: null, supposed: "pot" };
    expect(shownFigures(l, top, state).figures.some((f) => f.look === "supposed-ring")).toBe(false);
    expect(part(partsOf(l, top, state, "ru"), "note-1")?.look).toBe(
      "зелёный треугольник, предположение",
    );
  });

  test("lays the supposed code in place of a slot's value", () => {
    const scene = sceneOf({ ...JSON.parse(JSON.stringify(riddleJson)), read: true });
    const l = layout(scene, PANEL);
    const state: State = { read: { "1": "key-4" }, chosen: null, supposed: "sun" };
    const { figures, stamps } = shownFigures(l, scene, state);
    expect(texts(figures)).toEqual([]);
    expect(stamps).toHaveLength(3);
    expect(part(partsOf(l, scene, state, "en"), "read-1")?.look).toBe("red circle, supposed");
  });

  test("a line's code longer than the note's lies under it at the word's sign, not squeezed", () => {
    const scene = sceneOf({
      ...riddleJson,
      key: [
        { value: "S", code: ["circle-red", "star-yellow", "circle-red"] },
        { value: "U", code: ["triangle-green"] },
        { value: "N", code: ["square-blue"] },
      ],
    });
    const l = layout(scene, PANEL);
    expect(l.codes[0]?.slot.box.width).toBe(3 * l.wordSign);
    const { stamps } = shownFigures(l, scene, { chosen: null, supposed: "sun" });
    expect(stamps[0]?.box.width).toBe(l.wordSign);
    expect(within(stamps[2]?.box ?? l.key, l.codes[0]?.slot.box ?? l.key)).toBe(true);
  });

  test("a word longer than the note rings the whole note", () => {
    const scene = sceneOf({ ...riddleJson, note: [["circle-red"], ["triangle-green"]] });
    const l = layout(scene, PANEL);
    const state: State = { chosen: null, supposed: "sun" };
    const laid = supposition(scene, state);
    expect(laid?.ring).toBe("note");
    const ring = shownFigures(l, scene, state, laid).figures.find(
      (f) => f.look === "supposed-ring",
    );
    expect(ring).toMatchObject({ x: (l.note?.x ?? 0) - 3 });
    expect(part(partsOf(l, scene, state, "en", laid), "note")?.look).toBe("ringed");
    expect(supposedLines(laid).size).toBe(2);
  });
});

/** The riddle's scene as JSON, for scenes of the tests' own. */
const riddleJson = {
  signs: {
    "circle-red": { shape: "circle", color: "red" },
    "triangle-green": { shape: "triangle", color: "green" },
    "square-blue": { shape: "square", color: "blue" },
    "star-yellow": { shape: "star", color: "yellow" },
  },
  key: [
    { value: "S", code: ["circle-red"] },
    { value: "U", code: ["triangle-green"] },
    { value: "N", code: ["square-blue"] },
    { value: "B", code: ["star-yellow"] },
  ],
  note: [["circle-red"], ["triangle-green"], ["square-blue"]],
  box: [
    { id: "sun", text: "SUN" },
    { id: "nus", text: "NUS" },
    { id: "bun", text: "BUN" },
  ],
};

describe("the parts", () => {
  test("Ключ's step 4 says each part, in the kind's order, in both languages", () => {
    const l = layout(keyWrite, PANEL);
    const state = { read: {}, written: {}, chosen: null };
    const en = partsOf(l, keyWrite, state, "en");
    expect(en.map((p) => p.id)).toEqual(parts(keyWrite).map((p) => p.id));
    expect(part(en, "key")?.label).toBe("Key");
    expect(part(en, "key-1")?.label).toBe("Line 1: red heart = F");
    expect(part(en, "note")?.label).toBe("Note");
    expect(part(en, "note-2")?.label).toBe("Code 2: blue circle");
    expect(part(en, "note-2-1")?.label).toBe("Code 2, sign 1: blue circle");
    expect(part(en, "word")?.label).toBe("Word: SHIP");
    expect(part(en, "word-3")?.label).toBe("Letter 3: I");
    expect(part(en, "box")?.label).toBe("Pip's box");
    expect(part(en, "box-a")?.label).toBe(
      "Pip's box: strip 1: orange moon; blue circle; green triangle; yellow star",
    );
    const ru = partsOf(l, keyWrite, state, language("ru"));
    expect(part(ru, "key-6")?.label).toBe("Строка 6: розовое сердце = P");
    expect(part(ru, "note")?.label).toBe("Запись");
    expect(part(ru, "note-1-1")?.label).toBe("Код 1, знак 1: красное сердце");
    expect(part(ru, "read-1")).toMatchObject({ label: "Место под кодом 1", look: "пусто" });
    expect(part(ru, "word")?.label).toBe("Слово: SHIP");
    expect(part(ru, "word-1")?.label).toBe("Буква 1: S");
    expect(part(ru, "box-c")?.label).toBe(
      "Коробка Пипа: полоса 3: оранжевая луна; синий круг; зелёный треугольник; красное сердце",
    );
  });

  test("a code of several signs names them from the left", () => {
    const cases = named("cipher-cases");
    const said = partsOf(layout(cases, PANEL), cases, {}, "en");
    const line = said.find((p) => p.id === "key-1");
    expect(line?.label).toMatch(/^Line 1: \w+, \w+ = .$/);
  });

  test("a tap acts on the lines and slots where the scene lays slots, and on Pip's things", () => {
    const ids = (file: string) =>
      targetsOf(layout(named(file), PANEL), named(file)).map((t) => t.id);
    expect(ids("cipher-key-write")).toEqual([
      "key-1",
      "key-2",
      "key-3",
      "key-4",
      "key-5",
      "key-6",
      "read-1",
      "read-2",
      "read-3",
      "read-4",
      "write-1",
      "write-2",
      "write-3",
      "write-4",
      "box-a",
      "box-b",
      "box-c",
    ]);
    expect(ids("cipher-riddle")).toEqual(["box-sun", "box-nus", "box-bun"]);
    expect(ids("ciphers-bell-shapes")).toEqual([]);
  });
});

describe("every vector at every state", () => {
  test.each(WIDTHS)(
    "at %d each part is the kind's, and all a state lays lies within the panel",
    { timeout: 60_000 },
    (width) => {
      for (const { file, scene, states } of vectors) {
        const l = layout(scene, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        for (const state of states) {
          for (const lang of ["en", "ru"] as const) {
            const said = partsOf(l, scene, state, lang);
            expect(
              said.map((p) => p.id),
              file,
            ).toEqual(parts(scene).map((p) => p.id));
            expect(
              said.every((p) => p.label !== ""),
              file,
            ).toBe(true);
          }
          const { figures, stamps } = shownFigures(l, scene, state);
          for (const s of stamps) expect(within(s.box, panel), file).toBe(true);
          for (const f of figures) {
            if (f.el === "rect") expect(within(f, panel, 4), file).toBe(true);
          }
        }
      }
    },
  );
});
