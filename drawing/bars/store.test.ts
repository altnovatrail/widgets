// The panel of a store that is refilled of bars in Node, beside what the panels of grade 6 keep alike:
// what comes in laid off the end of each story until the two stores are one; the last story, those set
// apart and the days the others take the store in; a time supposed and what it leaves; and a store
// told with no story.
import { describe, expect, test } from "vitest";
import type { StoreScene, StoreState } from "../../kinds/bars/store.ts";
import { type StoreLayout, storeLayout } from "./store.ts";
import { storePanel } from "./storeShown.ts";
import { namedStore } from "./vectors.fixture.ts";

type Lang = "en" | "ru";
const laid = (scene: StoreScene, state: StoreState, lang: Lang = "en", hidden: string[] = []) =>
  storeLayout(scene, state, 288, { lang, hidden });
const looks = (l: StoreLayout, scene: StoreScene, lang: Lang = "en") =>
  new Map(
    storePanel
      .reported({ ...l, scene }, scene, undefined, lang)
      .map(({ id, label, look }) => [id, `${label} | ${look}`]),
  );
const drawn = (l: StoreLayout, scene: StoreScene, look: string) =>
  storePanel.figures({ ...l, scene }, undefined).filter((one) => one.drawn.look === look);

const key = namedStore("work-rate-6-key");
const fork = namedStore("work-rate-6-fork");
const plain = namedStore("store-plain");
const minutes = namedStore("store-minutes");

describe("the panel of a store that is refilled", () => {
  test("lays what comes in off the end of each story, and a line where the stores are one", () => {
    const start = laid(key, {});
    expect(start.stories.map(({ taken }) => taken?.text)).toEqual(["48", "36"]);
    expect([start.even, start.last?.pieces]).toEqual([null, null]);
    expect(looks(start, key).get("story-1")).toBe("story 1: Pumps: 6, hours: 8 | ");
    const two = laid(key, { growth: 2 });
    expect(two.stories.map(({ store }) => store?.n)).toEqual([32, 28]);
    expect(looks(two, key).get("story-1")).toMatch(/the stores are not alike$/);
    const three = laid(key, { growth: 3 });
    expect(three.stories.map(({ store }) => store?.n)).toEqual([24, 24]);
    expect(three.stories.map(({ pieces }) => pieces.days.length)).toEqual([7, 3]);
    const [one, other] = three.stories.map(({ pieces }) => pieces.store);
    expect(three.even?.x).toBeCloseTo((one?.x ?? 0) + (one?.width ?? 0));
    expect(other?.width).toBeCloseTo(one?.width ?? 0);
    expect(drawn(three, key, "plan-even")).toHaveLength(2);
    expect(looks(three, key).get("story-2")).toMatch(/one store in both stories$/);
  });

  test("gives the store to those not set apart, a bite a day once the rest take what comes in", () => {
    const few = laid(key, { growth: 3, apart: 2 });
    expect(few.last?.tokens.filter(({ apart }) => apart)).toHaveLength(2);
    expect(few.last?.pieces?.days).toEqual([]);
    const all = laid(key, { growth: 3, apart: 3 });
    expect(all.last?.pieces?.days).toHaveLength(2);
    expect(looks(all, key).get("last")).toMatch(/\| set apart: 3, take the store: 8$/);
    expect(all.last?.title.text).toBe("Pumps: 11, hours:");
  });

  test("keeps every taker of the last story in the panel, apart, as many as there are", () => {
    for (const width of [288, 640]) {
      for (let who = 1; who <= 30; who++) {
        const { last } = storeLayout({ ...plain, who }, {}, width, { lang: "en" });
        const boxes = last?.tokens.map(({ box }) => box) ?? [];
        expect(boxes).toHaveLength(who);
        for (const [i, { x, width: wide }] of boxes.entries()) {
          expect(x + wide, `${who} at ${width}`).toBeLessThanOrEqual(width - 5);
          expect(x - (boxes[i - 1]?.x ?? -wide) - wide).toBeGreaterThanOrEqual(1.5);
        }
      }
    }
  });

  test("lays what a time supposed takes over what there is, the difference ringed", () => {
    const supposed = (asked: number, lang: Lang = "en") =>
      laid(fork, { supposed: { asked }, chosen: null }, lang);
    const answer = fork.answer as number;
    const fits = supposed(answer);
    expect(fits.last?.tried?.broken).toBeNull();
    expect(looks(fits, fork).get("last")).toMatch(/taken (\d+), there are \1$/);
    const short = supposed(answer - 1);
    const long = supposed(answer + 1, "ru");
    for (const l of [short, long]) {
      expect(drawn(l, fork, "strip-broken")).toHaveLength(1);
      expect(drawn(l, fork, "plan-apart")).toHaveLength(1);
      expect(l.last?.tokens).toEqual([]);
    }
    const tried = (l: StoreLayout) => l.last?.tried as NonNullable<LaidTried>;
    expect(tried(short).takes).toBeLessThan(tried(short).there);
    expect(tried(long).takes).toBeGreaterThan(tried(long).there);
    expect(looks(long, fork, "ru").get("last")).toMatch(/взяли \d+, а есть \d+: не сходится$/);
  });

  test("tells a store of no story by its numbers, each piece of it a cell", () => {
    const l = laid(plain, {});
    expect(l.told.map(({ words, number }) => [words.text, number.text])).toEqual([
      ["At first:", "20"],
      ["New in a day:", "2"],
    ]);
    expect(l.last?.pieces?.days).toHaveLength(19);
    expect(laid(plain, { apart: 2 }).last?.pieces?.days).toHaveLength(3);
    expect(laid(minutes, {}, "ru").told.map(({ words }) => words.text)).toEqual([
      "Новых за минуту:",
    ]);
    expect(l.last?.title.text).toBe("Cows: 7");
  });

  test("leaves the ends of days out where they would run together", () => {
    const l = storeLayout(plain, {}, 90, { lang: "en" });
    expect(l.last?.pieces?.days).toEqual([]);
  });

  test("names the button of each move and what tells it", () => {
    expect(storePanel.tapped({ growth: 1 })).toEqual(["growth-more"]);
    expect(storePanel.tapped({ growth: -1 })).toEqual(["growth-less"]);
    expect(storePanel.tapped({ takers: 1 })).toEqual(["apart-more"]);
    expect(storePanel.tapped({ takers: -1 })).toEqual(["apart-less"]);
    expect(storePanel.tapped({ suppose: { asked: 3 } })).toEqual([]);
    const l = { ...laid(key, {}), scene: key };
    const echoed = storePanel
      .targets(l)
      .slice(0, 4)
      .map((target) => storePanel.echoed(target, l));
    expect(echoed).toEqual(["story-1", "story-1", "last", "last"]);
    expect(storePanel.refusal("no-store", "en")).toMatch(/never end\.$/);
    expect(storePanel.refusals(fork, "en")).toEqual([]);
  });
});

type LaidTried = NonNullable<StoreLayout["last"]>["tried"];
