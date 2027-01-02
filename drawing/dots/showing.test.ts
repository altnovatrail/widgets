// What a state shows on the panel of dots: the pieces shaded, the copies kept with the height the
// panel then asks and the layout grown to it, each part's look in both languages; a state from outside read as the kind reads
// it; and, on every scene vector of lines and paper and every state its sequences reach, every
// part within the panel at the height asked, each ID once, each outline the protocol's.
import { describe, expect, test } from "vitest";
import type { State } from "../../kinds/dots/kind.ts";
import { layout } from "./layout.ts";
import { heldOf, shownParts, sized, stateLaid } from "./showing.ts";
import {
  bandsNamed,
  expectOutlines,
  keyChoosing,
  named,
  PANEL,
  vectors,
  WIDTHS,
  within,
} from "./vectors.fixture.ts";

describe("the key's drawing with its copies and a choice", () => {
  const scene = keyChoosing;
  const l = layout(scene, PANEL);
  const shown = (state: State, lang: "en" | "ru" = "en") => {
    const held = heldOf(scene, state);
    const laid = stateLaid(l, held);
    return { held, laid, parts: shownParts(l, held, laid, lang) };
  };

  test("at its start shades nothing and lays the empty copy alone", () => {
    const { laid, parts } = shown({ picked: [], kept: [], chosen: null });
    expect(laid.shaded).toEqual([]);
    expect(laid.copies?.places.map((place) => place.id)).toEqual(["copy-new"]);
    expect(laid.height).toBe(l.height);
    expect(parts.slice(-2).map((part) => [part.id, part.label, part.look])).toEqual([
      ["copies", "Copies", "kept: 0"],
      ["copy-new", "Empty copy", ""],
    ]);
    expect(parts.filter((part) => part.look !== "").map((part) => part.id)).toEqual(["copies"]);
  });

  test("shades the pieces picked, each its shape, and says so of their parts", () => {
    const { laid, parts } = shown({ picked: [1, 3], kept: [], chosen: 6 });
    expect(laid.shaded).toEqual([
      { el: "path", look: "shaded", d: "M149 6 L105.67 201 L19 201 Z" },
      { el: "path", look: "shaded", d: "M149 6 L279 201 L192.33 201 Z" },
    ]);
    expect(parts.filter((part) => part.look !== "").map((part) => [part.id, part.look])).toEqual([
      ["piece-1", "shaded"],
      ["piece-3", "shaded"],
      ["box-6", "chosen"],
      ["copies", "kept: 0"],
    ]);
    // A piece keeps its outline as a part with a look.
    expect(parts.find((part) => part.id === "piece-3")?.outline).toEqual([l.pieces[2]?.shape]);
  });

  test("lays the six copies of the brief's state and asks a line more of height", () => {
    const { laid, parts } = shown({
      picked: [],
      kept: [[1], [1, 2], [1, 2, 3], [2], [2, 3], [3]],
      chosen: null,
    });
    expect(laid.height).toBe(l.height + 40);
    expect(parts.slice(-8).map((part) => [part.id, part.label, part.look])).toEqual([
      ["copies", "Copies", "kept: 6"],
      ["copy-new", "Empty copy", ""],
      ["copy:1", "Copy: piece 1", ""],
      ["copy:2", "Copy: piece 2", ""],
      ["copy:3", "Copy: piece 3", ""],
      ["copy:1.2", "Copy: pieces 1, 2", ""],
      ["copy:2.3", "Copy: pieces 2, 3", ""],
      ["copy:1.2.3", "Copy: pieces 1, 2, 3", ""],
    ]);
    expect(parts.find((part) => part.id === "copies")?.box).toEqual(laid.copies?.box);
  });

  test("grows the layout to the height its copies take, and back, laid on the grown one alike", () => {
    const six = { picked: [], kept: [[1], [1, 2], [1, 2, 3], [2], [2, 3], [3]], chosen: null };
    const none = { picked: [], kept: [], chosen: null };
    expect(sized(l, scene, none)).toBe(l);
    const grown = sized(l, scene, six);
    expect(grown).toEqual({ ...l, height: l.height + 40 });
    expect(sized(grown, scene, six)).toBe(grown);
    expect(stateLaid(grown, heldOf(scene, six)).height).toBe(grown.height);
    expect(sized(grown, scene, none).height).toBe(l.height);
    const drawing = named("dots-lesson-key");
    const bare = layout(drawing, PANEL);
    expect(sized(bare, drawing, { picked: [1], chosen: null })).toBe(bare);
  });

  test("says it in Russian", () => {
    const { parts } = shown({ picked: [2], kept: [[1], [1, 2]], chosen: 3 }, "ru");
    expect(parts.filter((part) => part.look !== "").map((part) => [part.id, part.look])).toEqual([
      ["piece-2", "закрашен"],
      ["box-3", "выбрано"],
      ["copies", "сохранено: 2"],
    ]);
    expect(parts.slice(-4).map((part) => part.label)).toEqual([
      "Копии",
      "Пустая копия",
      "Копия: кусок 1",
      "Копия: куски 1, 2",
    ]);
  });

  test("reads a state from outside as the kind does: what is no piece, copy or number is none", () => {
    const { held } = shown({
      picked: [3, 9, 1, 1],
      kept: [[2, 1], [7], [1, 2]],
      chosen: 4,
    } as State);
    expect(held).toEqual({
      picked: [1, 3],
      kept: [[1, 2]],
      checked: [],
      laid: [],
      tally: [],
      text: [],
      chosen: null,
      walked: [],
      written: [],
      pushed: [],
      measured: [],
      joined: [],
      drawn: { lines: [], pencil: null },
      marks: { led: [], carried: [], ticked: [], filled: [] },
      worked: { top: 0, links: [], passed: [] },
      turned: { fitted: [], dots: { above: null, below: null }, arcs: [] },
      supposed: null,
      outer: null,
      apart: false,
      height: false,
      tops: [],
      links: [],
    });
  });
});

describe("a scene that keeps no copies", () => {
  test("has no part of them, and asks the layout's height", () => {
    const scene = named("dots-lesson-riddle");
    const l = layout(scene, PANEL);
    const held = heldOf(scene, { chosen: 8 });
    const laid = stateLaid(l, held);
    expect(laid).toEqual({
      shaded: [],
      sticks: [],
      lengths: [],
      side: undefined,
      copies: null,
      checks: { figures: [], steps: [] },
      height: l.height,
    });
    const parts = shownParts(l, held, laid, "en");
    expect(parts.at(-1)).toMatchObject({ id: "box-8", look: "chosen" });
    expect(parts.some((part) => part.id.startsWith("cop"))).toBe(false);
  });
});

describe("the bands checked", () => {
  const fork = bandsNamed("dots-lesson-fork");
  const l = layout(fork, PANEL);
  const looksAt = (checked: string[], lang: "en" | "ru" = "en") => {
    const held = heldOf(fork, { checked });
    const parts = shownParts(l, held, stateLaid(l, held), lang);
    return Object.fromEntries(parts.filter((p) => p.look !== "").map((p) => [p.id, p.look]));
  };

  test("show each band checked with its square corners, and each of its sides by its steps", () => {
    expect(looksAt(["a", "c"])).toEqual({
      "band-a": "checked; square corners: 1, 2, 3, 4",
      "band-a:1": "across 2",
      "band-a:2": "down 2",
      "band-a:3": "across 2",
      "band-a:4": "down 2",
      "band-c": "checked; square corners: 1, 2, 3, 4",
      "band-c:1": "across 1, down 1",
      "band-c:2": "across 1, down 1",
      "band-c:3": "across 1, down 1",
      "band-c:4": "across 1, down 1",
    });
  });

  test("say the side ringed, and a band with no square corner, in both languages", () => {
    expect(looksAt(["b"])["band-b:2"]).toBe("down 1, ringed");
    expect(looksAt(["d"])["band-d"]).toBe("checked");
    expect(looksAt(["b"], "ru")).toMatchObject({
      "band-b": "проверена; прямые углы: 1, 2, 3, 4",
      "band-b:1": "вбок 3",
      "band-b:2": "вниз 1, обведена",
    });
    expect(looksAt(["d"], "ru")["band-d:2"]).toBe("вбок 1, вниз 1, обведена");
  });

  test("say the corner ringed of a band of equal sides", () => {
    const scene = bandsNamed("figure-counting-bands-leaning-squares");
    const lean = layout(scene, PANEL);
    for (const lang of ["en", "ru"] as const) {
      const held = heldOf(scene, { checked: ["green"], chosen: null });
      const green = shownParts(lean, held, stateLaid(lean, held), lang).find(
        (p) => p.id === "band-green",
      );
      expect(green?.look).toBe(
        lang === "en" ? "checked; corner 1 ringed" : "проверена; угол 1 обведён",
      );
    }
  });
});

describe("every scene vector of lines and of squared paper, at every state it reaches", () => {
  for (const { file, scene, states } of vectors) {
    for (const width of WIDTHS) {
      test(`${file} at ${width}: every part within the panel at the height asked`, () => {
        const l = layout(scene, width);
        for (const state of states) {
          const held = heldOf(scene, state);
          const laid = stateLaid(l, held);
          const at = `${file} at ${width}, ${JSON.stringify(state)}`;
          const panel = { x: 0, y: 0, width, height: laid.height };
          // The band of an option's stroke lies there too, a line of it each.
          const band =
            held.supposed !== null && "stroke" in held.supposed
              ? held.supposed.stroke.length - 1
              : 0;
          expect(laid.shaded, at).toHaveLength(held.picked.length + band);
          for (const lang of ["en", "ru"] as const) {
            const parts = shownParts(l, held, laid, lang);
            expect(new Set(parts.map((part) => part.id)).size, at).toBe(parts.length);
            for (const part of parts) {
              expect(within(part.box, panel), `${at} ${part.id}`).toBe(true);
              expect(part.id, at).toMatch(/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/);
              expect(part.label.length, `${at} ${part.id}`).toBeGreaterThan(0);
              expect(part.label.length, `${at} ${part.id}`).toBeLessThanOrEqual(200);
            }
            expectOutlines(parts, at);
          }
          // Every place of the line of copies a target of a finger, apart from the others.
          const places = laid.copies?.places ?? [];
          expect(places.map((place) => place.id).slice(1), at).toHaveLength(held.kept.length);
          places.forEach((place, i) => {
            expect(Math.min(place.box.width, place.box.height), at).toBeGreaterThanOrEqual(24);
            expect(place.box.x, at).toBeGreaterThanOrEqual(
              (places[i - 1]?.box.y === place.box.y
                ? (places[i - 1]?.box.x as number) + place.box.width + 4
                : 0) - 1e-9,
            );
          });
        }
      });
    }
  }
});
