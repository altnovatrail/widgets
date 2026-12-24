// A coin as it is drawn: a disc with its number, larger for 10 and 20, within its square; a hidden
// coin's "?" in the asked thing's ring; a coin taken an empty ring of its size; and every look a
// coin names painted in either theme by the shared look of a thing.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { type Coin, HIDDEN, maxCoin } from "../../kinds/tree/coins.ts";
import { bounds, VIEW } from "../line/shapes.ts";
import { coinFigures, coinRadius, guessedFigures } from "./coins.ts";

/** Coins of one, two and three figures, the widest numbers among them. */
const coinValues = [1, 2, 5, 7, 10, 35, 90, 100, 444, 888, maxCoin];
const every: readonly Coin[] = [...coinValues, HIDDEN];

describe("a coin", () => {
  test("is a disc of brass with its number, no sign of a currency", () => {
    for (const value of coinValues) {
      const [disc, rim, number] = coinFigures(value);
      expect(disc).toEqual({ el: "circle", look: "coin", cx: 50, cy: 50, r: coinRadius(value) });
      expect(rim?.look).toBe("coin-rim");
      expect(number?.el === "text" && [number.look, number.text]).toEqual([
        "coin-value",
        String(value),
      ]);
    }
  });

  test("of 10 or more is larger than the others", () => {
    expect([1, 5, 9].map(coinRadius)).toEqual([40, 40, 40]);
    expect([10, 35, 100, maxCoin].map(coinRadius)).toEqual([48, 48, 48, 48]);
    expect(coinRadius(HIDDEN)).toBe(40);
  });

  test("hidden is a ? in the dashed violet ring of an asked thing", () => {
    expect(coinFigures(HIDDEN).map((f) => f.look)).toEqual(["asked", "asked-sign"]);
    const sign = coinFigures(HIDDEN)[1];
    expect(sign?.el === "text" && sign.text).toBe("?");
  });

  test("hidden with a value tried on it shows the value in violet in the hidden coin's ring", () => {
    for (const value of coinValues) {
      const [ring, number] = guessedFigures(value);
      expect(ring).toEqual({ el: "circle", look: "asked", cx: 50, cy: 50, r: coinRadius(HIDDEN) });
      expect(number?.el === "text" && [number.look, number.text]).toEqual([
        "asked-sign",
        String(value),
      ]);
      const b = bounds(number as NonNullable<typeof number>);
      expect(b.x1 - 50, `${value}`).toBeLessThan(coinRadius(HIDDEN));
    }
  });

  test("taken leaves an empty ring of its size in its holder", () => {
    for (const value of every)
      expect(coinFigures(value, true)).toEqual([
        { el: "circle", look: "empty", cx: 50, cy: 50, r: coinRadius(value) },
      ]);
  });

  test("lies within its square, its number within its rim", () => {
    for (const value of every)
      for (const taken of [false, true])
        for (const f of coinFigures(value, taken)) {
          const b = bounds(f);
          expect([b.x0 >= 0, b.y0 >= 0, b.x1 <= VIEW, b.y1 <= VIEW], `${value}`).toEqual([
            true,
            true,
            true,
            true,
          ]);
          if (f.el === "text") expect(b.x1 - 50, `${value}`).toBeLessThan(coinRadius(value) - 7);
        }
  });

  test("has every look it names painted in either theme by the look of a thing", () => {
    const css = readFileSync(new URL("../things.css", import.meta.url), "utf8");
    const [light, dark] = css.split(':root[data-theme="dark"]');
    for (const value of every)
      for (const taken of [false, true])
        for (const f of coinFigures(value, taken))
          expect(css, f.look).toContain(`.thing .${f.look} {`);
    for (const token of ["--thing-coin:", "--thing-coin-edge:", "--thing-coin-value:"]) {
      expect(light, token).toContain(token);
      expect(dark, token).toContain(token);
    }
  });
});
