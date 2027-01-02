// A river whose riders are told by their minutes: what stands under each, the log's minutes and
// their sum, two ways told, and the quickest plan from where all stand.
import { describe, expect, test } from "vitest";
import type { Move } from "../../kinds/moves/kind.ts";
import { movedSaid } from "./gesture.ts";
import { layout } from "./layout.ts";
import { laid } from "./own.fixture.ts";
import { answerShown, nextShown, toldLesson } from "./showings.ts";
import { noSolver, PANEL, river, sceneOf, seenOf } from "./vectors.fixture.ts";

const key = river("pouring-6-key");
const ways = river("pouring-6-fork-ways");
const over = (...who: string[]): Move => ({
  cross: Object.fromEntries(who.map((id) => [id, 1])),
});
const path = (at: ReturnType<typeof answerShown>) =>
  typeof at === "string" ? at : at.answer?.path.map(({ move }) => move);

describe("the log", () => {
  test("writes how long each crossing took and how long all did", () => {
    const at = laid(seenOf(key, [over("mia", "dog"), over("mia")]));
    expect(at.texts("tag")).toEqual(["2 min", "4 min", "9 min", "12 min"]);
    expect(at.texts("num")).toEqual(["0", "12", "12", "2", "14"]);
    expect([at.look("log.2.minutes"), at.look("log.2.sum"), at.look("log.0.minutes")]).toEqual([
      ...["2", "14", ""],
    ]);
    expect(at.parts.get("log.2.sum")?.label).toBe("line 2, in all");
    expect(at.parts.get("rider-dog-1")?.label).toContain("12 min");
    expect(laid(seenOf(key), { lang: "ru" }).texts("log-head")).toEqual([
      ...["№", "лодка", "минут", "всего", "начало"].slice(0, 4),
    ]);
  });

  test("says of no line that the log has it already, for the minutes never come again", () => {
    const back = seenOf(key, [over("mia", "dog"), over("mia", "dog")]);
    const { l, items, parts } = laid(back);
    expect(items.filter((item) => "look" in item && item.look === "row-same")).toEqual([]);
    const said = movedSaid(back, l.logs[0] as never, [...parts.values()], "en");
    expect(said.seen).toBe(false);
  });

  test("counts nothing for a boat that comes back alone", () => {
    const at = laid(seenOf(ways, [{ lay: "alone" }]));
    expect(at.texts("num")).toEqual(["0", "0", "7", "7", "0", "7", "9", "16"]);
    expect(at.texts("alone")).toEqual(["nobody"]);
    expect(at.texts("log-head")).toEqual(expect.arrayContaining(["min", "all"]));
  });

  test("keeps within a phone's sheet and an iPad's", () => {
    expect(layout(key, PANEL).height).toBeLessThanOrEqual(350);
    expect(layout(ways, PANEL).height).toBeLessThanOrEqual(350);
    expect([layout(key, 640).height <= 510, layout(ways, 640).height <= 470]).toEqual([true, true]);
  });
});

describe("the quickest plan", () => {
  test("is shown with its sum ringed as long as the crossings made are its own", () => {
    const start = seenOf(key);
    const showing = answerShown(start, noSolver);
    expect(path(showing)).toHaveLength(5);
    const at = laid(start, { showing: showing as never });
    expect(at.texts("answer").at(-1)).toBe("26");
    expect(at.answers()).toEqual(["log.4.sum"]);
    const later = seenOf(key, [over("mia", "leo"), over("leo")]);
    const left = laid(later, { showing: answerShown(later, noSolver) as never });
    expect(left.texts("answer").at(-1)).toBe("26");
    // Once the slowest went with the quickest no way comes to the fewest minutes any more.
    for (const shown of [answerShown, nextShown]) {
      expect(shown(seenOf(key, [over("mia", "dog")]), noSolver)).toBe("other-way");
    }
  });

  test("leads a lesson's next tap too", () => {
    const view = { ...seenOf(key), lesson: { solver: { best: [] } } as never };
    expect(toldLesson(view)?.solver?.best).toHaveLength(5);
    const off = { ...seenOf(key, [over("mia", "dog")]), lesson: view.lesson };
    expect(toldLesson(off)?.solver?.best).toEqual([]);
  });
});

test("the litres a jug can hold are shown by the way to them where the scene only asks", () => {
  const jugs = [
    { id: "small", capacity: 3 },
    { id: "big", capacity: 5 },
  ];
  const seen = seenOf(sceneOf({ jugs, tap: true, goal: { comes: { among: [4, 6] } } }));
  const showing = answerShown(seen, noSolver);
  expect(path(showing)).toHaveLength(6);
  expect(typeof showing === "string" ? "" : showing.answer?.path.at(-1)?.state.holds).toEqual({
    small: 3,
    big: 4,
  });
});
