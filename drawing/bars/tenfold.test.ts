// The panel of a point moved of bars in Node, beside what the panels of grade 6 keep alike: ten shares
// or one and ninety-nine more; the shares the number told covers; a number written in each share and
// the long strip's made of it; each number by the language's own point; a number supposed, what the
// strips come to and the ring where it is not the one told; and which share a tap's count lands on.
import { describe, expect, test } from "vitest";
import type { TenfoldScene, TenfoldState } from "../../kinds/bars/tenfold.ts";
import { type TenfoldLayout, tenfoldLayout } from "./tenfold.ts";
import { markPart, tenfoldPanel } from "./tenfoldShown.ts";
import { namedTenfold } from "./vectors.fixture.ts";

type Lang = "en" | "ru";
const laid = (scene: TenfoldScene, state: TenfoldState, lang: Lang = "en", hidden: string[] = []) =>
  tenfoldLayout(scene, state, 288, { lang, hidden });
const shown = (scene: TenfoldScene, lang: Lang, hidden: string[] = []) => ({
  scene,
  lang,
  hidden,
});
const looks = (l: TenfoldLayout, scene: TenfoldScene, lang: Lang = "en") =>
  new Map(
    tenfoldPanel
      .reported({ ...l, ...shown(scene, lang) }, scene, undefined, lang)
      .map(({ id, label, look }) => [id, `${label} | ${look}`]),
  );
const texts = (l: TenfoldLayout, scene: TenfoldScene, lang: Lang, answer?: number) =>
  tenfoldPanel
    .figures(
      { ...l, ...shown(scene, lang) },
      answer === undefined ? undefined : { number: answer, framed: [] },
    )
    .flatMap(({ drawn }) => ("text" in drawn ? [drawn.text] : []));

const key = namedTenfold("decimals-6-key");
const ten = namedTenfold("decimals-6-key-ten");
const fork = namedTenfold("decimals-6-fork");
const two = namedTenfold("tenfold-two-places");
const far = namedTenfold("tenfold-two-supposed");

describe("the panel of a point moved", () => {
  test("lays ten shares as long as the short strip, painted from the end for a difference", () => {
    const l = laid(key, { marked: 9 });
    expect(l.long).toHaveLength(10);
    for (const { box } of l.long) expect(box.width).toBeCloseTo(l.short.box.width);
    expect(l.long.map(({ painted }) => painted)).toEqual([false, ...Array(9).fill(true)]);
    expect(l.short.painted).toBe(false);
    expect(l.marked?.n).toBe(9);
    expect(looks(l, key).get("ten-3")).toBe("share 3 of the long strip | no number yet, painted");
    expect(looks(l, key).get("marked")).toBe("the shares painted | 9");
  });

  test("writes a number in every share and its ten on the strip, by the language's point", () => {
    const l = laid(key, { written: 34 });
    expect(l.long.map(({ text }) => text)).toEqual(Array(10).fill("3.4"));
    expect(l.names.map(({ number }) => number?.text)).toEqual(["3.4", "34"]);
    expect(l.told?.number.text).toBe("30.6");
    expect(texts(laid(key, { written: 34 }, "ru"), key, "ru")).toEqual(
      expect.arrayContaining(["3,4", "34", "30,6", "0,3"]),
    );
    expect(texts(laid(key, {}, "ru"), key, "ru", 34)).toContain("3,4");
    // The options of a number are written by the same rule.
    const pills = (lang: Lang) => laid(ten, {}, lang).options.map(({ option }) => option.label);
    expect([pills("en"), pills("ru")]).toEqual([
      ["34", "30.6", "3.4"],
      ["34", "30,6", "3,4"],
    ]);
    expect(tenfoldPanel.reported({ ...l, ...shown(key, "en") }, key, undefined, "en")).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: "asked", look: "3.4" })]),
    );
  });

  test("lays a hundred shares as one and ninety-nine more, the middle left out", () => {
    const l = laid(two, {});
    expect(l.long.map(({ shares }) => shares)).toEqual([1, 99]);
    expect(l.long[1]?.text).toBe("99 more such shares");
    const dots = tenfoldPanel
      .figures({ ...l, ...shown(two, "en") }, undefined)
      .filter(({ drawn }) => drawn.look === "run");
    expect(dots).toHaveLength(6);
    expect(laid(two, { marked: 101 }).long.every(({ painted }) => painted)).toBe(true);
    // A count of shares is asked on a line of its own, and its options are whole.
    expect(l.asked?.words.text).toBe("Shares in both:");
    expect(l.options.map(({ option }) => option.label)).toEqual(["99", "100", "101"]);
  });

  test("says what a number supposed comes to, and rings it where it is not the one told", () => {
    const wrong = laid(fork, { supposed: { asked: 198 }, chosen: null });
    expect(wrong.names.map(({ number }) => number?.text)).toEqual(["1.98", "19.8"]);
    expect([wrong.comes?.number.text, wrong.comes?.fits]).toEqual(["21.78", false]);
    expect(looks(wrong, fork).get("told")).toBe("Together: | 19.8, Comes to: 21.78, does not fit");
    const right = laid(fork, { supposed: { asked: 180 }, chosen: null }, "ru");
    expect([right.comes?.number.text, right.comes?.fits]).toEqual(["19,8", true]);
    expect(looks(right, fork, "ru").get("told")).toBe("Вместе: | 19,8, Выходит: 19,8");
    const hundred = laid(far, { supposed: { asked: 25 }, chosen: null });
    expect(hundred.names.map(({ number }) => number?.text)).toEqual(["2.5", "250"]);
    expect(hundred.comes?.number.text).toBe("247.5");
    expect(hundred.comes?.fits).toBe(true);
  });

  test("finds the share a count painted lands on, from either end", () => {
    expect(markPart(key, 9)).toBe("ten-2");
    expect(markPart(key, 1)).toBe("ten-10");
    expect(["one", "ten-1", "ten-2"]).toEqual([1, 2, 101].map((mark) => markPart(two, mark)));
    const l = { ...laid(two, {}), ...shown(two, "en") };
    expect(tenfoldPanel.tapped({ mark: 101 }, l)).toEqual(["ten-2"]);
    expect(tenfoldPanel.tapped({ mark: 101 })).toEqual([]);
    expect(tenfoldPanel.tapped({ write: 34 })).toEqual(["number-34"]);
    expect(tenfoldPanel.tapped({ suppose: { asked: 34 } })).toEqual([]);
    const quiet = { ...laid(two, {}, "en", ["marked"]), ...shown(two, "en") };
    const [first] = tenfoldPanel.targets(quiet);
    expect(tenfoldPanel.echoed(first as NonNullable<typeof first>, quiet)).toBe("one");
  });
});
