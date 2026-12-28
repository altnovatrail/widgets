// A board of numbers on the panel, with no DOM: each number at a place of its own, whatever the
// others become; the lines of the log and those the answer adds; two taps that wipe two numbers, the
// very ones tapped where some are alike; the way of a number to the other; and two ways told.
import { describe, expect, test } from "vitest";
import type { Move } from "../../kinds/moves/kind.ts";
import type { BoardScene } from "../../kinds/moves/scene.ts";
import type { Box } from "../frame.ts";
import { boardAct, placesOf, tilesNow } from "./board.ts";
import { barWords, movedSaid, refused, undoes } from "./gesture.ts";
import type { Item, Over } from "./items.ts";
import { layout } from "./layout.ts";
import type { LaidLog } from "./logLayout.ts";
import { type Motion, momentAt, motion, WIPE_MS } from "./motion.ts";
import type { Seen } from "./rows.ts";
import { answerShown, NOTHING, nextShown, type Showing, toldLesson } from "./showings.ts";
import { answered, partsOf, showingMarks, shownItems, targetsOf } from "./shown.ts";
import {
  noSolver,
  numbers,
  overlap,
  PLAIN,
  seenOf,
  textsOf,
  vectors,
  WIDTHS,
  within,
} from "./vectors.fixture.ts";

const wipe = (a: number, b: number): Move => ({ wipe: [a, b] });
const key = numbers("moves-board-key");
const comes = numbers("moves-board-comes");
const never = numbers("moves-board-never-among");
const fork = numbers("moves-board-fork");
const alike = numbers("moves-board-alike");
const machine = numbers("alternation-5-machine");
const clouds = numbers("alternation-5-clouds");
const chalk = numbers("alternation-5-chalk");
const boards = vectors.filter(({ scene }) => scene.mode === "board");

const PHONE = 298;
const items = (seen: Seen, over: Partial<Over> = {}): Item[] =>
  shownItems(seen, layout(seen.scene, PHONE), { ...PLAIN, ...over });
const partsIn = (seen: Seen, over: Partial<Over> = {}) =>
  partsOf(seen, layout(seen.scene, PHONE), { ...PLAIN, ...over });
const part = (seen: Seen, id: string, over: Partial<Over> = {}) =>
  partsIn(seen, over).find((p) => p.id === id);
const count = (all: readonly Item[], look: string): number =>
  all.filter((item) => "look" in item && item.look === look).length;
const tilesOf = (seen: Seen, over: Partial<Over> = {}) =>
  partsIn(seen, over)
    .filter(({ id }) => id.startsWith("tile-"))
    .map(({ look }) => look);
const answer = (seen: Seen): Showing => answerShown(seen, noSolver) as Showing;

describe("the numbers of a board", () => {
  test("stand as the scene writes them, and the difference where the second was", () => {
    expect(tilesOf(seenOf(key))).toEqual(["2", "3", "5", "6", "9"]);
    expect(tilesOf(seenOf(key, [wipe(9, 6)]))).toEqual(["2", "3", "5", "3", "wiped"]);
    expect(tilesOf(seenOf(key, [wipe(6, 9)]), { lang: "ru" })).toEqual([
      ...["2", "3", "5", "стёрто", "3"],
    ]);
    expect(textsOf(items(seenOf(key, [wipe(9, 6)])), "option-face")).toEqual(["2", "3", "5", "3"]);
    expect(count(items(seenOf(key, [wipe(9, 6), wipe(5, 2)])), "left")).toBe(2);
  });

  test("are the very ones tapped where some are alike, and the first for another hand", () => {
    const seen = seenOf(key, [wipe(9, 6), wipe(3, 5)]);
    expect(tilesOf(seen)).toEqual(["2", "wiped", "2", "3", "wiped"]);
    const picks = [undefined, [3, 2]];
    expect(tilesOf(seen, { picks })).toEqual(["2", "3", "2", "wiped", "wiped"]);
    // Picks that do not fit the move, as after another hand's, are left.
    expect(tilesOf(seen, { picks: [undefined, [0, 1]] })).toEqual(tilesOf(seen));
    expect(tilesOf(seen, { picks: [undefined, [2, 2]] })).toEqual(tilesOf(seen));
  });

  test("lie from the left at a state no move led to", () => {
    const seen = { scene: key, state: { board: [1, 2, 6] } };
    expect(tilesOf(seen)).toEqual(["1", "2", "6", "wiped", "wiped"]);
  });

  test.each(WIDTHS)(
    "keep within a panel %s wide, clear of each other and the log",
    { timeout: 60_000 },
    (width) => {
      for (const { file, scene, states } of boards) {
        const l = layout(scene, width);
        const tiles = l.board?.tiles ?? [];
        for (const [i, box] of tiles.entries()) {
          expect(within(box, l.board?.box as Box), file).toBe(true);
          expect(box.width).toBeGreaterThanOrEqual(24);
          for (const other of tiles.slice(i + 1)) expect(overlap(box, other), file).toBe(false);
        }
        for (const state of states) {
          for (const { id, box } of partsOf({ scene, state }, l, PLAIN)) {
            const all = { x: 0, y: 0, width, height: l.height };
            expect(within(box, all), `${file}: ${id}`).toBe(true);
          }
        }
      }
    },
  );
});

describe("the log of a board", () => {
  test("writes the two and their difference, the numbers left and their sum", () => {
    const seen = seenOf(key, [wipe(6, 9), wipe(3, 5)]);
    expect(textsOf(items(seen), "num")).toEqual([
      ...["2, 3, 5, 6, 9", "25"],
      ...["9 − 6 = 3", "2, 3, 3, 5", "13"],
      ...["5 − 3 = 2", "2, 2, 3", "7"],
    ]);
    expect(textsOf(items(seen), "log-head")).toEqual(["#", "wiped", "on the board", "sum"]);
    expect(part(seen, "log.1")?.look).toBe("9 − 6 = 3; 2, 3, 3, 5; 13");
    expect(part(seen, "log.2.sum", { lang: "ru" })).toMatchObject({
      label: "строка 2, сумма на доске",
      look: "7",
    });
    expect(part(seen, "log")?.look).toBe("2");
  });

  test("writes a sum with what is added, in a column wide enough for it", () => {
    const seen = seenOf(machine, [wipe(7, 4), wipe(8, 9)]);
    expect(textsOf(items(seen), "num").slice(2)).toEqual([
      ...["7 + 4 + 2 = 13", "1, 5, 8, 9, 13", "36"],
      ...["9 + 8 + 2 = 19", "1, 5, 13, 19", "38"],
    ]);
    const less = numbers("moves-board-sum-less");
    expect(textsOf(items(seenOf(less, [wipe(3, 1)])), "num")[2]).toBe("3 + 1 − 1 = 3");
    const plain = { ...less, sum: 0 };
    expect(textsOf(items(seenOf(plain, [wipe(3, 1)])), "num")[2]).toBe("3 + 1 = 4");
    const pair = (scene: BoardScene) => layout(scene, PHONE).logs[0]?.columns[0]?.width ?? 0;
    expect(pair(machine)).toBeGreaterThan(pair(clouds) + 30);
  });

  test("is named by what the numbers are written on", () => {
    const heads = (scene: BoardScene, lang: "en" | "ru") =>
      textsOf(items(seenOf(scene), { lang }), "log-head").slice(1);
    expect(heads(machine, "en")).toEqual(["taken", "cards", "sum"]);
    expect(heads(clouds, "ru")).toEqual(["встретились", "облака", "сумма"]);
    expect(heads(chalk, "ru")).toEqual(["стёрли", "на асфальте", "сумма"]);
    expect(barWords(machine, "ru")).toEqual(["Какую карточку взять вместе с ней? Нажми на неё."]);
    expect(tilesOf(seenOf(machine, [wipe(7, 4)]), { lang: "ru" })[1]).toBe("пусто");
  });

  test("asks a number a step hides", () => {
    const hidden = new Set(["log.0.sum", "log.1"]);
    const seen = seenOf(key, [wipe(6, 9)]);
    expect(textsOf(items(seen, { hidden }), "asked")).toEqual(["?", "?", "?", "?"]);
    expect(part(seen, "log.0.sum", { hidden })).toBeUndefined();
    expect(part(seen, "log.0", { hidden })?.look).toBe("2, 3, 5, 6, 9; ?");
  });

  test("keeps the last lines in sight, each by its move's number", () => {
    const seen = seenOf(alike, [wipe(20, 20), wipe(0, 7)]);
    expect(textsOf(items(seen), "log-n")).toEqual(["1", "2"]);
    expect(textsOf(items(seen), "num")).toEqual([
      ...["20 − 20 = 0", "0, 7", "7"],
      ...["7 − 0 = 7", "7", "7"],
    ]);
  });
});

describe("a tap on a board", () => {
  const act = (seen: Seen, id: string, chosen?: string[], lang: "en" | "ru" = "en") =>
    boardAct(seen.scene as BoardScene, seen, id, { chosen }, lang);

  test("chooses a number, lets it go, and with a second wipes both", () => {
    const seen = seenOf(key);
    expect(act(seen, "tile-5")).toEqual({
      choose: ["tile-5"],
      says: "Which number to wipe with it? Tap it.",
    });
    expect(act(seen, "tile-5", ["tile-5"])).toEqual({ choose: [], says: "" });
    expect(act(seen, "tile-4", ["tile-5"])).toEqual({ move: wipe(9, 6), took: [4, 3] });
  });

  test("lands on the numbers left while there are two", () => {
    const ids = (seen: Seen) => targetsOf(seen, layout(seen.scene, PHONE), {}).map(({ id }) => id);
    expect(ids(seenOf(key))).toHaveLength(5);
    expect(ids(seenOf(key, [wipe(9, 6)]))).toEqual(["tile-1", "tile-2", "tile-3", "tile-4"]);
    expect(ids(seenOf(alike, [wipe(20, 20), wipe(0, 7)]))).toEqual([]);
    expect(ids(seenOf(never))).toEqual([]);
  });

  test("says what to tap next under the panel, whose learner may undo", () => {
    expect(barWords(key, "ru")).toEqual(["Какое число стереть вместе с ним? Нажми на него."]);
    expect([undoes(key), undoes(never), undoes(fork)]).toEqual([true, false, false]);
    expect(barWords(never, "en")).toEqual([]);
    expect(refused(key, "not-there", "en")).toBe("");
  });

  test("is told by the line it wrote", () => {
    const seen = seenOf(alike, [wipe(20, 20), wipe(0, 7)]);
    const [log] = layout(alike, PHONE).logs;
    const told = movedSaid(seen, log as LaidLog, partsIn(seen), "en");
    expect(told).toEqual({ words: "line 2, 7 − 0 = 7; 7; 7", seen: false });
  });
});

describe("the number wiped", () => {
  test("goes to the other over the time of a move", () => {
    const [before, after] = [seenOf(key), seenOf(key, [wipe(9, 6)])];
    const plays = motion(key, before, after) as Motion;
    expect([plays.ms, plays.way]).toEqual([WIPE_MS, null]);
    expect(motion(key, after, before)).toBeUndefined();
    const half = { at: [0.5], way: null, back: 0 };
    const all = items(after, { moment: half });
    expect(textsOf(all, "option-face")).toEqual(["2", "3", "5", "6", "9"]);
    const l = layout(key, PHONE).board;
    const at = all.filter((item) => "look" in item && item.look === "option").at(-1);
    const [from, to] = [l?.tiles[4], l?.tiles[3]] as [Box, Box];
    expect((at as unknown as Box).x).toBeCloseTo((from.x + to.x) / 2);
    expect(count(all, "left")).toBe(1);
    expect(momentAt(plays, 1, false).at).toEqual([1]);
  });
});

describe("two ways told", () => {
  test("write their lines once laid, and the board stands at the end of the last", () => {
    const at = (...ways: string[]) =>
      seenOf(
        fork,
        ways.map((lay) => ({ lay })),
      );
    expect(tilesOf(at())).toEqual(["1", "2", "3", "4", "5", "6", "7"]);
    expect(textsOf(items(at()), "num")).toEqual(["28", "28"]);
    const one = at("one");
    expect(tilesOf(one).filter((look) => look !== "wiped")).toEqual(["0"]);
    expect(textsOf(items(one), "num")).toHaveLength(2 * 6 + 2);
    expect(tilesOf(at("one", "other")).filter((look) => look !== "wiped")).toEqual(["2"]);
    expect(part(one, "way-one.1")?.look).toBe("7 − 6 = 1; 16");
    expect(targetsOf(one, layout(fork, PHONE), {}).map(({ id }) => id)).toEqual(["way-other"]);
  });

  test("lay one by a tap on its log, number by number", () => {
    const seen = seenOf(fork);
    const does = boardAct(fork, seen, "way-one", {}, "en");
    expect(does).toEqual({ move: { lay: "one" }, took: [] });
    const plays = motion(fork, seen, seenOf(fork, [{ lay: "one" }])) as Motion;
    expect([plays.way, plays.path.length]).toEqual(["one", 7]);
    const moment = { at: [2.5], way: "one", back: 3 };
    const all = items(seenOf(fork, [{ lay: "one" }]), { moment });
    expect(textsOf(all, "num")).toHaveLength(2 * 3 + 2);
    expect(count(all, "left")).toBe(3);
  });
});

describe("the tutor's showings", () => {
  const solver = (path: Seen) => () =>
    ({
      ok: true,
      answers: { distance: path.trail?.moves.length, best: path.trail?.moves },
    }) as never;

  test("ring the two of the next move, the one chosen already among those alike", () => {
    const seen = seenOf(key, [wipe(9, 6)]);
    const way = seenOf(key, [wipe(3, 5)], seen.state);
    const showing = nextShown(seen, solver(way)) as Showing;
    const marks = (chosen?: string[]) =>
      showingMarks(seen, layout(key, PHONE), { ...PLAIN, showing, chosen }).map(({ id }) => id);
    expect(marks()).toEqual(["tile-2", "tile-3"]);
    expect(marks(["tile-4"])).toEqual(["tile-4", "tile-3"]);
  });

  test("write the moves left and ring the last number", () => {
    const seen = seenOf(key, [wipe(9, 6)]);
    const way = seenOf(key, [wipe(3, 5), wipe(2, 3), wipe(1, 2)], seen.state);
    const showing = answerShown(seen, solver(way)) as Showing;
    const texts = textsOf(items(seen, { showing }), "answer");
    expect(texts.slice(-3)).toEqual(["2 − 1 = 1", "1", "1"]);
    expect(answered(seen, layout(key, PHONE), showing)).toEqual(["log.4.left"]);
    expect(answered(seen, layout(key, PHONE), NOTHING)).toEqual([]);
  });

  test("bring the number that can be the last one with no solver, from where the board stands", () => {
    const from = seenOf(comes, [wipe(3, 2)]);
    const path = answer(from).answer?.path ?? [];
    expect(path.map(({ state }) => state).at(-1)).toEqual({ board: [7] });
    expect(path).toHaveLength(3);
    expect(answerShown(seenOf(comes, [wipe(9, 2), wipe(7, 6)]), noSolver)).toBe("no-answer");
    expect(answerShown(seenOf(never), noSolver)).toBe("no-answer");
    expect(answerShown(seenOf(fork), noSolver)).toBe("no-goal");
  });

  test("leave a lesson's own best path as it is", () => {
    const lesson = { solver: { best: [], onBest: true } } as never;
    expect(toldLesson({ ...seenOf(comes), lesson })).toBe(lesson);
  });
});

test("two alike take two places", () => {
  const tiles = tilesNow(alike, seenOf(alike)).at(-1) as ReturnType<typeof tilesNow>[number];
  expect(placesOf(tiles, [20, 20])).toEqual([0, 2]);
  expect(placesOf(tiles, [20, 7], [2, 1])).toEqual([2, 1]);
});
