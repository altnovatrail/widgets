// The panel of games on places, in Node: every square of every scene vector within the panel, apart
// and a finger's size; the line over the squares in both languages; what a square covered, out or
// lit draws, and a stroke between partners clear of every number; the line of colours; what a tap
// acts on and makes; the motion of a cover and its answer; the tutor's showings; and a hosted
// task's panel with no room for a button it does not lay.
import { describe, expect, test } from "vitest";
import { games } from "../../kinds/games/index.ts";
import { type AnyScene as AnyGame, isPlaces } from "../../kinds/games/modes.ts";
import type { PlacesMove, PlacesState } from "../../kinds/games/placesKind.ts";
import { placesParts } from "../../kinds/games/placesParts.ts";
import type { PlacesScene } from "../../kinds/games/placesScene.ts";
import type { Box } from "../frame.ts";
import { refusedParts } from "../partsFit.fixture.ts";
import { vectorsOf } from "../vectors.fixture.ts";
import { PLACES, type PlacesLayout, placesLayout } from "./placesLayout.ts";
import { placesAnswer, placesNext } from "./placesShowings.ts";
import {
  lastCovers,
  type PlacesSeen,
  placesAct,
  placesAfter,
  placesItems,
  placesMarks,
  placesMotion,
  placesMoved,
  placesPartsOf,
  placesTargets,
} from "./placesShown.ts";
import { placesSaid } from "./placesText.ts";
import { NOTHING, type Showing } from "./showings.ts";
import type { Item, Over } from "./shown.ts";
import { laidWith, overlap, PANEL, PLAIN, textsOf, within } from "./vectors.fixture.ts";

const vectors = vectorsOf<AnyGame, PlacesState>(
  new URL("../../kinds/games/vectors/", import.meta.url),
  games as never,
).flatMap(({ file, scene, states }) => (isPlaces(scene) ? [{ file, scene, states }] : []));
const named = (name: string): PlacesScene => {
  const found = vectors.find(({ file }) => file === `${name}.json`);
  if (found === undefined) throw new Error(`no vector ${name}`);
  return found.scene;
};
const sceneOf = (input: unknown): PlacesScene => {
  const read = games.read(input);
  if (!read.ok || !isPlaces(read.scene)) throw new Error(JSON.stringify(read));
  return read.scene;
};

/** The narrowest phone's panel, the briefs', a phone's whole width, the change of sizes, the iPad's. */
const WIDTHS = [288, PANEL, 390, 480, 481, 640, 800];

function seenOf(scene: PlacesScene, ...played: readonly PlacesMove[]): PlacesSeen {
  const from = games.start(scene) as PlacesState;
  let state = from;
  const moves = played.map((move) => {
    const next = games.play(scene, state, move, { version: 0, seed: "0" });
    if (!next.ok) throw new Error(`${JSON.stringify(move)}: ${next.reason}`);
    state = next.state as PlacesState;
    return { move, state };
  });
  return { scene, state, trail: { from, moves } };
}
const covers = (...squares: number[]): PlacesMove[] => squares.map((cover) => ({ cover }));
const by = (of: number, rule: "turn" | "upright" | "level"): PlacesMove => ({
  partner: { of, by: rule },
});
const itemsOf = (seen: PlacesSeen, over: Partial<Over> = {}, width = 640): Item[] =>
  placesItems(seen, placesLayout(seen.scene, width), { ...PLAIN, ...over });
const line = (seen: PlacesSeen, lang: "en" | "ru" = "en") =>
  textsOf(itemsOf(seen, { lang }), "turn")[0];

describe("the layout of places", () => {
  const roomsOf = (l: PlacesLayout): Box[] => [
    ...(l.turn === null ? [] : [l.turn]),
    ...l.squares,
    ...(l.answer === null ? [] : [l.answer]),
    l.legend,
  ];

  test("keeps every room of every scene within the panel, none over another", {
    timeout: 60_000,
  }, () => {
    const largest = [
      { places: { ring: 12 }, starts: "other", moves: ["cover", "partner"] },
      { places: { row: 11 }, starts: "other", moves: ["cover", "partner"] },
      { places: { board: { rows: 3, columns: 5 } }, moves: ["cover"] },
    ].map((input) => ({ file: JSON.stringify(input), scene: sceneOf(input) }));
    for (const { file, scene } of [...vectors, ...largest]) {
      for (const width of WIDTHS) {
        const l = placesLayout(scene, width);
        const panel = { x: 0, y: 0, width: l.width, height: l.height };
        const rooms = roomsOf(l);
        rooms.forEach((room, i) => {
          const at = `${file} at ${width}: ${i}`;
          expect(within(room, panel), at).toBe(true);
          for (const other of rooms.slice(i + 1)) expect(overlap(room, other), at).toBe(false);
        });
        for (const { width: side, height } of l.squares) {
          expect(Math.min(side, height), `${file} at ${width}`).toBeGreaterThanOrEqual(24);
        }
      }
    }
  });

  test("keeps the panel of the lesson within a phone's step and an iPad's", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of vectors) {
      if (!file.startsWith("games-6-")) continue;
      expect(placesLayout(scene, 288).height, file).toBeLessThanOrEqual(310);
      expect(placesLayout(scene, 800).height, file).toBeLessThanOrEqual(510);
    }
  });

  test("keeps the room of the opponent's button where a step hides it, and not on a hosted task", () => {
    const other = named("games-places-other-starts");
    for (const width of WIDTHS) {
      const l = placesLayout(other, width);
      expect(placesLayout(other, width, ["answer"])).toEqual({ ...l, answer: null });
      const hosted = placesLayout(other, width, [], true);
      expect([hosted.answer, hosted.undo]).toEqual([null, null]);
      expect(hosted.squares).toEqual(l.squares);
      // The line of colours follows the squares at once, and nothing stands under it.
      const foot = Math.max(...hosted.squares.map(({ y, height }) => y + height));
      expect(hosted.legend.y - foot).toBeLessThanOrEqual(14);
      expect(l.height - hosted.height).toBeGreaterThanOrEqual(l.answer?.height ?? 999);
    }
  });

  test("lays the undo beside the line of colours on an iPad alone, where squares are covered", () => {
    expect(placesLayout(named("games-6-key"), PANEL).undo).toBeNull();
    const { undo, legend } = placesLayout(named("games-6-key"), 800);
    expect(undo?.y).toBe(legend.y + legend.height / 2);
    expect(placesLayout(named("games-6-key-partner"), 800).undo).toBeNull();
  });

  test("keeps the room of an arc under a row only where partners are lit", () => {
    expect(placesLayout(named("games-places-row-touch"), PANEL).arc).toBe(PLACES.phone.arc);
    expect(placesLayout(named("games-6-own-row"), PANEL).arc).toBe(0);
    expect(placesLayout(named("games-6-key"), PANEL).arc).toBe(0);
  });
});

describe("the line over the squares", () => {
  const key = named("games-6-key");

  test("says the last cover and whose turn it is, and the squares lit", () => {
    expect(line(seenOf(named("games-6-riddle")))).toBe("Your turn.");
    expect(line(seenOf(key))).toBe("The other covered 3. Your turn.");
    expect(line(seenOf(key), "ru")).toBe("Соперник занял 3. Твой ход.");
    expect(line(seenOf(key, ...covers(7)), "ru")).toBe("Соперник занял 1. Твой ход.");
    expect(line(seenOf(key, by(3, "turn")))).toBe("The partner of 3 is 7.");
    expect(line(seenOf(key, by(3, "turn")), "ru")).toBe("Пара клетки 3 — клетка 7.");
    const fork = named("games-6-fork");
    expect(line(seenOf(fork, by(2, "level")))).toBe("The partner of 2 is 6: they touch!");
    expect(line(seenOf(fork, by(2, "level")), "ru")).toBe("Пара клетки 2 — клетка 6: они рядом!");
    // After partners were lit the last cover is still the move's before them.
    expect(line(seenOf(key, ...covers(7), by(1, "turn"), { cover: 5 }))).toBe(
      "No free square is left. You win!",
    );
  });

  test("says squares a learner taps only as lit, and that none is", () => {
    // A pair named that no rule gives is no partner, whatever the scene asks.
    expect(line(seenOf(key, { partner: { of: 3, to: 5 } }))).toBe("3 and 5 are lit.");
    expect(line(seenOf(key, { partner: { of: 3, to: 7 } }))).toBe("The partner of 3 is 7.");
    const asked = named("games-6-key-partner");
    expect(line(seenOf(asked))).toBe("The other covered 3.");
    expect(line(seenOf(asked, { partner: { of: 3, to: 6 } }))).toBe("3 and 6 are lit.");
    expect(line(seenOf(asked, { partner: { of: 3, to: 4 } }), "ru")).toBe(
      "Отмечены клетки 3 и 4: они рядом!",
    );
    const blank = named("games-places-row-touch");
    expect(line(seenOf(blank))).toBe("No two partners are lit yet.");
    expect(line(seenOf(blank), "ru")).toBe("Пара клеток ещё не отмечена.");
    expect(line(seenOf(blank, { partner: { of: 4, to: 5 } }))).toBe("4 and 5 are lit: they touch!");
    expect(line(seenOf(blank, { partner: { of: 4, to: 8 } }), "ru")).toBe("Отмечены клетки 4 и 8.");
  });

  test("says how the game ended, and the opponent's turn", () => {
    const box = named("games-6-box");
    expect(line(seenOf(box, ...covers(3, 5)), "ru")).toBe("Свободных клеток нет. Победа!");
    expect(line(seenOf(box, ...covers(1)))).toBe("No free square is left. You lose.");
    expect(line(seenOf(box, ...covers(1)), "ru")).toBe("Свободных клеток нет. Это проигрыш.");
    const other = named("games-places-other-starts");
    expect(line(seenOf(other))).toBe("The other's turn.");
    expect(line(seenOf(named("games-places-look")))).toBeUndefined();
  });

  test("the panel's name tells the places and the rule", () => {
    const said = (name: string, lang: "en" | "ru") => placesSaid(named(name).ground.places, lang);
    expect(said("games-6-riddle", "en")).toMatch(/^A game of two on a row of 5 squares\. /);
    expect(said("games-6-key", "ru")).toMatch(/^Игра на двоих на кольце из 8 клеток\. /);
    expect(said("games-6-riddle", "ru")).toMatch(/в ряду из 5 клеток/);
    expect(said("games-6-fork", "en")).toMatch(/a board of 2 rows by 4\. /);
    expect(said("games-6-fork", "ru")).toMatch(/на доске 2 на 4\. /);
  });
});

describe("the squares drawn", () => {
  const key = named("games-6-key");

  test("each in the colour of who covered it, and those nobody may cover in dashes", () => {
    const items = itemsOf(seenOf(key, ...covers(7)));
    // One of each look more is the sample in the line of colours.
    expect(laidWith(items, "square", "child")).toBe(2);
    expect(laidWith(items, "square", "other")).toBe(3);
    expect(laidWith(items, "square", "out")).toBe(5);
    expect(textsOf(items, "out")).toEqual(["2", "4", "6", "8"]);
    expect(textsOf(items, "on")).toEqual(["1", "3", "7"]);
    const hidden = itemsOf(seenOf(key, ...covers(7)), { hidden: new Set(["out"]) });
    expect(laidWith(hidden, "out")).toBe(0);
    expect(textsOf(hidden, "legend")).toEqual(["You", "The other"]);
  });

  test("two lit are ringed and joined, in red where they touch", () => {
    const fork = named("games-6-fork");
    const turn = itemsOf(seenOf(fork, by(2, "turn")));
    // Two rings, each on an edge that parts it from a covered square.
    expect([laidWith(turn, "pair"), laidWith(turn, "pair", "edge")]).toEqual([4, 2]);
    expect(laidWith(turn, "touch")).toBe(0);
    expect(laidWith(turn, "stroke")).toBeGreaterThan(0);
    for (const rule of ["upright", "level"] as const) {
      const near = itemsOf(seenOf(fork, by(2, rule)));
      expect(laidWith(near, "pair", "touch")).toBe(2);
      expect(laidWith(near, "stroke", "edge")).toBe(laidWith(near, "stroke", "touch"));
      expect(laidWith(near, "stroke")).toBeGreaterThan(0);
    }
    const row = itemsOf(seenOf(named("games-places-row-touch"), { partner: { of: 4, to: 8 } }));
    expect([laidWith(row, "link"), laidWith(row, "stroke")]).toEqual([1, 0]);
  });

  test("no stroke between two squares crosses a number, at any width", { timeout: 60_000 }, () => {
    for (const { file, scene } of vectors) {
      if (scene.ground.places.of === "row" || !scene.plays.has("partner")) continue;
      for (const width of WIDTHS) {
        const l = placesLayout(scene, width);
        const size = PLACES[l.device].number;
        const middles = l.squares.map((b) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 }));
        const count = l.squares.length;
        for (let of = 1; of <= count; of++) {
          for (let to = of + 1; to <= count; to++) {
            const state: PlacesState = { ...games.start(scene), pair: [of, to] };
            for (const item of placesItems({ scene, state }, l, PLAIN)) {
              if (!("el" in item) || item.el !== "path" || item.look !== "stroke") continue;
              const numbers = (item.d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
              expect(numbers, file).toHaveLength(8);
              for (let k = 0; k < 8; k += 2) {
                const [x, y] = [numbers[k] as number, numbers[k + 1] as number];
                for (const m of middles) {
                  expect(Math.hypot(x - m.x, y - m.y), file).toBeGreaterThan(size * 0.7);
                }
              }
            }
          }
        }
      }
    }
  });
});

describe("the parts", () => {
  test("of every state are the kind's, within the panel, and the host takes them", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene, states } of vectors) {
      for (const width of WIDTHS) {
        for (const lang of ["en", "ru"] as const) {
          const l = placesLayout(scene, width);
          const panel = { x: 0, y: 0, width: l.width, height: l.height };
          for (const state of states) {
            const parts = placesPartsOf({ scene, state }, l, { ...PLAIN, lang });
            expect(parts.map(({ id }) => id)).toEqual(
              placesParts(scene, [], state).map(({ id }) => id),
            );
            expect(refusedParts(parts), file).toEqual([]);
            for (const { id, box, label } of parts) {
              expect(within(box as Box, panel), `${file} at ${width} ${lang}: ${id}`).toBe(true);
              expect(label, `${file}: ${id}`).not.toBe("");
            }
          }
        }
      }
    }
  });

  test("tell what each square shows", () => {
    const key = named("games-6-key");
    const l = placesLayout(key, 640);
    const looks = (seen: PlacesSeen, over: Partial<Over> = {}) =>
      new Map(placesPartsOf(seen, l, { ...PLAIN, ...over }).map(({ id, look }) => [id, look]));
    const now = looks(seenOf(key, ...covers(7)));
    expect(now.get("square-7")).toBe("covered by you");
    expect(now.get("square-1")).toBe("covered by the other");
    expect(now.get("square-2")).toBe("not allowed, beside a covered square");
    expect(now.get("square-5")).toBe("");
    expect(now.get("out")).toBe("2, 4, 6, 8");
    expect(looks(seenOf(key, by(3, "turn"))).get("square-7")).toBe("lit, one of a pair");
    const hidden = looks(seenOf(key), { hidden: new Set(["out"]) });
    expect([hidden.get("square-2"), hidden.has("out")]).toEqual(["", false]);
    const showing: Showing = { ...NOTHING, answer: ["square-7"], theirs: ["square-1"] };
    const shown = looks(seenOf(key), { showing });
    expect(shown.get("square-7")).not.toBe("");
    expect(shown.get("square-1")).toBe("the other covers it next, in the answer shown");
  });
});

describe("a tap", () => {
  const key = named("games-6-key");
  const ids = (seen: PlacesSeen, hidden: string[] = [], hosted = false) =>
    placesTargets(seen, placesLayout(seen.scene, 640, hidden, hosted)).map(({ id }) => id);

  test("acts on the free squares, on the opponent's button in its turn, and on every square but the one asked of", () => {
    expect(ids(seenOf(key))).toEqual([1, 5, 6, 7, 8].map((n) => `square-${n}`));
    expect(ids(seenOf(key, ...covers(7)))).toEqual(["square-5"]);
    expect(ids(seenOf(key, ...covers(1)))).toEqual([]);
    const other = named("games-places-other-starts");
    expect(ids(seenOf(other))).toEqual(["answer"]);
    expect(ids(seenOf(other), ["answer"])).toEqual([]);
    expect(ids(seenOf(named("games-6-own-board")))).toEqual(
      [1, 2, 4, 5, 6, 7, 8].map((n) => `square-${n}`),
    );
    expect(ids(seenOf(named("games-places-look")))).toEqual([]);
  });

  test("makes the move its square stands for, and a move names the squares it taps", () => {
    expect(placesAct(key, "square-7")).toEqual({ cover: 7 });
    expect(placesAct(key, "answer")).toEqual({ answer: 1 });
    expect(placesAct(key, "square-9")).toBeUndefined();
    expect(placesAct(key, "out")).toBeUndefined();
    const asked = placesAct(named("games-6-own-board"), "square-6");
    expect(asked).toEqual({ partner: { of: 3, to: 6 } });
    expect(placesMoved(asked as PlacesMove)).toEqual(["square-6"]);
    expect(placesMoved({ cover: 7 })).toEqual(["square-7"]);
    expect(placesMoved({ answer: 1 })).toEqual(["answer"]);
    expect(placesMoved(by(3, "turn"))).toEqual([]);
  });

  test("says the line over the squares after it", () => {
    const seen = seenOf(key, ...covers(7));
    expect(placesAfter(placesPartsOf(seen, placesLayout(key, 640), PLAIN))).toBe(
      "The other covered 1. Your turn.",
    );
    expect(placesAfter([])).toBe("");
  });
});

describe("the motion", () => {
  const key = named("games-6-key");

  test("is one cover after another, and none of partners lit, an undo or the same view", () => {
    const [start, one] = [seenOf(key), seenOf(key, ...covers(7))];
    expect(placesMotion(start, one)?.takes).toBe(2);
    expect(placesMotion(one, seenOf(key, ...covers(7, 5)))?.takes).toBe(1);
    expect(placesMotion(one, one)).toBeUndefined();
    expect(placesMotion(one, start)).toBeUndefined();
    expect(placesMotion(start, seenOf(key, by(3, "turn")))).toBeUndefined();
  });

  test("grows the learner's cover first, the opponent's square free till its turn", () => {
    const seen = seenOf(key, ...covers(7));
    const own = itemsOf(seen, { moment: { back: 1, part: 0.4 } });
    expect(textsOf(own, "on")).toEqual(["3"]);
    expect(textsOf(own, "turn")).toEqual(["You covered 7. The other's turn."]);
    const theirs = itemsOf(seen, { moment: { back: 0, part: 0.6 } });
    expect(textsOf(theirs, "on")).toEqual(["1", "3", "7"]);
    expect(textsOf(itemsOf(seen, { moment: { back: 2, part: 0 }, lang: "ru" }), "on")).toEqual([
      "3",
    ]);
    const other = seenOf(named("games-places-other-starts"), { answer: 1 });
    const early = itemsOf(other, { moment: { back: 1, part: 0 } });
    expect(textsOf(early, "turn")).toEqual(["The other's turn."]);
  });

  test("the last covers of a state with no trail are the scene's, and none past them", () => {
    expect(lastCovers({ scene: key, state: games.start(key) as PlacesState })).toEqual([
      { who: "other", square: 3 },
    ]);
    const { state } = seenOf(key, ...covers(7));
    expect(lastCovers({ scene: key, state })).toEqual([]);
  });
});

describe("the tutor's showings", () => {
  const at = (name: string, ...moves: PlacesMove[]) => seenOf(named(name), ...moves);

  test("show the next square, the opponent's button or the partner asked", () => {
    expect(placesNext(at("games-6-key"))).toEqual({ ...NOTHING, next: ["square-7"] });
    expect(placesNext(at("games-places-other-starts"))).toEqual({ ...NOTHING, next: ["answer"] });
    expect(placesNext(at("games-6-own-board"))).toEqual({ ...NOTHING, next: ["square-6"] });
    expect(placesNext(at("games-places-look"))).toBe("no-goal");
    expect(placesNext(at("games-6-key", ...covers(7, 5)))).toBe("met");
    expect(placesNext(at("games-6-key", ...covers(1)))).toBe("over");
    expect(placesNext(at("games-places-unreachable"))).toBe("no-answer");
  });

  test("show the answer: each square sure to win, the partner, or both sides' covers to the win", () => {
    expect(placesAnswer(at("games-6-fork"))).toEqual({
      ...NOTHING,
      answer: ["square-4", "square-7"],
    });
    expect(placesAnswer(at("games-6-own-board"))).toEqual({ ...NOTHING, answer: ["square-6"] });
    const win = placesAnswer(at("games-6-key")) as Showing;
    expect(win).toEqual({ ...NOTHING, answer: ["square-7", "square-5"], theirs: ["square-1"] });
    expect(placesMarks(win)).toEqual([
      { id: "square-1", kind: "leads" },
      { id: "square-7", kind: "answer" },
      { id: "square-5", kind: "answer" },
    ]);
    expect(placesMarks(undefined)).toEqual([]);
    expect(placesAnswer(at("games-places-look"))).toBe("no-goal");
    expect(placesAnswer(at("games-6-fork", ...covers(8)))).toBe("past");
    expect(placesAnswer(at("games-6-key", ...covers(7, 5)))).toBe("met");
    expect(placesAnswer(at("games-6-key", ...covers(1)))).toBe("over");
    expect(placesAnswer(at("games-places-unreachable"))).toBe("no-answer");
  });
});
