// What the panel shows beside the cards, worked out in Node: what a state holds chosen, every part
// with its label and what it shows, the marks in their order and where each is drawn, the tag of
// the card chosen, and the solver's lines a lesson's step asks, in both languages.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { cards } from "../../kinds/cards/index.ts";
import type { Move, Scene, State } from "../../kinds/cards/kind.ts";
import { parts } from "../../kinds/cards/parts.ts";
import type { Answers, Lesson } from "../../shell/widget.ts";
import { PAGE_WIDTH, PHONE_WIDTH } from "../../template/host.ts";
import { layout } from "./layout.ts";
import {
  chosenOf,
  chosenTag,
  markBox,
  panelLines,
  panelMarks,
  panelParts,
  tapped,
} from "./showing.ts";
import { language, refusal, text } from "./text.ts";

const named = (file: string): Scene => {
  const vector = JSON.parse(
    readFileSync(new URL(`../../kinds/cards/vectors/${file}`, import.meta.url), "utf8"),
  ) as { scene: unknown };
  const r = cards.read(vector.scene);
  if (!r.ok) throw new Error(`${file} is no scene`);
  return r.scene;
};

const riddle = named("riddle.json");
const key = named("key.json");

const answers = (more: Partial<Answers<State, Move>>): Answers<State, Move> => ({
  asks: "parts",
  distance: 1,
  nearest: 1,
  next: [],
  best: [],
  layers: [[{ state: { chosen: [] }, distance: 1 }], [{ state: { chosen: ["C"] }, distance: 0 }]],
  ...more,
});

describe("what is chosen", () => {
  test("is what a tap chooses of the state, each once, whatever else a state holds", () => {
    expect([...chosenOf(riddle, { chosen: ["C", "b1", "C", "nobody"] })]).toEqual(["C"]);
    expect(chosenOf(riddle, { chosen: "C" } as unknown as State).size).toBe(0);
  });
});

describe("the parts", () => {
  test("are the scene's in its order, each with its label, a card's and an option's chosen", () => {
    const shown = panelParts(riddle, { chosen: ["C"] }, layout(riddle, PAGE_WIDTH), "en");
    expect(shown.map((p) => p.id)).toEqual(parts(riddle).map((p) => p.id));
    const by = new Map(shown.map((p) => [p.id, p]));
    expect(by.get("bips")).toMatchObject({ label: "Bips", look: "" });
    expect(by.get("C")).toMatchObject({
      label: "C: green, stripes, two eyes, no horns, no hat, two legs",
      look: "chosen",
    });
    expect(by.get("A")?.look).toBe("");
    expect(by.get("unsure")).toMatchObject({ label: "Not sure yet", look: "" });
  });

  test("name the table's rows, columns and cells, in Russian too", () => {
    const shown = new Map(
      panelParts(key, { chosen: [] }, layout(key, PHONE_WIDTH), "ru").map((p) => [p.id, p.label]),
    );
    expect(shown.get("row:A")).toBe("Строка A");
    expect(shown.get("col:no-hat")).toBe("no hat");
    expect(shown.get("cell:B:horns")).toBe("B, horns");
    expect(shown.get("cards")).toBe("cards");
  });
});

describe("the marks", () => {
  test("a tap acts on the card or the option it chooses", () => {
    expect(tapped({ move: { choose: "C" } })).toEqual(["C"]);
    expect(tapped({ move: {} as Move })).toEqual([]);
  });

  test("come in order: the lesson's parts, its next tap, the highlights, the keys' cursor", () => {
    const lesson = {
      parts: ["bips"],
      solver: {
        ...answers({ best: [{ move: { choose: "C" }, state: { chosen: ["C"] } }] }),
        shows: ["best_path"],
      },
    } as unknown as Lesson<State, Move>;
    expect(panelMarks(lesson, ["A"], "B")).toEqual([
      { id: "bips", kind: "lesson" },
      { id: "C", kind: "hint" },
      { id: "A", kind: "highlight" },
      { id: "B", kind: "cursor" },
    ]);
    expect(panelMarks(undefined, [], undefined)).toEqual([]);
  });

  test("lie round their part, each kind at a distance of its own", () => {
    const box = { x: 100, y: 50, width: 104, height: 116 };
    const kinds = ["cursor", "highlight", "lesson", "hint"];
    const out = kinds.map((kind) => box.x - markBox(box, kind).x);
    expect(new Set(out).size).toBe(kinds.length);
    for (const kind of kinds) {
      const m = markBox(box, kind);
      expect(m.x + m.width / 2).toBe(box.x + box.width / 2);
      expect(m.y + m.height / 2).toBe(box.y + box.height / 2);
    }
    expect(markBox(box, "another").width).toBe(box.width + 12);
  });

  test("the tag of the card chosen is centred on its top edge, smaller on a phone", () => {
    const card = { x: 100, y: 50, width: 104, height: 116 };
    const ipad = chosenTag(card, "my choice", "ipad");
    expect(ipad.box.x + ipad.box.width / 2).toBe(152);
    expect(ipad.box.y + ipad.box.height / 2).toBe(50);
    expect(ipad.text).toMatchObject({ text: "my choice", x: 152, y: 50, anchor: "middle" });
    expect(chosenTag(card, "my choice", "phone").box.height).toBeLessThan(ipad.box.height);
  });
});

describe("the solver's lines", () => {
  const asked = (shows: string[]) =>
    ({ parts: [], solver: { ...answers({}), shows } }) as unknown as Lesson<State, Move>;

  test("say the taps left and the choices by taps a lesson's step asks, in both languages", () => {
    expect(panelLines(riddle, asked(["distance", "graph"]), () => 0, "en")).toEqual([
      "Taps left to the answer: 1",
      "Choices by taps from the start: [1] · 1",
    ]);
    expect(panelLines(riddle, asked(["distance"]), () => 0, "ru")).toEqual([
      "Касаний до ответа: 1",
    ]);
    expect(panelLines(riddle, undefined, () => 0, "en")).toEqual([]);
  });

  test("say nothing on a scene only for the pen, which no tap leads to its answer", () => {
    expect(panelLines(key, asked(["distance", "graph"]), () => 0, "en")).toEqual([]);
  });
});

describe("the words", () => {
  test("come in English and Russian, English for any other language", () => {
    expect(language("ru-RU")).toBe("ru");
    expect(language("de")).toBe("en");
    expect(text("ru").chosenTag).toBe("мой выбор");
    expect(text("en").chosenTag).toBe("my choice");
    expect(Object.keys(text("ru")).sort()).toEqual(Object.keys(text("en")).sort());
    expect(refusal("not-choosable", "en")).toBe("This card is not one to choose.");
    expect(refusal("no-part", "ru")).toBe("Такой карточки нет.");
    expect(refusal("other", "ru")).toBe(text("ru").refused);
  });

  test("say the solver's other forms of a key, which a scene of cards never asks", () => {
    for (const lang of ["en", "ru"] as const) {
      const said = text(lang);
      for (const words of [
        said.distance(0),
        said.unreachable,
        said.counted(2),
        said.noneCounted,
        said.best(2),
        said.metShort,
        said.short,
      ]) {
        expect(words.length).toBeGreaterThan(0);
      }
    }
  });
});
