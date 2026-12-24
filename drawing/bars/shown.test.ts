// What a state of the mode of parts shows on the panel of bars: the bar filled in each group's
// tint, past its end where the things make more; the count in steps under each thing added; the
// option chosen ringed; the time the years of a scene of ages reach; and every part with its label
// and its look, in English and in Russian.
import { describe, expect, test } from "vitest";
import { countsOf } from "../../kinds/bars/counts.ts";
import type { Scene } from "../../kinds/bars/kind.ts";
import type { Drawn } from "../line/shapes.ts";
import { type Layout, layout } from "./layout.ts";
import { rowsLayout } from "./rows.ts";
import { filling, partsOf, shownFigures, stepsOf, timeFigures } from "./shown.ts";
import { groupName, partsSaid, timeSaid } from "./text.ts";
import { named, namedRows, PANEL, sceneOf } from "./vectors.fixture.ts";

const laid = (scene: Scene, state: unknown = {}, width: number = PANEL): Layout =>
  layout(scene, width, countsOf(scene, state));

const ducks = (count: number) => ({ counts: { yard: { dog: 1 }, fence: { duck: count } } });

const drawn = (figures: readonly unknown[]): Drawn[] => figures as Drawn[];

describe("the bar filled", () => {
  const notebook = named("bars-lesson-notebook");

  test("by the dog's four cells in the yard's tint and each duck's two in the fence's", () => {
    const l = laid(notebook, ducks(3));
    const tints = drawn(shownFigures(l, notebook, null)).filter((f) => f.look.startsWith("tint"));
    expect(tints.map((f) => f.look)).toEqual([
      ...Array.from({ length: 4 }, () => "tint tint-1"),
      ...Array.from({ length: 6 }, () => "tint tint-2"),
    ]);
    // Each tint inside its cell, so the cell's edge stays seen.
    const first = tints[0];
    const cell = l.bar?.cells[0]?.box;
    expect(first?.el === "rect" && cell !== undefined && first.x > cell.x).toBe(true);
  });

  test("writes the count in steps under each duck's last cell: 2, 4, 6, 8, 10", () => {
    const l = laid(notebook, ducks(5));
    expect([...stepsOf(l, notebook)]).toEqual([
      [6, 2],
      [8, 4],
      [10, 6],
      [12, 8],
      [14, 10],
    ]);
    const steps = drawn(shownFigures(l, notebook, null)).filter((f) => f.look === "step");
    const fourteen = l.bar?.cells[13];
    expect(steps.at(-1)).toMatchObject({ x: fourteen?.step.x, y: fourteen?.step.y, text: "10" });
  });

  test("runs a duck too many past the end, its cells tinted and dashed, its count 8", () => {
    const l = laid(notebook, ducks(4));
    const looks = drawn(shownFigures(l, notebook, null)).map((f) => f.look);
    expect(looks.filter((look) => look === "tint tint-2 over")).toHaveLength(2);
    expect(stepsOf(l, notebook).get(12)).toBe(8);
  });

  test("but for the cells still to fill while the bar fills, and their counts in steps", () => {
    const l = laid(notebook, ducks(5));
    const figures = drawn(shownFigures(l, notebook, null, new Set([9, 10, 11, 12, 13, 14])));
    expect(figures.filter((f) => f.look.startsWith("tint"))).toHaveLength(8);
    expect(figures.filter((f) => f.look === "step").map((f) => f.el === "text" && f.text)).toEqual([
      "2",
      "4",
    ]);
  });

  test("not where the scene keeps the bar plain for the pen", () => {
    const key = named("bars-lesson-key");
    const l = laid(key);
    expect(filling(l, key).size).toBe(0);
    expect(stepsOf(l, key).size).toBe(0);
    expect(drawn(shownFigures(l, key, null))).toEqual([]);
  });

  test("by heads, with no count in steps: they are given, not added", () => {
    const fork = named("bars-lesson-fork");
    const l = laid(fork, { counts: { fence: { cat: 3, hen: 3 } } });
    expect(filling(l, fork).size).toBe(18);
    expect(stepsOf(l, fork).size).toBe(0);
  });

  test("by things behind a fence, which count in steps only past those given", () => {
    const scene = sceneOf({
      bars: {
        things: { duck: { picture: "duck", parts: 2, part: "leg" } },
        groups: [{ id: "fence", holder: "fence", items: { duck: 2 }, room: 4 }],
        whole: 8,
        fill: true,
      },
      operations: { add: [{ to: "fence", thing: "duck" }] },
    });
    const l = laid(scene, { counts: { fence: { duck: 4 } } });
    expect([...stepsOf(l, scene)]).toEqual([
      [6, 2],
      [8, 4],
    ]);
    const parts = partsOf(l, scene, null, "en");
    expect(parts.find((p) => p.id === "1")?.look).toBe("behind the fence");
    expect(parts.find((p) => p.id === "fence-1")?.label).toBe("behind the fence");
    expect(parts.find((p) => p.id === "8")?.look).toBe("duck");
  });
});

describe("a closed fence", () => {
  test("hides every thing behind it, whatever a state from outside counts there", () => {
    const scene = sceneOf({
      bars: {
        things: {
          dog: { picture: "dog", parts: 4, part: "leg" },
          duck: { picture: "duck", parts: 2, part: "leg" },
        },
        groups: [
          { id: "yard", holder: "yard", items: { duck: 1 } },
          { id: "fence", holder: "fence", items: { dog: 3 } },
        ],
        whole: 20,
        fill: true,
      },
      operations: { add: [{ to: "yard", thing: "duck" }] },
    });
    const l = laid(scene, { counts: { yard: { duck: 1 }, fence: { dog: 5 } } });
    const parts = partsOf(l, scene, null, "en");
    expect(parts.filter((p) => p.id.startsWith("fence-")).map((p) => p.label)).toEqual(
      Array.from({ length: 5 }, () => "behind the fence"),
    );
    expect(parts.find((p) => p.id === "20")?.look).toBe("behind the fence");
    expect(stepsOf(l, scene).size).toBe(0);
  });
});

describe("the option chosen", () => {
  test("is ringed out from its pill and says so", () => {
    const key = named("bars-lesson-key");
    const l = laid(key, { chosen: "3" });
    const ring = drawn(shownFigures(l, key, "3")).find((f) => f.look === "option-chosen");
    const pill = l.options[0]?.box;
    expect(ring).toMatchObject({
      x: (pill?.x ?? 0) - 3,
      y: (pill?.y ?? 0) - 3,
      width: (pill?.width ?? 0) + 6,
    });
    const looks = partsOf(l, key, "3", "en").filter((p) => p.id.startsWith("option-"));
    expect(looks.map((p) => [p.id, p.label, p.look])).toEqual([
      ["option-3", "3", "chosen"],
      ["option-5", "5", ""],
      ["option-6", "6", ""],
    ]);
    expect(partsOf(l, key, "3", "ru").find((p) => p.id === "option-3")?.look).toBe("выбран");
  });
});

describe("the parts", () => {
  test("of the notebook, in the keys' order, with their labels and looks", () => {
    const notebook = named("bars-lesson-notebook");
    const l = laid(notebook, ducks(4));
    const parts = partsOf(l, notebook, null, "en");
    expect(parts.map((p) => p.id)).toEqual([
      "yard",
      "fence",
      "yard-1",
      ...[1, 2, 3, 4].map((n) => `fence-${n}`),
      "whole",
      ...Array.from({ length: 12 }, (_, i) => String(i + 1)),
      ...Array.from({ length: 9 }, (_, i) => `${i + 1}-${i + 2}`),
      "add-fence-duck",
      "option-3",
      "option-5",
      "option-6",
    ]);
    const said = (id: string) => {
      const p = parts.find((one) => one.id === id);
      return [p?.label, p?.look];
    };
    expect(said("yard")).toEqual(["Yard", ""]);
    expect(said("yard-1")).toEqual(["dog, 4 legs", ""]);
    // A duck added keeps the words of its legs, as its strip shows them.
    expect(said("fence-4")).toEqual(["duck, 2 legs", ""]);
    expect(said("whole")).toEqual(["bar, 10", ""]);
    expect(said("3")).toEqual(["sock 3", "dog"]);
    expect(said("11")).toEqual(["over", "duck"]);
    expect(said("4-5")).toEqual(["between 4 and 5", ""]);
    expect(said("add-fence-duck")).toEqual(["add: duck", ""]);
    const ru = partsOf(l, notebook, null, "ru");
    expect(ru.find((p) => p.id === "fence")?.label).toBe("Забор");
    expect(ru.find((p) => p.id === "fence-1")?.label).toBe("утка, 2 ноги");
    expect(ru.find((p) => p.id === "3")?.label).toBe("носок 3");
    expect(ru.find((p) => p.id === "11")?.label).toBe("лишняя");
    expect(ru.find((p) => p.id === "4-5")?.label).toBe("между 4 и 5");
    expect(ru.find((p) => p.id === "add-fence-duck")?.label).toBe("добавить: утка");
  });

  test("of heads and their button, in both languages", () => {
    const fork = named("bars-lesson-fork");
    const l = laid(fork);
    const en = partsOf(l, fork, null, "en");
    expect(en.find((p) => p.id === "fence-1")?.label).toBe("head, 2 legs");
    expect(en.find((p) => p.id === "grow-fence")?.label).toBe("grow: +2 legs");
    const ru = partsOf(l, fork, null, "ru");
    expect(ru.find((p) => p.id === "fence-1")?.label).toBe("голова, 2 ноги");
    expect(ru.find((p) => p.id === "grow-fence")?.label).toBe("дорастить: +2 ноги");
    // A head that has grown says what a tap on it takes back; a plain one beside it does not.
    const grown = laid(fork, { counts: { fence: { cat: 1, hen: 5 } } });
    const heads = (lang: "en" | "ru") =>
      ["fence-1", "fence-2"].map(
        (id) => partsOf(grown, fork, null, lang).find((p) => p.id === id)?.label,
      );
    expect(heads("en")).toEqual(["head, 4 legs, take back 2", "head, 2 legs"]);
    expect(heads("ru")).toEqual(["голова, 4 ноги, забрать 2", "голова, 2 ноги"]);
  });

  test("of heads told by cards, their button, their group and the cells, in both languages", () => {
    const trains = named("legs-and-ears-short-and-long-trains");
    const l = laid(trains, { counts: { trains: { long: 1 } } });
    const labels = (lang: "en" | "ru") => {
      const all = partsOf(l, trains, null, lang);
      return ["trains", "trains-1", "trains-2", "3", "grow-trains"].map((id) => {
        const part = all.find((p) => p.id === id);
        return part?.look === "" ? part.label : `${part?.label}: ${part?.look}`;
      });
    };
    expect(labels("en")).toEqual([
      "Cards",
      "card 5, take back 2",
      "card 3",
      "cell 3: card 5",
      "grow: +2",
    ]);
    expect(labels("ru")).toEqual([
      "Карточки",
      "карточка 5, забрать 2",
      "карточка 3",
      "клетка 3: карточка 5",
      "дорастить: +2",
    ]);
  });

  test("of a bar whose things count parts of two names: a cell by its number", () => {
    const scene = sceneOf({
      bars: {
        things: {
          car: { picture: "car", parts: 4, part: "wheel" },
          dog: { picture: "dog", parts: 4, part: "leg" },
        },
        groups: [{ id: "a", items: { car: 1, dog: 1 } }],
        whole: 12,
      },
    });
    const l = laid(scene);
    expect(partsOf(l, scene, null, "en").find((p) => p.id === "2")?.label).toBe("cell 2");
    expect(partsOf(l, scene, null, "ru").find((p) => p.id === "2")?.label).toBe("клетка 2");
    expect(partsOf(l, scene, null, "en").find((p) => p.id === "a")?.label).toBe("Group a");
    expect(partsOf(l, scene, null, "ru").find((p) => p.id === "a-1")?.label).toBe(
      "машина, 4 колеса",
    );
  });

  test("say a group by its label, its holder or its ID, and a count of parts in each noun", () => {
    const group = { id: "a", label: null, holder: null, heads: null };
    expect(groupName({ ...group, label: "Car park" }, "ru")).toBe("Car park");
    expect(groupName({ ...group, holder: "pen" }, "en")).toBe("Pen");
    expect(groupName(group, "ru")).toBe("Группа a");
    expect(
      (["leg", "wheel", "ear"] as const).flatMap((part) =>
        [1, 2].flatMap((n) => [partsSaid(n, part, "en"), partsSaid(n, part, "ru")]),
      ),
    ).toEqual([
      "1 leg",
      "1 нога",
      "2 legs",
      "2 ноги",
      "1 wheel",
      "1 колесо",
      "2 wheels",
      "2 колеса",
      "1 ear",
      "1 ухо",
      "2 ears",
      "2 уха",
    ]);
  });

  test("say the time so many years from now, and six parts, as each language counts", () => {
    const said = [0, 1, 4, 11, 21, -2, -5];
    expect(said.map((years) => timeSaid(years, "en"))).toEqual([
      ...["now", "in 1 year", "in 4 years", "in 11 years", "in 21 years"],
      ...["2 years ago", "5 years ago"],
    ]);
    expect(said.map((years) => timeSaid(years, "ru"))).toEqual([
      ...["сейчас", "через 1 год", "через 4 года", "через 11 лет", "через 21 год"],
      ...["2 года назад", "5 лет назад"],
    ]);
    expect(partsSaid(6, "leg", "en")).toBe("6 legs");
    expect(partsSaid(6, "leg", "ru")).toBe("6 ног");
  });

  test("of the rows whose buttons of a year a step hides: the time it is", () => {
    const fork = namedRows("ages-2-fork");
    const looks = (hidden: readonly string[]) =>
      partsOf(
        rowsLayout(fork, PANEL, countsOf(fork, { years: 3 }), [], [], hidden),
        fork,
        null,
        "en",
      )
        .filter((p) => ["rosa", "ned"].includes(p.id))
        .map((p) => p.look);
    expect(looks(["year"])).toEqual(["in 3 years", "in 3 years"]);
    expect(looks([])).toEqual(["", ""]);
  });

  test("of the buttons of a year: what each does, and the time it is", () => {
    const gap = namedRows("bars-ages-gap");
    const l = rowsLayout(gap, PANEL, countsOf(gap, { years: 4 }));
    const of = (lang: "en" | "ru") =>
      partsOf(l, gap, null, lang)
        .filter((p) => p.id.startsWith("year"))
        .map((p) => [p.id, p.label, p.look]);
    expect(of("en")).toEqual([
      ["year-back", "a year back for everyone", "in 4 years"],
      ["year", "a year on for everyone", "in 4 years"],
    ]);
    expect(of("ru")).toEqual([
      ["year-back", "год назад для всех", "через 4 года"],
      ["year", "год вперёд для всех", "через 4 года"],
    ]);
    expect(timeFigures(l, "ru")).toMatchObject([{ el: "text", text: "через 4 года" }]);
    const key = namedRows("bars-compare-key");
    expect(timeFigures(rowsLayout(key, PANEL, countsOf(key, {})), "en")).toEqual([]);
  });

  test("of a thing with no parts: its name alone", () => {
    const scene = named("bars-no-goal");
    const parts = partsOf(laid(scene), scene, null, "en");
    expect(parts.find((p) => p.id === "tree-1")?.label).toBe("apple");
    expect(parts.find((p) => p.id === "tree")?.label).toBe("Tree");
  });
});
