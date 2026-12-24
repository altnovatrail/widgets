// What a touch means on the panel of bars: each button and each option one tap and one move, in the
// keys' order; in rows a thing chosen by a tap and moved by one on the row it goes to, every target
// a finger's on every vector of rows; the parts a lesson's next tap marks for each move; and what
// the panel says after a tap — what the groups hold and how far the bar is filled, a thing or an
// option as it stands, or why the rules refused it —, in English and in Russian.
import { describe, expect, test } from "vitest";
import { countsOf, packedOf } from "../../kinds/bars/counts.ts";
import { things as bars } from "../../kinds/bars/index.ts";
import type { Scene } from "../../kinds/bars/kind.ts";
import { movedParts, noWay, refusalWords, type Target, tapSaid, targets } from "./gesture.ts";
import { type Layout, TARGET } from "./layout.ts";
import { panelLayout } from "./rows.ts";
import { partsOf } from "./shown.ts";
import {
  named,
  namedRows,
  overlap,
  PANEL,
  rowVectors,
  sceneOf,
  vectors,
  WIDTHS,
  within,
} from "./vectors.fixture.ts";

const laid = (scene: Scene, state: unknown = {}): Layout =>
  panelLayout(scene, PANEL, countsOf(scene, state), [], [], [], packedOf(scene, state));

const ducks = (count: number) => ({ counts: { yard: { dog: 1 }, fence: { duck: count } } });

const notebook = named("bars-lesson-notebook");
const fork = named("bars-lesson-fork");

describe("the targets", () => {
  test("are the buttons the scene plays, then the options, each one tap and one move", () => {
    const l = laid(notebook, ducks(0));
    const reach = targets(l, notebook);
    expect(reach.map((t) => t.id)).toEqual(["add-fence-duck", "option-3", "option-5", "option-6"]);
    expect(reach.map((t) => t.id)).toEqual(l.targets.map((t) => t.id));
    expect(reach.map((t) => t.move)).toEqual([
      { add: { to: "fence", thing: "duck", count: 1 } },
      { choose: "3" },
      { choose: "5" },
      { choose: "6" },
    ]);
    for (const [i, t] of reach.entries()) expect(t.box).toEqual(l.targets[i]?.box);
  });

  test("are each duck added behind the opened fence first, a tap taking the last added back", () => {
    const l = laid(notebook, ducks(2));
    const reach = targets(l, notebook);
    const take = { take: { from: "fence", thing: "duck", count: 1 } };
    expect(reach.slice(0, 3).map((t) => [t.id, t.move])).toEqual([
      ["fence-1", take],
      ["fence-2", take],
      ["add-fence-duck", { add: { to: "fence", thing: "duck", count: 1 } }],
    ]);
    expect(reach[0]?.box).toEqual(l.things.find((t) => t.standing.part === "fence-1")?.box);
    // The dog the scene gives is no target, nor a duck a fence hides.
    expect(reach.some((t) => t.id === "yard-1")).toBe(false);
  });

  test("grow one head at a tap of «+2»", () => {
    expect(targets(laid(fork), fork).map((t) => [t.id, t.move])).toEqual([
      ["grow-fence", { grow: { in: "fence", count: 1 } }],
    ]);
  });

  test("are each head grown first, a tap on any taking the last one's legs back, and no plain head", () => {
    const l = laid(fork, { counts: { fence: { cat: 2, hen: 4 } } });
    const back = { grow: { in: "fence", count: -1 } };
    expect(targets(l, fork).map((t) => [t.id, t.move])).toEqual([
      ["fence-1", back],
      ["fence-2", back],
      ["grow-fence", { grow: { in: "fence", count: 1 } }],
    ]);
    // A head is a finger's target on a phone, its strip with it.
    const [first] = targets(l, fork);
    expect(first?.box).toEqual(l.things[0]?.box);
    expect(Math.min(first?.box.width ?? 0, first?.box.height ?? 0)).toBeGreaterThanOrEqual(24);
  });

  test("leave out the heads grown where a step hides their button, or the scene grows none", () => {
    const state = { counts: { fence: { cat: 2, hen: 4 } } };
    const hidden = panelLayout(fork, PANEL, countsOf(fork, state), [], [], ["grow-fence"]);
    expect(targets(hidden, fork)).toEqual([]);
    const riddle = named("legs-and-ears-2-riddle");
    expect(targets(laid(riddle), riddle).map((t) => t.id)).toEqual([
      "option-3",
      "option-6",
      "option-12",
      "option-15",
    ]);
  });

  test("leave out the button whose room the key keeps but does not play", () => {
    expect(
      targets(laid(named("bars-lesson-key")), named("bars-lesson-key")).map((t) => t.id),
    ).toEqual(["option-3", "option-5", "option-6"]);
  });
});

describe("the targets in rows", () => {
  const rowsFork = namedRows("bars-compare-fork");
  const birds = (a: number, b: number) => ({ counts: { a: { bird: a }, b: { bird: b } } });
  const ids = (picked: string | null, state: unknown = birds(6, 4), scene = rowsFork) =>
    targets(laid(scene, state), scene, picked).map((t) => t.id);
  const range = (row: string, n: number) => Array.from({ length: n }, (_, i) => `${row}-${i + 1}`);

  test("are the things of every row things may leave, each a tap that chooses it, then the buttons", () => {
    expect(ids(null)).toEqual([...range("a", 6), ...range("b", 4), "add-b-bird"]);
    const reach = targets(laid(rowsFork, birds(6, 4)), rowsFork);
    expect(reach[5]).toMatchObject({ id: "a-6", pick: "a-6" });
    expect(reach[5]?.move).toBeUndefined();
  });

  test("while a thing is chosen, are its row's things and the row it may go to, a tap there moving it", () => {
    expect(ids("a-2")).toEqual([...range("a", 6), "b", "add-b-bird"]);
    expect(ids("b-1")).toEqual(["a", ...range("b", 4), "add-b-bird"]);
    const row = targets(laid(rowsFork, birds(6, 4)), rowsFork, "a-2").find((t) => t.id === "b");
    expect(row?.move).toEqual({ move: { from: "a", to: "b", count: 1, thing: "bird" } });
    expect(row?.box).toEqual(laid(rowsFork, birds(6, 4)).groups[1]?.box);
    // A part that is no thing chooses nothing.
    expect(ids("a-9")).toEqual(ids(null));
  });

  test("move a thing of the kind chosen, and leave out a row none leaves", () => {
    const fruit = namedRows("compare-groups-ines-gives-fruit");
    const reach = targets(laid(fruit), fruit, "ines-9");
    expect(reach.find((t) => t.id === "tom")?.move).toEqual({
      move: { from: "ines", to: "tom", count: 1, thing: "pear" },
    });
    expect(targets(laid(fruit), fruit).filter((t) => t.id.startsWith("tom"))).toEqual([]);
    const frogs = namedRows("compare-groups-frogs-hop-ponds");
    const frogTaps = targets(laid(frogs), frogs).filter((t) => !t.id.startsWith("option-"));
    expect(frogTaps.map((t) => t.id)).toEqual(Array.from({ length: 7 }, (_, i) => `a-${i + 1}`));
  });

  test("in bands take a tap on any line of a row, and refuse a row no way leads to", () => {
    const box = namedRows("compare-groups-2-box");
    const l = laid(box);
    const rows = (picked: string) =>
      targets(l, box, picked).filter((t) => t.move && "move" in t.move);
    expect(rows("a-3").map((t) => t.id)).toEqual(["b", "c"]);
    expect(rows("b-3").map((t) => t.id)).toEqual(["a", "c"]);
    const [a, c] = rows("b-3");
    // Plate A's row goes on in the second band.
    expect(a?.more).toHaveLength(1);
    expect(a?.more?.[0]?.y).toBeGreaterThan(c?.box.y ?? 0);
    expect(c?.more).toEqual([]);
    expect(noWay(c as Target, "not-in-scene")).toBe(true);
    expect(noWay(c as Target, "too-many")).toBe(false);
    expect(noWay({ id: "option-7", box: l.groups[0]?.box as Target["box"] }, "not-in-scene")).toBe(
      false,
    );
    expect(tapSaid(c as Target, box, l, [], "not-in-scene", "en")).toBe(
      "Things can't go that way here.",
    );
    expect(tapSaid(c as Target, box, l, [], "not-in-scene", "ru")).toBe(
      "Туда отсюда перекладывать нельзя.",
    );
  });

  test("are none of the things of a scene that moves none", () => {
    const notebookRows = namedRows("bars-compare-notebook");
    expect(targets(laid(notebookRows), notebookRows).map((t) => t.id)).toEqual([
      "add-cupcakes-cupcake",
      "option-3",
      "option-4",
      "option-7",
      "option-11",
    ]);
  });

  test("are the cupcakes baked where nothing moves, a tap taking the last baked back", () => {
    const notebookRows = namedRows("bars-compare-notebook");
    const two = { counts: { guests: { rabbit: 7 }, cupcakes: { cupcake: 6 } } };
    const reach = targets(laid(notebookRows, two), notebookRows);
    expect(reach.slice(0, 3).map((t) => [t.id, t.move])).toEqual([
      ["cupcakes-5", { take: { from: "cupcakes", thing: "cupcake", count: 1 } }],
      ["cupcakes-6", { take: { from: "cupcakes", thing: "cupcake", count: 1 } }],
      ["add-cupcakes-cupcake", { add: { to: "cupcakes", thing: "cupcake", count: 1 } }],
    ]);
  });

  test("where the rows pair, are every thing of both, a tap choosing one, then one of the other row pairing them", () => {
    const key = namedRows("bars-compare-key");
    const l = laid(key, { pairs: {}, chosen: null });
    expect(targets(l, key).map((t) => t.id)).toEqual([
      ...range("guests", 7),
      ...range("cupcakes", 4),
      "option-3",
      "option-4",
      "option-7",
      "option-11",
    ]);
    expect(
      targets(l, key)
        .slice(0, 11)
        .every((t) => t.pick === t.id && t.move === undefined),
    ).toBe(true);
    const picked = targets(l, key, "cupcakes-2");
    expect(picked.find((t) => t.id === "guests-2")?.move).toEqual({
      pair: { things: ["cupcakes-2", "guests-2"] },
    });
    expect(picked.find((t) => t.id === "cupcakes-3")?.pick).toBe("cupcakes-3");
  });

  const cases = rowVectors.flatMap(({ file, scene, states }) =>
    WIDTHS.flatMap((width) => states.map((state, i) => ({ file, scene, width, state, i }))),
  );

  test.each(cases)(
    "$file at $width, state $i: every target a finger's, within the panel, none overlapping, with or without a thing chosen",
    ({ scene, width, state }) => {
      const l = panelLayout(scene, width, countsOf(scene, state));
      const panel = { x: 0, y: 0, width, height: l.height };
      const picks = targets(l, scene).flatMap((t) => (t.pick === undefined ? [] : [t.pick]));
      for (const picked of [null, picks[0] ?? null, picks.at(-1) ?? null]) {
        const reach = targets(l, scene, picked);
        reach.forEach((t, i) => {
          expect(t.box.width >= TARGET && t.box.height >= TARGET, t.id).toBe(true);
          expect(within(t.box, panel), t.id).toBe(true);
          for (const u of reach.slice(i + 1))
            expect(overlap(t.box, u.box), `${t.id} ${u.id}`).toBe(false);
        });
      }
    },
  );
});

describe("the part a move's taps land on", () => {
  test("is its button or its option, or the two rows a thing moves between", () => {
    expect(movedParts({ move: { add: { to: "fence", thing: "duck", count: 3 } } })).toEqual([
      "add-fence-duck",
    ]);
    expect(movedParts({ move: { grow: { in: "fence", count: 2 } } })).toEqual(["grow-fence"]);
    expect(movedParts({ move: { grow: { in: "fence", count: -2 } } })).toEqual(["fence"]);
    expect(movedParts({ move: { choose: "5" } })).toEqual(["option-5"]);
    expect(movedParts({ move: { move: { from: "a", to: "b", count: 1 } } })).toEqual(["a", "b"]);
    expect(movedParts({ move: { take: { from: "b", thing: "duck", count: 1 } } })).toEqual(["b"]);
    expect(movedParts({ move: { pair: { things: ["a-1", "b-2"] } } })).toEqual(["a-1", "b-2"]);
  });
});

describe("what the panel says after a tap", () => {
  const said = (
    scene: Scene,
    state: unknown,
    target: Target,
    refused?: string,
    lang: "en" | "ru" = "en",
  ) => {
    const l = laid(scene, state);
    const chosen = (state as { chosen?: string }).chosen ?? null;
    return tapSaid(target, scene, l, partsOf(l, scene, chosen, lang), refused, lang);
  };
  const addDuck = targets(laid(notebook, ducks(0)), notebook)[0] as Target;
  const growHead = targets(laid(fork), fork)[0] as Target;

  test("is what the group holds and how far the bar is filled, in either language", () => {
    expect(said(notebook, ducks(3), addDuck)).toBe("Fence, things: 3. Filled: 10 of 10.");
    expect(said(notebook, ducks(4), addDuck, undefined, "ru")).toBe(
      "Забор, вещей: 4. Заполнено: 12 из 10.",
    );
    const takeDuck = targets(laid(notebook, ducks(3)), notebook)[0] as Target;
    expect(said(notebook, ducks(2), takeDuck)).toBe("Fence, things: 2. Filled: 8 of 10.");
    const twoCats = { counts: { fence: { cat: 2, hen: 4 } } };
    expect(said(fork, twoCats, growHead)).toBe("Fence, grown: 2. Filled: 16 of 16.");
    expect(said(fork, twoCats, growHead, undefined, "ru")).toBe(
      "Забор, выросло: 2. Заполнено: 16 из 16.",
    );
    const back = targets(laid(fork, twoCats), fork)[0] as Target;
    const one = { counts: { fence: { cat: 1, hen: 5 } } };
    expect(said(fork, one, back)).toBe("Fence, grown: 1. Filled: 14 of 16.");
  });

  test("is what the group holds alone where the bar is kept plain", () => {
    const field = named("legs-and-ears-cows-behind-fence");
    const addCow = targets(laid(field), field)[0] as Target;
    expect(said(field, { counts: { field: { cow: 2 } } }, addCow)).toBe("Field, things: 2.");
  });

  test("is the option as it stands after a choice", () => {
    const five = targets(laid(notebook), notebook)[2] as Target;
    expect(said(notebook, { ...ducks(0), chosen: "5" }, five)).toBe("5, chosen");
    expect(said(notebook, { ...ducks(0), chosen: null }, five)).toBe("5");
  });

  test("is why the rules refused it", () => {
    expect(said(notebook, ducks(0), addDuck, "too-many")).toBe("No more things fit there.");
    expect(said(notebook, ducks(0), addDuck, "too-many", "ru")).toBe("Больше сюда не поместится.");
    expect(said(fork, {}, growHead, "none-left")).toBe("Too few things are left for that.");
    expect(said(fork, {}, growHead, "none-left", "ru")).toBe("Осталось слишком мало вещей.");
    expect(said(fork, {}, growHead, "no-heads", "ru")).toBe("Все головы уже выросли.");
    expect(said(fork, {}, growHead, "none-grown")).toBe("Not so many heads have grown.");
    expect(said(fork, {}, growHead, "none-grown", "ru")).toBe("Столько голов не выросло.");
    // The button that has put the five ducks its scene lets it says that most, not the panel's.
    expect(said(notebook, ducks(5), addDuck, "too-many")).toBe("This button puts no more than 5.");
    expect(said(notebook, ducks(5), addDuck, "too-many", "ru")).toBe(
      "Эта кнопка добавляет не больше 5.",
    );
    expect(said(fork, {}, growHead, "not-in-scene")).toBe("That tap is not allowed.");
  });

  test("is why the rules refused it in the words of cards, where the heads are cards", () => {
    const seats = named("legs-and-ears-stools-and-chairs-hall");
    const grow = targets(laid(seats), seats)[0] as Target;
    expect(grow.id).toBe("grow-seats");
    expect(said(seats, {}, grow, "no-heads")).toBe("Every card has grown already.");
    expect(said(seats, {}, grow, "no-heads", "ru")).toBe("Все карточки уже выросли.");
    expect(said(seats, {}, grow, "none-grown")).toBe("Not so many cards have grown.");
    expect(said(seats, {}, grow, "none-grown", "ru")).toBe("Столько карточек не выросло.");
    expect(said(seats, { counts: { seats: { chair: 1 } } }, grow, undefined)).toBe(
      "Cards, grown: 1. Filled: 28 of 32.",
    );
    expect(refusalWords(seats, "en")).toContain("Every card has grown already.");
    expect(refusalWords(seats, "en")).not.toContain("Every head has grown already.");
  });

  test("is the thing as it stands after a tap chooses it or lets it go, in either language", () => {
    const rowsFork = namedRows("bars-compare-fork");
    const l = laid(rowsFork);
    const pick = targets(l, rowsFork)[0] as Target;
    expect(
      tapSaid(pick, rowsFork, l, partsOf(l, rowsFork, null, "en", "a-1"), undefined, "en"),
    ).toBe("bird, chosen");
    expect(
      tapSaid(pick, rowsFork, l, partsOf(l, rowsFork, null, "ru", "a-1"), undefined, "ru"),
    ).toBe("птичка, выбран");
    expect(tapSaid(pick, rowsFork, l, partsOf(l, rowsFork, null, "en"), undefined, "en")).toBe(
      "bird",
    );
  });

  test("is what both rows hold after a thing moved", () => {
    const rowsFork = namedRows("bars-compare-fork");
    const row = targets(laid(rowsFork), rowsFork, "a-6").find((t) => t.id === "b") as Target;
    const after = { counts: { a: { bird: 5 }, b: { bird: 5 } } };
    expect(said(rowsFork, after, row)).toBe("A, things: 5. B, things: 5.");
    expect(said(rowsFork, after, row, undefined, "ru")).toBe("A, вещей: 5. B, вещей: 5.");
  });

  test("is the two things a pair joined or parted, in either language", () => {
    const key = namedRows("bars-compare-key");
    const pair: Target = {
      id: "guests-1",
      box: { x: 0, y: 0, width: 44, height: 44 },
      move: { pair: { things: ["cupcakes-1", "guests-1"] } },
    };
    const joinedAt = panelLayout(key, PANEL, countsOf(key, {}), [], [["guests-1", "cupcakes-1"]]);
    expect(tapSaid(pair, key, joinedAt, partsOf(joinedAt, key, null, "en"), undefined, "en")).toBe(
      "Joined: cupcake 1 and rabbit 1.",
    );
    const parted = laid(key);
    expect(tapSaid(pair, key, parted, partsOf(parted, key, null, "ru"), undefined, "ru")).toMatch(
      /^Разъединены: .+ 1 и .+ 1\.$/,
    );
    expect(tapSaid(pair, key, parted, [], "crossing", "en")).toBe(
      "Lines may not cross: join them in order from the left.",
    );
    expect(tapSaid(pair, key, parted, [], "place", "en")).toBe(
      "Join two things in the same place.",
    );
    expect(tapSaid(pair, key, parted, [], "place", "ru")).toBe("Соедините вещи на одном месте.");
    const stray: Target = { ...pair, move: { pair: { things: ["cupcakes-9", "guests-1"] } } };
    expect(tapSaid(stray, key, parted, [], undefined, "en")).toBe("");
  });

  test("is what the plate holds after a cupcake is taken back", () => {
    const notebookRows = namedRows("bars-compare-notebook");
    const back: Target = {
      id: "cupcakes-5",
      box: { x: 0, y: 0, width: 44, height: 44 },
      move: { take: { from: "cupcakes", thing: "cupcake", count: 1 } },
    };
    const after = { counts: { guests: { rabbit: 7 }, cupcakes: { cupcake: 4 } } };
    expect(said(notebookRows, after, back)).toMatch(/, things: 4\.$/);
  });

  test("is nothing of a group the scene lacks", () => {
    const stray: Target = { ...addDuck, move: { add: { to: "pond", thing: "duck", count: 1 } } };
    expect(said(notebook, ducks(0), stray)).toBe("");
  });
});

describe("ages", () => {
  const gap = namedRows("bars-ages-gap");
  const target = (id: string, state = {}) =>
    targets(laid(gap, state), gap).find((t) => t.id === id) as Target;

  test("pass a year for everyone by one button and go back by the other, no candle a target", () => {
    expect(target("year").move).toEqual({ year: { count: 1 } });
    expect(target("year-back").move).toEqual({ year: { count: -1 } });
    expect(movedParts({ move: { year: { count: 4 } } })).toEqual(["year"]);
    expect(movedParts({ move: { year: { count: -2 } } })).toEqual(["year-back"]);
    // The candles a year put there are no things added that a tap takes back.
    expect(targets(laid(gap, { years: 4 }), gap).map((t) => t.id)).toEqual([
      ...["year-back", "year"],
      ...["option-2", "option-6", "option-10", "option-16"],
    ]);
  });

  test("say the time and what each row holds, or why a year is refused", () => {
    const said = (years: number, refused?: string, lang: "en" | "ru" = "en") =>
      tapSaid(target("year"), gap, laid(gap, { years }), [], refused, lang);
    expect(said(4)).toBe("In 4 years. Mia, things: 15. Tom, things: 9.");
    expect(said(-1, undefined, "ru")).toBe("1 год назад. Mia, вещей: 10. Tom, вещей: 4.");
    expect(said(10, "too-many")).toBe("This button goes no further than 10 years on.");
    expect(said(10, "too-many", "ru")).toBe("Вперёд можно только на 10 лет.");
    expect(said(-4, "not-born")).toBe("Someone would not be born yet.");
    expect(said(-4, "not-born", "ru")).toBe("Тогда кто-то ещё не родился.");
    // Past what the rows hold, where the scene names no most.
    const sum = namedRows("bars-ages-sum");
    expect(tapSaid(target("year"), sum, laid(sum, { years: 17 }), [], "too-many", "en")).toBe(
      "No more things fit there.",
    );
    // Fifty years either way at most, though everyone is born and the rows hold more.
    const old = sceneOf({
      bars: {
        things: { ten: { picture: "candle", packs: true } },
        groups: [{ id: "gran", items: { ten: 50 } }],
        rows: "aligned",
      },
      operations: { year: {} },
    });
    const end = (id: string, years: number, lang: "en" | "ru") => {
      const l = laid(old, { years });
      const tapped = targets(l, old).find((t) => t.id === id) as Target;
      return tapSaid(tapped, old, l, [], "too-many", lang);
    };
    expect(end("year", 50, "en")).toBe("This button goes no further than 50 years on.");
    expect(end("year-back", -50, "en")).toBe("This button goes no further than 50 years back.");
    expect(end("year-back", -50, "ru")).toBe("Назад можно только на 50 лет.");
  });
});

describe("packs, deal and pack", () => {
  const move = namedRows("bars-packs-move");
  const pears = namedRows("bars-deal-pears");
  const eggs = namedRows("bars-pack-eggs");

  test("move a pack chosen as ten at a tap on the other row, and a lemon as one", () => {
    const l = laid(move);
    const pick = targets(l, move).find((t) => t.id === "a-p1");
    expect(pick?.pick).toBe("a-p1");
    const to = targets(l, move, "a-p1").find((t) => t.id === "b");
    expect(to?.move).toEqual({ move: { from: "a", to: "b", count: 10, thing: "lemon" } });
    expect(targets(l, move, "a-1").find((t) => t.id === "b")?.move).toEqual({
      move: { from: "a", to: "b", count: 1, thing: "lemon" },
    });
    // What the rows hold after it counts a pack as ten.
    const after = laid(move, { counts: { a: { lemon: 24 }, b: { lemon: 22 } } });
    expect(tapSaid(to as Target, move, after, [], undefined, "en")).toBe(
      "A, things: 24. B, things: 22.",
    );
  });

  test("deal a round and pack a box at a tap of their buttons, and say what they made", () => {
    const deal = targets(laid(pears), pears).find((t) => t.id === "deal") as Target;
    expect(deal.move).toEqual({ deal: { count: 1 } });
    // A pear dealt out is no thing added: a tap on it takes nothing back.
    expect(targets(laid(pears, { dealt: 2 }), pears).map((t) => t.id)).toEqual(["deal"]);
    expect(movedParts({ move: { deal: { count: 1 } } })).toEqual(["deal"]);
    expect(tapSaid(deal, pears, laid(pears, { dealt: 2 }), [], undefined, "en")).toBe(
      "Plate, things: 2. Plate, things: 2. Plate, things: 2.",
    );
    expect(tapSaid(deal, pears, laid(pears, { dealt: 7 }), [], "none-left", "ru")).toBe(
      "Осталось слишком мало вещей.",
    );
    const pack = targets(laid(eggs), eggs).find((t) => t.id === "pack") as Target;
    expect(pack.move).toEqual({ pack: { count: 1 } });
    expect(movedParts({ move: { pack: { count: 2 } } })).toEqual(["pack"]);
    expect(tapSaid(pack, eggs, laid(eggs, { packed: 3 }), [], undefined, "en")).toBe(
      "Boxes packed: 3. In them: 18.",
    );
    expect(tapSaid(pack, eggs, laid(eggs, { packed: 1 }), [], undefined, "ru")).toBe(
      "Уложено коробок: 1. В них: 6.",
    );
  });

  test("say why no box is packed: too few things left, or none", () => {
    const said = (scene: Scene, packed: number, reason: string, lang: "en" | "ru") => {
      const l = laid(scene, { packed });
      const pack = targets(l, scene).find((t) => t.id === "pack") as Target;
      return tapSaid(pack, scene, l, [], reason, lang);
    };
    const key = namedRows("equal-groups-2-key");
    expect(said(key, 3, "short", "en")).toBe("Only 4 are left: a box holds 6.");
    expect(said(key, 3, "short", "ru")).toBe("Осталось 4, а в коробке — 6.");
    const box = namedRows("equal-groups-2-box");
    expect(said(box, 4, "short", "en")).toBe("Only 1 is left: a box holds 5.");
    expect(said(box, 4, "short", "ru")).toBe("Осталось 1, а в коробке — 5.");
    expect(said(eggs, 4, "empty", "en")).toBe("Everything is packed.");
    expect(said(eggs, 4, "empty", "ru")).toBe("Всё уже уложено.");
    // Refused before any box, the whole group is left.
    expect(said(key, 0, "short", "en")).toBe("Only 22 are left: a box holds 6.");
  });

  test("take the last box back by the arrow beside pack's button, which is no move", () => {
    const l = laid(eggs, { packed: 2 });
    const undo = targets(l, eggs).find((t) => t.id === "undo") as Target;
    expect(undo).toEqual({ id: "undo", box: l.targets[1]?.box, undo: true });
    expect(tapSaid(undo, eggs, l, [], undefined, "en")).toBe("Boxes packed: 2. In them: 12.");
    expect(tapSaid(undo, eggs, laid(eggs), [], undefined, "en")).toBe(
      "Boxes packed: 0. In them: 0.",
    );
    expect(tapSaid(undo, eggs, laid(eggs), [], "no-undo", "en")).toBe(
      "There is nothing to undo here.",
    );
    expect(tapSaid(undo, eggs, laid(eggs), [], "no-undo", "ru")).toBe("Здесь отменять нечего.");
  });

  test("leave the options of a scene that deals or packs to the lesson's marks", () => {
    for (const [name, ids] of [
      ["equal-groups-2-key", ["pack", "undo"]],
      ["equal-groups-2-fork", ["deal"]],
    ] as const) {
      const scene = namedRows(name);
      const l = laid(scene);
      expect(l.options).toHaveLength(4);
      expect(targets(l, scene).map((t) => t.id)).toEqual(ids);
      expect(l.targets.map((t) => t.id)).toEqual(ids);
    }
    const riddle = namedRows("equal-groups-2-riddle");
    expect(targets(laid(riddle), riddle)).toHaveLength(4);
  });
});

describe("the room of the line under the panel", () => {
  test.each(["en", "ru"] as const)(
    "holds why the rules refuse any tap, on every vector's state, in %s",
    { timeout: 60_000 },
    (lang) => {
      const heard = new Set<string>();
      for (const { file, scene, states } of [...vectors, ...rowVectors]) {
        const room = refusalWords(scene, lang);
        const longest = Math.max(0, ...room.map((words) => words.length));
        for (const state of states) {
          const l = laid(scene, state);
          const picks = targets(l, scene).flatMap((t) => (t.pick === undefined ? [] : [t.pick]));
          for (const picked of [null, ...picks]) {
            for (const target of targets(l, scene, picked)) {
              if (target.move === undefined) continue;
              const taken = bars.play(scene, state, target.move, { version: 0, seed: "0" });
              if (taken.ok) continue;
              heard.add(taken.reason);
              const words = tapSaid(target, scene, l, [], taken.reason, lang);
              expect(words.length, `${file}: ${words}`).toBeLessThanOrEqual(longest);
            }
          }
        }
      }
      expect([...heard]).toEqual(expect.arrayContaining(["crossing", "too-many"]));
    },
  );
});
