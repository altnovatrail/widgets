// The solver's showings over the mode of rows, in Node: the rows an ID names; the pairs of two
// rows — those a goal compares, the panel's two, those named, at a state — with the things left
// over, and their refusals; a row numbered from 1; the answer of most, fewest, difference and
// same, the things same still puts into a row faded past the places left and those it takes
// ringed; what the showings lay — a line between each pair, the faded things in slots the row
// keeps, every figure within the panel on every vector of rows at every width and state —; and
// the parts' words in both languages.
import { describe, expect, test } from "vitest";
import { countsOf } from "../../kinds/bars/counts.ts";
import type { Scene, State } from "../../kinds/bars/kind.ts";
import { bounds, type Drawn } from "../line/shapes.ts";
import type { Figure, Layout } from "./layout.ts";
import { comparedOf, pairsOf, rowIds, rowNamed, sameAnswer } from "./pairs.ts";
import { panelLayout } from "./rows.ts";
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
} from "./showings.ts";
import { partsOf } from "./shown.ts";
import {
  namedRows,
  overlap,
  PANEL,
  rowVectors,
  sceneOf,
  WIDTHS,
  within,
} from "./vectors.fixture.ts";

const showing = (shown: Showing | string): Showing => {
  if (typeof shown === "string") throw new Error(shown);
  return shown;
};
const laidWith = (scene: Scene, state: State, shown: Showing, width = PANEL): Layout =>
  panelLayout(scene, width, countsOf(scene, state), spareOf(shown));
const boxOf = (figure: Figure) => {
  if (figure.el === "stamp") return figure.box;
  const b = bounds(figure as Drawn);
  return { x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 };
};
const birds = (a: number, b: number): State => ({ counts: { a: { bird: a }, b: { bird: b } } });
const parts = (group: string, from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => `${group}-${from + i}`);

const key = namedRows("bars-compare-key");
const notebook = namedRows("bars-compare-notebook");
const fork = namedRows("bars-compare-fork");
const riddle = namedRows("bars-compare-riddle");
const kinds = namedRows("bars-rows-kinds");
const lollipops = namedRows("compare-groups-lollipop-jars");
const fruit = namedRows("compare-groups-ines-gives-fruit");

describe("the rows", () => {
  test("an ID names a group's row, or a kind's where the rows are by kind", () => {
    expect(rowNamed(key, "guests")).toEqual({ of: null, in: "guests" });
    expect(rowNamed(key, "rabbit")).toBeNull();
    expect(rowNamed(kinds, "pie")).toEqual({ of: "pie", in: null });
    expect(rowNamed(kinds, "a")).toBeNull();
    expect(rowIds(kinds)).toEqual(["cupcake", "pie"]);
    // A kind the scene names that no group holds or may be given lays no row.
    const spare = {
      ...kinds,
      things: new Map([...kinds.things, ["cake", kinds.things.get("pie")]]),
    };
    expect(rowNamed(spare as Scene, "cake")).toBeNull();
  });

  test("a goal compares its selections or groups, else the panel's two, none of three", () => {
    expect(comparedOf(fork)).toEqual([
      { of: null, in: "b" },
      { of: null, in: "a" },
    ]);
    expect(comparedOf(notebook)).toEqual([
      { of: null, in: "guests" },
      { of: null, in: "cupcakes" },
    ]);
    expect(comparedOf(riddle)).toEqual([
      { of: null, in: "cups" },
      { of: null, in: "saucers" },
    ]);
    expect(comparedOf(kinds)).toEqual([
      { of: "cupcake", in: null },
      { of: "pie", in: null },
    ]);
    expect(comparedOf(namedRows("compare-groups-most-chestnuts"))).toBeNull();
    // The two people of a gap, whatever others the scene lays.
    const ages = sceneOf({
      bars: {
        things: { candle: { picture: "candle" } },
        groups: [
          { id: "gran", items: { candle: 20 } },
          { id: "mia", items: { candle: 11 } },
          { id: "tom", items: { candle: 5 } },
        ],
        rows: "aligned",
      },
      goal: { "age-gap": { a: "mia", b: "tom" } },
    });
    expect(comparedOf(ages)).toEqual([
      { of: null, in: "mia" },
      { of: null, in: "tom" },
    ]);
  });

  test("pair one by one from the first, the longer's left over", () => {
    expect(pairsOf(["a-1", "a-2", "a-3"], ["b-1"])).toEqual({
      pairs: [["a-1", "b-1"]],
      over: ["a-2", "a-3"],
    });
    expect(pairsOf([], ["b-1"])).toEqual({ pairs: [], over: ["b-1"] });
  });
});

describe("the pairs", () => {
  test("of the key: four cupcakes under the first four guests, three guests left over", () => {
    expect(pairsShown(key, {}, undefined)).toEqual({
      ...NOTHING,
      pairs: [1, 2, 3, 4].map((n) => [`guests-${n}`, `cupcakes-${n}`]),
      over: parts("guests", 5, 7),
    });
  });

  test("of the fork at the state: B's two left over once two birds flew from A", () => {
    expect(showing(pairsShown(fork, birds(6, 4), undefined)).over).toEqual(["a-5", "a-6"]);
    expect(showing(pairsShown(fork, birds(4, 6), undefined)).over).toEqual(["b-5", "b-6"]);
    expect(showing(pairsShown(fork, birds(4, 6), ["a", "b"])).pairs[0]).toEqual(["a-1", "b-1"]);
  });

  test("of three or four rows, those named; of rows by kind, the kinds' rows", () => {
    const chestnuts = namedRows("compare-groups-most-chestnuts");
    expect(pairsShown(chestnuts, {}, undefined)).toBe("name-rows");
    expect(showing(pairsShown(chestnuts, {}, ["ben", "dev"])).over).toEqual(["ben-7"]);
    expect(showing(pairsShown(kinds, {}, undefined)).over).toEqual(["a-6", "b-4"]);
  });

  test("are refused on a scene of parts and for a row the panel does not lay", () => {
    expect(pairsShown(namedRowsOrParts(), {}, undefined)).toBe("no-rows");
    expect(pairsShown(key, {}, ["guests", "a"])).toBe("no-row");
    const one = { ...key, groups: key.groups.slice(0, 1), goal: null };
    expect(pairsShown(one, {}, undefined)).toBe("no-row");
  });
});

/** A scene of parts, which lays no rows. */
function namedRowsOrParts(): Scene {
  return { ...key, rows: null };
}

describe("a row numbered", () => {
  test("from 1 at the state, by its group or by its kind", () => {
    expect(showing(countShown(fork, birds(4, 6), "b")).counts).toEqual(
      parts("b", 1, 6).map((part, i) => ({ part, count: i + 1 })),
    );
    expect(showing(countShown(kinds, {}, "cupcake")).counts.map((c) => c.part)).toEqual([
      "a-1",
      "b-1",
      "b-2",
      "b-3",
    ]);
  });

  test("is refused on a scene of parts and for a row the panel does not lay", () => {
    expect(countShown(namedRowsOrParts(), {}, "guests")).toBe("no-rows");
    expect(countShown(key, {}, "plates")).toBe("no-row");
  });
});

describe("the answer over rows", () => {
  test("of most and fewest: the option and the row that answer", () => {
    expect(showing(answerShown(riddle, {})).framed).toEqual(["option-saucers", "saucers"]);
    expect(showing(answerShown(kinds, {})).framed).toEqual(["option-a", "a"]);
  });

  test("of a difference: the option alone, and nothing with none", () => {
    expect(answerShown(key, {})).toEqual({ ...NOTHING, framed: ["option-3"] });
    expect(answerShown(fork, {})).toBe("no-answer");
  });

  test("of same by adds: the cupcakes still lacking faded, none once the rows hold as many", () => {
    const state = (n: number): State => ({
      counts: { guests: { rabbit: 7 }, cupcakes: { cupcake: n } },
    });
    expect(answerShown(notebook, state(4))).toEqual({
      ...NOTHING,
      faded: [{ group: "cupcakes", thing: "cupcake", count: 3 }],
      framed: ["option-3"],
    });
    expect(showing(answerShown(notebook, state(6))).faded).toEqual([
      { group: "cupcakes", thing: "cupcake", count: 1 },
    ]);
    expect(answerShown(notebook, state(7))).toEqual({ ...NOTHING, framed: ["option-3"] });
  });

  test("of same by moves: the last of the fuller row ringed, as many faded at the other's end", () => {
    expect(showing(answerShown(lollipops, {})).faded).toEqual([
      { group: "b", thing: "lollipop", count: 4 },
    ]);
    expect(showing(answerShown(lollipops, {})).framed).toEqual(["option-4", ...parts("a", 10, 13)]);
    // Moved past the half, the moves back: two faded in A, B's last two ringed.
    const over = { counts: { a: { lollipop: 7 }, b: { lollipop: 11 } }, chosen: null };
    expect(sameAnswer(lollipops, countsOf(lollipops, over))).toEqual({
      faded: [{ group: "a", thing: "lollipop", count: 2 }],
      leaving: ["b-10", "b-11"],
    });
    // Apples moved for pears: the pears the rows still lack faded in Tom's basket.
    const apples = { counts: { ines: { apple: 5, pear: 4 }, tom: { apple: 3, pear: 2 } } };
    expect(sameAnswer(fruit, countsOf(fruit, apples))).toEqual({
      faded: [{ group: "tom", thing: "pear", count: 2 }],
      leaving: ["ines-8", "ines-9"],
    });
    expect(sameAnswer(key, countsOf(key, {}))).toEqual({ faded: [], leaving: [] });
    expect(sameAnswer({ ...lollipops, by: "kind" }, countsOf(lollipops, {}))).toEqual({
      faded: [],
      leaving: [],
    });
    // A third group the goal does not name is left as it is.
    const third = {
      ...lollipops,
      made: [...(lollipops.made ?? []), ["c", [["lollipop", 0]]] as const],
    } as Scene;
    expect(sameAnswer(third, countsOf(lollipops, {})).faded).toEqual([
      { group: "b", thing: "lollipop", count: 4 },
    ]);
  });
});

describe("what a showing lays over rows", () => {
  test("a line from each guest down to its cupcake, the guests left over ringed", () => {
    const pairs = showing(pairsShown(key, {}, undefined));
    const l = laidWith(key, {}, pairs);
    const { figures, marks } = shownLaid(l, key, pairs, new Set());
    const lines = figures.filter((f) => f.el === "path" && f.look === "shown-pair");
    expect(lines).toHaveLength(4);
    const guest = l.things.find((t) => t.standing.part === "guests-1")?.picture;
    const cupcake = l.things.find((t) => t.standing.part === "cupcakes-1")?.picture;
    if (guest === undefined || cupcake === undefined) throw new Error("no things");
    const line = boxOf(lines[0] as Figure);
    expect(line.y).toBeCloseTo(guest.y + guest.height, 0);
    expect(line.y + line.height).toBeCloseTo(cupcake.y, 0);
    expect(marks).toEqual(parts("guests", 5, 7).map((id) => ({ id, kind: "over" })));
  });

  test("two kinds in one row paired side by side", () => {
    const apples = rowNamed(fruit, "ines");
    expect(apples).not.toBeNull();
    const side = { ...NOTHING, pairs: [["ines-1", "ines-2"] as const] };
    const l = laidWith(fruit, {}, side);
    const [line] = shownLaid(l, fruit, side, new Set()).figures;
    expect(line && boxOf(line).height).toBeCloseTo(0, 5);
  });

  test("the cupcakes still lacking faded in the plate's room, nothing else moved", () => {
    const answer = showing(answerShown(notebook, {}));
    const bare = panelLayout(notebook, PANEL, countsOf(notebook, {}));
    const l = laidWith(notebook, {}, answer);
    expect(l.groups.map((g) => g.box)).toEqual(bare.groups.map((g) => g.box));
    const faded = shownLaid(l, notebook, answer, new Set()).figures;
    expect(faded.map((f) => (f.el === "stamp" ? f.look : f.look))).toEqual([
      "thing faded",
      "thing faded",
      "thing faded",
    ]);
    const plate = l.groups.find((g) => g.group.id === "cupcakes")?.box;
    for (const f of faded) expect(plate && within(boxOf(f), plate)).toBe(true);
    expect(boxOf(faded[0] as Figure).x).toBe(
      l.things.find((t) => t.standing.part === "guests-5")?.picture.x,
    );
  });

  test("faded things past the places things left, the row keeping slots for them", () => {
    const over = { counts: { a: { lollipop: 7 }, b: { lollipop: 11 } }, chosen: null };
    const answer = showing(answerShown(lollipops, over));
    const l = laidWith(lollipops, over, answer);
    const faded = shownLaid(l, lollipops, answer, new Set()).figures.filter(
      (f) => f.el === "stamp",
    );
    expect(faded).toHaveLength(2);
    for (const f of faded) {
      for (const b of [...l.left.map((p) => p.box), ...l.things.map((t) => t.box)]) {
        expect(overlap(boxOf(f), b)).toBe(false);
      }
    }
  });

  test("every figure within the panel, the faded things apart from the rest, on every vector of rows at every width and state", () => {
    let laid = 0;
    for (const { file, scene, states } of rowVectors) {
      for (const width of WIDTHS) {
        for (const state of states) {
          const shown = [
            answerShown(scene, state),
            pairsShown(scene, state, undefined),
            ...scene.groups.map((g) => countShown(scene, state, g.id)),
          ].filter((one): one is Showing => typeof one !== "string");
          if (shown.length === 0) continue;
          const all = shown.reduce(joined);
          const l = laidWith(scene, state, all, width);
          const panel = { x: 0, y: 0, width, height: l.height };
          const { figures } = shownLaid(l, scene, all, new Set());
          for (const figure of figures) {
            expect(within(boxOf(figure), panel, 0.5), `${file} at ${width}`).toBe(true);
            if (figure.el !== "stamp") continue;
            for (const t of l.things) expect(overlap(figure.box, t.box), file).toBe(false);
          }
          laid += figures.length;
        }
      }
    }
    expect(laid).toBeGreaterThan(1000);
  }, 60_000);
});

test("a group the answer lays two kinds faded in keeps room for both, said once", () => {
  const two = {
    ...NOTHING,
    faded: [
      { group: "b", thing: "lollipop", count: 1 },
      { group: "b", thing: "lollipop", count: 2 },
    ],
  };
  expect(spareOf(two)).toEqual([{ group: "b", count: 3 }]);
  const l = laidWith(lollipops, {}, two);
  const looked = shownSaid(partsOf(l, lollipops, null, "en"), two, new Set(), "en");
  expect(looked.find((part) => part.id === "b")?.look).toBe("answer, 3 more");
});

describe("what the parts say of a showing over rows", () => {
  const both = joined(
    showing(pairsShown(notebook, {}, undefined)),
    showing(answerShown(notebook, {})),
  );
  const said = (lang: "en" | "ru") => {
    const l = laidWith(notebook, {}, both);
    const looked = shownSaid(partsOf(l, notebook, null, lang), both, new Set(), lang);
    return new Map(looked.map((part) => [part.id, part.look] as const));
  };

  test("in English", () => {
    const look = said("en");
    expect(look.get("guests-1")).toBe("paired");
    expect(look.get("guests-7")).toBe("left over");
    expect(look.get("cupcakes")).toBe("answer, 3 more");
  });

  test("in Russian", () => {
    const look = said("ru");
    expect(look.get("cupcakes-4")).toBe("в паре");
    expect(look.get("guests-5")).toBe("без пары");
    expect(look.get("cupcakes")).toBe("ответ, ещё 3");
  });
});
