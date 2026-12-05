// A notebook's letters under a row of things, worked out in Node: the row of letters the layout
// keeps, and the letters of the places that hold a thing with the bars between copies.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import type { State } from "../../kinds/line/line.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { LETTER, layout, lettered, letterRoom, letterSize } from "./layout.ts";
import { lettersLaid } from "./letters.ts";
import { picture } from "./picture.ts";
import { copiesOf } from "./rule.ts";
import { pathOff } from "./showing.ts";

const PHONE_SHEET = 298;

const sceneOf = (input: unknown): Scene => {
  const read = line.read(input);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const vector = (name: string): Scene =>
  sceneOf(
    (
      JSON.parse(
        readFileSync(new URL(`../../kinds/line/vectors/${name}.json`, import.meta.url), "utf8"),
      ) as { scene: unknown }
    ).scene,
  );

const notebook = vector("patterns-key-notebook");
const necklace = vector("patterns-fork");
const filled = (fills: Record<string, string>): State => ({ posts: [], filled: fills });

describe("the row of a notebook's letters", () => {
  test("is kept under the numbers where a thing has a letter or the scene keeps room for it", () => {
    expect(lettered(notebook.line)).toBe(true);
    expect(lettered(vector("patterns-key").line)).toBe(false);
    const l = layout(notebook.line, PHONE_SHEET);
    const size = letterSize(l.thing);
    expect(l.letters).toEqual({ off: l.under + 4 + 12 + LETTER.gap + size / 2, size });
    // Under the places' numbers, and a path's numbers under the letters.
    expect(l.letters?.off ?? 0).toBeGreaterThan(l.numberOff + 6 + LETTER.gap);
    expect(pathOff(l)).toBe(l.numberOff + 15 + letterRoom(l.letters));
    expect(layout(vector("patterns-key").line, PHONE_SHEET).letters).toEqual(l.letters);
    expect(layout(vector("patterns-riddle").line, PHONE_SHEET).letters).toBeUndefined();
    expect(layout(necklace.line, PHONE_SHEET).letters).toBeUndefined();
    expect(letterRoom(undefined)).toBe(0);
  });

  test("writes its letters 16 to 22 px high, by the things' side", () => {
    expect(letterSize(22)).toBe(LETTER.least);
    expect(letterSize(30)).toBe(18);
    expect(letterSize(48)).toBe(LETTER.most);
    expect(layout(notebook.line, PHONE_SHEET).letters?.size).toBe(16);
    expect(layout(notebook.line, PAGE_WIDTH).letters?.size).toBe(22);
  });
});

describe("the letters", () => {
  const laid = (state: State, width = PHONE_SHEET) => {
    const l = layout(notebook.line, width);
    return { l, ...lettersLaid(picture(notebook, state), l, copiesOf(notebook.line)) };
  };

  test("stand under each place that holds a thing, given or filled, none under an empty place", () => {
    const { l, letters } = laid(filled({ "9": "blue", "11": "red" }));
    expect(letters.map((letter) => letter.text).join("")).toBe("RRBRRBRRBR");
    const spot = l.spots[8];
    expect(letters[8]?.at).toEqual({ x: spot?.at.x, y: (spot?.at.y ?? 0) + (l.letters?.off ?? 0) });
  });

  test("are split after each copy of the part where both its neighbours have letters", () => {
    const at = (state: State) => {
      const { l, bars } = laid(state);
      return bars.map((bar) => {
        const i = l.spots.findIndex((spot) => spot.at.x > bar.from.x);
        return `${i}-${i + 1}`;
      });
    };
    expect(at(filled({}))).toEqual(["3-4", "6-7"]);
    expect(at(filled({ "9": "blue", "10": "red" }))).toEqual(["3-4", "6-7", "9-10"]);
    const { l, bars } = laid(filled({}));
    expect((bars[0]?.to.y ?? 0) - (bars[0]?.from.y ?? 0)).toBe(l.letters?.size);
  });

  test("goes on past the last whole copy, where the part begins again", () => {
    const row = sceneOf({
      line: {
        places: 7,
        first: 1,
        things: {
          red: { bead: "red", letter: "R" },
          blue: { bead: "blue", letter: "B" },
        },
        holds: ["red", "blue", "red", "blue", "red", "blue", "red"],
      },
      operations: {},
    });
    const l = layout(row.line, PAGE_WIDTH);
    const { bars } = lettersLaid(picture(row, { posts: [] }), l, copiesOf(row.line));
    expect(bars).toHaveLength(3);
  });

  test("lay nothing with no row of letters, and no bars where the row repeats no part", () => {
    const shown = picture(necklace, { posts: [], filled: {} });
    expect(lettersLaid(shown, layout(necklace.line, PAGE_WIDTH), copiesOf(necklace.line))).toEqual({
      letters: [],
      bars: [],
    });
    const { letters, bars } = lettersLaid(
      picture(notebook, filled({})),
      layout(notebook.line, PAGE_WIDTH),
      null,
    );
    expect(letters).toHaveLength(8);
    expect(bars).toEqual([]);
  });
});
