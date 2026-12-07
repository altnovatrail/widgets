// What a touch means on the panel of bars: each button and each option one tap and one move, in the
// keys' order; in rows a thing chosen by a tap and moved by one on the row it goes to, every target
// a finger's on every vector of rows; the parts a lesson's next tap marks for each move; and what
// the panel says after a tap — what the groups hold and how far the bar is filled, a thing or an
// option as it stands, or why the rules refused it —, in English and in Russian.
import { describe, expect, test } from "vitest";
import { countsOf } from "../../kinds/bars/counts.ts";
import type { Scene } from "../../kinds/bars/kind.ts";
import { movedParts, type Target, tapSaid, targets } from "./gesture.ts";
import { type Layout, TARGET } from "./layout.ts";
import { panelLayout } from "./rows.ts";
import { partsOf } from "./shown.ts";
import { named, namedRows, overlap, PANEL, rowVectors, WIDTHS, within } from "./vectors.fixture.ts";

const laid = (scene: Scene, state: unknown = {}): Layout =>
  panelLayout(scene, PANEL, countsOf(scene, state));

const ducks = (count: number) => ({ counts: { yard: { dog: 1 }, fence: { duck: count } } });

const notebook = named("bars-lesson-notebook");
const fork = named("bars-lesson-fork");

describe("the targets", () => {
  test("are the buttons the scene plays, then the options, each one tap and one move", () => {
    const l = laid(notebook, ducks(0));
    const reach = targets(l, notebook);
    expect(reach.map((t) => t.id)).toEqual(["add-fence-duck", "option-5", "option-7", "option-10"]);
    expect(reach.map((t) => t.id)).toEqual(l.targets.map((t) => t.id));
    expect(reach.map((t) => t.move)).toEqual([
      { add: { to: "fence", thing: "duck", count: 1 } },
      { choose: "5" },
      { choose: "7" },
      { choose: "10" },
    ]);
    for (const [i, t] of reach.entries()) expect(t.box).toEqual(l.targets[i]?.box);
  });

  test("grow one head at a tap of «+2»", () => {
    expect(targets(laid(fork), fork).map((t) => [t.id, t.move])).toEqual([
      ["grow-fence", { grow: { in: "fence", count: 1 } }],
    ]);
  });

  test("leave out the button whose room the key keeps but does not play", () => {
    expect(
      targets(laid(named("bars-lesson-key")), named("bars-lesson-key")).map((t) => t.id),
    ).toEqual(["option-5", "option-7", "option-10"]);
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
    expect(movedParts({ move: { choose: "5" } })).toEqual(["option-5"]);
    expect(movedParts({ move: { move: { from: "a", to: "b", count: 1 } } })).toEqual(["a", "b"]);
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
    expect(said(notebook, ducks(5), addDuck)).toBe("Fence, things: 5. Filled: 14 of 14.");
    expect(said(notebook, ducks(6), addDuck, undefined, "ru")).toBe(
      "Забор, вещей: 6. Заполнено: 16 из 14.",
    );
    const twoCats = { counts: { fence: { cat: 2, hen: 4 } } };
    expect(said(fork, twoCats, growHead)).toBe("Fence, grown: 2. Filled: 16 of 16.");
    expect(said(fork, twoCats, growHead, undefined, "ru")).toBe(
      "Забор, выросло: 2. Заполнено: 16 из 16.",
    );
  });

  test("is what the group holds alone where the bar is kept plain", () => {
    const field = named("legs-and-ears-cows-behind-fence");
    const addCow = targets(laid(field), field)[0] as Target;
    expect(said(field, { counts: { field: { cow: 2 } } }, addCow)).toBe("Field, things: 2.");
  });

  test("is the option as it stands after a choice", () => {
    const five = targets(laid(notebook), notebook)[1] as Target;
    expect(said(notebook, { ...ducks(0), chosen: "5" }, five)).toBe("5, chosen");
    expect(said(notebook, { ...ducks(0), chosen: null }, five)).toBe("5");
  });

  test("is why the rules refused it", () => {
    expect(said(notebook, ducks(0), addDuck, "too-many")).toBe(
      "Twenty things are as many as the panel holds.",
    );
    expect(said(fork, {}, growHead, "no-heads", "ru")).toBe("Все головы уже выросли.");
    expect(said(fork, {}, growHead, "not-in-scene")).toBe("That tap is not allowed.");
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

  test("is nothing of a group the scene lacks", () => {
    const stray: Target = { ...addDuck, move: { add: { to: "pond", thing: "duck", count: 1 } } };
    expect(said(notebook, ducks(0), stray)).toBe("");
  });
});
