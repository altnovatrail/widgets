// The panel of pieces that double of bars in Node, beside what the panels of grade 6 keep alike: the
// pieces to no scale but each in the order of its size; the helper's place, the pieces closed into one
// with the helper's end under strokes; a sum supposed and what it rings; parts of one whole as
// fractions; and the refusals with their two numbers.
import { describe, expect, test } from "vitest";
import { closedOf, type DoublingScene, type DoublingState } from "../../kinds/bars/doubling.ts";
import { bars } from "../../kinds/bars/index.ts";
import { type DoublingLayout, doublingLayout } from "./doubling.ts";
import { doublingPanel } from "./doublingShown.ts";
import { namedDoubling } from "./vectors.fixture.ts";

const laid = (scene: DoublingScene, state: DoublingState, hidden: string[] = []) =>
  doublingLayout(scene, state, 288, { lang: "en", hidden });
const looks = (l: DoublingLayout, scene: DoublingScene, lang: "en" | "ru" = "en") =>
  new Map(
    doublingPanel
      .reported({ ...l, scene }, scene, undefined, lang)
      .map(({ id, label, look }) => [id, `${label} | ${look}`]),
  );
const drawn = (l: DoublingLayout, scene: DoublingScene, look: string) =>
  doublingPanel.figures({ ...l, scene }, undefined).filter((one) => one.drawn.look === look);

const key = namedDoubling("clever-counting-6-key");
const fork = namedDoubling("clever-counting-6-fork");
const parts = namedDoubling("clever-counting-6-own-parts");

describe("the panel of pieces that double", () => {
  test("lays each piece wider than the one before, with its number, before the helper's place", () => {
    const l = laid(key, {});
    expect(l.pieces.map(({ text }) => text)).toEqual(["5", "10", "20", "40", "80", "160"]);
    const wide = l.pieces.map(({ box }) => box.width);
    for (const [i, one] of wide.slice(1).entries()) {
      expect(one).toBeGreaterThanOrEqual(wide[i] as number);
    }
    expect(l.helper?.text).toBeNull();
    expect(drawn(l, key, "strip-gone")).toHaveLength(1);
    expect(looks(l, key).get("helper")).toBe("the helper in front | none");
    const put = laid(key, { helper: 10 });
    expect(put.helper?.text).toBe("10");
    expect(drawn(put, key, "strip-gone")).toHaveLength(0);
    expect(put.cards.filter(({ on }) => on).map(({ n }) => n)).toEqual([10]);
    expect(looks(put, key).get("help-10")).toBe("put 10 in front as a helper | stands now");
  });

  test("closes the pieces from the left, the helper's end under strokes, and lets go of their buttons", () => {
    const two = laid(key, { helper: 5, closed: 2 });
    expect(two.pieces.map(({ text }) => text)).toEqual(["20", "20", "40", "80", "160"]);
    expect(two.pieces[0]?.helper).not.toBeNull();
    expect(two.helper).toBeNull();
    expect(two.joints.map(({ at }) => at)).toEqual([3, 4, 5, 6]);
    expect(looks(two, key).get("piece-2")).toBe(
      "the helper and the first pieces closed into one: 2 | 20",
    );
    const all = laid(key, { helper: 5, closed: 6 });
    expect(all.pieces.map(({ text }) => text)).toEqual(["320"]);
    expect(all.strip.width).toBeCloseTo(all.pieces[0]?.box.width as number);
    // Where the one piece is asked it keeps its number to itself.
    const asks = { ...key, goal: "piece" } as const;
    const quiet = laid(asks, { helper: 5, closed: 6 });
    expect(quiet.pieces[0]?.text).toBe("?");
    expect(looks(quiet, asks).get("piece-6")).toMatch(/\| asked$/);
  });

  test("rings what a sum supposed leaves: the helper, two that are not alike, or all", () => {
    const supposed = (asked: number) => laid(fork, { supposed: { asked }, chosen: null });
    expect(supposed(186).broken).toBeNull();
    const left = supposed(192);
    expect(left.broken?.is).toBe("left-in");
    expect(looks(left, fork).get("piece-5")).toMatch(/\| 192, the helper is left in the sum$/);
    const apart = supposed(190);
    expect(apart.broken?.is).toBe("apart");
    expect(looks(apart, fork).get("helper")).toBe(
      "the helper in front | 2, not alike, they do not close",
    );
    expect(looks(apart, fork).get("piece-1")).toMatch(/they do not close$/);
    const past = supposed(300);
    expect(past.broken).toEqual({ box: past.strip, is: "past" });
    expect(looks(past, fork).get("piece-3")).toMatch(/more than the one piece$/);
    for (const one of [left, apart, past]) {
      expect(drawn(one, fork, "strip-broken")).toHaveLength(1);
      expect(one.asked).not.toBeNull();
    }
  });

  test("lays buttons by what the rules take after a sum supposed", () => {
    const start = { helper: 5, closed: 2, chosen: null };
    const played = bars.play(
      { ...key, suppose: true },
      start,
      { suppose: { asked: 315 } },
      { version: 0, seed: "0" },
    );
    if (!played.ok) throw new Error(played.reason);
    const scene = { ...key, suppose: true };
    expect(closedOf(scene, played.state)).toBe(0);
    expect(laid(scene, played.state as DoublingState).joints.map(({ at }) => at)).toEqual([
      ...[1, 2, 3, 4, 5, 6],
    ]);
    // The helper let go is put by one tap, not taken back.
    const again = bars.play(scene, played.state, { help: 5 }, { version: 0, seed: "0" });
    expect(again).toMatchObject({ ok: true, state: { helper: 5, closed: 0 } });
  });

  test("writes the parts of one whole as fractions, closed into twice the last", () => {
    const l = laid(parts, {});
    expect(l.pieces.map(({ text }) => text)).toEqual([
      ...["1/64", "1/32", "1/16", "1/8", "1/4", "1/2"],
    ]);
    expect(l.cards.map(({ text }) => text)).toEqual(["1/64", "1/32"]);
    expect(laid(parts, { helper: 1, closed: 6 }).pieces.map(({ text }) => text)).toEqual(["1"]);
  });

  test("says which two are not alike, and keeps the line for the longest two", () => {
    expect(doublingPanel.refusal("not-alike-1-5", "en", key)).toBe(
      "1 and 5 are not alike, so they do not close.",
    );
    expect(doublingPanel.refusal("not-alike-1-2", "ru", parts)).toBe(
      "1/64 и 1/32 не одинаковы и не соединяются.",
    );
    expect(doublingPanel.refusal("not-alike-1-5", "en")).toBe("That tap is not allowed.");
    expect(doublingPanel.refusals(key, "en")).toEqual([
      "First put a helper in front.",
      "There is nothing to undo here.",
      "160 and 160 are not alike, so they do not close.",
    ]);
    expect(doublingPanel.refusals(fork, "en")).toEqual([]);
  });

  test("names the tap of each move, and none for a sum supposed", () => {
    expect(doublingPanel.tapped({ help: 5 })).toEqual(["help-5"]);
    expect(doublingPanel.tapped({ close: 2 })).toEqual(["close-2"]);
    expect(doublingPanel.tapped({ choose: "315" })).toEqual(["option-315"]);
    expect(doublingPanel.tapped({ suppose: { asked: 315 } })).toEqual([]);
  });

  test("with every number hidden keeps no room for them at its foot", () => {
    const scene = { ...key, goal: null, options: null };
    const all = ["help-1", "help-5", "help-10"];
    const closes = Array.from({ length: 6 }, (_, i) => `close-${i + 1}`);
    const bare = laid(scene, {}, [...all, ...closes]);
    expect([bare.cards, bare.putWords, bare.joints]).toEqual([[], null, []]);
    expect(bare.height).toBeLessThan(laid(scene, {}, all).height);
  });
});
