// The solver's showings on the panel of bars over the mode of parts, in Node: the count in steps of
// each goal — at the things counted and under the bar's cells —, the answer — the things to add
// faded in their group, the heads grown ringed, the group and the option that answer —, their
// refusals, two of one version together, the slots a group keeps for its faded things, every
// figure within the panel on every vector at every width and state, and the parts' words in both
// languages.
import { describe, expect, test } from "vitest";
import { countsOf } from "../../kinds/bars/counts.ts";
import type { Scene, State } from "../../kinds/bars/kind.ts";
import { bounds, type Drawn } from "../line/shapes.ts";
import type { StagePart } from "../panel.ts";
import { jsonIn } from "../vectors.fixture.ts";
import { type Figure, type Layout, layout } from "./layout.ts";
import {
  answerShown,
  countShown,
  joined,
  NOTHING,
  pairsShown,
  type Showing,
  shownLaid,
  shownSaid,
  spareOf,
  stepsShown,
} from "./showings.ts";
import { partsOf, stepsOf } from "./shown.ts";
import {
  folder,
  named,
  namedRows,
  PANEL,
  sceneOf,
  vectors,
  WIDTHS,
  within,
} from "./vectors.fixture.ts";

const showing = (shown: Showing | string): Showing => {
  if (typeof shown === "string") throw new Error(shown);
  return shown;
};
const ducks = (count: number): State => ({ counts: { yard: { dog: 1 }, fence: { duck: count } } });
const laidWith = (scene: Scene, state: State, shown: Showing, width = PANEL): Layout =>
  layout(scene, width, countsOf(scene, state), spareOf(shown));
const written = (l: Layout, scene: Scene) => new Set(stepsOf(l, scene).keys());
// A scene of rows, which the panel lays bare.
const rows = sceneOf(jsonIn(folder, "bars-compare-key"));

/** A figure's box, a stamp's its own. */
const boxOf = (figure: Figure) => {
  if (figure.el === "stamp") return figure.box;
  const b = bounds(figure as Drawn);
  return { x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 };
};
const looks = (figures: readonly Figure[]) =>
  figures.map((f) => (f.el === "stamp" ? `stamp ${f.look ?? ""}` : f.look));

describe("the count in steps", () => {
  test("of the key: the dog's four at its corner, the ducks' 2 to 6 under cells 6 to 10", () => {
    expect(stepsShown(named("bars-lesson-key"))).toEqual({
      ...NOTHING,
      counts: [{ part: "yard-1", count: 4 }],
      steps: [6, 8, 10].map((cell, i) => ({ cell, count: 2 * (i + 1) })),
    });
  });

  test("of the fork: every head at a hen's two, 2 to 12, then a cat's two more under 14 and 16", () => {
    expect(stepsShown(named("bars-lesson-fork"))).toEqual({
      ...NOTHING,
      counts: [1, 2, 3, 4, 5, 6].map((n) => ({ part: `fence-${n}`, count: 2 * n })),
      steps: [
        { cell: 14, count: 2 },
        { cell: 16, count: 4 },
      ],
    });
  });

  test("of the group with the most legs: each group's things from its own first", () => {
    expect(showing(stepsShown(named("legs-and-ears-group-most-legs"))).counts).toEqual([
      { part: "mina-1", count: 2 },
      { part: "mina-2", count: 4 },
      { part: "mina-3", count: 6 },
      { part: "mina-4", count: 8 },
      { part: "joss-1", count: 4 },
      { part: "joss-2", count: 6 },
      { part: "joss-3", count: 8 },
      { part: "joss-4", count: 10 },
      { part: "tavi-1", count: 4 },
      { part: "tavi-2", count: 8 },
    ]);
  });

  test("of a count of parts: the things it takes, in turn, with no step on a bar", () => {
    const cases = showing(stepsShown(named("bars-cases")));
    expect(cases.steps).toEqual([]);
    expect(cases.counts.at(-1)?.count).toBe(6);
  });

  test("is refused with no goal, and on a scene of rows", () => {
    expect(stepsShown(named("bars-no-goal"))).toBe("no-goal");
    expect(stepsShown(rows)).toBe("no-steps");
  });
});

describe("the answer", () => {
  const key = named("bars-lesson-key");
  const notebook = named("bars-lesson-notebook");

  test("of the key: three ducks faded behind the fence, the option 3 ringed", () => {
    expect(answerShown(key, {})).toEqual({
      ...NOTHING,
      faded: [{ group: "fence", thing: "duck", count: 3 }],
      framed: ["option-3"],
    });
  });

  test("of the notebook: only the ducks the fence still lacks, none once it holds three or more", () => {
    expect(showing(answerShown(notebook, ducks(1))).faded).toEqual([
      { group: "fence", thing: "duck", count: 2 },
    ]);
    for (const count of [3, 4]) {
      expect(answerShown(notebook, ducks(count))).toEqual({ ...NOTHING, framed: ["option-3"] });
    }
  });

  test("of heads: the heads grown at the answer ringed from the left, of either kind asked", () => {
    expect(answerShown(named("bars-lesson-fork"), {})).toEqual({
      ...NOTHING,
      framed: ["fence-1", "fence-2"],
    });
    expect(
      showing(answerShown(named("legs-and-ears-rabbits-ducks-four-animals"), {})).framed,
    ).toEqual(["option-1", "fence-1", "fence-2", "fence-3"]);
  });

  test("of the group with the most legs: its option and the group ringed", () => {
    expect(showing(answerShown(named("legs-and-ears-group-most-legs"), {})).framed).toEqual([
      "option-joss",
      "joss",
    ]);
  });

  test("of paired: the things left over ringed, whatever the state pairs", () => {
    const key = sceneOf(jsonIn(folder, "bars-compare-key-paired"));
    expect(showing(answerShown(key, { pairs: {}, chosen: null })).framed).toEqual([
      "guests-5",
      "guests-6",
      "guests-7",
    ]);
    const box = sceneOf(jsonIn(folder, "bars-compare-box-paired"));
    expect(showing(answerShown(box, { pairs: { "saucers-7": "cups-6" } })).framed).toEqual([
      "saucers-7",
    ]);
  });

  test("is refused with no goal and where it lays nothing, a row's difference with no option", () => {
    expect(answerShown(named("bars-no-goal"), {})).toBe("no-goal");
    expect(answerShown(named("bars-read-off"), {})).toBe("no-answer");
    expect(answerShown(sceneOf(jsonIn(folder, "bars-compare-fork")), {})).toBe("no-answer");
  });
});

test("two showings of one version lie together, each part once, the later's faded things", () => {
  const key = named("bars-lesson-key");
  const both = joined(showing(stepsShown(key)), showing(answerShown(key, {})));
  expect(both).toEqual({
    ...showing(stepsShown(key)),
    faded: [{ group: "fence", thing: "duck", count: 3 }],
    framed: ["option-3"],
  });
  expect(joined(both, showing(answerShown(key, {})))).toEqual(both);
  expect(joined(both, { ...NOTHING, framed: ["yard"] }).framed).toEqual(["option-3", "yard"]);
});

describe("what a showing lays", () => {
  const key = named("bars-lesson-key");

  test("on the key: three ducks faded in the room the fence keeps, nothing else moved", () => {
    const answer = showing(answerShown(key, {}));
    const bare = layout(key, PANEL, countsOf(key, {}));
    const l = laidWith(key, {}, answer);
    expect(l.groups.map((g) => g.box)).toEqual(bare.groups.map((g) => g.box));
    expect(l.bar).toEqual(bare.bar);
    expect(l.options).toEqual(bare.options);
    const { figures, marks } = shownLaid(l, key, answer, written(l, key));
    expect(looks(figures).filter((look) => look === "stamp thing faded")).toHaveLength(3 + 6);
    expect(looks(figures).filter((look) => look === "strip faded")).toHaveLength(6);
    const fence = l.groups.find((g) => g.group.id === "fence")?.box;
    for (const figure of figures) expect(fence && within(boxOf(figure), fence)).toBe(true);
    expect(marks).toEqual([{ id: "option-3", kind: "answer" }]);
  });

  test("on the riddle: the fence widens for four hens, the bar and the options where they were", () => {
    const riddle = named("bars-lesson-riddle");
    const answer = showing(answerShown(riddle, {}));
    const bare = layout(riddle, PANEL, countsOf(riddle, {}));
    const l = laidWith(riddle, {}, answer);
    expect(l.groups[1]?.box.width).toBeGreaterThan(bare.groups[1]?.box.width ?? 0);
    expect(l.bar).toEqual(bare.bar);
    expect(l.options).toEqual(bare.options);
    const { figures } = shownLaid(l, riddle, answer, written(l, riddle));
    expect(looks(figures).filter((look) => look === "strip faded")).toHaveLength(8);
  });

  test("the counts at each thing's corner within its picture, the steps under their cells", () => {
    const steps = showing(stepsShown(key));
    const l = laidWith(key, {}, steps);
    const { figures, marks } = shownLaid(l, key, steps, written(l, key));
    const badge = figures.find((f) => f.el !== "stamp" && f.look === "shown-badge");
    const dog = l.things[0]?.picture;
    expect(badge && dog && within(boxOf(badge), dog)).toBe(true);
    const shownSteps = figures.flatMap((f) =>
      f.el === "text" && f.look === "shown-step" ? [f.text] : [],
    );
    expect(shownSteps).toEqual(["2", "4", "6"]);
    expect(marks).toEqual([]);
  });

  test("the counts at a card's corner, risen clear of its number", () => {
    const seats = named("legs-and-ears-stools-and-chairs-hall");
    const shown = showing(stepsShown(seats));
    for (const width of WIDTHS) {
      const l = laidWith(seats, {}, shown, width);
      const { figures } = shownLaid(l, seats, shown, new Set());
      const badges = figures.filter((f) => f.el === "rect" && f.look === "shown-badge");
      expect(badges).toHaveLength(9);
      for (const [i, badge] of badges.entries()) {
        const card = l.things[i]?.picture ?? { x: 0, y: 0, width: 0, height: 0 };
        // The figure's size is six tenths of the card's square, its height 0.72 of that.
        const top = card.y + card.height * (0.52 - 0.6 * 0.36);
        const { y, height } = boxOf(badge);
        expect(y + height, `${width} px, card ${i + 1}`).toBeLessThanOrEqual(top + 0.7);
        expect(y).toBeGreaterThanOrEqual(l.groups[0]?.box.y ?? 0);
      }
    }
  });

  test("no step under a cell where the state writes its own", () => {
    const notebook = named("bars-lesson-notebook");
    const steps = showing(stepsShown(notebook));
    const filled = layout(notebook, PANEL, countsOf(notebook, ducks(3)));
    const { figures } = shownLaid(filled, notebook, steps, written(filled, notebook));
    expect(figures.filter((f) => f.el !== "stamp" && f.look === "shown-step")).toEqual([]);
    const one = layout(notebook, PANEL, countsOf(notebook, ducks(1)));
    const laid = shownLaid(one, notebook, steps, written(one, notebook)).figures;
    expect(laid.filter((f) => f.el !== "stamp" && f.look === "shown-step")).toHaveLength(2);
  });

  test("every figure within the panel, a badge within its picture, on every vector at every width and state", () => {
    let laid = 0;
    for (const { file, scene, states } of vectors) {
      for (const width of WIDTHS) {
        for (const state of states) {
          const shown = [stepsShown(scene), answerShown(scene, state)].filter(
            (one): one is Showing => typeof one !== "string",
          );
          if (shown.length === 0) continue;
          const all = shown.reduce(joined);
          const l = laidWith(scene, state, all, width);
          const panel = { x: 0, y: 0, width, height: l.height };
          const { figures } = shownLaid(l, scene, all, written(l, scene));
          for (const figure of figures) {
            expect(within(boxOf(figure), panel, 0.5), `${file} at ${width}`).toBe(true);
          }
          laid += figures.length;
        }
      }
    }
    expect(laid).toBeGreaterThan(1000);
  }, 60_000);
});

describe("what the parts say of a showing", () => {
  const key = named("bars-lesson-key");
  const both = joined(showing(stepsShown(key)), showing(answerShown(key, {})));
  const said = (lang: "en" | "ru") => {
    const l = laidWith(key, {}, both);
    const parts = partsOf(l, key, null, lang);
    const looked = shownSaid(parts, both, written(l, key), lang);
    return new Map(looked.map((part: StagePart) => [part.id, part.look] as const));
  };

  test("in English", () => {
    const look = said("en");
    expect(look.get("yard-1")).toBe("counted 4");
    expect(look.get("6")).toBe("step 2");
    expect(look.get("5")).toBe("");
    expect(look.get("option-3")).toBe("answer");
    expect(look.get("fence")).toBe("answer, 3 more");
  });

  test("in Russian, after what the state says", () => {
    const look = said("ru");
    expect(look.get("yard-1")).toBe("счёт 4");
    expect(look.get("10")).toBe("шаг 6");
    expect(look.get("fence")).toBe("ответ, ещё 3");
    const chosen = sceneOf({
      bars: {
        things: { dog: { picture: "dog", parts: 4, part: "leg" } },
        groups: [{ id: "yard", items: { dog: 1 } }],
        options: [
          { id: "4", label: "4" },
          { id: "8", label: "8" },
        ],
      },
      goal: { parts: {} },
    });
    const l = layout(chosen, PANEL, countsOf(chosen, {}));
    const parts = shownSaid(
      partsOf(l, chosen, "4", "ru"),
      showing(answerShown(chosen, {})),
      new Set(),
      "ru",
    );
    expect(parts.find((part) => part.id === "option-4")?.look).toBe("выбран, ответ");
  });
});

describe("showings over packs of ten", () => {
  const lemons = namedRows("bars-packs-lemons");
  const move = namedRows("bars-packs-move");

  test("number a row's packs by their tens, then its ones on from them", () => {
    expect(showing(countShown(lemons, {} as State, "b")).counts).toEqual([
      { part: "b-p1", count: 10 },
      { part: "b-p2", count: 20 },
      { part: "b-1", count: 21 },
      { part: "b-2", count: 22 },
      { part: "b-3", count: 23 },
    ]);
  });

  test("pair no rows in packs, and lay no faded lemon of same's moves", () => {
    expect(pairsShown(lemons, {} as State, undefined)).toBe("in-packs");
    expect(answerShown(move, { counts: { a: { lemon: 34 }, b: { lemon: 12 } } })).toBe("no-answer");
  });
});
