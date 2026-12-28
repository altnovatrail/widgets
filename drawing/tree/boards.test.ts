// The panels of places and of matches with no DOM: what lies where on a phone, on an iPad and on a
// narrow panel, that no state moves anything, how high the lessons' panels stand, what a state lays —
// the branch, the counts, the frames, the points, the rings of what a table does not keep —, the
// solver's showings, the parts' words, and what a tap plays and marks.

import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { tree } from "../../kinds/tree/index.ts";
import type { Scene, State } from "../../kinds/tree/kind.ts";
import { usual } from "../cards/task.ts";
import type { Box } from "../frame.ts";
import type { Drawn } from "../line/shapes.ts";
import { boardAnswer, boardShownLaid, boardShownSaid, boardWays } from "./boardShowings.ts";
import { aimsOf, movedParts, reachOf, tapSaid } from "./gesture.ts";
import type { MatchesLayout } from "./matchesLayout.ts";
import {
  type BoardLayout,
  figuresAt,
  laidFor,
  partsAt,
  rowsLaid,
  rowsShown,
  undoes,
} from "./modes.ts";
import type { PlacesLayout } from "./placesLayout.ts";
import { answerLine, labelRoom } from "./placesShown.ts";
import { joined, NOTHING, type Showing } from "./showings.ts";
import {
  boardVectors as boards,
  folder,
  matchVectors,
  named,
  namedBoard,
  overlap,
  PANEL,
  sceneOf,
  WIDTHS,
} from "./vectors.fixture.ts";

const IPAD = 640;
const laid = (scene: Scene, width: number = PANEL, state: State = {}): BoardLayout =>
  laidFor(scene, width, state) as BoardLayout;
const figures = (scene: Scene, state: State, look: string, width = PANEL): Drawn[] =>
  figuresAt(laid(scene, width), scene, state).figures.filter(
    (f) => f.look.split(" ")[0] === look.split(" ")[0] && f.look.startsWith(look),
  );
const texts = (list: readonly Drawn[]): string[] =>
  list.flatMap((f) => (f.el === "text" ? [f.text] : []));
const lookOf = (scene: Scene, state: State, id: string, lang: "en" | "ru" = "en") => {
  const part = partsAt(laid(scene), scene, state, lang).find((p) => p.id === id);
  return part === undefined ? undefined : `${part.label}: ${part.look}`;
};
const showingOf = (shown: Showing | string): Showing => {
  if (typeof shown === "string") throw new Error(shown);
  return shown;
};

describe("the panels of places and of matches", () => {
  test("lay every part inside the panel at every width and state, and move none between states", {
    timeout: 60_000,
  }, () => {
    const wrong: string[] = [];
    for (const { file, scene, states } of boards) {
      for (const width of WIDTHS) {
        const seen = new Map<string, Box>();
        for (const state of states) {
          const l = laid(scene, width, state);
          for (const { id, box } of partsAt(l, scene, state, "ru")) {
            const { x, y, width: w, height: h } = box;
            const inside =
              x >= -0.01 && y >= 0 && x + w <= width + 0.01 && y + h <= l.height + 0.01;
            if (!inside || w <= 0 || h <= 0) wrong.push(`${file} ${width} ${id} past the panel`);
            const before = seen.get(id);
            if (before !== undefined && JSON.stringify(before) !== JSON.stringify(box)) {
              wrong.push(`${file} ${width} ${id} moved`);
            }
            seen.set(id, box);
          }
        }
      }
    }
    expect(wrong).toEqual([]);
  });

  test("stand within the lessons' heights on a phone and on an iPad", () => {
    const most: [string, number, number][] = [
      ["tree-places-riddle", 370, 400],
      ["tree-places-key", 350, 510],
      ["tree-places-orders", 350, 510],
      ["tree-places-fork", 310, 470],
      ["tree-places-box", 350, 400],
      ["enumeration-5-riddle", 370, 400],
      ["enumeration-5-key-first", 350, 510],
      ["enumeration-5-key", 350, 510],
      ["enumeration-5-key-frame", 350, 510],
      ["enumeration-5-key-orders", 350, 510],
      ["enumeration-5-fork", 310, 470],
      ["enumeration-5-box", 350, 400],
      ["tournaments-5-riddle", 370, 400],
      ["tournaments-5-count", 350, 510],
      ["tournaments-5-suppose", 350, 510],
      ["tournaments-5-key", 350, 510],
      ["tournaments-5-fork", 310, 470],
      ["tournaments-5-fill", 310, 470],
      ["tournaments-5-box", 350, 400],
      ["tournaments-5-why", 350, 400],
      ["tree-matches-riddle", 370, 400],
      ["tree-matches-key", 350, 510],
      ["tree-matches-fork", 310, 470],
      ["tree-matches-box", 350, 400],
    ];
    for (const [file, phone, ipad] of most) {
      const scene = namedBoard(file);
      expect(laid(scene).height, file).toBeLessThanOrEqual(phone);
      expect(laid(scene, IPAD).height, `${file} on an iPad`).toBeLessThanOrEqual(ipad);
    }
  });

  test("keep every target 24 across and down at the least on a phone, none over another", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene, states } of boards) {
      for (const state of states) {
        const l = laid(scene, PANEL, state);
        const own = aimsOf(l, scene, state);
        own.forEach(({ id, box }, i) => {
          expect(Math.min(box.width, box.height), `${file} ${id}`).toBeGreaterThanOrEqual(24);
          for (const other of own.slice(i + 1)) {
            expect(overlap(box, other.box), `${file} ${id} ${other.id}`).toBe(false);
          }
        });
      }
    }
  });

  test("lay the options a step does not hide, the button only where the learner taps", {
    timeout: 60_000,
  }, () => {
    const key = namedBoard("tree-places-key");
    const hidden = laidFor(key, PANEL, {}, [], ["option-12"]) as PlacesLayout;
    expect(hidden.options.map((o) => o.option.id)).toEqual(["60"]);
    expect(hidden.button).not.toBeNull();
    const hosted = laidFor(key, PANEL, {}, [], [], false, true) as PlacesLayout;
    expect(hosted.button).toBeNull();
    expect(partsAt(hosted, key, {}, "en").map((p) => p.id)).not.toContain("open");
    expect(texts(figuresAt(hosted, key, {}).figures)).not.toContain("Open the next place");
    expect(aimsOf(hosted, key, {}).map((t) => t.id)).toEqual(["option-12", "option-60"]);
    expect(boards.some(({ scene }) => undoes(scene))).toBe(false);
  });

  test("keep a label at its row's left where it fits, over the row where it does not", () => {
    const beside = laid(namedBoard("tree-places-key")) as PlacesLayout;
    const over = laid(namedBoard("tree-places-eleven")) as PlacesLayout;
    for (const { label, box } of beside.places) {
      expect(label?.y).toBe(box.y + box.height / 2);
      expect(label?.x).toBeLessThan(box.x);
    }
    for (const { label, box } of over.places) expect(label?.y).toBeLessThan(box.y);
  });

  test("keep a long Russian label at the left of six choices on a phone's paper, clear of them", () => {
    const labels = ["Шапка", "Голова", "Туловище", "Ноги"];
    const { choices, goal } = JSON.parse(
      readFileSync(new URL("enumeration-5-cut-page-creatures.json", folder), "utf8"),
    ).scene as { choices: object; goal: object };
    const book = sceneOf({
      choices: { ...choices, places: labels.map((label) => ({ label })) },
      goal,
    });
    for (const width of [287, PANEL]) {
      for (const { label, box } of (laid(book, width) as PlacesLayout).places) {
        expect(label?.y).toBe(box.y + box.height / 2);
        const end = (label?.x ?? 0) + usual(label?.text ?? "") * (label?.size ?? 0);
        expect(end).toBeLessThan(box.x);
        expect(box.width / 6).toBeGreaterThanOrEqual(26);
      }
    }
    // A face that lays it wider is squeezed into the room left of the choices.
    const narrow = laid(book, 287) as PlacesLayout;
    const rooms = figuresAt(narrow, book, {}).figures.map((drawn) => labelRoom(narrow, drawn));
    expect(rooms.filter((room) => room !== null)).toHaveLength(4);
    for (const { label, box } of narrow.places)
      expect((label?.x ?? 0) + (label?.room ?? Number.NaN)).toBeLessThan(box.x);
  });

  test("go by numbers over the columns where a team is a name alone, by pictures else", () => {
    const heads = (file: string) =>
      texts(laid(namedBoard(file)).figures).filter((text) => /^\d( |$)/.test(text));
    expect(heads("tree-matches-fork").slice(0, 8)).toEqual([
      "1 Ants",
      ...["1", "2", "2", "3", "3", "4", "4"],
    ]);
    // The riddle's own numbers are its options' alone.
    expect(heads("tree-matches-riddle")).toEqual(["6", "9"]);
  });
});

describe("a state of places", () => {
  const key = namedBoard("tree-places-key");

  test("draws a branch to each choice left, and the count of a place once the next is open", () => {
    expect(figures(key, {}, "place-closed")).toHaveLength(2);
    expect(figures(key, {}, "place-count")).toEqual([]);
    const two: State = { open: 2 };
    expect(figures(key, two, "place-closed")).toHaveLength(1);
    expect(texts(figures(key, two, "place-count"))).toEqual(["5"]);
    expect(figures(key, two, "branch").filter((f) => f.look === "branch")).toHaveLength(4);
    expect(figures(key, two, "branch tuft")).toHaveLength(4);
    expect(figures(key, two, "place-gone")).toHaveLength(1);
    const all: State = { open: 3 };
    expect(texts(figures(key, all, "place-count"))).toEqual(["5", "× 4"]);
    expect(figures(key, all, "place-taken")).toHaveLength(2);
    expect(figures(key, all, "place-gone")).toHaveLength(3);
    expect(texts(figures(key, all, "button-face quiet"))).toEqual(["Open the next place"]);
    // With no place to open the rows stand whole, and no count says the answer.
    expect(figures(namedBoard("tree-places-riddle"), {}, "place-count")).toEqual([]);
  });

  test("frames the ends of one set, or each of them, with the numbers a fork makes", () => {
    const fork = namedBoard("tree-places-fork");
    const lines = (["added", "ends", "sets"] as const).map((supposed) => [
      ...texts(figures(fork, { supposed }, "claim")),
      figures(fork, { supposed }, "set-frame").length,
    ]);
    expect(lines).toEqual([
      ["5 + 4 + 3 = 12", 0],
      ["5 × 4 × 3 = 60", 6],
      ["60 ÷ 6 = 10", 1],
    ]);
    const orders = namedBoard("tree-places-orders");
    expect(figures(orders, { same: true }, "set-frame")).toHaveLength(1);
    expect(texts(figures(orders, { same: true }, "button-face"))).toEqual(["Take the frame off"]);
    expect(texts(figures(orders, {}, "button-face"))).toEqual(["Frame one set"]);
  });

  test("says each place, choice, button and order in both languages", () => {
    const two: State = { open: 2 };
    expect(lookOf(key, two, "place-1")).toBe("Top: choices: 5, all the other branches are alike");
    expect(lookOf(key, two, "place-1", "ru")).toBe("Top: вариантов: 5, остальные ветки такие же");
    expect(lookOf(key, two, "place-1.red")).toMatch(/taken$/);
    expect(lookOf(key, two, "place-2.red")).toMatch(/used up$/);
    expect(lookOf(key, two, "place-3")).toBe("Bottom: not open yet");
    expect(lookOf(key, two, "open", "ru")).toBe("Открыть следующее место: ");
    const orders = namedBoard("tree-places-orders");
    expect(lookOf(orders, { same: true }, "set")).toBe("one set in every order: framed as one");
    expect(lookOf(orders, { same: true }, "order-2")).toMatch(/^order 2: .+, .+, .+$/);
    expect(lookOf(orders, { same: true }, "same")).toBe("Take the frame off: ");
    const eleven = namedBoard("tree-places-eleven");
    expect(lookOf(eleven, { open: 2, supposed: "ends" }, "set")).toMatch(/each on its own$/);
    expect(lookOf(eleven, { open: 2 }, "place-2.7")).toBe("7: ");
    expect(lookOf(namedBoard("tree-places-seven"), {}, "place-2")).toBe(
      "place 2: choices: 6, all the other branches are alike",
    );
  });

  test("takes a tap on its one button, said by the place opened or the set framed", () => {
    const eleven = namedBoard("tree-places-eleven");
    const taps = (state: State) =>
      reachOf(laid(eleven, PANEL, state), eleven, state)
        .filter(({ id }) => !id.startsWith("option"))
        .map(({ id, move, said }) => [id, move, said]);
    expect(taps({})).toEqual([["open", { open: true }, "place-2"]]);
    expect(taps({ open: 2 })).toEqual([["same", { same: true }, "set"]]);
    // The frame let go is no part any more: the button says itself.
    expect(taps({ open: 2, same: true })).toEqual([["same", { same: true }, undefined]]);
    expect(aimsOf(laid(key), key, { open: 3 }).map((t) => t.id)).toEqual([
      "option-12",
      "option-60",
    ]);
    const opened = partsAt(laid(eleven), eleven, { open: 2 }, "en");
    const [tap] = reachOf(laid(eleven), eleven, {});
    if (tap === undefined) throw new Error("no tap");
    expect(tapSaid(tap, opened)).toMatch(/^The other/);
    expect(movedParts({ move: { open: true } })).toEqual(["open"]);
    expect(movedParts({ move: { same: true } })).toEqual(["same"]);
    expect(movedParts({ move: { suppose: "ends" } })).toEqual([]);
  });
});

describe("a state of matches", () => {
  const key = namedBoard("tree-matches-key");
  const fork = namedBoard("tree-matches-fork");

  test("writes the points of a match in its two cells, of each team and of all", () => {
    const start = figures(key, {}, "points").filter((f) => f.look === "points");
    expect(texts(start)).toEqual(["12", "9", "6", "3", "0"]);
    expect(texts(figures(key, {}, "points all"))).toEqual(["30"]);
    expect(texts(figures(key, {}, "points told"))).toEqual(["27"]);
    const results = Object.fromEntries(
      (key.matches?.list ?? []).map((m, i) => [m.id, i === 0 ? "draw" : m.teams[0]]),
    );
    expect(figures(key, { results }, "match draw")).toHaveLength(2);
    expect(texts(figures(key, { results }, "points all"))).toEqual(["29"]);
    expect(lookOf(key, { results }, "bees.ants")).toBe("bee – Ants: draw, 1");
    expect(lookOf(key, { results }, "ants.cats")).toBe("Ants – cat: win, 3");
    expect(lookOf(key, { results }, "cats.ants", "ru")).toMatch(/поражение, 0$/);
    // A number the learner is on the way to is no fault of the table.
    expect(figures(key, { results }, "unmet")).toEqual([]);
  });

  test("keeps a number asked back, and rings what a fork's whole table does not keep", () => {
    expect(texts(figures(namedBoard("tree-matches-riddle"), {}, "points"))).toEqual(["?"]);
    expect(lookOf(fork, {}, "points-dogs")).toMatch(/asked$/);
    expect(lookOf(fork, {}, "ants.bees")).toMatch(/no result$/);
    const { state } =
      matchVectors
        .find(({ file }) => file.startsWith("tree-matches-fork"))
        ?.states.map((s) => ({ state: s as State }))
        .find(({ state: s }) => Object.keys(s.results ?? {}).length > 0) ?? {};
    if (state === undefined) throw new Error("no table laid");
    expect(figures(fork, state, "unmet")).toHaveLength(2);
    expect(lookOf(fork, state, "told-cats")).toMatch(/2, not as given$/);
    expect(lookOf(fork, state, "draws")).toBe("Draws, given: 2, not as given");
    expect(texts(figures(fork, state, "points"))).toContain("3");
    // A total told is ringed so too.
    const total = {
      ...fork,
      matches: { ...fork.matches, told: { total: 18, draws: null, points: new Map() } },
    } as unknown as Scene;
    expect(lookOf(total, state, "told")).toMatch(/18, not as given$/);
    expect(figures(total, state, "unmet")).toHaveLength(1);
  });

  test("asks the points of a team until every match has a result, one of its own told or not", () => {
    const told = namedBoard("tree-matches-told-match");
    expect(lookOf(told, {}, "points-dogs")).toMatch(/asked$/);
    expect(lookOf(told, { results: { "ants.bees": "ants" } }, "points-dogs")).toMatch(/asked$/);
    const results = Object.fromEntries(told.tables[0] ?? []);
    delete results["ants.dogs"];
    expect(lookOf(told, { results }, "points-dogs")).toMatch(/1$/);
  });

  test("write the longest names at a size a child reads, six teams on a phone", () => {
    const names = ["Черепашки", "Лягушата", "Медвежата", "Муравьеды", "Бельчата", "Лисята"];
    const read = tree.read({
      things: Object.fromEntries(names.map((name, i) => [`t${i}`, { name }])),
      matches: { teams: names.map((_, i) => `t${i}`), win: 3, told: { total: 44 } },
    });
    if (!read.ok) throw new Error(JSON.stringify(read.errors));
    const sizes = laid(read.scene).figures.flatMap((f) =>
      f.el === "text" && f.look.startsWith("team-name") ? [f.size] : [],
    );
    expect(sizes).toHaveLength(12);
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(9);
  });

  test("tells a result told from the learner's, and takes a tap on every other cell", () => {
    const fill = namedBoard("tree-matches-fill");
    expect(figures(fill, {}, "match told")).toHaveLength(2);
    expect(lookOf(fill, {}, "bees.ants")).toMatch(/loss, 0, given$/);
    const taps = aimsOf(laid(fill), fill, {});
    expect(taps).toHaveLength(10);
    expect(taps.find((t) => t.id === "dogs.cats")?.move).toEqual({ turn: "cats.dogs" });
    expect(movedParts({ move: { turn: "dogs.cats" } }, fill)).toEqual(["cats.dogs", "dogs.cats"]);
    expect(movedParts({ move: { turn: "a.b" } }, fill)).toEqual(["a.b"]);
    expect(movedParts({ move: { turn: "a.b" } })).toEqual(["a.b"]);
    expect(movedParts({ move: { lay: {} } }, fill)).toEqual([]);
  });

  test("write points only told and the one asked in one column, under one head", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of matchVectors) {
      const { matches, turn, lay } = scene;
      const { told, results, won } = matches as NonNullable<Scene["matches"]>;
      if (told.points.size === 0 && told.total === null) continue;
      const l = laid(scene) as MatchesLayout;
      const listed = told.points.size > 0 && !turn && !lay && !won && results.size === 0;
      expect(l.over.told === null, file).toBe(listed);
      if (!listed) continue;
      const middle = l.over.points.x + l.over.points.width / 2;
      const written = figures(scene, {}, "points").flatMap((f) =>
        f.el === "text" && f.text !== "" ? [f] : [],
      );
      expect(written.length, file).toBeGreaterThan(0);
      for (const { x, text } of written) expect(x, `${file} ${text}`).toBeCloseTo(middle);
    }
  });

  test("lay the columns narrower on a narrow panel, the names and the points kept", () => {
    const l = laid(namedBoard("tree-matches-six-draws"), 210) as MatchesLayout;
    for (const { head, cells, points } of l.teams) {
      expect(head.width).toBeGreaterThanOrEqual(40);
      expect(points.box.width).toBeGreaterThanOrEqual(26);
      for (const cell of cells) expect(cell.box.width).toBeGreaterThan(14);
    }
  });
});

describe("the solver's showings", () => {
  const shownOn = (
    scene: Scene,
    shown: Showing | string,
    state: State = {},
    width = PANEL,
    hidden: readonly string[] = [],
    hosted = false,
  ) => {
    const showing = showingOf(shown);
    const l = laidFor(
      scene,
      width,
      state,
      rowsShown(showing),
      hidden,
      false,
      hosted,
    ) as BoardLayout;
    const over = boardShownLaid(l, scene, state, showing);
    const parts = boardShownSaid(l, scene, state, partsAt(l, scene, state, "en"), showing, "en");
    return {
      l,
      texts: texts(over.figures),
      rings: over.marks.map((m) => m.id),
      said: Object.fromEntries(parts.map((p) => [p.id, p.look])),
    };
  };

  test("of places count every one in green, with their working at the foot", () => {
    const key = namedBoard("tree-places-key");
    const ways = shownOn(key, boardWays(key));
    expect(ways.texts).toEqual(["5", "× 4", "× 3", "5 × 4 × 3 = 60"]);
    expect(ways.said["place-2"]).toBe("not open yet, answer 4");
    expect(ways.said["place-1"]).toMatch(/answer 5, 5 × 4 × 3 = 60$/);
    expect(rowsLaid(ways.l)).toEqual([1]);
    expect(rowsLaid(laid(key))).toEqual([]);
    expect(rowsShown(undefined)).toEqual([]);
    const plain = laid(key);
    expect((ways.l as PlacesLayout).places).toEqual((plain as PlacesLayout).places);
    expect(ways.l.options).toEqual(plain.options);
    expect(ways.l.height).toBeGreaterThan(plain.height);
    const fork = namedBoard("tree-places-fork");
    expect(shownOn(fork, boardWays(fork)).texts.at(-1)).toBe("5 × 4 × 3 = 60, 60 ÷ 6 = 10");
  });

  test("answer a number of places by its working and its option, a tap by the button", () => {
    const answers: [string, string, string][] = [
      ["tree-places-riddle", "3 × 4 = 12", "option-12"],
      ["tree-places-key", "5 × 4 × 3 = 60", "option-60"],
      ["tree-places-fork", "5 × 4 × 3 ÷ 6 = 10", "option-10"],
      ["tree-places-orders", "3 × 2 × 1 = 6", "option-6"],
      ["tree-places-eleven", "11 × 10 ÷ 2 = 55", "option-55"],
    ];
    for (const [file, line, option] of answers) {
      const scene = namedBoard(file);
      const shown = shownOn(scene, boardAnswer(scene, {}));
      expect(shown.texts.at(-1), file).toBe(line);
      expect(shown.rings, file).toEqual([option]);
      expect(shown.said[option]).toBe(`answer, ${line}`);
    }
    const open = namedBoard("tree-places-open-two");
    expect(shownOn(open, boardAnswer(open, {})).rings).toEqual(["open"]);
    expect(boardAnswer(open, { open: 2 })).toBe("no-answer");
    const same = namedBoard("tree-places-same");
    expect(shownOn(same, boardAnswer(same, { open: 3 }), { open: 3 }).rings).toEqual(["same"]);
    // Where the host takes the touches no button is laid: the place to open, or the set, is ringed.
    const pen = shownOn(open, boardAnswer(open, {}), {}, PANEL, [], true);
    expect(pen.rings).toEqual(["place-2"]);
    expect(pen.said["place-2"]).toBe("not open yet, answer");
    const set = shownOn(same, boardAnswer(same, { open: 3 }), { open: 3 }, PANEL, [], true);
    expect(set.rings).toEqual(["place-1.red", "place-2.white", "place-3.green"]);
    // A step that hides the option that answers leaves the working on the first part.
    const key = namedBoard("tree-places-key");
    const bare = shownOn(key, boardAnswer(key, {}), {}, PANEL, ["option-60"]);
    expect(bare.said["place-1"]).toMatch(/5 × 4 × 3 = 60$/);
    expect(answerLine(same as Parameters<typeof answerLine>[0])).toBeNull();
    expect(boardAnswer(namedBoard("tree-places-box"), {})).toBe("no-goal");
  });

  test("answer matches by their working, a table, or the cells still to turn", () => {
    const key = namedBoard("tree-matches-key");
    expect(shownOn(key, boardAnswer(key, {}))).toMatchObject({
      texts: ["10 × 3 − 27 = 3"],
      rings: ["option-3"],
    });
    expect(boardWays(key)).toBe("no-ways");
    const fork = namedBoard("tree-matches-fork");
    const table = shownOn(fork, boardAnswer(fork, {}));
    expect(table.rings).toEqual(["option-1"]);
    expect(table.texts).toHaveLength(12);
    expect(table.said["dogs.cats"]).toBe("no result, answer 1");
    const three = namedBoard("tree-matches-three-draws");
    expect(shownOn(three, boardAnswer(three, {}), {}, IPAD).rings).toHaveLength(6);
    const last = matchVectors.find(({ file }) => file.startsWith("tree-matches-three-draws"));
    expect(boardAnswer(three, last?.states.at(-1) as State)).toBe("no-answer");
    expect(boardAnswer(named("tree-lesson-key"), {})).toBe("no-ways");
  });

  test("of one version join, the later's working and table over the one before", () => {
    const one = { ...NOTHING, counts: true, line: "1 × 2 = 2" };
    expect(joined(one, NOTHING)).toMatchObject({ counts: true, line: "1 × 2 = 2", results: null });
    const results = new Map([["a.b", "a"]]);
    expect(joined(one, { ...NOTHING, line: "3", results })).toMatchObject({ line: "3", results });
  });
});
