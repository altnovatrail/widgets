// What the panel shows beside the cards, worked out in Node: what a state holds chosen, every part
// with its label and what it shows, the marks in their order and where each is drawn, the tags of
// the card chosen and of a card the tutor shows, the answer the tutor shows with the table's ticks
// and crosses, and the solver's lines a lesson's step asks, in both languages.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { cards } from "../../kinds/cards/index.ts";
import type { Move, Scene, State } from "../../kinds/cards/kind.ts";
import { parts } from "../../kinds/cards/parts.ts";
import type { Answers, Lesson } from "../../shell/widget.ts";
import { PAGE_WIDTH, PHONE_WIDTH } from "../../template/host.ts";
import { layout, ROOM } from "./layout.ts";
import {
  answerBadge,
  answerShown,
  cellMark,
  chosenOf,
  chosenTag,
  hintTag,
  hintTagged,
  markBox,
  panelLines,
  panelMarks,
  panelParts,
  tapped,
  tilesAnswer,
  tilesAnswerLaid,
} from "./showing.ts";
import { language, refusal, text } from "./text.ts";

const named = (file: string, more: object = {}): Scene => {
  const vector = JSON.parse(
    readFileSync(new URL(`../../kinds/cards/vectors/${file}`, import.meta.url), "utf8"),
  ) as { scene: object };
  const r = cards.read({ ...vector.scene, ...more });
  if (!r.ok) throw new Error(`${file} is no scene`);
  return r.scene;
};

const riddle = named("riddle.json");
/** The riddle with an option a tap chooses beside its cards. */
const withOption = named("riddle.json", { options: [{ id: "unsure", label: "Not sure yet" }] });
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
    const shown = panelParts(withOption, { chosen: ["C"] }, layout(withOption, PAGE_WIDTH), "en");
    expect(shown.map((p) => p.id)).toEqual(parts(withOption).map((p) => p.id));
    const by = new Map(shown.map((p) => [p.id, p]));
    expect(by.get("bips")).toMatchObject({ label: "Bips", look: "" });
    expect(by.get("C")).toMatchObject({
      label: "C: green, stripes, two eyes, no horns, no hat, two legs",
      look: "chosen",
    });
    expect(by.get("A")?.look).toBe("");
    expect(by.get("unsure")).toMatchObject({ label: "Not sure yet", look: "" });
  });

  test("give a row its outline where a hidden column lies between its cells, and none else", () => {
    const at = (hidden: readonly string[]) =>
      new Map(
        panelParts(key, { chosen: [] }, layout(key, PHONE_WIDTH, hidden), "en").map((p) => [
          p.id,
          p,
        ]),
      );
    const first = at(["col:horns"]).get("row:A");
    expect(first?.outline?.length).toBe(2);
    expect(at(["col:no-hat"]).get("row:A")?.outline).toBeUndefined();
    expect(at([]).get("row:A")?.outline).toBeUndefined();
    expect(at([]).get("A")?.outline).toBeUndefined();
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
  test("a tap acts on the card or the option it chooses, or the option of the count it lays", () => {
    expect(tapped(riddle)({ move: { choose: "C" } })).toEqual(["C"]);
    expect(tapped(riddle)({ move: {} as Move })).toEqual([]);
    const fork = named("lesson-count-fork.json");
    const count = { by: "kinds", sign: "kind", of: { is: "fruit", sign: "family" } };
    expect(tapped(fork)({ move: { count } })).toEqual(["kinds"]);
    expect(tapped(fork)({ move: { count: { by: "kinds" } } })).toEqual([]);
    expect(tapped(fork)({ move: { count: Number.NaN } as unknown as Move })).toEqual([]);
  });

  test("come in order: the lesson's parts, its next tap, the answer, the highlights, the cursor", () => {
    const lesson = {
      parts: ["bips"],
      solver: {
        ...answers({ best: [{ move: { choose: "C" }, state: { chosen: ["C"] } }] }),
        shows: ["best_path"],
      },
    } as unknown as Lesson<State, Move>;
    expect(panelMarks(riddle, lesson, ["D"], ["A"], "B")).toEqual([
      { id: "bips", kind: "lesson" },
      { id: "C", kind: "hint" },
      { id: "D", kind: "answer" },
      { id: "A", kind: "highlight" },
      { id: "B", kind: "cursor" },
    ]);
    expect(panelMarks(riddle, undefined, [], [], undefined)).toEqual([]);
  });

  test("lie round their part, each kind at a distance of its own", () => {
    const box = { x: 100, y: 50, width: 104, height: 116 };
    const kinds = ["answer", "cursor", "highlight", "lesson", "hint"];
    const out = kinds.map((kind) => box.x - markBox(box, kind).x);
    expect(new Set(out).size).toBe(kinds.length);
    for (const kind of kinds) {
      const m = markBox(box, kind);
      expect(m.x + m.width / 2).toBe(box.x + box.width / 2);
      expect(m.y + m.height / 2).toBe(box.y + box.height / 2);
    }
    expect(markBox(box, "another").width).toBe(box.width + 12);
    // The answer lies within its card, inside the ring of the card chosen, which hugs its face
    // within every other mark.
    expect(markBox(box, "answer").width).toBeLessThan(box.width);
    // On the least card, whose number fills it, the ring runs along its edge.
    expect(markBox({ x: 0, y: 0, width: 24, height: 24 }, "answer", 5).x).toBe(0.5);
    expect(markBox(box, "ring")).toEqual({ x: 98.5, y: 48.5, width: 107, height: 119, r: 15.5 });
    expect(markBox(box, "ring").width).toBeLessThan(markBox(box, "cursor").width);
    // On a tile the answer lies inside its edge, nearer it than on a card: its stroke of 2.5 clear
    // of the dots, which come within a fifth of a half of the edge, at the least half of 24 too,
    // and of the chosen ring's stroke of 3 outside, so the cursor, the neighbours 6 away and the
    // ID under a tile never meet it. Other marks keep their distances.
    for (const half of [24, 27, 28, 44]) {
      const tile = { x: 0, y: 0, width: 2 * half, height: half };
      const answer = markBox(tile, "answer", 5, true);
      const inner = answer.x + 1.25;
      const outer = answer.x - 1.25;
      expect(inner, String(half)).toBeLessThan(0.19 * half);
      expect(outer, String(half)).toBeGreaterThan(0);
      expect(markBox(tile, "ring", 5).x + 1.5, String(half)).toBeLessThanOrEqual(0);
    }
    const tile = { x: 0, y: 0, width: 56, height: 28 };
    expect(markBox(tile, "answer", 5, true)).toEqual({
      x: 2.5,
      y: 2.5,
      width: 51,
      height: 23,
      r: 2.5,
    });
    expect(markBox(tile, "highlight", 5, true)).toEqual(markBox(tile, "highlight", 5));
  });

  test("the tag of a card is centred on its top edge, smaller on a phone, within the panel", () => {
    const card = { x: 100, y: 50, width: 104, height: 116 };
    const ipad = chosenTag(card, "my choice", "ipad", 640);
    expect(ipad.box.x + ipad.box.width / 2).toBe(152);
    expect(ipad.box.y + ipad.box.height / 2).toBe(50);
    expect(ipad.text).toMatchObject({ text: "my choice", x: 152, y: 50, anchor: "middle" });
    expect(chosenTag(card, "my choice", "phone", 390).box.height).toBeLessThan(ipad.box.height);
    // A tag wider than its card at an edge of the panel is moved in to stand within it.
    const edge = { x: 6, y: 50, width: 44, height: 60 };
    const left = chosenTag(edge, "Подсказка", "phone", 390);
    expect(left.box.x).toBe(0);
    expect(left.text.x).toBeCloseTo(left.box.width / 2);
    const right = chosenTag({ ...edge, x: 340 }, "Подсказка", "phone", 390);
    expect(right.box.x + right.box.width).toBeCloseTo(390);
  });

  test("«Hint» tags each card the tutor highlights, but the one chosen and every other part", () => {
    const l = layout(withOption, PAGE_WIDTH);
    // b1 is a small card of the band of examples, which a tag would cover.
    expect(hintTagged(withOption, l, ["bips", "B", "C", "unsure", "b1"], new Set(["C"]))).toEqual([
      "B",
    ]);
    expect(hintTagged(withOption, l, [], new Set())).toEqual([]);
    expect(hintTagged(key, layout(key, PAGE_WIDTH), ["A", "row:A"], new Set())).toEqual(["A"]);
  });

  test("«Hint» rises above its card no more than the room kept above every line", () => {
    const card = { x: 100, y: 50, width: 104, height: 116 };
    for (const [on, panel] of [
      ["ipad", 640],
      ["phone", 390],
    ] as const) {
      const tag = hintTag(card, "Hint", on, panel);
      expect(card.y - tag.box.y).toBeCloseTo(ROOM[on].line);
      expect(tag.text.y).toBeCloseTo(tag.box.y + tag.box.height / 2);
    }
    // On a panel narrower than the tag, the tag is centred on it.
    const narrow = chosenTag(card, "Подсказка", "phone", 60);
    expect(narrow.box.x + narrow.box.width / 2).toBe(30);
  });
});

describe("the answer the tutor shows", () => {
  test("rings the cards that meet the goal and gives each cell of the table its card's fit", () => {
    const shown = answerShown(key);
    expect(shown?.parts).toEqual(["B"]);
    expect(shown?.cells.map((c) => [c.id, c.fits])).toEqual([
      ["cell:A:horns", true],
      ["cell:A:no-hat", false],
      ["cell:B:horns", true],
      ["cell:B:no-hat", true],
      ["cell:C:horns", false],
      ["cell:C:no-hat", false],
      ["cell:D:horns", false],
      ["cell:D:no-hat", true],
      ["cell:E:horns", true],
      ["cell:E:no-hat", false],
    ]);
    expect(answerShown(riddle)).toEqual({ parts: ["C"], numbers: [], cells: [] });
    expect(answerShown(named("no-goal.json"))).toBeNull();
  });

  test("on a goal of counts numbers the cards it counts and rings the option of its answer, none where no option names it", () => {
    const n = (shown: ReturnType<typeof answerShown>) => shown?.numbers.map((c) => [c.id, c.n]);
    // One by one: the last number is the count, and the option of it ringed.
    const key = answerShown(named("lesson-count-key.json"));
    expect(key?.parts).toEqual(["n7"]);
    expect(key?.numbers.at(-1)).toEqual({ id: "B-pear-3", n: 7 });
    // A task of Сам lays no option, so its birds are numbered and nothing is ringed.
    const birds = answerShown(named("lesson-count-solo.json"));
    expect(birds?.parts).toEqual([]);
    expect(birds?.numbers.at(-1)).toEqual({ id: "t2-bird-1", n: 8 });
    // By the legs of each kind: the last number is the sum, and no option names numbers.
    const legs = answerShown(named("count-objects-hens-pigs-legs.json"));
    expect(legs?.parts).toEqual([]);
    expect(n(legs)).toEqual([
      ["g-hen-1", 2],
      ["g-hen-2", 4],
      ["g-hen-3", 6],
      ["g-pig-1", 10],
      ["g-pig-2", 14],
    ]);
    // Afresh in each kind compared: each kind's last number is its count.
    const bees = answerShown(named("count-objects-bees-on-bushes.json"));
    expect(bees?.parts).toEqual(["bee"]);
    const last = new Map((bees?.numbers ?? []).map((c) => [c.id.replace(/-\d+$/, ""), c.n]));
    expect(Object.fromEntries(last)).toMatchObject({ "b1-rose": 5, "b2-butterfly": 5 });
    expect(bees?.numbers.filter((c) => c.id.includes("-bee-")).at(-1)?.n).toBe(
      bees?.numbers.filter((c) => c.id.includes("-bee-")).length,
    );
    // Afresh in each group compared, its option ringed.
    const balls = answerShown(named("count-objects-box-most-balls.json"));
    expect(balls?.parts).toHaveLength(1);
    expect(balls?.numbers.find((c) => c.id === "B-football-1")?.n).toBe(1);
    expect(balls?.numbers.find((c) => c.id === "A-football-4")?.n).toBe(4);
  });

  test("on a goal of tiles lays the tile that fills the gap the right way round and rings it among the tiles to choose", () => {
    // C 2|5 fills the gap between 5 and 2 turned round; B 3|4 the riddle's between 4 and 3.
    const keyTiles = named("lesson-dominoes-key.json");
    const shown = answerShown(keyTiles);
    expect(shown).toEqual({
      parts: ["C"],
      numbers: [],
      cells: [],
      laid: { gap: "gap", card: "C", turned: true },
    });
    expect(answerShown(named("lesson-dominoes-solo.json"))?.laid).toEqual({
      gap: "gap",
      card: "D",
      turned: false,
    });
    // Laid in the gap's own box, its halves turned: 5 on the left, 2 on the right.
    const l = layout(keyTiles, PHONE_WIDTH);
    const laid = tilesAnswerLaid(keyTiles, l, shown ?? undefined);
    const gap = l.cards.find((c) => c.id === "gap")?.tile;
    expect(laid.tile).toEqual({ box: gap?.box, halves: gap?.halves, shows: [5, 2] });
    expect(laid.halves).toEqual([]);
    expect(tilesAnswerLaid(keyTiles, l, undefined)).toEqual({ tile: null, halves: [] });
  });

  test("on a goal of a hidden half writes its dots on the half, every cloud alike, and rings the option of the number", () => {
    const clouds = named("dominoes-two-clouds.json");
    const shown = answerShown(clouds);
    expect(shown).toEqual({
      parts: [],
      numbers: [],
      cells: [],
      dots: [
        { half: "half:t1:2", dots: 3 },
        { half: "half:t3:1", dots: 3 },
      ],
    });
    const l = layout(clouds, PHONE_WIDTH);
    const boxes = new Map(panelParts(clouds, { chosen: [] }, l, "en").map((p) => [p.id, p.box]));
    expect(tilesAnswerLaid(clouds, l, shown ?? undefined)).toEqual({
      tile: null,
      halves: [
        { box: boxes.get("half:t1:2"), dots: 3 },
        { box: boxes.get("half:t3:1"), dots: 3 },
      ],
    });
    expect(answerShown(named("dominoes-ring-closes.json"))?.dots).toEqual([
      { half: "half:t4:2", dots: 2 },
    ]);
    // Where an option names the number, it is ringed in place of the tiles.
    const witness = { half: "half:t2:1", touches: "half:t1:2", dots: 2, option: "n2" };
    expect(tilesAnswer({ form: "half" }, { parts: [], value: 2, option: "n2", witness })).toEqual({
      parts: ["n2"],
      numbers: [],
      cells: [],
      dots: [{ half: "half:t2:1", dots: 2 }],
    });
    // A gap no tile fills lays nothing; the most dots ring their tile alone.
    expect(
      tilesAnswer(
        { form: "fits" },
        { parts: [], value: null, option: null, witness: { rows: [] } },
      ),
    ).toEqual({ parts: [], numbers: [], cells: [] });
    expect(answerShown(named("dominoes-odd-total.json"))).toEqual({
      parts: ["D"],
      numbers: [],
      cells: [],
    });
  });

  test("writes its number over the state's as wide as the wider of the two, in the card's corner", () => {
    const card = { x: 0, y: 0, width: 28, height: 28 };
    const alone = answerBadge(card, 3, undefined, "phone");
    expect(answerBadge(card, 3, 2, "phone")).toEqual(alone);
    const over = answerBadge(card, 3, 10, "phone");
    expect(over.box.width).toBeGreaterThan(alone.box.width);
    expect(over.box.x + over.box.width).toBe(card.width);
    expect(over.text.text).toBe("3");
    expect(over.text.x).toBe(over.box.x + over.box.width / 2);
  });

  test("draws a tick or a cross about the middle of its cell, within it", () => {
    const cell = { x: 10, y: 20, width: 76, height: 28 };
    const tick = cellMark(cell, true);
    const cross = cellMark(cell, false);
    expect(tick.look).toBe("tick");
    expect(cross.look).toBe("cross");
    for (const { d } of [tick, cross]) {
      const numbers = (d.match(/-?[\d.]+/g) ?? []).map(Number);
      const xs = numbers.filter((_, i) => i % 2 === 0);
      const ys = numbers.filter((_, i) => i % 2 === 1);
      expect(Math.min(...xs) + Math.max(...xs)).toBeCloseTo(2 * 48, 0);
      expect(Math.min(...xs)).toBeGreaterThan(cell.x);
      expect(Math.max(...xs)).toBeLessThan(cell.x + cell.width);
      expect(Math.min(...ys)).toBeGreaterThan(cell.y);
      expect(Math.max(...ys)).toBeLessThan(cell.y + cell.height);
    }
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

  test("speak on a scene whose taps only lay counts", () => {
    const fork = named("lesson-count-fork.json");
    expect(fork.choosable).toEqual([]);
    expect(panelLines(fork, asked(["distance"]), () => 0, "en")).toHaveLength(1);
  });
});

describe("the words", () => {
  test("come in English and Russian, English for any other language", () => {
    expect(language("ru-RU")).toBe("ru");
    expect(language("de")).toBe("en");
    expect(text("ru").chosenTag).toBe("мой выбор");
    expect(text("en").chosenTag).toBe("my choice");
    expect(text("ru").hint).toBe("Подсказка");
    expect(text("en").hint).toBe("Hint");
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
        said.readOff,
        said.best(2),
        said.metShort,
        said.short,
      ]) {
        expect(words.length).toBeGreaterThan(0);
      }
    }
  });
});
