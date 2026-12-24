// What the bar of line says of a tap, and that the words it keeps room for hold everything a tap on
// any scene vector may bring, in either language: the stage then lies where it lies from the start,
// whatever is said.
import { describe, expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import type { State } from "../../kinds/line/line.ts";
import { PANEL, readBy, vectorsOf } from "../vectors.fixture.ts";
import { barRoom, refusedSaid, tapSaid } from "./barWords.ts";
import { jumpMove, tapItem } from "./gesture.ts";
import { barUnder, pastPlaces, picture } from "./picture.ts";
import type { Language } from "./text.ts";
import { wordsWidth } from "./words.ts";

const vectors = vectorsOf(new URL("../../kinds/line/vectors/", import.meta.url), line);
const scene = (input: unknown) => readBy(line, input);
const LANGS: readonly Language[] = ["en", "ru"];

const gears = (turn: boolean) =>
  scene({
    line: { places: 7, first: 1, gears: { driver: 1, way: "clockwise" } },
    operations: turn ? { turn: {} } : {},
  });

describe("the words of a tap", () => {
  const said = (index: number, picked: number | undefined, lang: Language = "en") => {
    const shown = picture(gears(true), { posts: [], turns: {} } as State);
    return tapSaid(shown, tapItem(shown, index, picked), lang);
  };

  test("a gear chosen asks its way, let go says nothing, and a way with none chosen asks a gear", () => {
    expect(said(6, undefined)).toBe("Gear 7. Now tap the way it turns.");
    expect(said(6, undefined, "ru")).toBe("Шестерня 7. Теперь нажмите, как она крутится.");
    expect(said(6, 7)).toBe("");
    expect(said(7, undefined)).toBe("Tap a gear first, then the way it turns.");
  });

  test("a move alone leaves the bar's words to the rules, a refusal in a gear's words", () => {
    const post = picture(scene({ line: { places: 5 }, operations: { post: {} } }), { posts: [] });
    expect(tapSaid(post, tapItem(post, 2, undefined), "en")).toBeUndefined();
    expect(refusedSaid(post, "taken", "en")).toBe("A post stands there already.");
    const shown = picture(gears(true), { posts: [], turns: {} } as State);
    expect(refusedSaid(shown, "given", "en")).toBe("The way this gear turns is given.");
  });
});

describe("the room the bar keeps", () => {
  test("is a gear's words where the learner marks ways, none where the line is only looked at", () => {
    expect(barRoom(gears(true), "en")).toEqual([
      "The way this gear turns is given.",
      "Gear 1. Now tap the way it turns.",
      "Tap a gear first, then the way it turns.",
    ]);
    expect(barRoom(gears(false), "en")).toEqual([]);
  });

  test.each(LANGS)(
    "is as wide on a queue only passed in as on the line its names filled before, in %s",
    (lang) => {
      const widest = (name: string) => {
        const found = vectors.find((v) => v.file === `ordering-3-${name}.json`);
        if (found === undefined) throw new Error(`no vector ${name}`);
        return Math.max(...barRoom(found.scene, lang).map((words) => wordsWidth(words, 1)));
      };
      expect(widest("box-pass")).toBe(widest("box"));
    },
  );

  test("is none under a log a finger saws, whose line has a room of its own", () => {
    const log = scene({ line: { places: 5, body: "log" }, operations: { cut: {} } });
    expect(barRoom(log, "en")).toEqual([]);
  });

  test.each(LANGS)(
    "holds every word a tap may bring, on every scene vector and state, in %s",
    { timeout: 60_000 },
    (lang) => {
      let heard = 0;
      for (const { file, scene: s, states } of vectors) {
        const room = barRoom(s, lang);
        const widest = Math.max(0, ...room.map((words) => wordsWidth(words, 1)));
        for (const state of states.slice(0, 12)) {
          const shown = picture(s, state);
          if (shown.line.body !== null && shown.cut) continue;
          // A supposition a fork lays adds to a place's label; its step takes no tap of the bar's.
          if (Object.keys(state).some((member) => member.startsWith("supposed"))) continue;
          const places = Array.from({ length: shown.line.places }, (_, i) => shown.line.first + i);
          const taps = [undefined, ...places].flatMap((picked) =>
            Array.from({ length: shown.line.places + pastPlaces(shown) }, (_, i) =>
              tapItem(shown, i, picked),
            ),
          );
          const jumps =
            shown.jumper === undefined
              ? []
              : [jumpMove("forward"), ...(shown.jumper.back ? [jumpMove("back")] : [])];
          const refused = [
            ...taps.flatMap(({ move }) => (move === undefined ? [] : [move])),
            ...jumps,
          ].map((move) => {
            const taken = line.play(s, state, move, { version: 0, seed: "0" });
            return taken.ok ? "" : refusedSaid(shown, taken.reason, lang);
          });
          const all = new Set([...taps.map((tap) => tapSaid(shown, tap, lang) ?? ""), ...refused]);
          all.delete("");
          if (barUnder(shown)) {
            expect([...all], file).toEqual([]);
            continue;
          }
          for (const words of all) {
            heard++;
            expect(wordsWidth(words, 1), `${file}: ${words}`).toBeLessThanOrEqual(widest);
          }
        }
      }
      expect(heard).toBeGreaterThan(500);
    },
  );

  test("is the scene's alone: no state and no width asks it, so no move changes it", () => {
    const row = vectors.find((v) => v.file === "alternation-lemons-pears-row.json");
    if (row === undefined) throw new Error("no such vector");
    const room = barRoom(row.scene, "en");
    const picked = room.filter((words) => words.endsWith(". Now tap a thing among the options."));
    // Empty, the "?" and each thing of the options, one line of words for each.
    expect(picked).toHaveLength(2 + row.scene.line.box.length);
    expect(room).toContain("Tap a place first, then a thing among the options.");
    // On a phone's panel, the bar's sides off, one line of the words does not hold them.
    expect(Math.max(...room.map((words) => wordsWidth(words, 14.4)))).toBeGreaterThan(PANEL - 20);
  });
});
