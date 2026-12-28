// What a state of games lays on the panel, in Node: the line of the turn and the count in both
// languages, the things left and the points of who took the others, the strip's counter, the
// buttons and the numbers marked, the log's numbers, a moment of a motion; every part of every scene
// vector within the panel, with what it shows; and what a showing rings.
import { describe, expect, test } from "vitest";
import { type Move, positionOf } from "../../kinds/games/kind.ts";
import { parts } from "../../kinds/games/parts.ts";
import type { Scene } from "../../kinds/games/scene.ts";
import { layout } from "./layout.ts";
import { answerShown, NOTHING, nextShown, numberShown, type Showing } from "./showings.ts";
import { type Over, partsOf, showingMarks, shownItems, targetsOf } from "./shown.ts";
import { gameSaid } from "./text.ts";
import {
  laidWith,
  named,
  PANEL,
  PLAIN,
  sceneOf,
  seenOf,
  textsOf,
  vectors,
  WIDTHS,
  within,
} from "./vectors.fixture.ts";

const key = named("games-heap-8");
const loses = named("games-loses-game");
const strip = named("games-strip-game");
const other = named("games-other-starts");
const fork = named("games-fork-10");
const heaps = named("games-heaps-named");
const largest = named("games-heaps-largest");

const itemsOf = (scene: Scene, moves: readonly Move[] = [], over: Partial<Over> = {}) =>
  shownItems(seenOf(scene, moves), layout(scene, 640), { ...PLAIN, ...over });
const turnOf = (scene: Scene, moves: readonly Move[], lang: "en" | "ru" = "en") =>
  textsOf(itemsOf(scene, moves, { lang }), "turn")[0];
const take = (...counts: number[]): Move[] => counts.map((n) => ({ take: n }));
const from = (heap: 1 | 2, count: number): Move => ({ take: { heap, count } });

describe("the line of the turn", () => {
  test("says the last take and whose turn it is, on a heap and on a strip", () => {
    expect(turnOf(key, [])).toBe("Your turn.");
    expect(turnOf(key, take(2))).toBe("The other took 1. Your turn.");
    expect(turnOf(key, take(2), "ru")).toBe("Соперник взял 1. Твой ход.");
    expect(turnOf(other, [], "ru")).toBe("Ход соперника.");
    expect(turnOf(fork, [{ suppose: 2 }])).toBe("You took 3. The other's turn.");
    expect(turnOf(fork, [{ suppose: 2 }], "ru")).toBe("Ты берёшь 3. Ход соперника.");
    expect(turnOf(strip, take(1))).toBe("The other moved 1. Your turn.");
    expect(turnOf(strip, take(1), "ru")).toBe("Соперник: ход на 1. Твой ход.");
  });

  test("says how the game ended, whoever takes the last and whatever that brings", () => {
    expect(turnOf(key, take(2, 2, 2))).toBe("The last move is yours. You win!");
    expect(turnOf(key, take(2, 2, 2), "ru")).toBe("Последний ход твой. Победа!");
    expect(turnOf(key, take(2, 1, 2), "ru")).toBe("Последний ход соперника. Он выиграл.");
    expect(turnOf(loses, take(1, 2), "ru")).toBe("Последний ход соперника. Победа твоя!");
    expect(turnOf(loses, take(2, 1), "ru")).toBe("Последний ход твой. Это проигрыш.");
    expect(textsOf(itemsOf(key, take(2, 2, 2)), "left")).toEqual([]);
  });

  test("counts what is left at its end, but on a strip and where a step hides it", () => {
    expect(textsOf(itemsOf(key, take(2)), "left")).toEqual(["5 left"]);
    expect(textsOf(itemsOf(key, take(2), { lang: "ru" }), "left")).toEqual(["Осталось 5"]);
    expect(textsOf(itemsOf(key, take(2), { hidden: new Set(["left"]) }), "left")).toEqual([]);
    expect(textsOf(itemsOf(strip, take(1)), "left")).toEqual([]);
  });
});

describe("the board", () => {
  test("lays a thing for each left, and a point for each gone by who took it", () => {
    const items = itemsOf(key, take(2));
    expect(laidWith(items, "thing")).toBe(5);
    expect([laidWith(items, "gone", "child"), laidWith(items, "gone", "other")]).toEqual([2, 1]);
    const resumed = shownItems(
      seenOf(key, take(2), { left: 5, turn: "child", bad: [] }),
      layout(key, 640),
      PLAIN,
    );
    expect(laidWith(resumed, "gone", "before")).toBe(3);
  });

  test("lays the strip's cells, the last the end, a point where each move came and the counter", () => {
    const items = itemsOf(strip, [...take(1), { mark: 5 }]);
    expect(textsOf(items, "cell-face")).toEqual(["1", "2", "3", "4", "5", "6", "7", "8"]);
    expect(textsOf(items, "bad")).toEqual(["5"]);
    expect(textsOf(items, "end")).toEqual(["8"]);
    expect(laidWith(items, "gone")).toBe(3);
    const l = layout(strip, 640);
    const counter = partsOf(seenOf(strip, take(1)), l, PLAIN).find(({ id }) => id === "counter");
    const cell = l.strip?.cells[2];
    expect((counter?.box.x ?? 0) + (counter?.box.width ?? 0) / 2).toBeCloseTo(
      (cell?.x ?? 0) + (cell?.width ?? 0) / 2,
    );
    expect(counter?.look).toBe("cell 3");
  });

  test("dims a button the rules refuse now, and lays the opponent's in the room of all", () => {
    expect(textsOf(itemsOf(key), "off")).toEqual([]);
    expect(textsOf(itemsOf(loses, take(2)), "off")).toEqual(["Take 2"]);
    expect(textsOf(itemsOf(key, take(2, 2, 2)), "off")).toEqual(["Take 1", "Take 2"]);
    expect(textsOf(itemsOf(other), "button-face")).toEqual(["The other takes"]);
    expect(textsOf(itemsOf(strip, [], { lang: "ru" }), "button-face")).toEqual([
      "Ход на 1",
      "Ход на 2",
    ]);
    const ids = (scene: Scene, moves: Move[]) =>
      targetsOf(seenOf(scene, moves), layout(scene, 640)).map(({ id }) => id);
    expect(ids(loses, take(2))).toEqual(["take-1"]);
    expect(ids(key, take(2, 2, 2))).toHaveLength(8);
    expect(ids(other, [])[0]).toBe("answer");
    expect(ids(strip, [])[0]).toBe("cell-2");
  });

  test("fills the numbers marked bad, and lays 0 as the end", () => {
    const items = itemsOf(key, [{ mark: 3 }, { mark: 6 }]);
    expect(textsOf(items, "bad")).toEqual(["3", "6"]);
    expect(textsOf(items, "end")).toEqual(["0"]);
  });
});

describe("two heaps", () => {
  test("say the last take by its heap, and how many each holds unless a step hides it", () => {
    expect(turnOf(heaps, [from(2, 1)])).toMatch(
      /^The other took [12] from heap [12]\. Your turn\.$/,
    );
    expect(turnOf(heaps, [from(2, 1)], "ru")).toMatch(
      /^Соперник взял [12] из кучи [12]\. Твой ход\.$/,
    );
    expect(textsOf(itemsOf(heaps), "heap-name")).toEqual(["Heap 1: 4 left", "Heap 2: 5 left"]);
    expect(textsOf(itemsOf(heaps, [], { lang: "ru" }), "heap-name")).toEqual([
      ...["Куча 1: осталось 4", "Куча 2: осталось 5"],
    ]);
    const hidden = new Set(["left-2"]);
    expect(textsOf(itemsOf(heaps, [], { hidden }), "heap-name")).toEqual([
      ...["Heap 1: 4 left", "Heap 2"],
    ]);
    expect(textsOf(itemsOf(named("games-heaps-look")), "heap-name").join()).not.toMatch(/left$/);
  });

  test("are named with their rule, any number or some, in both languages", () => {
    expect(gameSaid(largest, "en")).toBe(
      "A game of two with two heaps. A turn takes any number from one heap. Whoever takes the last one wins.",
    );
    expect(gameSaid(heaps, "ru")).toBe(
      "Игра с двумя кучами на двоих. За ход берут 1 или 2 из одной кучи. Кто берёт последним, проигрывает.",
    );
  });

  test("lay the things chosen on a tint, a stretch a row, and the button by how many they are", () => {
    const chosen = (id: string | undefined, lang: "en" | "ru" = "en") => {
      const items = itemsOf(largest, [], { chosen: id, lang });
      return [laidWith(items, "picked"), ...textsOf(items, "button-face")];
    };
    expect(chosen(undefined)).toEqual([0, "Choose what to take"]);
    expect(chosen(undefined, "ru")).toEqual([0, "Выбери, сколько взять"]);
    expect(chosen("heap-1.thing-18")).toEqual([1, "Take 3"]);
    expect(chosen("heap-2.thing-9", "ru")).toEqual([2, "Взять 11"]);
    const l = layout(largest, 640);
    const parts = partsOf(seenOf(largest), l, { ...PLAIN, chosen: "heap-2.thing-19" });
    const looks = new Map(parts.map(({ id, label, look }) => [id, [label, look]]));
    expect(looks.get("heap-2.thing-19")).toEqual([
      expect.stringMatching(/^Heap 2, .* 19$/),
      "chosen",
    ]);
    expect(looks.get("heap-2.thing-18")?.[1]).toBe("");
    expect(looks.get("take")).toEqual(["Take 1", ""]);
    expect(looks.get("left-2")).toEqual(["Heap 2: 19 left", ""]);
  });

  test("take from the heap named alone, its points in the colour of who took, its log lines two", () => {
    const seen = seenOf(heaps, [from(2, 1)]);
    const items = shownItems(seen, layout(heaps, 640), PLAIN);
    const left = positionOf(heaps, seen.state).left as readonly [number, number];
    expect(laidWith(items, "thing")).toBe(left[0] + left[1]);
    expect(laidWith(items, "gone", "child")).toBe(1);
    expect(textsOf(items, "log-name")).toEqual([
      ...["You", "Heap 1", "Heap 2", "The other", "Heap 1", "Heap 2"],
    ]);
    expect(textsOf(items, "num").slice(0, 3)).toEqual(["1", "4", "4"]);
    // The heap taken from wears the colour of who took.
    expect(textsOf(items, "num").length).toBe(6);
    expect(laidWith(items, "num", "child")).toBe(2);
    const parts = partsOf(seen, layout(heaps, 640), PLAIN);
    expect(parts.find(({ id }) => id === "log.1.child-took")?.look).toBe("1 from heap 2");
    expect(parts.find(({ id }) => id === "log.1.child-left-2")?.label).toBe(
      "round 1, left in heap 2 after you",
    );
  });

  test("shrink the things on their way from their own heap alone", () => {
    const items = itemsOf(heaps, [from(2, 2)], { moment: { back: 1, part: 0.5 } });
    expect(textsOf(items, "heap-name")).toEqual(["Heap 1: 4 left", "Heap 2: 3 left"]);
    expect(laidWith(items, "thing")).toBe(9);
    expect(laidWith(items, "gone")).toBe(2);
  });

  test("ring the things a showing takes, and the button where it is laid", () => {
    const showing = nextShown(seenOf(largest)) as Showing;
    expect(showing.next).toEqual(["heap-1.thing-20", "take"]);
    const parts = partsOf(seenOf(largest), layout(largest, 640), { ...PLAIN, showing });
    expect(parts.filter(({ look }) => look.endsWith("next")).map(({ id }) => id)).toEqual([
      ...["heap-1.thing-20", "take"],
    ]);
    const bricks = named("games-4-bricks");
    const answer = answerShown(seenOf(bricks)) as Showing;
    const marks = showingMarks(seenOf(bricks), layout(bricks, 640), answer);
    expect(marks).toEqual([{ id: "take", kind: "answer" }]);
    // Four bricks in two rows by a stretch each, none while a take is on its way.
    expect(laidWith(itemsOf(bricks, [], { showing: answer }), "mark", "answer")).toBe(2);
    const moment = { back: 0, part: 0.5 };
    expect(laidWith(itemsOf(bricks, [], { showing: answer, moment }), "mark")).toBe(0);
  });
});

describe("the log", () => {
  test("writes what each took and what it left, a column a round", () => {
    const items = itemsOf(key, take(2, 2));
    expect(textsOf(items, "log-name")).toEqual(["You", "Left", "The other", "Left"]);
    expect(textsOf(items, "num")).toEqual(["2", "6", "1", "5", "2", "3", "1", "2"]);
    expect(textsOf(itemsOf(strip, take(1), { lang: "ru" }), "log-name")).toEqual([
      ...["Ты", "Клетка", "Соперник", "Клетка"],
    ]);
    expect(textsOf(itemsOf(strip, take(1)), "num")).toEqual(["1", "2", "1", "3"]);
  });

  test("lays the answer's takes after those made, and the last rounds where they are too many", () => {
    const seen = seenOf(key, take(2));
    const showing = answerShown(seen) as Showing;
    const items = itemsOf(key, take(2), { showing });
    expect(textsOf(items, "answer")).toEqual(["2", "3", "1", "2", "2", "0"]);
    const whole = seenOf(
      sceneOf({ ...{ heap: 35, take: [1, 2], moves: ["take"] }, goal: { win: true } }),
    );
    const all = { ...PLAIN, showing: answerShown(whole) as Showing };
    const ends = shownItems(whole, layout(whole.scene, 640), all);
    expect(textsOf(ends, "answer").slice(0, 2)).toEqual(["2", "33"]);
    const long = seenOf(
      sceneOf({ heap: 36, take: [1, 2], moves: ["take"] }),
      take(...Array(9).fill(1)),
    );
    const l = layout(long.scene, 640);
    const first = partsOf(long, l, PLAIN).find(({ id }) => id === "log.1.child-left");
    expect(l.log?.rounds).toHaveLength(8);
    expect(first).toMatchObject({ label: "round 1, left after you", look: "32" });
  });
});

describe("a moment of a motion", () => {
  test("shows the take on its way, and none of those after it", () => {
    const items = itemsOf(key, take(2), { moment: { back: 1, part: 0.5 } });
    expect(textsOf(items, "turn")).toEqual(["You took 2. The other's turn."]);
    expect(laidWith(items, "thing")).toBe(8);
    expect(textsOf(items, "num")).toEqual(["2", "6"]);
    const answer = itemsOf(key, take(2), { moment: { back: 0, part: 0.5 } });
    expect(textsOf(answer, "turn")).toEqual(["The other took 1. Your turn."]);
    expect(laidWith(answer, "thing")).toBe(6);
  });

  test("brings the counter from its cell to the next", () => {
    const at = (part: number): number => {
      const items = itemsOf(strip, take(2), { moment: { back: 1, part } });
      const counter = items.find((item) => "figures" in item && item.look === "thing");
      return counter !== undefined && "box" in counter ? counter.box.x : 0;
    };
    const cell = layout(strip, 640).strip?.cells[0]?.width ?? 0;
    expect(at(1) - at(0)).toBeCloseTo(2 * cell);
    expect(at(0.5) - at(0)).toBeCloseTo(cell);
  });
});

describe("the parts", () => {
  test("are the kind's at every state of every vector, each within the panel, with a label", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene, states } of vectors) {
      for (const width of WIDTHS) {
        const l = layout(scene, width);
        const panel = { x: 0, y: 0, width: l.width, height: l.height };
        for (const state of states) {
          const laid = partsOf({ scene, state }, l, { ...PLAIN, lang: "ru" });
          expect(laid.map(({ id }) => id)).toEqual(parts(scene, [], state).map(({ id }) => id));
          for (const { id, label, box } of laid) {
            expect(within(box, panel), `${file} at ${width}: ${id}`).toBe(true);
            expect(label, `${file}: ${id}`).not.toBe("");
          }
        }
      }
    }
  });

  test("say what they show of the state", () => {
    const seen = seenOf(key, [{ mark: 3 }, ...take(2)]);
    const looks = new Map(
      partsOf(seen, layout(key, PANEL), PLAIN).map(({ id, label, look }) => [id, [label, look]]),
    );
    expect(looks.get("turn")).toEqual(["The other took 1. Your turn.", ""]);
    expect(looks.get("left")).toEqual(["5 left", ""]);
    expect(looks.get("heap")).toEqual(["heap", "5 left"]);
    expect(looks.get("thing-6")).toEqual(["stone 6", "taken"]);
    expect(looks.get("number-0")).toEqual(["0", "end of the game"]);
    expect(looks.get("number-3")).toEqual(["3", "bad number"]);
    expect(looks.get("table")).toEqual(["numbers from 0", "bad number: 3"]);
    expect(looks.get("log.1.other-took")).toEqual(["round 1, the other took", "1"]);
    expect(looks.get("log.2")).toEqual(["round 2", ""]);
    const over = partsOf(seenOf(key, take(2, 2, 2)), layout(key, PANEL), PLAIN);
    expect(over.find(({ id }) => id === "take-1")?.look).toBe("not now");
  });

  test("are not laid where a step hides them or the host takes the touches", () => {
    const ids = (over: Partial<Over>, hosted = false) =>
      partsOf(seenOf(key), layout(key, PANEL, [...(over.hidden ?? [])], hosted), {
        ...PLAIN,
        ...over,
      }).map(({ id }) => id);
    expect(ids({ hidden: new Set(["log", "table"]) }).some((id) => /^(log|number)/.test(id))).toBe(
      false,
    );
    expect(ids({}, true).filter((id) => id.startsWith("take"))).toEqual([]);
    const takes = ids({ hidden: new Set(["take-1"]) }).filter((id) => id.startsWith("take"));
    expect(takes).toEqual(["take-2"]);
  });

  test("lay no button in the opponent's turn where the step hides its own", () => {
    const hidden = new Set(["answer"]);
    const l = layout(other, 640, [...hidden]);
    expect(textsOf(shownItems(seenOf(other), l, { ...PLAIN, hidden }), "button-face")).toEqual([]);
    expect(targetsOf(seenOf(other), l).some(({ id }) => /^(take|answer)/.test(id))).toBe(false);
  });
});

describe("a showing", () => {
  const rings = (scene: Scene, moves: Move[], showing: Partial<Showing>, hosted = false) =>
    showingMarks(seenOf(scene, moves), layout(scene, 640, [], hosted), {
      ...NOTHING,
      ...showing,
    }).map(({ id, kind }) => `${kind} ${id}`);

  test("rings the button, or with none laid the things a take takes and the cell it comes to", () => {
    expect(rings(key, [], { next: ["take-2"] })).toEqual(["answer take-2"]);
    expect(rings(key, [], { next: ["take-2"] }, true)).toEqual([
      "answer thing-7",
      "answer thing-8",
    ]);
    expect(rings(strip, [], { answer: ["take-1"] }, true)).toEqual(["answer cell-2"]);
    expect(rings(key, take(2, 2, 1), { answer: ["take-2"] }, true)).toEqual([]);
    expect(showingMarks(seenOf(key), layout(key, 640), undefined)).toEqual([]);
  });

  test("rings a number and those one take leads to, and says so on them", () => {
    const showing = numberShown(key, 4) as Showing;
    expect(rings(key, [], showing)).toEqual([
      "leads number-3",
      "leads number-2",
      "answer number-4",
    ]);
    const told = partsOf(seenOf(key), layout(key, 640), { ...PLAIN, showing });
    expect(told.find(({ id }) => id === "number-3")?.look).toBe("one move away");
    const next = partsOf(seenOf(key), layout(key, 640), {
      ...PLAIN,
      showing: { ...NOTHING, next: ["take-2"], answer: ["number-3"] },
    });
    expect(next.find(({ id }) => id === "take-2")?.look).toBe("next");
    expect(next.find(({ id }) => id === "number-3")?.look).toBe("answer");
  });
});
