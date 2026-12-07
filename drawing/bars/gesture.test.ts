// What a touch means on the panel of bars: each button and each option one tap and one move, in the
// keys' order; the part a lesson's next tap marks for each move; and what the panel says after a
// tap — what a group holds and how far the bar is filled, an option as it stands, or why the rules
// refused it —, in English and in Russian.
import { describe, expect, test } from "vitest";
import { countsOf } from "../../kinds/bars/counts.ts";
import type { Scene } from "../../kinds/bars/kind.ts";
import { movedParts, type Target, tapSaid, targets } from "./gesture.ts";
import { type Layout, layout } from "./layout.ts";
import { partsOf } from "./shown.ts";
import { named, PANEL } from "./vectors.fixture.ts";

const laid = (scene: Scene, state: unknown = {}): Layout =>
  layout(scene, PANEL, countsOf(scene, state));

const ducks = (count: number) => ({ counts: { yard: { dog: 1 }, fence: { duck: count } } });

const notebook = named("bars-lesson-notebook");
const fork = named("bars-lesson-fork");

describe("the targets", () => {
  test("are the buttons the scene plays, then the options, each one tap and one move", () => {
    const l = laid(notebook, ducks(0));
    const reach = targets(l);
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
    expect(targets(laid(fork)).map((t) => [t.id, t.move])).toEqual([
      ["grow-fence", { grow: { in: "fence", count: 1 } }],
    ]);
  });

  test("leave out the button whose room the key keeps but does not play", () => {
    expect(targets(laid(named("bars-lesson-key"))).map((t) => t.id)).toEqual([
      "option-5",
      "option-7",
      "option-10",
    ]);
  });
});

describe("the part a move's taps land on", () => {
  test("is its button or its option, and none for a move between rows", () => {
    expect(movedParts({ move: { add: { to: "fence", thing: "duck", count: 3 } } })).toEqual([
      "add-fence-duck",
    ]);
    expect(movedParts({ move: { grow: { in: "fence", count: 2 } } })).toEqual(["grow-fence"]);
    expect(movedParts({ move: { choose: "5" } })).toEqual(["option-5"]);
    expect(movedParts({ move: { move: { from: "a", to: "b", count: 1 } } })).toEqual([]);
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
  const addDuck = targets(laid(notebook, ducks(0)))[0] as Target;
  const growHead = targets(laid(fork))[0] as Target;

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
    const addCow = targets(laid(field))[0] as Target;
    expect(said(field, { counts: { field: { cow: 2 } } }, addCow)).toBe("Field, things: 2.");
  });

  test("is the option as it stands after a choice", () => {
    const five = targets(laid(notebook))[1] as Target;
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

  test("is nothing of a group the scene lacks", () => {
    const stray: Target = { ...addDuck, move: { add: { to: "pond", thing: "duck", count: 1 } } };
    expect(said(notebook, ducks(0), stray)).toBe("");
  });
});
