// What the drawing lays of a row counted from its ends, of what each cut or gap takes, and of a
// queue changed by swaps: the places numbered from the back or not at all, and their labels; the
// total and its unit on the bar, beside what each takes; a tap on a name and then another as a swap,
// by the forms the scene plays; and the parts a swap acts on.
import { describe, expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import type { Move, Scene } from "../../kinds/line/kind.ts";
import type { State } from "../../kinds/line/line.ts";
import { canChange, changeMove, changeOnPlace, joinPlace, plays } from "./change.ts";
import { labels, layout, shownNumber } from "./layout.ts";
import { counterText, eachText, picture, placeLabel } from "./picture.ts";
import { moveParts } from "./showing.ts";
import { text } from "./text.ts";

const read = (input: unknown): Scene => {
  const r = line.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const played = (s: Scene, state: State, move: Move) => {
  const taken = line.play(s, state, move, { version: 0, seed: "0" });
  if (!taken.ok) throw new Error(taken.reason);
  return taken.state;
};

const row = (numbers?: string, more: object = {}) =>
  read({
    line: { places: 12, first: 1, ...(numbers === undefined ? {} : { numbers }), ...more },
    operations: {},
  }).line;

describe("the numbers of the places", () => {
  test("are written from the back, the last 1, thinned as from the front", () => {
    const back = row("back");
    expect(shownNumber(back, 12)).toBe(1);
    expect(shownNumber(back, 1)).toBe(12);
    expect(shownNumber(row(), 5)).toBe(5);
    // Close places thin the numbers: from the back the last and the first are written, as the first
    // and the last from the front.
    const front = labels(row(), 10, 20);
    const fromBack = labels(back, 10, 20);
    expect(fromBack).toEqual([...front].reverse());
    expect(fromBack[11]).toBe(true);
    expect(fromBack[0]).toBe(true);
  });

  test("are none where the line names none, and on a queue of names but where it names them", () => {
    expect(layout(row("none"), 640).labelled.every((l) => !l)).toBe(true);
    const things = { kid: { picture: "boy" }, ivo: { picture: "boy", name: "Ivo" } };
    const holds = ["kid", "ivo", "kid", "kid"];
    const queue = read({ line: { places: 4, first: 1, things, holds }, operations: {} }).line;
    expect(layout(queue, 640).labelled.some(Boolean)).toBe(false);
    const counted = { ...queue, numbers: "back" as const };
    expect(layout(counted, 640).labelled.every(Boolean)).toBe(true);
    // A row in lines numbers no line's end where the line names none.
    const lined = read({
      line: {
        places: 6,
        first: 1,
        numbers: "none",
        things: { red: { bead: "red" } },
        holds: Array(6).fill("red"),
        lines: { each: 3 },
      },
      operations: {},
    }).line;
    expect(layout(lined, 640).labelled.some(Boolean)).toBe(false);
  });

  test("label a place from the back where they are written so", () => {
    const s = read({ line: { places: 7, first: 1, numbers: "back" }, operations: {} });
    expect(placeLabel(picture(s, line.start(s)), 2, "en")).toBe("Place 6 from the back");
    expect(placeLabel(picture(s, line.start(s)), 7, "ru")).toBe("Место 1 с конца");
  });
});

describe("what each cut takes", () => {
  const log = read({
    line: { places: 6, first: 1, each: { cut: 4, unit: "min" } },
    operations: { cut: {} },
  });

  test("is said beside the spacing, and its total grows with each cut, with its unit", () => {
    expect(eachText(log.line.each as NonNullable<typeof log.line.each>, "en")).toBe(
      "Each cut: 4 min",
    );
    const state = played(log, line.start(log), { cut: { at: 3 } });
    const total = picture(log, state).counters.find((c) => c.name === "total");
    expect(total).toEqual({ name: "total", value: 4, unit: "min" });
    expect(counterText(total as NonNullable<typeof total>, "ru")).toEqual({
      name: "Всего",
      value: "4 min",
      asked: "",
    });
  });

  test("is a gap's on a line of posts, with no unit where the line names none", () => {
    const fence = read({
      line: { places: 4, first: 1, posts: [1, 2, 4], each: { gap: 5 } },
      operations: {},
    });
    expect(eachText(fence.line.each as NonNullable<typeof fence.line.each>, "ru")).toBe(
      "Один промежуток: 5",
    );
    const total = picture(fence, line.start(fence)).counters.find((c) => c.name === "total");
    expect(total).toEqual({ name: "total", value: 10 });
    expect(counterText(total as NonNullable<typeof total>, "en").value).toBe("10");
  });

  test("is not counted where the line shows other counters alone", () => {
    const hidden = read({
      line: { places: 6, each: { cut: 4 }, shown: ["cuts"] },
      operations: { cut: {} },
    });
    expect(picture(hidden, line.start(hidden)).counters.map((c) => c.name)).toEqual(["cuts"]);
  });
});

describe("a queue changed by swaps", () => {
  const kids = {
    ann: { picture: "girl", name: "Ann" },
    bo: { picture: "boy", name: "Bo" },
    cy: { picture: "boy", name: "Cy" },
    di: { picture: "girl", name: "Di" },
  };
  const queue = (forms: readonly string[]) =>
    read({
      line: { places: 5, first: 1, things: kids, holds: ["ann", "bo", "cy", "di", null] },
      operations: { change: { forms } },
    });

  test("swaps a name chosen with another tapped, near or far", () => {
    const s = queue(["swaps"]);
    const shown = picture(s, line.start(s));
    expect(shown.queue?.forms).toEqual(["swaps"]);
    expect(changeOnPlace(shown, 4, 1)).toEqual({
      move: changeMove("swaps", ["ann", "di"]),
      picked: null,
    });
    // The one just in front is a swap too where the scene plays no pass.
    expect(changeOnPlace(shown, 2, 3)).toEqual({
      move: changeMove("swaps", ["cy", "bo"]),
      picked: null,
    });
    // No place to join where the scene plays no joining: the empty place lets the name go.
    expect(joinPlace(shown)).toBeUndefined();
    expect(changeOnPlace(shown, 5, 1)).toEqual({ picked: null });
    expect(canChange(shown)).toEqual({ passes: false, swaps: true, leaves: false });
  });

  test("passes the one just in front where the scene plays passes, swaps any other", () => {
    const s = queue(["passes", "swaps"]);
    const shown = picture(s, line.start(s));
    expect(changeOnPlace(shown, 2, 3)).toEqual({ move: changeMove("passes", "cy"), picked: null });
    expect(changeOnPlace(shown, 1, 3)).toEqual({
      move: changeMove("swaps", ["cy", "ann"]),
      picked: null,
    });
    expect(plays(shown, "leaves")).toBe(false);
  });

  test("chooses another name in its stead where the scene plays no swap", () => {
    const s = queue(["passes"]);
    const shown = picture(s, line.start(s));
    expect(changeOnPlace(shown, 4, 1)).toEqual({ picked: 4 });
  });

  test("rings the two places a swap acts on", () => {
    const s = queue(["swaps"]);
    const shown = picture(s, line.start(s));
    const stage = (move: Move) => ({ move, state: line.start(s) });
    expect(moveParts(shown, stage({ change: { swaps: ["bo", "di"] } }))).toEqual(["2", "4"]);
    expect(moveParts(shown, stage({ change: { swaps: ["bo", "ed"] } }))).toEqual([]);
  });

  test("says what a name chosen may do, by the forms the scene plays", () => {
    const all = { passes: true, swaps: true, leaves: true };
    expect(text("en").nameChosen("Bo", all)).toBe(
      "Bo. Tap the one in front to pass, another name to swap, or the button to leave.",
    );
    expect(text("ru").nameChosen("Бо", { passes: false, swaps: true, leaves: false })).toBe(
      "Бо. Нажми на другое имя — обмен.",
    );
  });
});

describe("what a queue of no change by a name says and does", () => {
  const s = read({
    line: {
      places: 4,
      first: 1,
      things: { ann: { picture: "girl", name: "Ann" }, bo: { picture: "boy", name: "Bo" } },
      holds: ["ann", "bo", null, null],
      box: ["ann"],
    },
    operations: { change: { forms: ["joins"] } },
  });

  test("chooses no name where only a joining is played, and says the joining alone", () => {
    const shown = picture(s, line.start(s));
    expect(changeOnPlace(shown, 1, undefined)).toEqual({});
    expect(changeOnPlace(shown, 3, undefined)).toEqual({ picked: 3 });
    expect(text("en").nameChosen("Ann", canChange(shown))).toBe("Ann.");
    expect(text("en").changeKeys(canChange(shown), true)).toMatch(/^Enter on the first empty/);
    expect(text("ru").changeKeys({ passes: false, swaps: true, leaves: true }, false)).toBe(
      "Enter на имени выбирает его; Enter потом на другом имени — обмен местами, кнопка под линией — уход.",
    );
    expect(text("en").nameChosen("Ann", { passes: false, swaps: false, leaves: true })).toBe(
      "Ann. Tap the button to leave.",
    );
  });

  test("numbered from the back, keeps its whole row where a step hides its end", () => {
    const back = read({
      line: {
        places: 5,
        first: 1,
        numbers: "back",
        things: { d: { picture: "duck" } },
        holds: ["d", "d", "d", "d", "d"],
      },
      operations: {},
    });
    expect(picture(back, line.start(back), ["4"]).line.places).toBe(5);
  });
});
