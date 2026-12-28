// What the panel of logic shows of a state: the member a fill put in a slot, as a name or as a
// picture; a fork's supposition and what follows from it, faded, in the houses' slots and as ticks
// in the table, in place of what a fill put there; the bar's line of a name left with nothing, in
// both languages; the rings of the clue a supposition breaks — places, cells or slots —; the item
// chosen; what each part says it shows; the marks beside the state's — the slot chosen, a lesson's
// parts and its next tap, the tutor's highlights, the keys' cursor — and where each is drawn; and,
// on every scene vector and every state its sequences reach, that all of it lies within the panel
// on parts the layout names.
import { describe, expect, test } from "vitest";
import type { Scene, State } from "../../kinds/logic/kind.ts";
import type { Box } from "../frame.ts";
import { bounds } from "../line/shapes.ts";
import { inPanel } from "../panel.ts";
import { targets } from "./gesture.ts";
import { type Layout, layout, panelParts } from "./layout.ts";
import {
  heldOf,
  markBox,
  panelMarks,
  ringed,
  shownParts,
  slotHolds,
  stateLaid,
  stateMarks,
  tapped,
} from "./showing.ts";
import { jsonOf, named, overlap, PANEL, sceneOf, vectors, within } from "./vectors.fixture.ts";

const supposing = (pairs: Record<string, string>, filled: Record<string, string> = {}): State => ({
  pairs: filled,
  chosen: null,
  supposed: { pairs },
});
const laidOf = (scene: Scene, state: State, lang: "en" | "ru" = "en", l = layout(scene, PANEL)) =>
  stateLaid(scene, heldOf(scene, state), l, lang);
const marksOf = (scene: Scene, state: State, l = layout(scene, PANEL)) =>
  stateMarks(scene, heldOf(scene, state), l);
/** What each part says it shows, the parts that show nothing left out. */
const looksOf = (scene: Scene, state: State, lang: "en" | "ru" = "en") =>
  Object.fromEntries(
    shownParts(scene, state, layout(scene, PANEL), lang)
      .filter((p) => p.look !== "")
      .map((p) => [p.id, p.look]),
  );
const boxOf = (scene: Scene, l: Layout, id: string): Box =>
  panelParts(scene, l, "en").find((p) => p.id === id)?.box as Box;
const pathBox = (figure: Parameters<typeof bounds>[0]): Box => {
  const b = bounds(figure);
  return { x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 };
};

/** The key of the lesson as a fork: no goal, a supposition beside the fill. */
const keyFork = (more: Record<string, unknown> = {}) => {
  const { goal: _, ...rest } = jsonOf("logic-lesson-key");
  return sceneOf({ ...rest, operations: { fill: { into: "what" }, suppose: {} }, ...more });
};
/** The names with a thing each, no table, as a fork that fills the names' slots. */
const casesFork = () => {
  const { goal: _, ...rest } = jsonOf("logic-cases");
  return sceneOf({ ...rest, operations: { fill: { into: "who" }, suppose: {} } });
};

describe("a fill", () => {
  test("lays a name in the slot of its thing, in the ink, and the slot says whose it is", () => {
    const scene = named("logic-lesson-key");
    const state = { pairs: { kit: "drum" }, chosen: null };
    expect(laidOf(scene, state)).toEqual({
      figures: [],
      stamps: [],
      written: [{ look: "held filled", at: { x: 109, y: 190 }, size: 12, text: "Kit", room: 50 }],
    });
    expect(looksOf(scene, state)).toEqual({
      "slot:drum": "Kit",
      "slot:kite": "empty",
      "slot:robot": "empty",
    });
    expect(looksOf(scene, state, "ru")).toMatchObject({ "slot:kite": "пусто" });
    expect(marksOf(scene, state)).toEqual([]);
  });

  test("lays a thing in the slot of its name as its picture, beside the one the scene gives", () => {
    const scene = named("logic-cases");
    const state = { pairs: { ben: "pencil" }, chosen: null };
    const l = layout(scene, PANEL);
    const laid = laidOf(scene, state);
    const ben = boxOf(scene, l, "slot:ben");
    expect(laid.written).toEqual([]);
    expect(laid.stamps.map((s) => [s.look, s.box])).toEqual([
      ["thing filled", { x: ben.x + 14, y: ben.y + 2, width: 28, height: 28 }],
    ]);
    expect(looksOf(scene, state)).toEqual({
      "slot:ana": "cap, given",
      "slot:ben": "pencil",
      "slot:cal": "empty",
    });
    expect(looksOf(scene, state, "ru")["slot:ana"]).toMatch(/, дано$/);
  });

  test("lays a card of a creature as its picture with its name", () => {
    const scene = named("who-has-what-creature-sela");
    const state = { pairs: { ugo: "rok" }, chosen: "rok" };
    const laid = laidOf(scene, state);
    expect(laid.stamps.map((s) => s.look)).toEqual(["creature purple filled"]);
    expect(laid.written.map((w) => [w.look, w.text])).toEqual([["held filled", "Rok"]]);
    expect(looksOf(scene, state)).toMatchObject({ "slot:ugo": "Rok", "box-rok": "chosen" });
    expect(marksOf(scene, state)).toEqual([{ id: "box-rok", kind: "chosen" }]);
  });
});

describe("a supposition of the fork", () => {
  const scene = named("logic-lesson-fork");
  const l = layout(scene, PANEL);

  test("that breaks a clue is laid faded, the places of the clue ringed", () => {
    const state = supposing({ mae: "3" });
    const slot = l.slots[2]?.box as Box;
    expect(laidOf(scene, state)).toEqual({
      figures: [],
      stamps: [],
      written: [
        {
          look: "held supposed",
          at: { x: slot.x + 28, y: slot.y + 16 },
          size: 12,
          text: "Mae",
          room: 50,
        },
      ],
    });
    expect(marksOf(scene, state)).toEqual([
      { id: "3", kind: "break" },
      { id: "4", kind: "break" },
    ]);
    expect(looksOf(scene, state)).toEqual({
      "1": "empty",
      "2": "empty",
      "3": "Mae, supposed, breaks the supposition",
      "4": "Una, given, breaks the supposition",
      "slot:1": "empty",
      "slot:2": "empty",
      "slot:3": "Mae, supposed",
      "slot:4": "Una, given",
    });
    expect(looksOf(scene, state, "ru")["3"]).toBe("Mae, предположено, опровергает предположение");
  });

  test("that leaves a name with no place rings the places it lost, and the bar names the name", () => {
    const state = supposing({ mae: "2" });
    const said = laidOf(scene, state).written.find((w) => w.look === "bar-said");
    expect(said).toEqual({ look: "bar-said", ...l.bar, text: "No place is left for Teo." });
    expect(laidOf(scene, state, "ru").written.map((w) => w.text)).toContain(
      "Teo: не осталось места.",
    );
    expect(marksOf(scene, state).map((m) => m.id)).toEqual(["1", "3"]);
    expect(looksOf(scene, state)).toMatchObject({
      "1": "empty, breaks the supposition",
      "2": "Mae, supposed",
      "3": "empty, breaks the supposition",
      "4": "Una, given",
    });
  });

  test("that holds lays the names the clues then force, faded too, and rings nothing", () => {
    const state = supposing({ mae: "1" });
    expect(laidOf(scene, state).written.map((w) => [w.look, w.text])).toEqual([
      ["held supposed", "Mae"],
      ["held supposed derived", "Lio"],
      ["held supposed derived", "Teo"],
    ]);
    expect(marksOf(scene, state)).toEqual([]);
    expect(looksOf(scene, state)).toMatchObject({
      "1": "Mae, supposed",
      "2": "Lio, follows from the supposition",
      "3": "Teo, follows from the supposition",
    });
    expect(looksOf(scene, state, "ru")["2"]).toBe("Lio, следует из предположения");
    // A fill of the pair supposed changes nothing the panel shows: the name stands there once.
    expect(laidOf(scene, supposing({ mae: "1" }, { mae: "1" }))).toEqual(laidOf(scene, state));
  });

  test("stands in place of what a fill put elsewhere", () => {
    const state = supposing({ mae: "2" }, { mae: "1", lio: "3" });
    expect(laidOf(scene, state).written.map((w) => [w.look, w.text, w.at.x])).toEqual([
      ["held supposed", "Mae", (l.slots[1]?.box.x as number) + 28],
      ["held filled", "Lio", (l.slots[2]?.box.x as number) + 28],
      ["bar-said", "No place is left for Teo.", 149],
    ]);
  });

  test("takes out of its slot a name it leaves with no place, which the bar then names", () => {
    const state = supposing({ mae: "2" }, { teo: "3", lio: "1" });
    // A fill is kept beside a supposition, which a later fill does not end: Lio stays in house 1.
    expect(laidOf(scene, state).written.map((w) => [w.look, w.text])).toEqual([
      ["held filled", "Lio"],
      ["held supposed", "Mae"],
      ["bar-said", "No place is left for Teo."],
    ]);
    expect(looksOf(scene, state)).toMatchObject({
      "1": "Lio, breaks the supposition",
      "3": "empty, breaks the supposition",
    });
  });

  test("is none on the scene of the answer, whose state chooses an item of the box", () => {
    const answer = named("logic-lesson-fork-answer");
    const state = { chosen: "teo" };
    const held = heldOf(answer, state);
    expect(held).toEqual({
      filled: new Map(),
      chosen: "teo",
      supposed: null,
      tried: null,
      assuming: { names: null, crossed: [] },
    });
    expect(slotHolds(answer, held, { of: "4", group: "what" })).toEqual({
      member: "una",
      how: "given",
    });
    expect(slotHolds(answer, held, { of: "1", group: "what" })).toBeUndefined();
    expect(laidOf(answer, state)).toEqual({ figures: [], stamps: [], written: [] });
    expect(marksOf(answer, state)).toEqual([{ id: "box-teo", kind: "chosen" }]);
    // A place says what it holds though no slot is a part there.
    expect(looksOf(answer, state)).toEqual({
      "1": "empty",
      "2": "empty",
      "3": "empty",
      "4": "Una, given",
      "box-teo": "chosen",
    });
    expect(looksOf(answer, state, "ru")["box-teo"]).toBe("выбрано");
  });
});

describe("a supposition on a table", () => {
  const scene = keyFork();
  const l = layout(scene, PANEL);

  test("keeps the bar's room under the line of pairs", () => {
    expect(l.bar).toEqual({ at: { x: 149, y: 216 }, size: 12, room: 282 });
    expect(l.height).toBe(layout(named("logic-lesson-key"), PANEL).height + 20 - 8);
  });

  test("that holds ticks its cell and each cell that follows, faded, and fills the slots", () => {
    const state = supposing({ kit: "drum" });
    const laid = laidOf(scene, state);
    expect(laid.figures.map((f) => f.look)).toEqual([
      "tick supposed",
      "tick supposed derived",
      "tick supposed derived",
    ]);
    const cells = ["cell:kit:drum", "cell:remy:robot", "cell:zuri:kite"];
    laid.figures.forEach((figure, i) => {
      expect(within(pathBox(figure), boxOf(scene, l, cells[i] as string)), cells[i]).toBe(true);
    });
    expect(laid.written.map((w) => [w.look, w.text])).toEqual([
      ["held supposed", "Kit"],
      ["held supposed derived", "Zuri"],
      ["held supposed derived", "Remy"],
    ]);
    expect(looksOf(scene, state)).toEqual({
      "cell:kit:drum": "supposed",
      "cell:remy:robot": "follows from the supposition",
      "cell:zuri:kite": "follows from the supposition",
      "slot:drum": "Kit, supposed",
      "slot:kite": "Zuri, follows from the supposition",
      "slot:robot": "Remy, follows from the supposition",
    });
  });

  test("that breaks a clue rings the clue's cell", () => {
    const state = supposing({ kit: "robot" });
    expect(marksOf(scene, state)).toEqual([{ id: "cell:kit:robot", kind: "break" }]);
    expect(looksOf(scene, state)["cell:kit:robot"]).toBe("supposed, breaks the supposition");
  });

  test("that leaves a name with nothing says so on the bar, a fill's name standing where supposed", () => {
    const state = supposing({ remy: "drum" }, { remy: "kite" });
    const laid = laidOf(scene, state);
    expect(laid.written.map((w) => [w.look, w.text])).toEqual([
      ["held supposed", "Remy"],
      ["bar-said", "Nothing is left for Zuri."],
    ]);
    expect(laidOf(scene, state, "ru").written[1]?.text).toBe("Zuri: ничего не осталось.");
    expect(marksOf(scene, state)).toEqual([{ id: "cell:zuri:robot", kind: "break" }]);
    expect(looksOf(scene, state)).toMatchObject({
      "cell:remy:drum": "supposed",
      "cell:zuri:robot": "breaks the supposition",
      "slot:kite": "empty",
    });
  });

  test("leaves the tick of a pair the scene gives to the layout, its cell saying it is given", () => {
    const given = keyFork({ given: { zuri: "kite" } });
    const state = supposing({ kit: "drum" });
    expect(laidOf(given, state).figures.map((f) => f.look)).toEqual([
      "tick supposed",
      "tick supposed derived",
    ]);
    expect(looksOf(given, state)).toMatchObject({
      "cell:zuri:kite": "given",
      "slot:kite": "Zuri, given",
    });
  });

  test("rings a place and its cell where a row stands over a table", () => {
    const both = sceneOf({ ...jsonOf("logic-lesson-fork"), table: true });
    const lb = layout(both, PANEL);
    const state = supposing({ mae: "3" });
    expect(ringed(both, heldOf(both, state), lb)).toEqual(["3", "cell:mae:3", "4", "cell:una:4"]);
    expect(laidOf(both, state, "en", lb).figures.map((f) => f.look)).toEqual(["tick supposed"]);
  });
});

describe("a supposition with neither a row nor a table", () => {
  test("rings the slot of the name where the scene fills the names' slots", () => {
    const scene = casesFork();
    const state = supposing({ ben: "cup" });
    expect(laidOf(scene, state).stamps.map((s) => s.look)).toEqual(["thing supposed"]);
    expect(marksOf(scene, state)).toEqual([{ id: "slot:ben", kind: "break" }]);
    expect(looksOf(scene, state)).toEqual({
      "slot:ana": "cap, given",
      "slot:ben": "cup, supposed, breaks the supposition",
      "slot:cal": "empty",
    });
    const follows = supposing({ ben: "pencil" });
    expect(laidOf(scene, follows).stamps.map((s) => s.look)).toEqual([
      "thing supposed",
      "thing supposed derived",
    ]);
    // A thing a supposition gives a name is that name's alone, though a fill gave it another.
    const taken = supposing({ cal: "pencil" }, { ben: "pencil" });
    expect(laidOf(scene, taken).stamps.map((s) => s.look)).toEqual(["thing supposed"]);
    expect(looksOf(scene, taken)).toMatchObject({
      "slot:ben": "empty, breaks the supposition",
      "slot:cal": "pencil, supposed",
    });
    const stranded = supposing({ cal: "pencil" });
    expect(laidOf(scene, stranded).written.map((w) => w.text)).toEqual([
      "Nothing is left for Ben.",
    ]);
    expect(looksOf(scene, stranded)["slot:ben"]).toBe("empty, breaks the supposition");
  });

  test("rings the slot of the thing where the scene fills the things' slots", () => {
    const scene = keyFork({ table: false });
    expect(marksOf(scene, supposing({ kit: "robot" }))).toEqual([
      { id: "slot:robot", kind: "break" },
    ]);
  });

  test("rings nothing where the panel lays no slot, and the bar still names the name", () => {
    const { goal: _, ...rest } = jsonOf("logic-cases");
    const scene = sceneOf({ ...rest, operations: { suppose: {} } });
    const l = layout(scene, PANEL);
    expect(l.slots).toEqual([]);
    expect(marksOf(scene, supposing({ ben: "cup" }))).toEqual([]);
    expect(laidOf(scene, supposing({ cal: "pencil" }))).toEqual({
      figures: [],
      stamps: [],
      written: [{ look: "bar-said", ...l.bar, text: "Nothing is left for Ben." }],
    });
  });
});

describe("the marks", () => {
  const key = named("logic-lesson-key");
  const l = layout(key, PANEL);
  const none = { pairs: {}, chosen: null };

  test("of a move are on the parts a tap makes it on: the slot and the item, or the item chosen", () => {
    expect(tapped({ move: { fill: { at: "drum", thing: "kit" } } })).toEqual([
      "slot:drum",
      "box-kit",
    ]);
    expect(tapped({ move: { choose: "untold" } })).toEqual(["box-untold"]);
    expect(tapped({ move: { suppose: { pairs: { mae: "1" } } } })).toEqual([]);
    expect(tapped({ move: { fill: { at: "drum" } } as never })).toEqual([]);
    expect(tapped({ move: 3 as never })).toEqual([]);
  });

  test("lie in order, the last over the others: the state's, the slot chosen, the lesson's, the next tap, the tutor's, the keys'", () => {
    const state = { pairs: {}, chosen: "remy" };
    const next = { move: { fill: { at: "kite", thing: "zuri" } }, state: none } as const;
    const lesson = {
      parts: ["row:zuri"],
      solver: { shows: ["best_path"], best: [next] },
    } as never;
    expect(panelMarks(key, heldOf(key, state), l, "drum", lesson, ["col:kite"], "box-kit")).toEqual(
      [
        { id: "box-remy", kind: "chosen" },
        { id: "slot:drum", kind: "picked" },
        { id: "row:zuri", kind: "lesson" },
        { id: "slot:kite", kind: "hint" },
        { id: "box-zuri", kind: "hint" },
        { id: "col:kite", kind: "highlight" },
        { id: "box-kit", kind: "cursor" },
      ],
    );
    expect(panelMarks(key, heldOf(key, none), l, null, undefined, [], undefined)).toEqual([]);
  });

  test("ring a supposition's broken clue first, on the places of the fork", () => {
    const fork = named("logic-lesson-fork");
    const marks = panelMarks(
      fork,
      heldOf(fork, supposing({ mae: "3" })),
      layout(fork, PANEL),
      "1",
      undefined,
      [],
      undefined,
    );
    expect(marks).toEqual([
      { id: "3", kind: "break" },
      { id: "4", kind: "break" },
      { id: "slot:1", kind: "picked" },
    ]);
  });

  const outOf = (id: string, box: Box, kinds: readonly string[]) =>
    kinds.map((kind) => box.x - markBox(id, box, kind).x);

  test("lie on a slot's frame where it is chosen or ringed, the cursor within it, what points at it just round it", () => {
    const slot = boxOf(key, l, "slot:drum");
    expect(markBox("slot:drum", slot, "picked")).toEqual({ ...slot, r: 6 });
    expect(markBox("slot:drum", slot, "cursor")).toEqual({
      x: slot.x + 3,
      y: slot.y + 3,
      width: slot.width - 6,
      height: slot.height - 6,
      r: 3,
    });
    expect(
      outOf("slot:drum", slot, ["picked", "break", "cursor", "highlight", "lesson", "hint"]),
    ).toEqual([0, 0, -3, 2, 2, 2]);
    // A pair of the other match is ringed as a supposition's is; any other mark points.
    expect(outOf("slot:drum", slot, ["other", "any"])).toEqual([0, 2]);
  });

  test("lie within a part that touches its neighbours: an item's ring in its cell, a place's and a cell's ring apart from the next", () => {
    const item = boxOf(key, l, "box-kit");
    expect(within(markBox("box-kit", item, "chosen"), item)).toBe(true);
    expect(markBox("box-kit", item, "chosen")).toMatchObject({ x: item.x + 3, r: 3 });
    expect(outOf("box-kit", item, ["chosen", "cursor", "highlight", "lesson", "hint"])).toEqual([
      -3, 0, 2, 2, 2,
    ]);
    // The answer's frame is the chosen ring's rectangle, so the two lie on one line.
    expect(markBox("box-kit", item, "answer")).toEqual(markBox("box-kit", item, "chosen"));
    const fork = named("logic-lesson-fork");
    const row = layout(fork, PANEL);
    const [third, fourth] = ["3", "4"].map((id) => markBox(id, boxOf(fork, row, id), "break"));
    expect(within(third as Box, boxOf(fork, row, "3"))).toBe(true);
    expect((third as Box).x + (third as Box).width).toBeLessThan((fourth as Box).x);
    const cell = boxOf(key, l, "cell:zuri:kite");
    expect(within(markBox("cell:zuri:kite", cell, "break"), cell)).toBe(true);
    expect(markBox("cell:zuri:kite", cell, "other")).toEqual(
      markBox("cell:zuri:kite", cell, "break"),
    );
    // What points at a part runs just round it, 2 CSS px out, the box whole too.
    for (const id of ["row:zuri", "col:kite", "head:kit", "head:drum", "box"]) {
      const part = boxOf(key, l, id);
      expect(outOf(id, part, ["highlight", "lesson", "hint"]), id).toEqual([2, 2, 2]);
    }
  });

  test("cut through no word beside their part and reach no other target's middle, on every slot and item of every scene vector", {
    timeout: 60_000,
  }, () => {
    const kinds = ["chosen", "picked", "break", "cursor", "highlight", "lesson", "hint"];
    const holds = (b: Box, p: { x: number; y: number }) =>
      p.x > b.x && p.x < b.x + b.width && p.y > b.y && p.y < b.y + b.height;
    for (const { file, scene } of vectors) {
      for (const width of [PANEL, 390, 640]) {
        const lay = layout(scene, width);
        const all = targets(scene, lay);
        // A word's middle, as high as its letters.
        const lines = lay.written
          .map((w) => ({
            ...w,
            box: { x: w.at.x - 1, y: w.at.y - w.size / 2, width: 2, height: w.size },
          }))
          .filter((w) => !all.some((t) => holds(t.box, w.at)));
        for (const t of all) {
          for (const kind of kinds) {
            const m = markBox(t.id, t.box, kind);
            const at = `${file} at ${width}: ${kind} on ${t.id}`;
            for (const w of lines) expect(overlap(m, w.box), `${at} and "${w.text}"`).toBe(false);
            for (const other of all) {
              if (other === t) continue;
              const middle = {
                x: other.box.x + other.box.width / 2,
                y: other.box.y + other.box.height / 2,
              };
              expect(holds(m, middle), `${at} and ${other.id}`).toBe(false);
              if ("slot" in t && "slot" in other) {
                expect(overlap(m, other.box), `${at} and ${other.id}`).toBe(false);
              }
            }
          }
        }
      }
    }
  });

  test("keep within the panel on every scene vector, each on a part, whatever part the tutor names", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of vectors) {
      for (const width of [PANEL, 640]) {
        const lay = layout(scene, width);
        for (const part of panelParts(scene, lay, "en")) {
          for (const kind of [
            "chosen",
            "picked",
            "break",
            "cursor",
            "highlight",
            "lesson",
            "hint",
          ]) {
            const m = inPanel(markBox(part.id, part.box, kind), lay);
            const at = `${file} at ${width}: ${kind} on ${part.id}`;
            expect(m.width, at).toBeGreaterThan(0);
            expect(m.height, at).toBeGreaterThan(0);
            expect(within(m, { x: 0, y: 0, width: lay.width, height: lay.height }), at).toBe(true);
          }
        }
      }
    }
  });
});

describe("on every scene vector, in every state its sequences reach", () => {
  test("what the state lays lies within the panel, in a slot or a cell, and every mark is on a part", () => {
    let states = 0;
    for (const { file, scene, states: reached } of vectors) {
      for (const width of [PANEL, 640]) {
        const l = layout(scene, width);
        const panel = { x: 0, y: 0, width: l.width, height: l.height };
        const ids = panelParts(scene, l, "en").map((p) => p.id);
        for (const state of reached) {
          states += 1;
          const at = `${file} at ${width}: ${JSON.stringify(state)}`;
          const held = heldOf(scene, state);
          const laid = stateLaid(scene, held, l, "en");
          // Of tellers a sentence's sign and the prize have rooms of their own outside the table.
          const rooms = [
            ...l.slots.map((slot) => slot.box),
            ...(l.tellers?.signs ?? []).map((sign) => sign.box),
            ...(l.tellers?.tellers ?? []).map((t) => t.prize),
          ];
          for (const stamp of laid.stamps) {
            expect(
              rooms.some((room) => within(stamp.box, room)),
              at,
            ).toBe(true);
          }
          for (const figure of laid.figures) {
            const box = pathBox(figure);
            expect(
              [l.table?.box ?? panel, ...rooms].some((room) => within(box, room)),
              at,
            ).toBe(true);
          }
          for (const w of laid.written) {
            const box = {
              x: w.at.x - w.room / 2,
              y: w.at.y - w.size / 2,
              width: w.room,
              height: w.size,
            };
            expect(within(box, panel), at).toBe(true);
          }
          for (const mark of stateMarks(scene, held, l)) expect(ids, at).toContain(mark.id);
          const shown = shownParts(scene, state, l, "en");
          expect(
            shown.map((p) => p.id),
            at,
          ).toEqual(ids);
          // A state that chose shows it, and one that filled shows each pair in a slot.
          if (held.chosen !== null) {
            expect(shown.find((p) => p.id === `box-${held.chosen}`)?.look, at).toBe("chosen");
          }
          const holding = l.slots.filter((slot) => slotHolds(scene, held, slot) !== undefined);
          expect(holding.length, at).toBeGreaterThanOrEqual(
            l.slots.length === 0 ? 0 : held.filled.size,
          );
        }
      }
    }
    expect(states).toBeGreaterThan(100);
  }, 60_000);
});
